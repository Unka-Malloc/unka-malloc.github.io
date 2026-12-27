#!/usr/bin/env bash
set -uo pipefail

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$REPO_ROOT" || exit 1

FAILURES=0

pass() {
  printf '[PASS] %s\n' "$1"
}

fail() {
  printf '[FAIL] %s\n' "$1" >&2
  FAILURES=$((FAILURES + 1))
}

# 1. Required files and repository layout
check_layout() {
  local required_files=(
    "README.md"
    ".gitignore"
    "docs/README.md"
    ".nojekyll"
    "index.html"
    "404.html"
    "site.css"
    "site.js"
    "landscape.js"
    "favicon.svg"
    "scripts/verify.sh"
  )
  local missing=0
  for f in "${required_files[@]}"; do
    if [[ ! -e "$f" ]]; then
      fail "Missing required path: $f"
      missing=1
    fi
  done
  if [[ "$missing" -eq 0 ]]; then
    pass "Required repository files present"
  fi

  if [[ -s ".nojekyll" ]]; then
    fail ".nojekyll must remain empty"
  else
    pass ".nojekyll is empty"
  fi

  local ignore_ok=1
  for pat in "build/" "docs/plans/" "docs/reports/" "tmp/" ".env" "!.env.example" ".DS_Store"; do
    if ! grep -Fqx "$pat" .gitignore; then
      fail ".gitignore missing required pattern: $pat"
      ignore_ok=0
    fi
  done
  if [[ "$ignore_ok" -eq 1 ]]; then
    pass ".gitignore covers build output, temporary plans/reports, secrets, and OS noise"
  fi

  if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then
    local bad_tracked
    bad_tracked="$(git ls-files | grep -E '^(docs/plans/|docs/reports/|tmp/|\.env($|\.))' | grep -v '^\.env\.example$' || true)"
    if [[ -n "$bad_tracked" ]]; then
      fail "Ignored-class files are tracked in git: $bad_tracked"
    else
      pass "No temporary plans, reports, or secret files tracked in git"
    fi
  fi

  if [[ -e "CNAME" ]]; then
    if ! grep -Eq '^[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?(\.[a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?)+$' CNAME || [[ "$(wc -l < CNAME | tr -d ' ')" -gt 1 ]]; then
      fail "CNAME exists but is not a valid single-line domain hostname"
    else
      pass "Optional CNAME file has valid single-domain syntax"
    fi
  fi
}

# 2. HTML5 semantics, landmarks, accessibility, SVG & asset portability
check_semantics_and_assets() {
  if python3 - "$REPO_ROOT" <<'PY'
import os
import re
import sys
import xml.etree.ElementTree as ET
from html.parser import HTMLParser

root = sys.argv[1]
errors = []

# Validate favicon.svg is well-formed XML SVG
try:
    tree = ET.parse(os.path.join(root, "favicon.svg"))
    if not tree.getroot().tag.endswith("svg"):
        errors.append("favicon.svg root element is not <svg>")
except Exception as exc:
    errors.append(f"favicon.svg XML parse error: {exc}")


work_links = {
    "Language & tools": "https://github.com/SymPolicy",
    "Styio": "https://github.com/SymPolicy/Styio",
    "Vityo": "https://github.com/SymPolicy/Vityo",
    "Pafio": "https://github.com/SymPolicy/Pafio",
    "Messaging": "https://lico.land/",
    "Lico": "https://lico.chat/",
    "Cordinary": "https://cordinary.org/",
    "BadTower": "https://github.com/Sublica/BadTower.js",
    "Infrastructure": "https://sublica.org/",
    "Meshrix": "https://meshrix.io/",
    "Orditela": "https://github.com/Sublica/Orditela",
    "Pactium": "https://github.com/Sublica/Pactium",
    "EvenFold": "https://evenfold.day/",
}


class AuditParser(HTMLParser):
    def __init__(self):
        super().__init__()
        self.has_doctype = False
        self.html_lang = None
        self.has_charset = False
        self.has_viewport = False
        self.in_title = False
        self.title_text = ""
        self.has_description = False
        self.landmarks = set()
        self.ids = set()
        self.aria_labelledby_refs = []
        self.headings = []
        self.local_refs = []
        self.external_asset_refs = []
        self.external_anchors = []
        self.external_link = None
        self.theme_button = None
        self.in_theme_button = False
        self.theme_button_text = ""
        self.skip_href = None
        self.svg_stack = []
        self.unlabelled_svgs = 0

    def handle_decl(self, decl):
        if decl.strip().lower() == "doctype html":
            self.has_doctype = True

    def handle_starttag(self, tag, attrs):
        ad = dict(attrs)
        if "id" in ad and ad["id"]:
            self.ids.add(ad["id"])

        if tag == "html":
            self.html_lang = ad.get("lang")
        elif tag == "meta":
            if ad.get("charset", "").lower() == "utf-8":
                self.has_charset = True
            if ad.get("name") == "viewport" and "width=device-width" in ad.get("content", ""):
                self.has_viewport = True
            if ad.get("name") == "description" and ad.get("content", "").strip():
                self.has_description = True
        elif tag == "title":
            self.in_title = True
        elif tag in ("header", "main", "footer", "nav"):
            self.landmarks.add(tag)
        elif tag in ("h1", "h2", "h3", "h4", "h5", "h6"):
            self.headings.append(int(tag[1]))
        elif tag == "svg":
            has_a11y = ad.get("aria-hidden") == "true" or bool(ad.get("aria-label"))
            self.svg_stack.append(has_a11y)
            if not has_a11y:
                self.unlabelled_svgs += 1

        if "aria-labelledby" in ad:
            for ref in ad["aria-labelledby"].split():
                self.aria_labelledby_refs.append(ref)

        if tag == "a":
            href = ad.get("href", "")
            cls = ad.get("class", "")
            if "skip-link" in cls.split():
                self.skip_href = href
            if href.startswith(("http://", "https://", "//")):
                self.external_link = (href, ad.get("rel", ""))
                self.link_name = ""
            elif href and not href.startswith("#"):
                self.local_refs.append(href)

        if tag in ("link", "script", "img", "source", "iframe"):
            ref = ad.get("href") or ad.get("src") or ""
            if ref:
                if ref.startswith(("http://", "https://", "//")):
                    self.external_asset_refs.append((tag, ref))
                else:
                    self.local_refs.append(ref)

        if tag == "button" and ad.get("id") == "theme-toggle":
            self.theme_button = ad
            self.in_theme_button = True

    def handle_endtag(self, tag):
        if tag == "title":
            self.in_title = False
        elif tag == "a" and self.external_link:
            self.external_anchors.append((*self.external_link, self.link_name))
            self.external_link = None
        elif tag == "button" and self.in_theme_button:
            self.in_theme_button = False
        elif tag == "svg" and self.svg_stack:
            self.svg_stack.pop()

    def handle_data(self, data):
        if self.external_link and not self.link_name:
            self.link_name = data.strip()
        if self.in_title:
            self.title_text += data
        if self.in_theme_button and not self.svg_stack:
            self.theme_button_text += data


for page in ("index.html", "404.html"):
    path = os.path.join(root, page)
    with open(path, "r", encoding="utf-8") as fh:
        raw = fh.read()

    p = AuditParser()
    p.feed(raw)

    if not p.has_doctype:
        errors.append(f"{page}: missing <!DOCTYPE html>")
    if p.html_lang != "en":
        errors.append(f"{page}: <html lang> must be 'en', got {p.html_lang!r}")
    if not p.has_charset:
        errors.append(f"{page}: missing <meta charset='utf-8'>")
    if not p.has_viewport:
        errors.append(f"{page}: missing responsive viewport meta tag")
    if not p.title_text.strip():
        errors.append(f"{page}: empty <title>")
    if not p.has_description:
        errors.append(f"{page}: missing non-empty meta description")

    for req_lm in ("header", "main", "footer"):
        if req_lm not in p.landmarks:
            errors.append(f"{page}: missing <{req_lm}> landmark")

    if p.skip_href != "#main" or "main" not in p.ids:
        errors.append(f"{page}: skip-link must target #main on <main id='main'>")

    h1_count = sum(1 for h in p.headings if h == 1)
    if h1_count != 1:
        errors.append(f"{page}: expected exactly 1 <h1>, found {h1_count}")
    for prev, curr in zip(p.headings, p.headings[1:]):
        if curr > prev + 1:
            errors.append(f"{page}: skipped heading level h{prev} -> h{curr}")

    for ref_id in p.aria_labelledby_refs:
        if ref_id not in p.ids:
            errors.append(f"{page}: aria-labelledby references missing id {ref_id!r}")

    if p.unlabelled_svgs > 0:
        errors.append(f"{page}: {p.unlabelled_svgs} inline <svg> element(s) lack aria-hidden='true' or aria-label")

    if not p.theme_button:
        errors.append(f"{page}: missing #theme-toggle button")
    else:
        if p.theme_button.get("type") != "button":
            errors.append(f"{page}: #theme-toggle must set type='button'")
        aria_lbl = p.theme_button.get("aria-label", "").strip()
        vis_lbl = " ".join(p.theme_button_text.split())
        if not aria_lbl:
            errors.append(f"{page}: #theme-toggle missing aria-label")
        elif vis_lbl and vis_lbl.lower() not in aria_lbl.lower():
            errors.append(
                f"{page}: #theme-toggle aria-label {aria_lbl!r} must include visible label {vis_lbl!r} (WCAG 2.5.3)"
            )
        if p.theme_button.get("aria-pressed") not in ("true", "false"):
            errors.append(f"{page}: #theme-toggle must initialize aria-pressed to 'true' or 'false'")

    for required in ("landscape", "birds", "wind", "motion", "view", "gust", "clock"):
        if required not in p.ids:
            errors.append(f"{page}: missing #{required}")
    if not any(ref.split("?", 1)[0] == "./landscape.js" for ref in p.local_refs):
        errors.append(f"{page}: missing landscape script")
    if page == "index.html":
        for required in ("name", "letter-ink"):
            if required not in p.ids:
                errors.append(f"{page}: missing lettering element #{required}")
        for target in ("home", "work", "about"):
            if target not in p.ids or f'href="#{target}"' not in raw:
                errors.append(f"{page}: missing #{target} or its navigation link")

    if p.external_asset_refs:
        errors.append(f"{page}: external network assets forbidden: {p.external_asset_refs}")

    for ref in p.local_refs:
        if not ref.startswith("./"):
            errors.append(f"{page}: local reference {ref!r} must use relative './' prefix for custom-domain portability")
        rel_target = ref[2:].split("#", 1)[0].split("?", 1)[0]
        target_path = root if rel_target == "" else os.path.join(root, rel_target)
        if not os.path.exists(target_path):
            errors.append(f"{page}: broken relative reference {ref!r}")

    expected = {"GitHub": "https://github.com/Unka-Malloc"}
    if page == "index.html":
        names = [name for _, _, name in p.external_anchors if name in work_links]
        if names != list(work_links):
            errors.append(f"{page}: unexpected work groups or project order: {names}")
        expected.update(work_links)
        expected["All repositories"] = "https://github.com/Unka-Malloc?tab=repositories"
    for href, rel, name in p.external_anchors:
        rel_tokens = set(rel.split())
        if not {"noopener", "noreferrer"}.issubset(rel_tokens):
            errors.append(f"{page}: external link {href!r} missing rel='noopener noreferrer'")
        if href != expected.pop(name, None):
            errors.append(f"{page}: unexpected external link {name!r} to {href!r}")
    for name in expected:
        errors.append(f"{page}: missing external link for {name!r}")

# Check CSS & JS for external URLs or hardcoded .github.io hostnames
for asset in ("index.html", "404.html", "site.css", "site.js", "landscape.js"):
    with open(os.path.join(root, asset), "r", encoding="utf-8") as fh:
        content = fh.read()
    if re.search(r"github\.io", content, flags=re.IGNORECASE):
        errors.append(f"{asset}: contains hardcoded github.io hostname")
    if asset in ("site.css", "site.js", "landscape.js") and re.search(r"https?://", content, flags=re.IGNORECASE):
        errors.append(f"{asset}: contains external URL reference")

if errors:
    for err in errors:
        print(f"  - {err}", file=sys.stderr)
    sys.exit(1)
PY
  then
    pass "HTML5 semantics, landmarks, accessibility, relative assets, and domain portability verified"
  else
    fail "HTML5 semantics, accessibility, or asset portability checks failed"
  fi
}

# 3. WCAG AA contrast check across Light and Dark CSS tokens
check_contrast() {
  if python3 - "$REPO_ROOT/site.css" <<'PY'
import re
import sys

with open(sys.argv[1], "r", encoding="utf-8") as fh:
    css = fh.read()

def parse_block(selector_pattern):
    m = re.search(selector_pattern + r"\s*\{([^}]*)\}", css, flags=re.MULTILINE)
    if not m:
        raise ValueError(f"Missing CSS block for {selector_pattern}")
    tokens = {}
    for name, val in re.findall(r"(--[a-z0-9-]+)\s*:\s*(#[0-9a-fA-F]{6})\s*;", m.group(1)):
        tokens[name] = val
    return tokens

def lum(hex_c):
    h = hex_c.lstrip("#")
    r, g, b = [int(h[i:i+2], 16) / 255.0 for i in (0, 2, 4)]
    def ch(c):
        return c / 12.92 if c <= 0.04045 else ((c + 0.055) / 1.055) ** 2.4
    return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b)

def ratio(c1, c2):
    l1, l2 = sorted([lum(c1), lum(c2)], reverse=True)
    return (l1 + 0.05) / (l2 + 0.05)

light = parse_block(r":root")
dark = parse_block(r'\[data-theme="dark"\]')

errors = []
for mode_name, tokens in (("light", light), ("dark", dark)):
    for bg_key in ("--bg", "--bg-subtle"):
        if bg_key not in tokens:
            errors.append(f"{mode_name}: missing {bg_key}")
            continue
        for fg_key in ("--fg", "--fg-body", "--fg-muted", "--fg-meta", "--accent", "--accent-hover"):
            if fg_key not in tokens:
                errors.append(f"{mode_name}: missing {fg_key}")
                continue
            r = ratio(tokens[fg_key], tokens[bg_key])
            if r < 4.5:
                errors.append(f"{mode_name}: {fg_key} ({tokens[fg_key]}) on {bg_key} ({tokens[bg_key]}) contrast {r:.2f}:1 < 4.5:1")

if errors:
    for err in errors:
        print(f"  - {err}", file=sys.stderr)
    sys.exit(1)
PY
  then
    pass "WCAG AA (>= 4.5:1) token contrast verified on Light and Dark surfaces"
  else
    fail "WCAG AA contrast verification failed"
  fi
}

# 4. Generic path, email, and credential-shape hygiene
check_hygiene() {
  if python3 - "$REPO_ROOT" <<'PY'
import os
import re
import sys

root = sys.argv[1]
errors = []

home_path_re = re.compile(r"(/Users/[A-Za-z0-9._-]+|/home/[A-Za-z0-9._-]+|[A-Za-z]:\\Users\\[A-Za-z0-9._-]+)")
email_re = re.compile(r"(mailto:|[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})")
secret_re = re.compile(r"(ghp_[A-Za-z0-9]{20,}|gho_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----)")

for dirpath, dirnames, filenames in os.walk(root):
    dirnames[:] = [d for d in dirnames if d != ".git"]
    for fname in filenames:
        fpath = os.path.join(dirpath, fname)
        rel = os.path.relpath(fpath, root)
        try:
            with open(fpath, "r", encoding="utf-8") as fh:
                text = fh.read()
        except UnicodeDecodeError:
            continue

        if home_path_re.search(text):
            errors.append(f"{rel}: contains local machine user path")
        if rel != "scripts/verify.sh" and email_re.search(text):
            errors.append(f"{rel}: contains email or mailto pattern")
        if secret_re.search(text):
            errors.append(f"{rel}: contains credential-shaped token or private key header")

if errors:
    for err in errors:
        print(f"  - {err}", file=sys.stderr)
    sys.exit(1)
PY
  then
    pass "Generic machine-path, email, and credential-shape hygiene verified"
  else
    fail "Hygiene scan reported violations"
  fi
}

# 5. Live ephemeral HTTP smoke test
check_http_smoke() {
  if python3 - "$REPO_ROOT" <<'PY'
import functools
import http.server
import socketserver
import sys
import threading
import urllib.request

root = sys.argv[1]
handler = functools.partial(http.server.SimpleHTTPRequestHandler, directory=root)


class QuietServer(socketserver.TCPServer):
    allow_reuse_address = True


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=root, **kwargs)

    def log_message(self, fmt, *args):
        pass


errors = []
with QuietServer(("127.0.0.1", 0), QuietHandler) as httpd:
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    try:
        checks = [
            ("/", "text/html", "Unka-Malloc"),
            ("/index.html", "text/html", "Selected work"),
            ("/404.html", "text/html", "404"),
            ("/site.css", "text/css", "--bg"),
            ("/site.js", "javascript", "theme-toggle"),
            ("/landscape.js", "javascript", "prefers-reduced-motion"),
            ("/favicon.svg", "image/svg+xml", "<svg"),
        ]
        for route, expected_ct, marker in checks:
            url = f"http://127.0.0.1:{port}{route}"
            with urllib.request.urlopen(url, timeout=5) as resp:
                status = resp.status
                ct = resp.headers.get("Content-Type", "")
                body = resp.read().decode("utf-8", "replace")
                if status != 200:
                    errors.append(f"GET {route} returned HTTP {status}")
                if expected_ct not in ct:
                    errors.append(f"GET {route} unexpected Content-Type {ct!r} (expected {expected_ct!r})")
                if marker not in body:
                    errors.append(f"GET {route} body missing expected marker {marker!r}")
    finally:
        httpd.shutdown()
        thread.join(timeout=3)

if errors:
    for err in errors:
        print(f"  - {err}", file=sys.stderr)
    sys.exit(1)
PY
  then
    pass "Live ephemeral HTTP server smoke test passed (/, /404.html, static assets)"
  else
    fail "Live ephemeral HTTP server smoke test failed"
  fi
}

check_layout
check_semantics_and_assets
check_contrast
check_hygiene
check_http_smoke

if [[ "$FAILURES" -gt 0 ]]; then
  printf '\nVerification FAILED with %d check group(s) failing.\n' "$FAILURES" >&2
  exit 1
fi

printf '\nAll verification checks passed.\n'
