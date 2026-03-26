"""
analyze_text.py
---------------
CLI entry point for FactLens claim analysis.
Used by the Next.js backend via python-shell.

Usage:
    python analyze_text.py "claim text here"
    python analyze_text.py --batch "claim one" "claim two" ...
"""

import sys
import json
from fact_checker import process_claim


def analyze_single(claim: str) -> dict:
    if not claim or not claim.strip():
        return {"error": "Empty claim provided"}
    return process_claim(claim.strip())


def analyze_batch(claims: list) -> list:
    return [analyze_single(c) for c in claims]


if __name__ == "__main__":
    args = sys.argv[1:]

    if not args:
        print(json.dumps({"error": "No input provided"}))
        sys.exit(1)

    if args[0] == "--batch":
        claims = args[1:]
        results = analyze_batch(claims)
        print(json.dumps(results))
    else:
        claim = " ".join(args)
        result = analyze_single(claim)
        print(json.dumps(result))
