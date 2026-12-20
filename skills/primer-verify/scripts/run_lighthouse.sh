#!/usr/bin/env bash
# Run Google Lighthouse N times against a URL, select the median Performance run,
# and emit compact JSON (scores, Core Web Vitals, failingAudits, runWarnings).
# Works with or without `jq` (falls back to Node.js JSON parsing).
set -euo pipefail

CATEGORIES_DEFAULT="performance,accessibility,seo,best-practices,agentic-browsing"

if [ $# -lt 1 ]; then
  echo '{"success":false,"error":"Usage: run_lighthouse.sh <url> [runs] [categories]"}' >&2
  exit 2
fi

URL="$1"
RUNS="${2:-3}"
CATEGORIES="${3:-$CATEGORIES_DEFAULT}"

# Auto-detect Chrome on macOS / Linux if CHROME_PATH is unset
if [ -z "${CHROME_PATH:-}" ]; then
  for cand in \
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
    "/Applications/Chromium.app/Contents/MacOS/Chromium" \
    "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser" \
    "$(command -v chromium 2>/dev/null || true)" \
    "$(command -v google-chrome 2>/dev/null || true)"; do
    if [ -n "$cand" ] && [ -x "$cand" ]; then
      export CHROME_PATH="$cand"
      break
    fi
  done
fi

if [ -z "${CHROME_PATH:-}" ]; then
  echo '{"success":false,"error":"Chrome/Chromium binary not found. Set CHROME_PATH."}'
  exit 1
fi

if [ -n "${LIGHTHOUSE_VERSION:-}" ]; then
  LH_PKG="lighthouse@${LIGHTHOUSE_VERSION}"
else
  LH_PKG="lighthouse"
fi

TMPDIR_RUN="$(mktemp -d)"
cleanup() { rm -rf "$TMPDIR_RUN"; }
trap cleanup EXIT

echo "Running $LH_PKG ($RUNS runs) on $URL using $CHROME_PATH ..." >&2
FILES=()
for i in $(seq 1 "$RUNS"); do
  out="$TMPDIR_RUN/run-$i.json"
  echo "  run $i/$RUNS ..." >&2
  if npx --yes "$LH_PKG" "$URL" \
      --quiet \
      --chrome-flags="--headless=new --no-sandbox --disable-dev-shm-usage" \
      --only-categories="$CATEGORIES" \
      --output=json --output-path="$out" >/dev/null 2>>"$TMPDIR_RUN/lh.log"; then
    if [ -s "$out" ]; then
      FILES+=("$out")
    fi
  else
    echo "  run $i failed (check log)" >&2
  fi
done

if [ "${#FILES[@]}" -eq 0 ]; then
  echo '{"success":false,"error":"All Lighthouse runs failed."}'
  tail -n 10 "$TMPDIR_RUN/lh.log" >&2 || true
  exit 1
fi

node - "$URL" "${FILES[@]}" <<'JS'
const fs = require('fs');
const [url, ...files] = process.argv.slice(2);
const loaded = files.map((f) => {
  const r = JSON.parse(fs.readFileSync(f, 'utf8'));
  const perf = r.categories?.performance?.score ?? 0;
  return { file: f, perf, r };
});
loaded.sort((a, b) => a.perf - b.perf);
const med = loaded[Math.floor(loaded.length / 2)].r;

const scores = {};
for (const [k, v] of Object.entries(med.categories || {})) {
  scores[k] = v.score == null ? null : Math.round(v.score * 100);
}

const vitals = {
  LCP_ms: Math.round(med.audits?.['largest-contentful-paint']?.numericValue ?? 0),
  LCP: med.audits?.['largest-contentful-paint']?.displayValue ?? null,
  FCP: med.audits?.['first-contentful-paint']?.displayValue ?? null,
  CLS: med.audits?.['cumulative-layout-shift']?.displayValue ?? null,
  CLS_num: Number((med.audits?.['cumulative-layout-shift']?.numericValue ?? 0).toFixed(4)),
  TBT_ms: Math.round(med.audits?.['total-blocking-time']?.numericValue ?? 0),
  TBT: med.audits?.['total-blocking-time']?.displayValue ?? null,
  SI: med.audits?.['speed-index']?.displayValue ?? null,
};

const failingAudits = Object.entries(med.audits || {})
  .filter(([, a]) => a.score !== null && a.score < 0.9)
  .map(([id, a]) => ({
    id,
    score: Number(a.score.toFixed(2)),
    title: a.title,
    displayValue: a.displayValue ?? null,
  }))
  .sort((a, b) => a.score - b.score)
  .slice(0, 20);

console.log(JSON.stringify({
  success: true,
  url,
  runs: loaded.length,
  lighthouseVersion: med.lighthouseVersion,
  formFactor: med.configSettings?.formFactor || 'mobile',
  scores,
  vitals,
  failingAudits,
  runWarnings: med.runWarnings || [],
}, null, 2));
JS
