#!/usr/bin/env python3
"""Temporary converter: compact .txt question sources -> validated JSON banks.
Line format: LEVEL|THEME|QUESTION|CORRECT|WRONG1;WRONG2;WRONG3|FACT
Correct option is written first and rotated to a balanced position.
"""
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
LEVELS = {"E": 1, "M": 2, "H": 3}


def convert(slug):
    src = Path(__file__).resolve().parent / f"{slug}.txt"
    questions = []
    errors = []
    seen = set()
    theme_count = {}
    answer_count = [0, 0, 0, 0]
    level_count = {1: 0, 2: 0, 3: 0}
    for lineno, raw in enumerate(src.read_text(encoding="utf-8").splitlines(), 1):
        line = raw.strip()
        if not line or line.startswith("#"):
            continue
        parts = line.split("|")
        if len(parts) != 6:
            errors.append(f"line {lineno}: expected 6 fields, got {len(parts)}")
            continue
        lvl, theme, q, correct, wrongs, fact = [p.strip() for p in parts]
        level = LEVELS.get(lvl)
        if level is None:
            errors.append(f"line {lineno}: bad level {lvl}")
            continue
        opts = [correct] + [w.strip() for w in wrongs.split(";")]
        if len(opts) != 4 or any(not o for o in opts):
            errors.append(f"line {lineno}: need 4 non-empty options")
            continue
        if len({o.lower() for o in opts}) != 4:
            errors.append(f"line {lineno}: duplicate options: {opts}")
            continue
        if q in seen:
            errors.append(f"line {lineno}: duplicate question")
        seen.add(q)
        k = len(questions) % 4
        rotated = opts[k:] + opts[:k]
        answer = (4 - k) % 4
        assert rotated[answer] == correct
        questions.append(
            {
                "theme": theme,
                "level": level,
                "q": q,
                "options": rotated,
                "answer": answer,
                "fact": fact,
            }
        )
        level_count[level] += 1
        theme_count[theme] = theme_count.get(theme, 0) + 1
        answer_count[answer] += 1
    if len(questions) != 53:
        errors.append(f"expected 53 questions, got {len(questions)}")
    if level_count != {1: 15, 2: 20, 3: 18}:
        errors.append(f"levels wrong: {level_count}")
    if errors:
        print(f"{slug}: ERRORS\n  " + "\n  ".join(errors))
        return False
    bank = {"id": slug, "questions": questions}
    out = ROOT / "public" / "assets" / "data" / f"{slug}.json"
    out.write_text(json.dumps(bank, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"{slug}: OK {len(questions)}Q levels={level_count} answers={answer_count} "
        f"themes={theme_count}"
    )
    return True


if __name__ == "__main__":
    ok = True
    for slug in sys.argv[1:]:
        ok = convert(slug) and ok
    sys.exit(0 if ok else 1)
