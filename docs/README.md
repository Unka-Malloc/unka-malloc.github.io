# Documentation

Entry point for architecture, verification, and custom-domain operations of this static site repository.

## 1. Architecture

The site ships directly from the repository root on `main` without a bundler, static-site generator, or GitHub Actions build pipeline:

| Path | Responsibility |
| --- | --- |
| `index.html` | Primary single-page editorial index (`lang="en"`): masthead, thesis, curated public repository ledger, principles, and colophon. |
| `404.html` | Matching not-found fallback page sharing the same stylesheet, theme toggle, and relative asset paths. |
| `site.css` | Light (`#F6F6F3`) and dark (`#0B0C0E`) surface tokens, native editorial typography, hairline ledger layout, responsive rules, and reduced-motion handling. |
| `site.js` | Accessible Light/Dark surface toggle (`aria-label`, `aria-pressed`) synchronized with the inline `<head>` pre-paint theme initializer. |
| `favicon.svg` | Architectural SVG mark adapting automatically to `prefers-color-scheme`. |
| `.nojekyll` | Disables Jekyll processing on GitHub Pages so static files serve verbatim from `/`. |
| `scripts/verify.sh` | Single verification entry point covering structure, semantics, accessibility, contrast, domain portability, hygiene, and live HTTP delivery. |

### Public-Only Content Rule

Every external project or organization linked on the site must correspond to a confirmed public resource under `https://github.com/Unka-Malloc` or a publicly visible organization membership on that profile. No private repositories, unpublished directories, personal contact addresses, or hardcoded repository counts are stored in markup or documentation.

### Domain-Agnostic Asset Contract

All local links and asset references inside `index.html`, `404.html`, `site.css`, and `site.js` use relative paths (`./site.css`, `./site.js`, `./favicon.svg`, `./`) and omit hardcoded hostnames. As a User Pages site, the base path remains `/` both before and after binding a custom domain, so cutting over to a custom domain requires zero HTML, CSS, or JavaScript edits.

## 2. Verification Contract

Run `./scripts/verify.sh` from `<repo-root>` after any edit:

```sh
./scripts/verify.sh
```

The script executes independent checks without third-party dependencies, continues across check groups so all failures surface in one pass, and exits non-zero if any check fails:

1. **Repository layout & ignore discipline**: Confirms mandatory root files exist, `.gitignore` covers build outputs, temporary plans/reports, and secret files, and no temporary plan/report directories or `.env` files are tracked.
2. **HTML5, landmarks & accessibility semantics**: Parses `index.html` and `404.html` to verify `<html lang="en">`, `<header>`, `<main id="main">`, `<footer>`, skip link, single `<h1>`, heading order, `aria-labelledby` targets, decorative SVG `aria-hidden="true"`, external link `rel="noopener noreferrer"`, and toggle button `aria-label` + `aria-pressed`.
3. **Asset resolution & zero external requests**: Verifies every local `./...` reference exists on disk, confirms zero external asset/font/script URLs in HTML/CSS/JS, and confirms zero hardcoded `.github.io` hostnames in site source files.
4. **WCAG AA contrast gate**: Computes relative luminance and contrast ratios across light and dark CSS color tokens, requiring `>= 4.5:1` against surface grounds.
5. **Generic path, email & secret hygiene**: Scans repository files for local home-directory paths, email/mailto patterns, and credential token shapes.
6. **Ephemeral HTTP smoke test**: Starts `python3 -m http.server` on an ephemeral `127.0.0.1` port, verifies HTTP `200` and content types for `/`, `/404.html`, `/site.css`, `/site.js`, and `/favicon.svg`, and tears down the server cleanly on exit.

## 3. Custom-Domain Cutover Guide (`CNAME` + DNS)

No `CNAME` file is committed while the site serves from the default GitHub User Pages origin. To bind `<custom-domain>` later without modifying any HTML, CSS, or JavaScript:

1. **Configure DNS records at your domain registrar**:
   - **Apex domain (`<custom-domain>`, e.g. `example.com`)**: Create `A` records pointing to GitHub Pages IPv4 addresses (`185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`) and `AAAA` records pointing to GitHub Pages IPv6 addresses (`2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`).
   - **Subdomain (`www.<custom-domain>` or `sub.<custom-domain>`)**: Create a single `CNAME` record pointing to `<github-user>.github.io.` (replace `<github-user>` with the lowercase GitHub account slug).
2. **Verify DNS propagation**:
   ```sh
   dig +noall +answer <custom-domain> A
   dig +noall +answer <custom-domain> AAAA
   ```
3. **Add the `CNAME` file at the repository root**:
   ```sh
   printf '%s\n' "<custom-domain>" > CNAME
   ./scripts/verify.sh
   ```
4. **Commit and push `CNAME` to `main`**, then confirm in GitHub repository **Settings → Pages** that:
   - Custom domain resolves and passes the DNS check for `<custom-domain>`.
   - TLS certificate provisioning completes.
   - **Enforce HTTPS** is enabled.
   - Requests to the default User Pages URL issue a `301` redirect to `https://<custom-domain>/`.
