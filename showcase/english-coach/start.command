#!/bin/bash
# English Coach — nhấp đúp file này để mở app.
cd "$(dirname "$0")" || exit 1
PORT="${PORT:-8765}"
URL="http://127.0.0.1:$PORT"
export BOOKS_DIR="${BOOKS_DIR:-$HOME/Documents/study-english/Books}"

if [ -d "$BOOKS_DIR" ]; then
  echo "Thư mục sách gốc: $BOOKS_DIR"
else
  echo "⚠️  Không tìm thấy thư mục sách: $BOOKS_DIR"
  echo "    Có thể ghi đè bằng biến môi trường BOOKS_DIR=/duong/dan/Books"
fi

if curl -s -m 2 "$URL/api/health" >/dev/null 2>&1; then
  echo "English Coach đã chạy sẵn → mở $URL"
  open "$URL"
  exit 0
fi

if [ ! -f data/library.db ]; then
  echo "Lần đầu: đang dựng thư viện từ 21 PDF (OCR khoảng 15 phút)…"
  python3 tools/build_library.py --books-dir "$BOOKS_DIR" || { echo "Dựng thư viện thất bại."; exit 1; }
fi

if ! curl -s -m 2 http://127.0.0.1:11434/api/version >/dev/null 2>&1; then
  echo "⚠️  Ollama chưa chạy. Mở app Ollama hoặc chạy: ollama serve"
  echo "    (Sách, lộ trình, ôn tập, tóm tắt & bài luyện offline từ sách gốc vẫn dùng được 100%.)"
fi

( sleep 1.5; open "$URL" ) &
PORT="$PORT" exec python3 server.py