pub fn parse_hex(color: &str) -> Option<(u8, u8, u8)> {
    let s = color.trim().trim_start_matches('#');
    let expanded = if s.len() == 3 {
        let mut e = String::with_capacity(6);
        for ch in s.chars() {
            if !ch.is_ascii_hexdigit() {
                return None;
            }
            e.push(ch);
            e.push(ch);
        }
        e
    } else if s.len() == 6 && s.chars().all(|c| c.is_ascii_hexdigit()) {
        s.to_string()
    } else {
        return None;
    };

    let r = u8::from_str_radix(&expanded[0..2], 16).ok()?;
    let g = u8::from_str_radix(&expanded[2..4], 16).ok()?;
    let b = u8::from_str_radix(&expanded[4..6], 16).ok()?;
    Some((r, g, b))
}

pub fn relative_luminance(rgb: (u8, u8, u8)) -> f64 {
    fn channel(v: u8) -> f64 {
        let s = v as f64 / 255.0;
        if s <= 0.03928 {
            s / 12.92
        } else {
            ((s + 0.055) / 1.055).powf(2.4)
        }
    }
    0.2126 * channel(rgb.0) + 0.7152 * channel(rgb.1) + 0.0722 * channel(rgb.2)
}

pub fn contrast_ratio(c1: &str, c2: &str) -> Option<f64> {
    let a = relative_luminance(parse_hex(c1)?);
    let b = relative_luminance(parse_hex(c2)?);
    let (hi, lo) = if a >= b { (a, b) } else { (b, a) };
    Some((hi + 0.05) / (lo + 0.05))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn black_white_contrast_is_21() {
        let ratio = contrast_ratio("#000", "#ffffff").expect("valid");
        assert!((ratio - 21.0).abs() < 0.01);
    }

    #[test]
    fn horology_light_palette_passes_aa() {
        assert!(contrast_ratio("#b83b1d", "#f6f1e6").expect("valid") >= 4.5);
        assert!(contrast_ratio("#596070", "#f6f1e6").expect("valid") >= 4.5);
    }
}
