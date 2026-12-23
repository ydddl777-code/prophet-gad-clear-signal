#!/bin/bash
# Asks for the fal.ai key, hidden, and saves it for the Clear Signal servers.
# The key is never shown on screen or printed.
read -r -s -p "Paste the fal.ai key, then press Enter: " K; echo
K="$(printf '%s' "$K" | tr -d '[:space:]')"
if [ -z "$K" ]; then echo "Nothing pasted. No change."; exit 1; fi
F=/etc/clearsignal-app.env
sed -i '/^FAL_KEY=/d' "$F"
printf 'FAL_KEY=%s\n' "$K" >> "$F"
unset K
systemctl restart clearsignal-app-preview 2>/dev/null
sleep 5
echo -n "Saved. Preview server check: "
curl -s -m 10 http://127.0.0.1:3002/api/health; echo
