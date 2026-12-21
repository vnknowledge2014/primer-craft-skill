#[derive(Debug, Clone)]
pub struct XmlNode {
    pub tag: String,
    pub attrs: Vec<(String, String)>,
    pub text: String,
    pub children: Vec<XmlNode>,
    pub order: usize,
}

impl XmlNode {
    pub fn local_tag(&self) -> &str {
        self.tag
            .rsplit_once(':')
            .map_or(self.tag.as_str(), |(_, local)| local)
    }

    pub fn attr(&self, name: &str) -> Option<&str> {
        self.attrs
            .iter()
            .find(|(k, _)| k == name)
            .map(|(_, v)| v.as_str())
    }

    pub fn iter_all(&self) -> Vec<&XmlNode> {
        let mut out = Vec::new();
        self.collect(&mut out);
        out
    }

    fn collect<'a>(&'a self, out: &mut Vec<&'a XmlNode>) {
        out.push(self);
        for c in &self.children {
            c.collect(out);
        }
    }
}

pub fn decode_entities(s: &str) -> String {
    let mut out = String::with_capacity(s.len());
    let mut i = 0;
    let bytes = s.as_bytes();
    while i < bytes.len() {
        if bytes[i] == b'&'
            && let Some(rel) = s[i..].find(';')
        {
            let ent = &s[i + 1..i + rel];
            let replaced = match ent {
                "amp" => Some('&'),
                "lt" => Some('<'),
                "gt" => Some('>'),
                "quot" => Some('"'),
                "apos" => Some('\''),
                _ if ent.starts_with("#x") || ent.starts_with("#X") => {
                    u32::from_str_radix(&ent[2..], 16)
                        .ok()
                        .and_then(char::from_u32)
                }
                _ if ent.starts_with('#') => ent[1..].parse::<u32>().ok().and_then(char::from_u32),
                _ => None,
            };
            if let Some(ch) = replaced {
                out.push(ch);
                i += rel + 1;
                continue;
            }
        }
        let ch = s[i..].chars().next().expect("valid utf8 boundary");
        out.push(ch);
        i += ch.len_utf8();
    }
    out
}

pub fn parse_xml(input: &str) -> Result<XmlNode, String> {
    let mut p = XmlParser {
        s: input,
        pos: 0,
        order: 0,
    };
    p.skip_prolog();
    let root = p
        .parse_element()?
        .ok_or_else(|| "No root XML element found".to_string())?;
    Ok(root)
}

struct XmlParser<'a> {
    s: &'a str,
    pos: usize,
    order: usize,
}

impl<'a> XmlParser<'a> {
    fn rest(&self) -> &'a str {
        &self.s[self.pos..]
    }

    fn skip_ws(&mut self) {
        while let Some(ch) = self.rest().chars().next() {
            if ch.is_whitespace() {
                self.pos += ch.len_utf8();
            } else {
                break;
            }
        }
    }

    fn skip_prolog(&mut self) {
        loop {
            self.skip_ws();
            if self.rest().starts_with("<?") {
                if let Some(end) = self.rest().find("?>") {
                    self.pos += end + 2;
                    continue;
                }
            } else if self.rest().starts_with("<!--") {
                if let Some(end) = self.rest().find("-->") {
                    self.pos += end + 3;
                    continue;
                }
            } else if self.rest().starts_with("<!")
                && let Some(end) = self.rest().find('>')
            {
                self.pos += end + 1;
                continue;
            }
            break;
        }
    }

    fn read_name(&mut self) -> Result<String, String> {
        let start = self.pos;
        while let Some(ch) = self.rest().chars().next() {
            if ch.is_whitespace() || matches!(ch, '=' | '>' | '/' | '<') {
                break;
            }
            self.pos += ch.len_utf8();
        }
        if self.pos == start {
            return Err(format!("Expected XML name at byte {start}"));
        }
        Ok(self.s[start..self.pos].to_string())
    }

    fn parse_attrs(&mut self) -> Result<(Vec<(String, String)>, bool), String> {
        let mut attrs = Vec::new();
        loop {
            self.skip_ws();
            if self.rest().starts_with("/>") {
                self.pos += 2;
                return Ok((attrs, true));
            }
            if self.rest().starts_with('>') {
                self.pos += 1;
                return Ok((attrs, false));
            }
            if self.rest().is_empty() {
                return Err("Unexpected EOF inside XML start tag".to_string());
            }
            let key = self.read_name()?;
            self.skip_ws();
            if !self.rest().starts_with('=') {
                return Err(format!("Expected '=' after attribute '{key}'"));
            }
            self.pos += 1;
            self.skip_ws();
            let quote = self
                .rest()
                .chars()
                .next()
                .filter(|c| *c == '"' || *c == '\'')
                .ok_or_else(|| format!("Expected quote for attribute '{key}'"))?;
            self.pos += 1;
            let start = self.pos;
            let rel = self
                .rest()
                .find(quote)
                .ok_or_else(|| format!("Unterminated attribute value for '{key}'"))?;
            let val = decode_entities(&self.s[start..start + rel]);
            self.pos = start + rel + 1;
            attrs.push((key, val));
        }
    }

    fn parse_element(&mut self) -> Result<Option<XmlNode>, String> {
        self.skip_ws();
        if !self.rest().starts_with('<') || self.rest().starts_with("</") {
            return Ok(None);
        }
        self.pos += 1;
        let tag = self.read_name()?;
        let (attrs, self_closing) = self.parse_attrs()?;
        self.order += 1;
        let order = self.order;
        let mut text = String::new();
        let mut children = Vec::new();

        if !self_closing {
            loop {
                if self.rest().is_empty() {
                    return Err(format!("Unclosed XML element <{tag}>"));
                }
                if self.rest().starts_with("</") {
                    self.pos += 2;
                    let close = self.read_name()?;
                    self.skip_ws();
                    if !self.rest().starts_with('>') {
                        return Err(format!("Expected '>' closing </{close}>"));
                    }
                    self.pos += 1;
                    if close != tag {
                        return Err(format!(
                            "Mismatched closing tag: expected </{tag}>, found </{close}>"
                        ));
                    }
                    break;
                }
                if self.rest().starts_with("<!--") {
                    let end = self
                        .rest()
                        .find("-->")
                        .ok_or_else(|| "Unterminated XML comment".to_string())?;
                    self.pos += end + 3;
                    continue;
                }
                if self.rest().starts_with("<![CDATA[") {
                    self.pos += 9;
                    let end = self
                        .rest()
                        .find("]]>")
                        .ok_or_else(|| "Unterminated CDATA".to_string())?;
                    text.push_str(&self.s[self.pos..self.pos + end]);
                    self.pos += end + 3;
                    continue;
                }
                if self.rest().starts_with('<') {
                    if let Some(child) = self.parse_element()? {
                        children.push(child);
                    }
                } else if let Some(next_lt) = self.rest().find('<') {
                    let raw = &self.s[self.pos..self.pos + next_lt];
                    text.push_str(&decode_entities(raw));
                    self.pos += next_lt;
                } else {
                    return Err(format!("Unclosed XML element <{tag}>"));
                }
            }
        }

        Ok(Some(XmlNode {
            tag,
            attrs,
            text,
            children,
            order,
        }))
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_svg_with_entities_and_comments() {
        let svg = r#"<svg role="img" aria-labelledby="t d"><title id="t">A &amp; B</title><desc id="d">Test</desc><!-- comment --><rect x="1" y="2" width="100" height="50"/></svg>"#;
        let root = parse_xml(svg).expect("xml ok");
        assert_eq!(root.local_tag(), "svg");
        assert_eq!(root.children[0].text, "A & B");
        assert_eq!(root.children[2].attr("width"), Some("100"));
    }

    #[test]
    fn rejects_mismatched_tags() {
        assert!(parse_xml("<svg><title>x</desc></svg>").is_err());
    }
}
