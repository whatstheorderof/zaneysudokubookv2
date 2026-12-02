#!/usr/bin/env python3
"""Re-stamp kids.lock.json after a deliberate change to kids.js.

  python3 dev/lock-kids.py           rewrite the lock
  python3 dev/lock-kids.py --check   verify, exit 1 on a mismatch
"""
import hashlib, io, json, os, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "kids.js")
OUT = os.path.join(ROOT, "kids.lock.json")

src = io.open(SRC, encoding="utf-8").read().encode("utf-8")
sha = hashlib.sha256(src).hexdigest()
lock = json.load(io.open(OUT, encoding="utf-8")) if os.path.exists(OUT) else {}

if "--check" in sys.argv:
    if lock.get("sha256File") != sha:
        print("  kids.js does NOT match kids.lock.json")
        print("    expected " + str(lock.get("sha256File")))
        print("    found    " + sha)
        print("  Every kids puzzle already printed came from the locked version. If the "
              "change is deliberate, re-stamp with: python3 dev/lock-kids.py")
        sys.exit(1)
    print("  kids.js matches its lock (%s…, %d bytes)" % (sha[:12], len(src)))
else:
    lock["sha256File"] = sha
    lock["bytes"] = len(src)
    io.open(OUT, "w", encoding="utf-8").write(json.dumps(lock, indent=2) + "\n")
    print("stamped kids.lock.json — %s… (%d bytes)" % (sha[:12], len(src)))
