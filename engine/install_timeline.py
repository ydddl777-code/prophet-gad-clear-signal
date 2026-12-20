"""
Installs the listening-desk timeline into the engine service on the server.
Safe to run more than once. Run as:  python3 engine/install_timeline.py
- copies engine/timeline.py next to the engine (/opt/clearsignal)
- adds the "timeline" field to the engine's /analyze answer (server.py),
  only once, keeping a backup of server.py the first time
"""
import os
import shutil
import sys

ENGINE_DIR = "/opt/clearsignal"
HERE = os.path.dirname(os.path.abspath(__file__))

src = os.path.join(HERE, "timeline.py")
shutil.copyfile(src, os.path.join(ENGINE_DIR, "timeline.py"))
print("timeline.py copied")

server = os.path.join(ENGINE_DIR, "server.py")
s = open(server, encoding="utf-8").read()
if "_cs_timeline(" in s:
    print("server.py already sends the timeline")
    sys.exit(0)

old = '"metrics": m}'
if s.count(old) != 1:
    print("server.py not in the expected shape; left unchanged")
    sys.exit(1)

backup = os.path.join(ENGINE_DIR, "server.before-timeline.py")
if not os.path.exists(backup):
    shutil.copyfile(server, backup)

s = s.replace(old, '"metrics": m, "timeline": _cs_timeline(path)}')
s += '''

def _cs_timeline(path):
    # Moment-by-moment measurements for the listening desk. If they cannot be
    # made, the answer carries no timeline and the website says so.
    try:
        from timeline import compute_timeline
        return compute_timeline(path)
    except Exception as e:
        print("timeline failed:", type(e).__name__, flush=True)
        return None
'''
open(server, "w", encoding="utf-8").write(s)
print("server.py now sends the timeline")
