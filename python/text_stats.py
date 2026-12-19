"""Програма для опрацювання текстового файлу та формування статистичного звіту.

Підраховує кількість рядків, слів і символів, а також п'ять
найуживаніших слів. Звіт виводиться на екран і зберігається у файл.
"""
import argparse
import re
import sys
from collections import Counter
from datetime import datetime

WORD_RE = re.compile(r"[\w'’-]+", re.UNICODE)


def analyze(text):
    """Повертає словник зі статистикою для переданого тексту."""
    lines = text.splitlines()
    words = WORD_RE.findall(text)
    freq = Counter(w.lower() for w in words)
    return {
        "lines": len(lines),
        "non_empty_lines": sum(1 for l in lines if l.strip()),
        "words": len(words),
        "chars": len(text),
        "chars_no_spaces": len(re.sub(r"\s", "", text)),
        "top_words": freq.most_common(5),
    }


def read_file(path):
    """Читає файл у кодуванні UTF-8 (з запасним варіантом cp1251)."""
    try:
        with open(path, encoding="utf-8") as f:
            return f.read()
    except UnicodeDecodeError:
        with open(path, encoding="cp1251") as f:
            return f.read()


def build_report(path, stats):
    """Формує текст звіту."""
    out = [
        "=" * 44,
        "СТАТИСТИЧНИЙ ЗВІТ ПРО ТЕКСТОВИЙ ФАЙЛ",
        "=" * 44,
        f"Файл: {path}",
        f"Дата формування: {datetime.now():%d.%m.%Y %H:%M}",
        "-" * 44,
        f"Кількість рядків:            {stats['lines']}",
        f"З них непорожніх:            {stats['non_empty_lines']}",
        f"Кількість слів:              {stats['words']}",
        f"Кількість символів:          {stats['chars']}",
        f"Символів без пропусків:      {stats['chars_no_spaces']}",
        "-" * 44,
        "Найуживаніші слова:",
    ]
    if stats["top_words"]:
        for i, (w, n) in enumerate(stats["top_words"], 1):
            out.append(f"  {i}. {w} — {n}")
    else:
        out.append("  (слів не знайдено)")
    return "\n".join(out)


def main(argv=None):
    parser = argparse.ArgumentParser(description="Статистика текстового файлу")
    parser.add_argument("input", help="шлях до текстового файлу")
    parser.add_argument("-o", "--output", default="report.txt",
                        help="файл для збереження звіту (за замовчуванням report.txt)")
    args = parser.parse_args(argv)

    try:
        text = read_file(args.input)
    except FileNotFoundError:
        print(f"Помилка: файл «{args.input}» не знайдено.")
        return 1
    except OSError as e:
        print(f"Помилка читання файлу: {e}")
        return 1

    report = build_report(args.input, analyze(text))
    print(report)
    with open(args.output, "w", encoding="utf-8") as f:
        f.write(report + "\n")
    print(f"\nЗвіт збережено у файл: {args.output}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
