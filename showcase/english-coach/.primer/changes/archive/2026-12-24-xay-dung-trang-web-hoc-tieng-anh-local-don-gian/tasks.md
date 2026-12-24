# Tasks: xay-dung-trang-web-hoc-tieng-anh-local-don-gian

## 1. Core Implementation
- [x] 1.1 Build library from 21 PDFs (outline units, OCR merge, FTS5, answer pages) — verify: 1,387 units, 5,136 pages, "past simple negative" ranks Grammar 08 first
- [x] 1.2 Learner core: mastery ladder, SM-2, roadmap, daily plan, gap patching — verify: 16 unit tests pass
- [x] 1.3 AI tutor: provider client, prompts, untrusted wrapper, JSON validation, offline fallback — verify: benchmark on 9 models; offline returns cached set; chat returns 503 with hint
- [x] 1.4 Web UI: onboarding + placement, today, roadmap, library, unit, quiz, review, tutor, writing, progress, settings — verify: browser playtest 1440 px and 500 px, 0 console errors, 0 horizontal overflow
- [x] 1.5 Confirm $0/mo offline-first behavior and zero secret leakage — verify: loopback bind, Host/Origin 403 checks, API key masked

## 2. Verification & Closeout
- [x] 2.1 Run `primer` static gates (`check-design`) and Lighthouse — verify: check-design ok; Lighthouse a11y 100, best practices 100, SEO 100; LCP 366 ms, CLS 0
- [x] 2.2 Run `primer spec verify . --change xay-dung-trang-web-hoc-tieng-anh-local-don-gian` — verify: verdict is `PASS` or documented `WAIVED`
