use std::fs;
use std::path::Path;

use crate::cli;
use crate::json::{self, Json};

#[derive(Debug, Clone)]
struct WorkspaceFacts {
    has_design_md: bool,
    has_package_json: bool,
    has_cargo_toml: bool,
    has_journal: bool,
    source_files: Vec<String>,
}

fn scan_workspace(dir: &Path) -> WorkspaceFacts {
    let mut facts = WorkspaceFacts {
        has_design_md: dir.join("DESIGN.md").exists(),
        has_package_json: dir.join("package.json").exists(),
        has_cargo_toml: dir.join("Cargo.toml").exists(),
        has_journal: dir.join(".primer/journal.json").exists(),
        source_files: Vec::new(),
    };
    if let Ok(entries) = fs::read_dir(dir) {
        for entry in entries.filter_map(Result::ok) {
            let name = entry.file_name().to_string_lossy().to_string();
            let lower = name.to_ascii_lowercase();
            if lower.ends_with(".pdf")
                || (lower.ends_with(".md")
                    && !matches!(
                        lower.as_str(),
                        "readme.md" | "readme.vi.md" | "design.md" | "plan.md" | "agents.md"
                    ))
            {
                facts.source_files.push(name);
            }
        }
    }
    facts.source_files.sort();
    facts
}

fn has_any(hay: &str, terms: &[&str]) -> bool {
    terms.iter().any(|t| hay.contains(t))
}

fn detect_intent(lower: &str) -> &'static str {
    if has_any(
        lower,
        &[
            "compile book",
            "xuất sách",
            "in sách",
            "book.en.md",
            "book.vi.md",
            "pdf book",
        ],
    ) {
        "book_compile"
    } else if has_any(
        lower,
        &[
            "lighthouse",
            "verify only",
            "chỉ kiểm tra",
            "audit",
            "check-design",
            "lint-ste",
        ],
    ) {
        "verify_only"
    } else if has_any(
        lower,
        &[
            "ollama",
            "local ai",
            "ai tutor",
            "gia sư ai",
            "webllm",
            "byok",
            "rag",
        ],
    ) && !has_any(
        lower,
        &[
            "tạo mới",
            "tạo web",
            "tạo ứng dụng",
            "xây dựng ứng dụng",
            "xây dựng web",
            "ứng dụng mới",
            "tạo desktop",
            "tạo mobile",
            "tạo app",
            "build from scratch",
            "from scratch",
            "từ đầu",
            "new app",
            "new web",
            "làm web",
            "làm app",
            "dạy ",
            "make a ",
            "build a ",
            "build an ",
            "create a ",
            "create an ",
            "to learn",
        ],
    ) {
        "add_local_ai"
    } else if has_any(
        lower,
        &[
            "tauri",
            "capacitor",
            "smart tv",
            "android tv",
            "webos",
            "tizen",
            "tvos",
            "apple tv",
            "desktop app",
            "mobile app",
        ],
    ) && !has_any(
        lower,
        &[
            "tạo mới",
            "tạo web",
            "tạo ứng dụng",
            "xây dựng ứng dụng",
            "xây dựng web",
            "ứng dụng mới",
            "tạo desktop",
            "tạo mobile",
            "tạo app",
            "từ đầu",
            "from scratch",
            "new app",
            "new web",
            "làm web",
            "làm app",
            "dạy ",
            "make a ",
            "build a ",
            "build an ",
            "create a ",
            "create an ",
            "to learn",
        ],
    ) {
        "port_platform"
    } else if has_any(
        lower,
        &[
            "fix bug",
            "sửa lỗi",
            "broken",
            "overlap",
            "lỗi ",
            "crash",
            "contrast",
        ],
    ) && !has_any(lower, &["from scratch", "từ đầu", "new ", "làm web"])
    {
        "fix_bug"
    } else if has_any(
        lower,
        &[
            "design.md",
            "đổi màu",
            "theme",
            "typography",
            "dark mode",
            "bảng màu",
            "restyle",
        ],
    ) && !has_any(
        lower,
        &[
            "from scratch",
            "từ đầu",
            "new ",
            "làm web",
            "add ",
            "thêm ",
            "toggle",
        ],
    ) {
        "upgrade_design"
    } else if has_any(
        lower,
        &[
            "thêm ", "add ", "undo", "hint", "gợi ý", "quiz", "sound", "webaudio", "3d", "diagram",
        ],
    ) && !has_any(
        lower,
        &[
            "from scratch",
            "từ đầu",
            "làm web",
            "tạo web",
            "làm app",
            "build a ",
            "create a ",
            "build me ",
        ],
    ) {
        "add_feature"
    } else {
        "new_project"
    }
}

pub fn build_plan(
    prompt: &str,
    dir: &Path,
    model_tier: &str,
    mode: &str,
    answers: Option<&Json>,
    quick: bool,
) -> Json {
    let facts = scan_workspace(dir);
    let lower = prompt.to_ascii_lowercase();
    let lower_utf8 = prompt.to_lowercase();
    let intent = detect_intent(&lower_utf8);
    let spec_analysis = crate::cmd::spec::analyze_change(dir, prompt, intent, None);
    let repo_mode = spec_analysis
        .get("repo_mode")
        .and_then(Json::as_str)
        .unwrap_or("greenfield")
        .to_string();
    let track = spec_analysis
        .get("track")
        .and_then(Json::as_str)
        .unwrap_or("full-depth")
        .to_string();
    let risk_tier = spec_analysis
        .get("risk_tier")
        .and_then(Json::as_str)
        .unwrap_or("P2")
        .to_string();
    let skip_specs = spec_analysis
        .get("skip_specs")
        .and_then(Json::as_bool)
        .unwrap_or(false);
    let has_custom_rules = spec_analysis
        .get("has_custom_rules")
        .and_then(Json::as_bool)
        .unwrap_or(false);
    let change_slug = spec_analysis
        .get("change_slug")
        .and_then(Json::as_str)
        .unwrap_or("primer-change")
        .to_string();

    let ans_str = |k: &str| -> Option<String> {
        answers
            .and_then(|a| a.get(k))
            .and_then(Json::as_str)
            .map(str::to_string)
    };

    let has_topic = prompt.trim().chars().count() >= 12 || ans_str("topic").is_some();

    let is_vietnamese_prompt = has_any(
        &lower_utf8,
        &[
            "xây dựng",
            "học ",
            "dạy ",
            "làm ",
            "tạo ",
            "ứng dụng",
            "trang web",
            "sổ tay",
            "của ",
            "cho ",
            "với ",
            "bằng ",
            "chuẩn ",
        ],
    );

    let detected_lang = ans_str("audience_lang").or_else(|| {
        if has_any(
            &lower_utf8,
            &["song ngữ", "bilingual", "en/vi", "vi/en", "anh việt"],
        ) {
            Some("bilingual".to_string())
        } else if has_any(
            &lower_utf8,
            &["english only", "chỉ tiếng anh", "in english"],
        ) {
            Some("en".to_string())
        } else if has_any(&lower_utf8, &["tiếng anh", "english", "ielts"]) && is_vietnamese_prompt
        {
            Some("bilingual".to_string())
        } else if has_any(
            &lower_utf8,
            &[
                "tiếng việt",
                "chỉ tiếng việt",
                "vietnamese",
                "cho người việt",
                "học sinh việt",
            ],
        ) {
            Some("vi".to_string())
        } else {
            None
        }
    });

    let mentions_tvos = has_any(&lower, &["tvos", "apple tv"])
        || ans_str("platform").is_some_and(|p| p.to_ascii_lowercase().contains("tvos"));

    let detected_platform = ans_str("platform").or_else(|| {
        if mode == "chat-lite"
            || has_any(
                &lower,
                &[
                    "single file",
                    "1 file html",
                    "chat-lite",
                    "chatgpt",
                    "claude project",
                    "gemini gem",
                ],
            )
        {
            Some("chat-lite".to_string())
        } else if mentions_tvos {
            Some("tvos-flutter".to_string())
        } else if has_any(
            &lower,
            &[
                "smart tv",
                "android tv",
                "webos",
                "tizen",
                "tv app",
                "10-foot",
            ],
        ) {
            Some("tv-10ft".to_string())
        } else if has_any(
            &lower,
            &["tauri", "desktop app", "desktop", "mac app", "windows app"],
        ) && !has_any(
            &lower_utf8,
            &[
                "không cần cài desktop",
                "không cần desktop",
                "bỏ desktop",
                "no desktop",
                "without desktop",
            ],
        ) {
            Some("desktop-tauri".to_string())
        } else if has_any(
            &lower,
            &["mobile app", "capacitor", "ios", "android", "điện thoại"],
        ) {
            Some("mobile-pwa-first".to_string())
        } else if has_any(&lower, &["web", "pwa", "website", "trang web"])
            && has_any(&lower, &["app", "offline", "pwa"])
        {
            Some("web-pwa".to_string())
        } else {
            None
        }
    });

    let detected_ai = ans_str("local_ai").or_else(|| {
        if has_any(
            &lower,
            &["không cần ai", "no ai", "offline only", "không ai"],
        ) {
            Some("none".to_string())
        } else if has_any(
            &lower,
            &[
                "ollama",
                "local ai",
                "gia sư ai",
                "ai tutor",
                "byok",
                "webllm",
                "chatbot",
                "trợ lý ai",
                "gemma4",
                "31b-cloud",
            ],
        ) {
            Some("ollama-local-plus-offline".to_string())
        } else {
            None
        }
    });

    let detected_effort = ans_str("effort").or_else(|| {
        if has_any(
            &lower,
            &[
                "overdrive",
                "đầy đủ",
                "từ novice tới master",
                "toàn tập",
                "masterclass",
                "complete book",
            ],
        ) {
            Some("overdrive".to_string())
        } else if has_any(&lower, &["quick", "nhanh", "mvp", "demo nhỏ", "1 trang"]) {
            Some("quick".to_string())
        } else if has_any(&lower, &["arcade", "vừa phải"]) {
            Some("arcade".to_string())
        } else {
            None
        }
    });

    let has_source = ans_str("source_material").is_some()
        || !facts.source_files.is_empty()
        || has_any(
            &lower,
            &[
                "pdf",
                "sách",
                "book",
                "tài liệu",
                "giáo trình",
                "không có tài liệu",
                "tự soạn",
            ],
        );

    // Context gaps ONLY trigger /grill-me for new_project when !quick
    let mut questions: Vec<Json> = Vec::new();
    if intent == "new_project" && !quick {
        if !has_topic {
            questions.push(Json::obj(vec![
                ("axis", Json::s("topic")),
                (
                    "question_vi",
                    Json::s("Bạn muốn dạy chủ đề gì và cho ai học?"),
                ),
                (
                    "question_en",
                    Json::s("What topic do you want to teach, and who is the learner?"),
                ),
                (
                    "why",
                    Json::s("Quyết định cấu trúc bài học, ẩn dụ đời thường và độ khó."),
                ),
                (
                    "options",
                    Json::Array(vec![
                        Json::obj(vec![
                            ("label_vi", Json::s("Người mới bắt đầu (Khuyên dùng)")),
                            ("label_en", Json::s("Beginners (Recommended)")),
                            ("value", Json::s("beginners")),
                            ("recommended", Json::Bool(true)),
                        ]),
                        Json::obj(vec![
                            ("label_vi", Json::s("Trẻ em / Học sinh")),
                            ("label_en", Json::s("Kids / Students")),
                            ("value", Json::s("kids")),
                            ("recommended", Json::Bool(false)),
                        ]),
                        Json::obj(vec![
                            ("label_vi", Json::s("Kỹ sư / Người đi làm")),
                            ("label_en", Json::s("Professionals / Engineers")),
                            ("value", Json::s("pros")),
                            ("recommended", Json::Bool(false)),
                        ]),
                    ]),
                ),
            ]));
        }
        if detected_lang.is_none() {
            questions.push(Json::obj(vec![
                ("axis", Json::s("audience_lang")),
                (
                    "question_vi",
                    Json::s("Ngôn ngữ hiển thị của trang học nên là gì?"),
                ),
                (
                    "question_en",
                    Json::s("Which language mode should the learning app use?"),
                ),
                (
                    "why",
                    Json::s("Quyết định schema nội dung i18n và bộ kiểm tra câu ngắn STE100."),
                ),
                (
                    "options",
                    Json::Array(vec![
                        Json::obj(vec![
                            ("label_vi", Json::s("Song ngữ Anh–Việt (Khuyên dùng)")),
                            ("label_en", Json::s("Bilingual EN/VI (Recommended)")),
                            ("value", Json::s("bilingual")),
                            ("recommended", Json::Bool(true)),
                        ]),
                        Json::obj(vec![
                            ("label_vi", Json::s("Chỉ Tiếng Việt")),
                            ("label_en", Json::s("Vietnamese only")),
                            ("value", Json::s("vi")),
                            ("recommended", Json::Bool(false)),
                        ]),
                        Json::obj(vec![
                            ("label_vi", Json::s("Chỉ Tiếng Anh")),
                            ("label_en", Json::s("English only")),
                            ("value", Json::s("en")),
                            ("recommended", Json::Bool(false)),
                        ]),
                    ]),
                ),
            ]));
        }
        if detected_platform.is_none() {
            questions.push(Json::obj(vec![
                ("axis", Json::s("platform")),
                (
                    "question_vi",
                    Json::s("Người học sẽ mở sản phẩm ở thiết bị nào trước?"),
                ),
                (
                    "question_en",
                    Json::s("Which device should learners use first?"),
                ),
                (
                    "why",
                    Json::s("Quyết định kiến trúc $0, cảm ứng mobile hay điều khiển remote TV."),
                ),
                (
                    "options",
                    Json::Array(vec![
                        Json::obj(vec![
                            (
                                "label_vi",
                                Json::s(
                                    "Web / PWA dùng cả máy tính & điện thoại — $0 (Khuyên dùng)",
                                ),
                            ),
                            (
                                "label_en",
                                Json::s("Web / PWA for desktop & mobile — $0 (Recommended)"),
                            ),
                            ("value", Json::s("web-pwa")),
                            ("recommended", Json::Bool(true)),
                        ]),
                        Json::obj(vec![
                            (
                                "label_vi",
                                Json::s("1 file HTML chạy ngay không cần cài gì (Chat-Lite)"),
                            ),
                            ("label_en", Json::s("Single-file HTML (Chat-Lite)")),
                            ("value", Json::s("chat-lite")),
                            ("recommended", Json::Bool(false)),
                        ]),
                        Json::obj(vec![
                            ("label_vi", Json::s("App Desktop nhẹ (Tauri v2 Rust)")),
                            ("label_en", Json::s("Lightweight Desktop App (Tauri v2)")),
                            ("value", Json::s("desktop-tauri")),
                            ("recommended", Json::Bool(false)),
                        ]),
                        Json::obj(vec![
                            (
                                "label_vi",
                                Json::s(
                                    "Smart TV (Android TV / webOS / Tizen — hoặc Flutter nếu tvOS)",
                                ),
                            ),
                            (
                                "label_en",
                                Json::s("Smart TV (Android TV / webOS / Tizen; Flutter for tvOS)"),
                            ),
                            ("value", Json::s("tv-10ft")),
                            ("recommended", Json::Bool(false)),
                        ]),
                    ]),
                ),
            ]));
        }
        if detected_ai.is_none() {
            questions.push(Json::obj(vec![
                ("axis", Json::s("local_ai")),
                (
                    "question_vi",
                    Json::s("Bạn có muốn nhúng gia sư AI chạy cục bộ ($0 tiền API) không?"),
                ),
                (
                    "question_en",
                    Json::s("Do you want an embedded local-first AI tutor ($0 creator API cost)?"),
                ),
                (
                    "why",
                    Json::s(
                        "Thêm khung chat Ollama + lộ trình cá nhân hóa mà vẫn chạy offline 100%.",
                    ),
                ),
                (
                    "options",
                    Json::Array(vec![
                        Json::obj(vec![
                            (
                                "label_vi",
                                Json::s("Có: Ollama Local + dự phòng Offline 100% (Khuyên dùng)"),
                            ),
                            (
                                "label_en",
                                Json::s("Yes: Local Ollama + 100% Offline fallback (Recommended)"),
                            ),
                            ("value", Json::s("ollama-local-plus-offline")),
                            ("recommended", Json::Bool(true)),
                        ]),
                        Json::obj(vec![
                            (
                                "label_vi",
                                Json::s("Không cần AI — chỉ bài học & trò chơi tương tác"),
                            ),
                            (
                                "label_en",
                                Json::s("No AI — interactive lessons & play only"),
                            ),
                            ("value", Json::s("none")),
                            ("recommended", Json::Bool(false)),
                        ]),
                    ]),
                ),
            ]));
        }
        if detected_effort.is_none() && questions.len() < 4 {
            questions.push(Json::obj(vec![
                ("axis", Json::s("effort")),
                ("question_vi", Json::s("Bạn muốn bắt đầu ở quy mô nào?")),
                ("question_en", Json::s("What initial scope do you want?")),
                (
                    "why",
                    Json::s("Giữ ngân sách thời gian/token hợp lý và tránh làm quá tay lúc đầu."),
                ),
                (
                    "options",
                    Json::Array(vec![
                        Json::obj(vec![
                            (
                                "label_vi",
                                Json::s("Arcade — 5–6 bài học có trò chơi (Khuyên dùng)"),
                            ),
                            (
                                "label_en",
                                Json::s("Arcade — 5–6 playful lessons (Recommended)"),
                            ),
                            ("value", Json::s("arcade")),
                            ("recommended", Json::Bool(true)),
                        ]),
                        Json::obj(vec![
                            ("label_vi", Json::s("Quick — bản mẫu nhỏ 1–3 bài")),
                            ("label_en", Json::s("Quick — tiny 1–3 lesson slice")),
                            ("value", Json::s("quick")),
                            ("recommended", Json::Bool(false)),
                        ]),
                        Json::obj(vec![
                            (
                                "label_vi",
                                Json::s("Overdrive — sách + lab toàn tập từ cơ bản đến làm chủ"),
                            ),
                            (
                                "label_en",
                                Json::s("Overdrive — full novice-to-master book + lab"),
                            ),
                            ("value", Json::s("overdrive")),
                            ("recommended", Json::Bool(false)),
                        ]),
                    ]),
                ),
            ]));
        }
    }
    questions.truncate(4);

    let needs_grill_me = !questions.is_empty();
    let final_lang = detected_lang.unwrap_or_else(|| "bilingual".to_string());
    let final_platform = detected_platform.unwrap_or_else(|| "web-pwa".to_string());
    let final_ai = detected_ai.unwrap_or_else(|| "none".to_string());
    let final_effort = detected_effort.unwrap_or_else(|| "arcade".to_string());

    let wants_3d = has_any(
        &lower,
        &[
            "3d",
            "cutaway",
            "exploded",
            "three.js",
            "lắp ráp",
            "máy móc",
            "đồng hồ",
        ],
    );
    let wants_rust_wasm = has_any(
        &lower_utf8,
        &[
            "rust wasm",
            "rust-wasm",
            "wasm-bindgen",
            "wasm-pack",
            "wasm core",
            "rust core",
            "compiler",
            "trình biên dịch",
            "dsp",
            "audio engine",
            "physics engine",
            "circuit simulator",
            "typechecker",
            "chess engine",
        ],
    );
    let wants_effect_ts = has_any(
        &lower_utf8,
        &[
            "effect-ts",
            "effect ts",
            "effect.ts",
            "effect/schema",
            "managedruntime",
        ],
    );
    let stack_tier = if wants_rust_wasm && wants_effect_ts {
        "tier-xl-rust-wasm-effect-ts"
    } else if wants_rust_wasm {
        "tier-l-rust-wasm"
    } else if wants_effect_ts {
        "tier-l-effect-ts"
    } else if mode == "chat-lite" {
        "tier-s-chat-lite"
    } else {
        "tier-m-standard"
    };
    let max_skills_per_step = if model_tier == "flash" { 1 } else { 2 };

    let mut steps: Vec<Json> = Vec::new();
    let mut push_step =
        |id: &str, title: &str, skills: Vec<&str>, gate: &str, skip_if: &str, budget: u64| {
            let trimmed: Vec<&str> = skills.into_iter().take(max_skills_per_step).collect();
            steps.push(Json::obj(vec![
                ("id", Json::s(id)),
                ("title", Json::s(title)),
                (
                    "skills",
                    Json::Array(trimmed.into_iter().map(Json::s).collect()),
                ),
                ("rust_gate", Json::s(gate)),
                ("skip_if", Json::s(skip_if)),
                ("token_budget", Json::num(budget as f64)),
            ]));
        };

    match intent {
        "fix_bug" => {
            let sk = if has_any(&lower, &["svg", "diagram", "overlap"]) {
                "primer-diagrams"
            } else if has_any(&lower, &["contrast", "color", "màu"]) {
                "primer-design-md"
            } else if has_any(&lower, &["copy", "ste", "slop"]) {
                "primer-copy-ste"
            } else {
                "primer-verify"
            };
            push_step(
                "diagnose_fix",
                "Fix targeted issue",
                vec![sk],
                "primer verify-svg dist/index.html",
                "none",
                1600,
            );
            push_step(
                "verify",
                "Run Rust gates & log keep",
                vec!["primer-verify"],
                "primer loop keep .",
                "none",
                1400,
            );
        }
        "upgrade_design" => {
            push_step(
                "design",
                "Update compact 9-section DESIGN.md",
                vec!["primer-design-md"],
                "primer check-design DESIGN.md",
                "none",
                1600,
            );
            push_step(
                "taste",
                "Apply tokens & contrast polish",
                vec!["primer-taste"],
                "primer verify-svg dist/index.html",
                "none",
                1500,
            );
        }
        "add_local_ai" => {
            push_step(
                "local_ai",
                "Wire Ollama local + BYOK proxy + offline fallback",
                vec!["primer-local-ai"],
                "primer eval --skills-dir skills",
                "none",
                2200,
            );
            push_step(
                "zero_cost",
                "Confirm $0 hosting + SQLite WASM persistence",
                vec!["primer-zero-cost"],
                "primer loop keep .",
                "none",
                1500,
            );
        }
        "port_platform" => {
            push_step(
                "platform",
                "Wrap Pure Core + ActionIntent in target shell",
                vec!["primer-platforms"],
                "primer loop keep .",
                "none",
                2000,
            );
            push_step(
                "taste",
                "Apply touch (>=48px) or TV 10-ft (>=24px, 5% overscan) tokens",
                vec!["primer-taste"],
                "primer verify-svg dist/index.html",
                "none",
                1500,
            );
        }
        "verify_only" => {
            push_step(
                "verify",
                "Run full Rust gates + median Lighthouse audit",
                vec!["primer-verify"],
                "primer audit http://127.0.0.1:4173 3",
                "none",
                1400,
            );
        }
        "book_compile" => {
            push_step(
                "ste",
                "Lint bilingual content with STE100",
                vec!["primer-copy-ste"],
                "primer lint-ste src/content/lessons.json",
                "none",
                1500,
            );
            push_step(
                "book",
                "Compile static-first EN/VI Markdown + print HTML",
                vec!["primer-copy-ste"],
                "primer book --input src/content/lessons.json --out-dir dist/book",
                "none",
                1400,
            );
        }
        "add_feature" => {
            if !skip_specs {
                push_step(
                    "spec_analyze",
                    "Auto-scaffold OpenSpec delta & tasks (brownfield-safe)",
                    vec!["primer-spec"],
                    &format!("primer spec validate . --change {change_slug} --strict"),
                    "skip_specs == true",
                    1500,
                );
            }
            if wants_3d {
                push_step(
                    "sim3d",
                    "Add lazy-loaded procedural 3D cutaway",
                    vec!["primer-sim-3d"],
                    "primer verify-svg dist/index.html",
                    "2D-only project",
                    1900,
                );
            } else if has_any(&lower, &["diagram", "svg"]) {
                push_step(
                    "diagram",
                    "Add editorial accessible SVG diagram",
                    vec!["primer-diagrams"],
                    "primer verify-svg dist/index.html",
                    "none",
                    1600,
                );
            } else {
                push_step(
                    "play",
                    "Add Undo / Hints / Juice / WebAudio / ActionIntent",
                    vec!["primer-play"],
                    "primer lint-ste src/content/lessons.json",
                    "none",
                    1700,
                );
            }
            push_step(
                "verify",
                "Verify TEA gate, archive delta specs & log keep",
                vec!["primer-verify"],
                &format!(
                    "primer spec verify . --change {change_slug} --record-deferred && primer spec archive . --change {change_slug}"
                ),
                "none",
                1400,
            );
        }
        _ => {
            // new_project full pipeline (strictly 1 skill/step in flash, 1-2 in frontier)
            if !skip_specs {
                push_step(
                    "spec_analyze",
                    "Auto-scaffold OpenSpec proposal, delta specs, design & tasks",
                    vec!["primer-spec"],
                    &format!("primer spec validate . --change {change_slug} --strict"),
                    "fast-lane skip_specs",
                    1600,
                );
            }
            let architect_title = if wants_rust_wasm || wants_effect_ts {
                "Define lineage, Pure Core + ActionIntent, ADR-001 (read references/rust-wasm-and-effect-ts-stack.md)"
            } else {
                "Define lineage, Pure Core + ActionIntent, ADR-001"
            };
            push_step(
                "architect",
                architect_title,
                vec!["primer-architect"],
                "primer loop init . --topic ... --effort ... --brief ...",
                "ADR already exists",
                1800,
            );
            push_step(
                "zero_cost",
                "Lock $0/mo survival stack (static host, SQLite WASM, WASM chunks)",
                vec!["primer-zero-cost"],
                "primer loop brief .",
                "chat-lite single file",
                1600,
            );
            if final_platform != "web-pwa" && final_platform != "chat-lite" {
                push_step(
                    "platform",
                    "Configure target platform shell (Tauri / Mobile / TV / Flutter for tvOS)",
                    vec!["primer-platforms"],
                    "primer loop brief .",
                    "web-pwa only",
                    1800,
                );
            }
            if model_tier == "flash" {
                push_step(
                    "design_md",
                    "Write compact 9-section DESIGN.md (<=2400 chars)",
                    vec!["primer-design-md"],
                    "primer check-design DESIGN.md",
                    "DESIGN.md verified",
                    1500,
                );
                push_step(
                    "taste",
                    "Apply typography, surfaces, and focus/touch tokens",
                    vec!["primer-taste"],
                    "primer verify-svg src/styles/tokens.css",
                    "none",
                    1500,
                );
            } else {
                push_step(
                    "design_system",
                    "Write DESIGN.md + apply visual craft tokens",
                    vec!["primer-design-md", "primer-taste"],
                    "primer check-design DESIGN.md",
                    "DESIGN.md verified",
                    2400,
                );
            }
            push_step(
                "diagrams",
                "Build instant 2D accessible SVG Lesson 1",
                vec!["primer-diagrams"],
                "primer verify-svg dist/index.html",
                "none",
                1700,
            );
            if wants_3d {
                push_step(
                    "sim3d",
                    "Add lazy import('three') cutaway with 2D TV fallback",
                    vec!["primer-sim-3d"],
                    "primer verify-svg dist/index.html",
                    "no 3D needed",
                    1900,
                );
            }
            push_step(
                "play",
                "Build 4-step teaching curve, Undo, 3-tier Hints, Juice, WebAudio",
                vec!["primer-play"],
                "primer loop brief .",
                "none",
                1800,
            );
            if final_ai != "none" {
                push_step(
                    "local_ai",
                    "Embed local-first Ollama tutor + <untrusted> firewall + offline fallback",
                    vec!["primer-local-ai"],
                    "primer eval --skills-dir skills",
                    "local_ai == none",
                    2200,
                );
            }
            push_step(
                "copy_ste",
                "Write STE100 EN/VI copy & compile print book if needed",
                vec!["primer-copy-ste"],
                "primer lint-ste src/content/lessons.json",
                "none",
                1700,
            );
            push_step(
                "verify",
                "Run Rust gates, TEA verify, archive specs, Lighthouse & $0 ship",
                vec!["primer-verify"],
                &format!(
                    "primer spec verify . --change {change_slug} --record-deferred && primer spec archive . --change {change_slug}"
                ),
                "chat-lite offline file",
                1600,
            );
        }
    }

    let mut warnings: Vec<String> = Vec::new();
    if mentions_tvos {
        warnings.push(
            "Apple TV (tvOS) does NOT support WKWebView. Tauri v2 and Capacitor cannot wrap web views on tvOS — branch to Flutter while reusing Pure Core JSON content."
                .to_string(),
        );
    }
    if wants_effect_ts && model_tier == "flash" {
        warnings.push(
            "Effect-TS (Effect<A, E, R>, Layer, Schema) has high type-error retry risk on --model-tier flash. Prefer plain TypeScript + AbortController on Flash, or switch to --model-tier frontier and pin effect v3 stable."
                .to_string(),
        );
    }
    if (wants_rust_wasm || wants_effect_ts) && mode == "chat-lite" {
        warnings.push(
            "Chat-Lite single-file HTML cannot bundle Rust WASM or Effect-TS toolchains. Fall back to zero-build inline JS/SVG or switch --mode agent."
                .to_string(),
        );
    }

    let self_critique = vec![
        "Zero paid backend required at launch ($0/mo static host + SQLite WASM + local AI / offline fallback)?",
        "Target platform is technically honest (no WKWebView on Apple TV tvOS)?",
        "Lesson 1 launches straight into an interactive stage or SVG (no marketing hero wall)?",
        "Each step stays inside token budget (max 1 skill/step in flash-strict, <=2 in frontier)?",
    ];

    let mut out = Json::obj(vec![
        ("ok", Json::Bool(true)),
        ("intent", Json::s(intent)),
        ("repo_mode", Json::s(&repo_mode)),
        ("track", Json::s(&track)),
        ("risk_tier", Json::s(&risk_tier)),
        ("skip_specs", Json::Bool(skip_specs)),
        ("has_custom_rules", Json::Bool(has_custom_rules)),
        ("change_slug", Json::s(&change_slug)),
        ("model_tier", Json::s(model_tier)),
        ("mode", Json::s(mode)),
        ("quick", Json::Bool(quick)),
        ("needs_grill_me", Json::Bool(needs_grill_me)),
        (
            "resolved",
            Json::obj(vec![
                ("topic_present", Json::Bool(has_topic)),
                ("audience_lang", Json::s(&final_lang)),
                ("platform", Json::s(&final_platform)),
                ("local_ai", Json::s(&final_ai)),
                ("effort", Json::s(&final_effort)),
                ("has_source_material", Json::Bool(has_source)),
                ("stack_tier", Json::s(stack_tier)),
                ("rust_wasm", Json::Bool(wants_rust_wasm)),
                ("effect_ts", Json::Bool(wants_effect_ts)),
            ]),
        ),
        (
            "workspace",
            Json::obj(vec![
                ("has_design_md", Json::Bool(facts.has_design_md)),
                ("has_package_json", Json::Bool(facts.has_package_json)),
                ("has_cargo_toml", Json::Bool(facts.has_cargo_toml)),
                ("has_journal", Json::Bool(facts.has_journal)),
                (
                    "source_files",
                    Json::Array(facts.source_files.into_iter().map(Json::s).collect()),
                ),
            ]),
        ),
        ("questions", Json::Array(questions)),
        ("steps", Json::Array(steps)),
        (
            "self_critique_checklist",
            Json::Array(self_critique.into_iter().map(Json::s).collect()),
        ),
        (
            "warnings",
            Json::Array(warnings.into_iter().map(Json::s).collect()),
        ),
    ]);
    out.set("prompt", Json::s(prompt));
    out
}

fn render_plan_md(plan: &Json) -> String {
    let mut md = String::new();
    let intent = plan
        .get("intent")
        .and_then(Json::as_str)
        .unwrap_or("new_project");
    let tier = plan
        .get("model_tier")
        .and_then(Json::as_str)
        .unwrap_or("flash");
    let mode = plan.get("mode").and_then(Json::as_str).unwrap_or("agent");
    let prompt = plan.get("prompt").and_then(Json::as_str).unwrap_or("");
    let res = plan.get("resolved");
    md.push_str("# PLAN.md — primer-craft SOTA Injected Workflow (BMAD v7 × OpenSpec)\n\n");
    md.push_str(&format!("- **Prompt:** {prompt}\n"));
    md.push_str(&format!(
        "- **Intent:** `{intent}` | **Model Tier:** `{tier}` | **Mode:** `{mode}`\n"
    ));
    if let Some(r) = res {
        md.push_str(&format!(
            "- **Config:** lang=`{}`, platform=`{}`, local_ai=`{}`, effort=`{}`, stack=`{}`\n\n",
            r.get("audience_lang")
                .and_then(Json::as_str)
                .unwrap_or("bilingual"),
            r.get("platform")
                .and_then(Json::as_str)
                .unwrap_or("web-pwa"),
            r.get("local_ai").and_then(Json::as_str).unwrap_or("none"),
            r.get("effort").and_then(Json::as_str).unwrap_or("arcade"),
            r.get("stack_tier")
                .and_then(Json::as_str)
                .unwrap_or("tier-m-standard"),
        ));
    }
    if let Some(ws) = plan.get("warnings").and_then(Json::as_array)
        && !ws.is_empty()
    {
        md.push_str("## Warnings\n");
        for w in ws {
            md.push_str(&format!("- {}\n", w.as_str().unwrap_or("")));
        }
        md.push('\n');
    }
    md.push_str("## Self-Critique Gate\n");
    if let Some(checks) = plan.get("self_critique_checklist").and_then(Json::as_array) {
        for c in checks {
            md.push_str(&format!("- [ ] {}\n", c.as_str().unwrap_or("")));
        }
    }
    md.push_str("\n## Execution Steps (Bounded RALPH Retry: max 3/gate)\n\n");
    if let Some(steps) = plan.get("steps").and_then(Json::as_array) {
        for (i, st) in steps.iter().enumerate() {
            let skills: Vec<&str> = st
                .get("skills")
                .and_then(Json::as_array)
                .map(|a| a.iter().filter_map(Json::as_str).collect())
                .unwrap_or_default();
            md.push_str(&format!(
                "{}. **[{}]** {} — Load: `{}` | Gate: `{}` | Budget: `~{}t` | Skip if: {}\n",
                i + 1,
                st.get("id").and_then(Json::as_str).unwrap_or(""),
                st.get("title").and_then(Json::as_str).unwrap_or(""),
                skills.join("`, `"),
                st.get("rust_gate").and_then(Json::as_str).unwrap_or(""),
                st.get("token_budget")
                    .and_then(Json::as_u64)
                    .unwrap_or(1500),
                st.get("skip_if").and_then(Json::as_str).unwrap_or("none"),
            ));
        }
    }
    md
}

pub fn run(args: &[String]) -> i32 {
    if args.is_empty() || args[0] == "-h" || args[0] == "--help" {
        eprintln!(
            "Usage: primer plan --prompt \"<text>\" [--dir .] [--model-tier flash|frontier] [--mode agent|chat-lite] [--answers '<json>'] [--quick] [--write]"
        );
        return if args.is_empty() { 2 } else { 0 };
    }
    let parsed = match cli::parse(args, &["quick", "write", "help"]) {
        Ok(p) => p,
        Err(e) => {
            eprintln!("Error: {e}");
            return 2;
        }
    };
    let Some(prompt) = parsed
        .opt("prompt")
        .or_else(|| parsed.positionals.first().map(String::as_str))
    else {
        eprintln!("Missing --prompt");
        return 2;
    };
    let dir = Path::new(parsed.opt("dir").unwrap_or("."));
    let model_tier = parsed.opt("model-tier").unwrap_or("flash");
    if !matches!(model_tier, "flash" | "frontier") {
        eprintln!("Invalid --model-tier '{model_tier}'. Use flash|frontier.");
        return 2;
    }
    let mode = parsed.opt("mode").unwrap_or("agent");
    if !matches!(mode, "agent" | "chat-lite") {
        eprintln!("Invalid --mode '{mode}'. Use agent|chat-lite.");
        return 2;
    }
    let answers = match parsed.opt("answers") {
        Some(raw) => match json::parse(raw) {
            Ok(v) => Some(v),
            Err(e) => {
                eprintln!("Invalid --answers JSON: {e}");
                return 2;
            }
        },
        None => None,
    };
    let quick = parsed.has_flag("quick");
    let write = parsed.has_flag("write");

    let plan = build_plan(prompt, dir, model_tier, mode, answers.as_ref(), quick);
    let needs_grill = plan
        .get("needs_grill_me")
        .and_then(Json::as_bool)
        .unwrap_or(false);

    if write && (!needs_grill || quick) {
        let pdir = dir.join(".primer");
        if let Err(e) = fs::create_dir_all(&pdir) {
            eprintln!("Cannot create {}: {e}", pdir.display());
            return 1;
        }
        let wf_path = pdir.join("workflow.json");
        let md_path = dir.join("PLAN.md");
        if let Err(e) = fs::write(&wf_path, format!("{}\n", plan.to_pretty_string()))
            .and_then(|()| fs::write(&md_path, render_plan_md(&plan)))
        {
            eprintln!("Write failed: {e}");
            return 1;
        }
    }

    println!("{}", plan.to_pretty_string());
    0
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn vague_prompt_triggers_grill_me() {
        let dir = Path::new("/nonexistent_primer_dir");
        let p = build_plan(
            "dạy vật lý lượng tử cho học sinh cấp 3",
            dir,
            "flash",
            "agent",
            None,
            false,
        );
        assert_eq!(p.get("needs_grill_me").and_then(Json::as_bool), Some(true));
        let qs = p.get("questions").and_then(Json::as_array).expect("qs");
        assert!(!qs.is_empty() && qs.len() <= 4);
    }

    #[test]
    fn flash_strict_limits_one_skill_per_step() {
        let dir = Path::new("/nonexistent_primer_dir");
        let p = build_plan(
            "làm web song ngữ dạy phân số có ollama",
            dir,
            "flash",
            "agent",
            None,
            true,
        );
        assert_eq!(p.get("needs_grill_me").and_then(Json::as_bool), Some(false));
        for st in p.get("steps").and_then(Json::as_array).expect("steps") {
            let n = st
                .get("skills")
                .and_then(Json::as_array)
                .expect("skills")
                .len();
            assert!(n <= 1, "flash-strict exceeded 1 skill: {n}");
        }
    }

    #[test]
    fn effect_ts_on_flash_warns_and_ignores_generic_sound_effect() {
        let dir = Path::new("/nonexistent_primer_dir");
        let sound = build_plan(
            "thêm sound effect và quiz",
            dir,
            "flash",
            "agent",
            None,
            true,
        );
        assert_eq!(
            sound
                .get("resolved")
                .and_then(|r| r.get("effect_ts"))
                .and_then(Json::as_bool),
            Some(false)
        );
        assert!(
            sound
                .get("warnings")
                .and_then(Json::as_array)
                .is_some_and(|ws| {
                    ws.iter()
                        .all(|w| !w.as_str().is_some_and(|s| s.contains("Effect-TS")))
                })
        );

        let xl = build_plan(
            "build compiler lab with rust wasm and effect-ts",
            dir,
            "flash",
            "agent",
            None,
            true,
        );
        assert_eq!(
            xl.get("resolved")
                .and_then(|r| r.get("stack_tier"))
                .and_then(Json::as_str),
            Some("tier-xl-rust-wasm-effect-ts")
        );
        assert!(
            xl.get("warnings")
                .and_then(Json::as_array)
                .is_some_and(|ws| {
                    ws.iter()
                        .any(|w| w.as_str().is_some_and(|s| s.contains("Effect-TS")))
                })
        );
    }

    #[test]
    fn rust_wasm_on_frontier_sets_tier_l_without_flash_warning() {
        let dir = Path::new("/nonexistent_primer_dir");
        let p = build_plan(
            "build DSP audio engine with rust wasm",
            dir,
            "frontier",
            "agent",
            None,
            true,
        );
        let res = p.get("resolved").expect("resolved");
        assert_eq!(
            res.get("stack_tier").and_then(Json::as_str),
            Some("tier-l-rust-wasm")
        );
        assert_eq!(res.get("rust_wasm").and_then(Json::as_bool), Some(true));
        assert_eq!(res.get("effect_ts").and_then(Json::as_bool), Some(false));
        assert!(
            p.get("warnings")
                .and_then(Json::as_array)
                .is_some_and(|ws| {
                    ws.iter()
                        .all(|w| !w.as_str().is_some_and(|s| s.contains("Effect-TS")))
                })
        );
    }
}
