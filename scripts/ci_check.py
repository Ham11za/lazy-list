#!/usr/bin/env python3
"""Static checks for the Lazy List static site (no external dependencies)."""
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
errors = []


def fail(message):
    errors.append(message)


def read(name):
    return (ROOT / name).read_text(encoding="utf-8")


# 1. Manifest must be valid JSON with local icon files.
try:
    manifest = json.loads(read("site.webmanifest"))
    for icon in manifest.get("icons", []):
        src = icon.get("src", "")
        if src and not (ROOT / src).exists():
            fail(f"manifest icon missing: {src}")
except Exception as exc:
    fail(f"site.webmanifest invalid: {exc}")

# 2. Translation dictionaries: en/ar/fr/pt must have identical key sets, and
#    Spanish overrides must keep the same placeholders as English.
def object_block(source, lang):
    match = re.search(r"\n  " + re.escape(lang) + r": \{\n", source)
    if not match:
        return None
    index = match.end()
    depth = 1
    quote = None
    escaped = False
    while index < len(source):
        char = source[index]
        if quote:
            if escaped:
                escaped = False
            elif char == "\\":
                escaped = True
            elif char == quote:
                quote = None
        else:
            if char in "\"'":
                quote = char
            elif char == "{":
                depth += 1
            elif char == "}":
                depth -= 1
                if depth == 0:
                    return source[match.end():index]
        index += 1
    return None


def placeholders(text):
    return sorted(re.findall(r"\{(\w+)\}", text))


translations = read("translations.js")
language_keys = {}
english_map = {}
for lang in ("en", "ar", "fr", "pt"):
    block = object_block(translations, lang)
    if block is None:
        fail(f"translations.js: missing language {lang}")
        continue
    keys = re.findall(r'^\s+"([^"]+)":', block, re.M)
    language_keys[lang] = keys
    if len(keys) != len(set(keys)):
        fail(f"translations.js: duplicate keys in {lang}")
    if lang == "en":
        english_map = dict(
            re.findall(r'^\s+"([^"]+)":\s*"((?:[^"\\]|\\.)*)"', block, re.M)
        )
if len(language_keys) == 4:
    base = set(language_keys["en"])
    for lang in ("ar", "fr", "pt"):
        keys = set(language_keys[lang])
        if keys != base:
            fail(
                f"translations.js: {lang} differs from en "
                f"(missing={sorted(base - keys)[:5]}, extra={sorted(keys - base)[:5]})"
            )
es_start = translations.find("TRANSLATIONS.es = Object.assign")
if es_start == -1:
    fail("translations.js: missing Spanish fallback assignment")
else:
    es_overrides = dict(
        re.findall(
            r'^\s+"([^"]+)":\s*"((?:[^"\\]|\\.)*)"',
            translations[es_start:],
            re.M,
        )
    )
    for key, value in es_overrides.items():
        if key in english_map and placeholders(value) != placeholders(english_map[key]):
            fail(f"translations.js: Spanish placeholder mismatch for {key}")

# 3. Every data-i18n key in index.html must exist in English (or be dynamically
#    generated for a known prefix).
html = read("index.html")
html_keys = set(
    re.findall(r'data-i18n(?:-placeholder|-aria-label)?="([^"]+)"', html)
)
for key in sorted(html_keys):
    if key not in english_map:
        fail(f"index.html: missing translation key {key}")

# 4. Local script/stylesheet/icon assets referenced by index.html and sw.js.
def check_ref(ref, origin):
    if not ref or ref.startswith(("http://", "https://", "data:", "mailto:", "#", "//")):
        return
    clean = ref.split("?", 1)[0].split("#", 1)[0]
    if not clean:
        return
    if not (ROOT / clean).exists():
        fail(f"{origin}: referenced file missing: {ref}")


for ref in re.findall(r'(?:src|href)="([^"]+)"', html):
    check_ref(ref, "index.html")
sw = read("sw.js")
for array_name in ("APP_SHELL", "AUDIO_FILES"):
    match = re.search(r"const " + array_name + r" = \[(.*?)\];", sw, re.S)
    if not match:
        fail(f"sw.js: missing {array_name}")
        continue
    for ref in re.findall(r'"([^"]+)"', match.group(1)):
        check_ref(ref.lstrip("./"), "sw.js")

# 5. Admin files must stay ignored and excluded from the published site.
gitignore = read(".gitignore").splitlines()
for name in ("admin.html", "admin.css", "admin.js", "admin-i18n.js"):
    if "/" + name not in gitignore:
        fail(f".gitignore: {name} is not ignored")

if errors:
    print("CI static checks failed:")
    for error in errors:
        print(" -", error)
    sys.exit(1)
print("CI static checks passed.")
