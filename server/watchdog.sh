#!/bin/sh
# Restart Shushmor progress API if it is not responding.
URL="http://127.0.0.1:8787/api/health"
if ! curl -fsS -m 5 "$URL" >/dev/null 2>&1; then
    /bin/systemctl restart shushmor-progress
fi
