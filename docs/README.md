# Documentation

Entry point for architecture, verification, and custom-domain operations of this static site repository.

## 1. Architecture

The site ships directly from the repository root on `main` without a bundler, static-site generator, or GitHub Actions build pipeline:

| Path | Responsibility |
| --- | --- |
| `index.html` | Interactive cover, an inline SVG wordmark and fragment links to the public project list and profile. |
| `404.html` | The same scene and navigation with a return link. |
| `site.css` | Layout, daylight and moonlight styles, fragment navigation, focus, reduced motion and small screen rules. |
| `site.js` | Theme preference, menu, local Edinburgh time, keyboard navigation and landscape-only view. |
| `landscape.js` | Seeded Canvas 2D layers, moving mist, flock, interactive ink particles and animation lifecycle. |
| `favicon.svg` | Mountain mark with a sun and a browser theme adjustment. |
| `.nojekyll` | Disables Jekyll processing on GitHub Pages. |
| `scripts/verify.sh` | Repository checks and an HTTP smoke test. |

### Scene and navigation

The site first opens in daylight. A stored theme is applied before the first paint. Each ridge is painted at the viewport size and reused as the pointer moves. The nearest wooded ridge supplies the starting points for ink grains. They converge on samples of a swallow silhouette before the wings start beating. Flights are staggered and capped so repeated gestures keep the scene legible. A change in viewport size or pixel density rebuilds the layers. Animation stops on document hide and while a content section is open.

Each ridge caches two exposures from the same terrain samples. The two-second transition blends these layers, moving the sun and moon behind the ridge while warming the mist and fading the stars. A second press reverses the timeline. A pause, a reduced motion setting or an open reading section applies the selected palette immediately.

The silhouette uses the same projected disc and ridge profiles as the scene. Canvas compositing darkens only the portion of a swallow that overlaps the visible disc and preserves its transparency.

The home page samples the inline SVG paths to give each grain of ink a starting point on a letter and a destination on a ridge. The same progress value controls the edges of the letters and the position of their particles. New input reverses the current motion, including partway through the transition. Pausing or requesting reduced motion keeps the original lettering visible.

Native `details` navigation and the CSS `:target` selector let readers reach `#work` and `#about` without running scripts. The browser Back button follows the same navigation history. Navigation starts expanded and keeps its state while switching sections or themes. Escape closes the active section or landscape-only view first. On the cover it collapses the menu.

### Public-Only Content Rule

Selected work links to public project and organization websites. When a site is unavailable, the entry links directly to its public GitHub repository or organization. These destinations are set in the HTML and checked by name in `scripts/verify.sh`. The browser makes no availability checks. No private repositories, unpublished directories, personal contact addresses, or hardcoded repository counts are stored in markup or documentation.

For EvenFold, the public source is the [Valorius AI product page](https://valorius.ai/evenfold/). Its **Visit EvenFold** link opens [EvenFold · Your Personal News](https://evenfold.day/) without signing in. The landing page declares that same address as its canonical URL. Check both pages when updating this entry.

### Domain-Agnostic Asset Contract

All local links and asset references inside `index.html`, `404.html`, `site.css`, `site.js`, and `landscape.js` use relative paths (`./site.css`, `./site.js`, `./favicon.svg`, `./`) and omit hardcoded hostnames. As a User Pages site, the base path remains `/` both before and after binding a custom domain, so cutting over to a custom domain requires zero HTML, CSS, or JavaScript edits.

## 2. Verification Contract

Run `./scripts/verify.sh` from `<repo-root>` after any edit:

```sh
./scripts/verify.sh
```

The script executes independent checks without third-party dependencies, continues across check groups so all failures surface in one pass, and exits non-zero if any check fails:

1. **Repository layout & ignore discipline**: Confirms mandatory root files exist, `.gitignore` covers build outputs, temporary plans/reports, and secret files, and no temporary plan/report directories or `.env` files are tracked.
2. **HTML5, landmarks & accessibility semantics**: Parses `index.html` and `404.html` to verify `<html lang="en">`, `<header>`, `<main id="main">`, `<footer>`, skip link, single `<h1>`, heading order, `aria-labelledby` targets, decorative SVG `aria-hidden="true"`, external link destinations and `rel="noopener noreferrer"`, the theme control, scene elements and section links.
3. **Asset resolution & zero external requests**: Verifies every local `./...` reference exists on disk, confirms zero external asset/font/script URLs in HTML/CSS/JS, and confirms zero hardcoded `.github.io` hostnames in site source files.
4. **WCAG AA contrast gate**: Computes relative luminance and contrast ratios across light and dark CSS color tokens, requiring `>= 4.5:1` against surface grounds.
5. **Generic path, email & secret hygiene**: Scans repository files for local home-directory paths, email/mailto patterns, and credential token shapes.
6. **Ephemeral HTTP smoke test**: Starts `python3 -m http.server` on an ephemeral `127.0.0.1` port, verifies HTTP `200` and content types for `/`, `/404.html`, `/site.css`, `/site.js`, `/landscape.js`, and `/favicon.svg`, and tears down the server cleanly on exit.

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
