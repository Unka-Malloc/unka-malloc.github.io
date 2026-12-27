# unka-malloc.github.io

Personal static website and public open-source index for [`Unka-Malloc`](https://github.com/Unka-Malloc).

## Interactive landscape

The homepage draws mountain ridges, pines, mist and birds in the browser. Move the pointer across the treetops to watch flecks of ink gather into swallows. Tap the scene or choose **Stir the wind** to send a larger flock across the valley.

Leave the page still for five seconds to watch the name drift into the mountains. Move the pointer, touch the page or press a key to gather the ink again.

- Tap the sun or moon to call swallows across it. The parts of their wings in front of the disc turn to silhouettes.
- Use the half-circle button for a two-second sunset or sunrise. Press it again to reverse the transition. Browser storage remembers the chosen light when available.
- Pause the scene with the playback control. It starts paused when the device requests reduced motion.
- Choose the corner icon or press **F** to hide the interface. Use the same control or press **Escape** to return.
- The navigation starts expanded with [Work](./index.html#work), [About](./index.html#about) and GitHub. Use the close icon to collapse it and **Menu** to reopen it. The project links and profile also work without JavaScript.

The static site needs no build step, dependencies or remote assets. It makes no analytics requests. The [404 page](./404.html) shares the scene and a link back home.

## Local Preview

Run Python’s HTTP server from the repository root.

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open `http://127.0.0.1:8000/` (and `http://127.0.0.1:8000/404.html`).

## Verification

Run the verification script from the repository root.

```sh
./scripts/verify.sh
```

`./scripts/verify.sh` validates required repository files, HTML5 landmarks and accessibility semantics, relative asset resolution, domain portability, WCAG AA contrast ratios across light and dark tokens, generic path/secret hygiene, and a live ephemeral HTTP smoke test.

## Documentation

Architecture notes, verification contract details, and the custom-domain `CNAME` + DNS cutover guide live in [`docs/README.md`](docs/README.md).
