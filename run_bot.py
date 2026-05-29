# run_bot.py
import os, sys, json, subprocess
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()
MONGO = os.getenv("MONGO_URI")
if not MONGO:
    print("❌ Set MONGO_URI in .env first!"); sys.exit(1)

BASE = Path(__file__).parent.resolve()
STATE = BASE / ".run_state.json"
done = json.loads(STATE.read_text()).get("done", []) if STATE.exists() else []

STEPS = [
    ("📥 Load CSV → tracks_raw", ["python", str(BASE/"scripts/01_load_data.py")]),
    ("🔄 Transform → tracks",     ["mongosh", MONGO, "--file", str(BASE/"scripts/02_transform.js")]),
    ("🔍 Part 2: Queries",        ["mongosh", MONGO, "--file", str(BASE/"q5ueries/part2_queries.js")]),
    ("📊 Part 3: Aggregations",   ["mongosh", MONGO, "--file", str(BASE/"queries/part3_queries.js")]),
    ("⚡ Part 4: Indexes",        ["mongosh", MONGO, "--file", str(BASE/"queries/part4_indexes.js")]),
]

while True:
    print("\n🎵 MongoDB Runner")
    for i, (name, _) in enumerate(STEPS, 1):
        print(f"{i}. {'✅' if i-1 in done else '⬜'} {name}")
    print("0. Exit | a. Run All")

    try: ch = input("> ").strip().lower()
    except (EOFError, KeyboardInterrupt): break

    if ch == "0": break
    if ch == "a": idxs = range(len(STEPS))
    elif ch.isdigit() and 1 <= int(ch) <= len(STEPS): idxs = [int(ch)-1]
    else: continue

    for i in idxs:
        if i in done: print(f"⏭️ {STEPS[i][0]}"); continue
        print(f"\n▶️ {STEPS[i][0]}")
        if subprocess.run(STEPS[i][1], cwd=BASE).returncode == 0:
            done.append(i)
            STATE.write_text(json.dumps({"done": done}))
            print("✅")
        else: break