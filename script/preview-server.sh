#!/bin/bash
# Clear Signal - the PREVIEW server half on the VPS (port 3002).
# Runs a branch beside the live server (port 3001), which it never touches.
# Preview builds on Vercel reach it through /preview-api (see vercel.json).
# Usage (as root):  bash /opt/clearsignal-app-preview/script/preview-server.sh BRANCH
# Prints no keys or passwords.
main(){
BRANCH="${1:-clear-signal-phase2-parts-words-video}"
LIVE=/opt/clearsignal-app
P=/opt/clearsignal-app-preview
say(){ echo; echo "=== $* ==="; }

say "1. Code for branch $BRANCH"
if [ ! -d "$P/.git" ]; then
  git clone -q --no-checkout "$LIVE" "$P"
  git -C "$P" remote set-url origin "$(git -C "$LIVE" remote get-url origin)"
fi
git -C "$P" fetch -q --depth 1 origin "$BRANCH" && git -C "$P" reset -q --hard FETCH_HEAD
git -C "$P" log -1 --format='commit %h  %s'

say "2. Install and build (a few minutes)"
cd "$P" && npm install --no-audit --no-fund >/tmp/csp_npm.log 2>&1; echo "npm install exit: $?"
npm run build >/tmp/csp_build.log 2>&1; echo "build exit: $?"; tail -2 /tmp/csp_build.log

say "3. Service on port 3002"
echo "PORT=3002" > /etc/clearsignal-app-preview.env
cat > /etc/systemd/system/clearsignal-app-preview.service <<UNIT
[Unit]
Description=Clear Signal preview server (port 3002)
After=network.target

[Service]
WorkingDirectory=$P
EnvironmentFile=/etc/clearsignal-app.env
EnvironmentFile=/etc/clearsignal-app-preview.env
ExecStart=/usr/bin/env node dist/index.cjs
Restart=always

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable -q clearsignal-app-preview
systemctl restart clearsignal-app-preview; sleep 6
echo "preview service: $(systemctl is-active clearsignal-app-preview)"
echo "live service:    $(systemctl is-active clearsignal-app)"
if command -v ufw >/dev/null && ufw status | grep -q "Status: active"; then
  ufw status | grep -q "^3002" || ufw allow 3002/tcp >/dev/null
  echo "firewall 3002: $(ufw status | grep -c '^3002') rule(s)"
fi
echo -n "preview health: "; curl -s -m 10 http://127.0.0.1:3002/api/health; echo
echo "FAL_KEY set: $(grep -c '^FAL_KEY=.\+' /etc/clearsignal-app.env)"

say "FINISHED"
}
main "$@" </dev/null 2>&1
