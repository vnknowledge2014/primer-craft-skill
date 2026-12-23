#![forbid(unsafe_code)]

//! Optional zero-dependency pure-std Rust loopback bridge for Cutline Lab.
//! Listens strictly on `127.0.0.1:7421`, validates loopback Origins, and relays
//! authenticated JSON-RPC 2.0 lines to Concat Desktop (`127.0.0.1:7420`).
//! Never hardcode or log tokens; pass via `X-Concat-Token` header or `CONCAT_API_TOKEN` env.

use std::env;
use std::io::{BufRead, BufReader, Read, Write};
use std::net::{TcpListener, TcpStream};
use std::time::Duration;

const DEFAULT_LISTEN: &str = "127.0.0.1:7421";
const DEFAULT_CONCAT: &str = "127.0.0.1:7420";
const MAX_BODY_BYTES: usize = 256 * 1024;

pub fn is_loopback_origin(origin: Option<&str>) -> bool {
    let Some(raw) = origin else {
        return true;
    };
    let trimmed = raw.trim().to_ascii_lowercase();
    if trimmed.is_empty() {
        return true;
    }
    let rest = trimmed
        .strip_prefix("http://")
        .or_else(|| trimmed.strip_prefix("https://"));
    let Some(host_port) = rest else {
        return false;
    };
    let host = host_port
        .split('/')
        .next()
        .unwrap_or("")
        .split(':')
        .next()
        .unwrap_or("");
    matches!(host, "127.0.0.1" | "localhost")
}

fn json_escape(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    for ch in s.chars() {
        match ch {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            '\n' => out.push_str("\\n"),
            '\r' => out.push_str("\\r"),
            '\t' => out.push_str("\\t"),
            c if c.is_control() => out.push_str(&format!("\\u{:04x}", c as u32)),
            c => out.push(c),
        }
    }
    out
}

pub fn build_auth_line(token: &str) -> String {
    format!(
        "{{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"auth\",\"params\":{{\"token\":\"{}\"}}}}\n",
        json_escape(token)
    )
}

pub fn redact_token(token: &str) -> String {
    if token.is_empty() {
        return "<empty>".to_string();
    }
    format!("<redacted:{} chars>", token.chars().count())
}

fn write_http(
    stream: &mut TcpStream,
    status: &str,
    content_type: &str,
    origin: Option<&str>,
    body: &str,
) {
    let allow_origin = origin
        .filter(|o| is_loopback_origin(Some(o)))
        .unwrap_or("http://127.0.0.1");
    let resp = format!(
        "HTTP/1.1 {status}\r\nContent-Type: {content_type}\r\nContent-Length: {}\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff\r\nAccess-Control-Allow-Origin: {allow_origin}\r\nAccess-Control-Allow-Headers: Content-Type, X-Concat-Token\r\nAccess-Control-Allow-Methods: GET, POST, OPTIONS\r\nConnection: close\r\n\r\n{body}",
        body.len()
    );
    let _ = stream.write_all(resp.as_bytes());
    let _ = stream.flush();
}

fn header_value<'a>(headers: &'a [(String, String)], name: &str) -> Option<&'a str> {
    headers
        .iter()
        .find(|(k, _)| k.eq_ignore_ascii_case(name))
        .map(|(_, v)| v.as_str())
}

fn concat_reachable(addr: &str) -> bool {
    let Ok(sock) = addr.parse() else {
        return false;
    };
    TcpStream::connect_timeout(&sock, Duration::from_millis(500)).is_ok()
}

fn forward_to_concat(addr: &str, token: &str, rpc_line: &str) -> Result<String, String> {
    let sock = addr
        .parse()
        .map_err(|_| "invalid CONCAT_API_ADDRESS".to_string())?;
    let mut tcp = TcpStream::connect_timeout(&sock, Duration::from_millis(1200))
        .map_err(|e| format!("cannot connect to Concat at {addr}: {e}"))?;
    let _ = tcp.set_read_timeout(Some(Duration::from_secs(5)));
    let _ = tcp.set_write_timeout(Some(Duration::from_secs(3)));

    let auth_line = build_auth_line(token);
    tcp.write_all(auth_line.as_bytes())
        .map_err(|e| format!("auth write failed: {e}"))?;
    tcp.flush().map_err(|e| format!("auth flush failed: {e}"))?;

    let mut reader = BufReader::new(tcp.try_clone().map_err(|e| e.to_string())?);
    let mut auth_resp = String::new();
    reader
        .read_line(&mut auth_resp)
        .map_err(|e| format!("auth read failed: {e}"))?;
    if auth_resp.contains("\"error\"") || auth_resp.trim().is_empty() {
        return Err(format!(
            "Concat rejected auth ({}) — check runtime token",
            redact_token(token)
        ));
    }

    let trimmed = rpc_line.trim();
    if !trimmed.starts_with('{') || !trimmed.ends_with('}') {
        return Err("RPC body must be a single JSON object".to_string());
    }
    tcp.write_all(trimmed.as_bytes())
        .and_then(|()| tcp.write_all(b"\n"))
        .and_then(|()| tcp.flush())
        .map_err(|e| format!("rpc write failed: {e}"))?;

    let mut rpc_resp = String::new();
    reader
        .read_line(&mut rpc_resp)
        .map_err(|e| format!("rpc read failed: {e}"))?;
    if rpc_resp.trim().is_empty() {
        return Err("Concat closed connection with empty reply".to_string());
    }
    Ok(rpc_resp.trim().to_string())
}

fn handle_client(mut stream: TcpStream, concat_addr: &str) {
    let _ = stream.set_read_timeout(Some(Duration::from_secs(4)));
    let Ok(clone) = stream.try_clone() else {
        return;
    };
    let mut reader = BufReader::new(clone);
    let mut req_line = String::new();
    if reader.read_line(&mut req_line).unwrap_or(0) == 0 {
        return;
    }
    let parts: Vec<&str> = req_line.split_whitespace().collect();
    if parts.len() < 2 {
        write_http(
            &mut stream,
            "400 Bad Request",
            "application/json",
            None,
            "{\"ok\":false,\"error\":\"bad request\"}",
        );
        return;
    }
    let (method, path) = (parts[0], parts[1]);

    let mut headers = Vec::new();
    loop {
        let mut line = String::new();
        if reader.read_line(&mut line).unwrap_or(0) == 0 {
            break;
        }
        let trimmed = line.trim_end_matches(['\r', '\n']);
        if trimmed.is_empty() {
            break;
        }
        if let Some((k, v)) = trimmed.split_once(':') {
            headers.push((k.trim().to_string(), v.trim().to_string()));
        }
    }

    let origin = header_value(&headers, "origin");
    if !is_loopback_origin(origin) {
        write_http(
            &mut stream,
            "403 Forbidden",
            "application/json",
            None,
            "{\"ok\":false,\"error\":\"non-loopback origin rejected\"}",
        );
        return;
    }

    if method == "OPTIONS" {
        write_http(&mut stream, "204 No Content", "text/plain", origin, "");
        return;
    }

    if method == "GET" && path == "/health" {
        let reachable = concat_reachable(concat_addr);
        let body = format!(
            "{{\"ok\":true,\"bridge\":\"cutline-bridge/0.1.0\",\"concat_addr\":\"{}\",\"concat_reachable\":{reachable}}}",
            json_escape(concat_addr)
        );
        write_http(&mut stream, "200 OK", "application/json", origin, &body);
        return;
    }

    if method == "POST" && path == "/rpc" {
        let len: usize = header_value(&headers, "content-length")
            .and_then(|v| v.parse().ok())
            .unwrap_or(0);
        if len == 0 || len > MAX_BODY_BYTES {
            write_http(
                &mut stream,
                "400 Bad Request",
                "application/json",
                origin,
                "{\"ok\":false,\"error\":\"invalid body length\"}",
            );
            return;
        }
        let mut buf = vec![0u8; len];
        if reader.read_exact(&mut buf).is_err() {
            write_http(
                &mut stream,
                "400 Bad Request",
                "application/json",
                origin,
                "{\"ok\":false,\"error\":\"truncated body\"}",
            );
            return;
        }
        let token = header_value(&headers, "x-concat-token")
            .filter(|t| !t.trim().is_empty())
            .map(str::to_string)
            .or_else(|| env::var("CONCAT_API_TOKEN").ok().filter(|t| !t.is_empty()));
        let Some(token) = token else {
            write_http(
                &mut stream,
                "401 Unauthorized",
                "application/json",
                origin,
                "{\"ok\":false,\"error\":\"missing runtime token (X-Concat-Token or CONCAT_API_TOKEN)\"}",
            );
            return;
        };
        let rpc_body = String::from_utf8_lossy(&buf);
        match forward_to_concat(concat_addr, &token, &rpc_body) {
            Ok(reply) => write_http(&mut stream, "200 OK", "application/json", origin, &reply),
            Err(err) => {
                let body = format!("{{\"ok\":false,\"error\":\"{}\"}}", json_escape(&err));
                write_http(
                    &mut stream,
                    "502 Bad Gateway",
                    "application/json",
                    origin,
                    &body,
                );
            }
        }
        return;
    }

    write_http(
        &mut stream,
        "404 Not Found",
        "application/json",
        origin,
        "{\"ok\":false,\"error\":\"not found\"}",
    );
}

fn main() {
    let concat_addr = env::var("CONCAT_API_ADDRESS").unwrap_or_else(|_| DEFAULT_CONCAT.to_string());
    let listener = TcpListener::bind(DEFAULT_LISTEN)
        .unwrap_or_else(|e| panic!("failed to bind {DEFAULT_LISTEN}: {e}"));
    eprintln!("cutline-bridge listening on http://{DEFAULT_LISTEN} -> Concat {concat_addr}");
    for incoming in listener.incoming().flatten() {
        handle_client(incoming, &concat_addr);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn accepts_only_loopback_origins() {
        assert!(is_loopback_origin(None));
        assert!(is_loopback_origin(Some("http://127.0.0.1:4176")));
        assert!(is_loopback_origin(Some("http://localhost:5173")));
        assert!(!is_loopback_origin(Some("https://evil.example")));
        assert!(!is_loopback_origin(Some("http://127.0.0.1.evil.test")));
    }

    #[test]
    fn builds_escaped_auth_line_and_redacts_tokens() {
        let line = build_auth_line("tok\"en\\1");
        assert!(line.ends_with('\n'));
        assert!(line.contains("\"method\":\"auth\""));
        assert!(line.contains("tok\\\"en\\\\1"));
        assert!(!redact_token("super-secret-value").contains("super-secret"));
    }
}
