"""Test memory search for 'kimi k3 llm' query with time filters."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from smriti.database import Database

db = Database()

# Test 1: Keyword search for 'kimi k3'
print("=== Keyword Search: kimi k3 ===")
results = db.search_memories("kimi k3", "all", "all", 10, None, None, [])
for r in results:
    print(f"  {r['id']} | {r['source']} | {r['title']}")
    print(f"    Summary: {r['summary'][:100]}...")
    print(f"    Timestamp: {r.get('timestamp', 'N/A')}")
    print()

# Test 2: Time filter for Aug 1
print("=== Keyword Search: kimi k3, time_filter=last_30_days ===")
results = db.search_memories("kimi k3", "all", "last_30_days", 10, None, None, [])
for r in results:
    print(f"  {r['id']} | {r['source']} | {r['title']}")
    print(f"    Timestamp: {r.get('timestamp', 'N/A')}")
    print()

# Test 3: Search for 'kimi'
print("=== Keyword Search: kimi ===")
results = db.search_memories("kimi", "all", "all", 10, None, None, [])
for r in results:
    print(f"  {r['id']} | {r['source']} | {r['title']}")
    print(f"    Summary: {r['summary'][:120]}...")
    print(f"    Timestamp: {r.get('timestamp', 'N/A')}")
    print()

# Test 4: Search for 'kimi k3 llm'
print("=== Keyword Search: kimi k3 llm ===")
results = db.search_memories("kimi k3 llm", "all", "all", 10, None, None, [])
for r in results:
    print(f"  {r['id']} | {r['source']} | {r['title']}")
    print(f"    Summary: {r['summary'][:120]}...")
    print(f"    Timestamp: {r.get('timestamp', 'N/A')}")
    print()

# Test 5: Search for 'kimi k3 size parameters'
print("=== Keyword Search: kimi k3 size parameters ===")
results = db.search_memories("kimi k3 size parameters", "all", "all", 10, None, None, [])
for r in results:
    print(f"  {r['id']} | {r['source']} | {r['title']}")
    print(f"    Summary: {r['summary'][:120]}...")
    print(f"    Timestamp: {r.get('timestamp', 'N/A')}")
    print()

# Test 6: List all memories from Aug 1
print("=== All memories from Aug 1 (last_7_days filter) ===")
all_memories = db.list_memories(limit=100)
aug1_memories = []
for m in all_memories:
    ts = m.get("timestamp", "")
    if ts and ts.startswith("2026-08-01"):
        aug1_memories.append(m)

print(f"  Found {len(aug1_memories)} memories from Aug 1:")
for m in aug1_memories:
    print(f"  {m['id']} | {m['source']} | {m['title']}")
    print(f"    Timestamp: {m['timestamp']}")
    print(f"    Summary: {m['summary'][:100]}...")
    print()
