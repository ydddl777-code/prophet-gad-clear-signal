#!/bin/bash
# Clear Signal - bring the server half on the VPS up to date with GitHub main.
# Safe to run more than once. Prints no keys or passwords.
main(){
APP=/opt/clearsignal-app
say(){ echo; echo "=== $* ==="; }

say "1. Latest code from GitHub"
git -C "$APP" fetch --depth 1 origin main && git -C "$APP" reset --hard origin/main
git -C "$APP" log -1 --format='commit %h  %s'

say "2. Install and build (a few minutes)"
cd "$APP" && npm install --no-audit --no-fund >/tmp/cs_npm.log 2>&1; echo "npm install exit: $?"
npm run build >/tmp/cs_build.log 2>&1; echo "build exit: $?"; tail -2 /tmp/cs_build.log

say "2b. Engine timeline (listening desk)"
/opt/clearsignal/venv/bin/python "$APP/engine/install_timeline.py"
systemctl restart clearsignal; sleep 4
echo "engine: $(systemctl is-active clearsignal)"

say "3. Restart"
systemctl restart clearsignal-app; sleep 6
echo "service: $(systemctl is-active clearsignal-app)"
curl -s -m 10 http://127.0.0.1:3001/api/health; echo

say "4. Voice test"
for c in gad huldah; do
  code=$(curl -s -m 60 -o /tmp/cs_voice -w "%{http_code} %{size_download} bytes" -X POST \
    -H "Content-Type: application/json" -d '{"text":"Clear Signal voice test."}' \
    http://127.0.0.1:3001/api/tts/$c)
  echo "$c: $code $(head -c 300 /tmp/cs_voice | grep -a -o '{"error.*' | head -c 200)"
done
rm -f /tmp/cs_voice

say "5. Analyzer test (a plain repeating tone should be flagged as repetitive)"
ffmpeg -loglevel error -y -f lavfi -i "sine=frequency=220:duration=60" -f lavfi -i "sine=frequency=330:duration=60" -filter_complex amix=inputs=2 /tmp/cs_test.wav
T0=$(date +%s); curl -s -m 240 -F "audio=@/tmp/cs_test.wav" http://127.0.0.1:3001/api/analyze | python3 -c "import json,sys; d=json.load(sys.stdin); t=d.get('timeline'); print('band:', d.get('band'), 'score:', d.get('signalScore'), 'timeline windows:', len(t['repetition']) if t else 'MISSING')"; echo "seconds: $(( $(date +%s) - T0 ))"
rm -f /tmp/cs_test.wav

say "FINISHED"
}
main </dev/null 2>&1
