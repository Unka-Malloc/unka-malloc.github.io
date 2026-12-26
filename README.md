# unka-malloc.github.io

Personal static website and public open-source index for [`Unka-Malloc`](https://github.com/Unka-Malloc).

## Scope & Current State

Implemented and verified zero-dependency, zero-build-step static site served directly from the repository root (`index.html`, `404.html`, `site.css`, `site.js`, `favicon.svg`, `.nojekyll`):

- **Editorial structure**: Single-page typographic ledger covering profile masthead, engineering thesis, curated public open-source work, core engineering principles, and a matching `404.html` fallback.
- **Dual surfaces**: Warm paper light surface (`#F6F6F3`) and neutral obsidian-carbon dark surface (`#0B0C0E`), initialized prior to first paint from `localStorage` or `prefers-color-scheme` and controllable via an accessible toggle.
- **Self-contained & private by default**: Zero external network requests, zero third-party fonts or scripts, and zero analytics.
- **Custom-domain portable**: Strictly relative internal asset paths (`./...`) with no hardcoded hostnames in markup, styles, or scripts.

## Local Preview

Serve the repository root with Python's built-in HTTP server:

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8000/` (and `http://127.0.0.1:8000/404.html`).

## Verification

Run the single verification entry point from the repository root:

```sh
./scripts/verify.sh
```

`./scripts/verify.sh` validates required repository files, HTML5 landmarks and accessibility semantics, relative asset resolution, domain portability, WCAG AA contrast ratios across light and dark tokens, generic path/secret hygiene, and a live ephemeral HTTP smoke test.

## Documentation

Architecture notes, verification contract details, and the custom-domain `CNAME` + DNS cutover guide live in [`docs/README.md`](docs/README.md).
