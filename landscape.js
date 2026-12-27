(() => {
  "use strict";

  const scene = document.getElementById("landscape");
  const birds = document.getElementById("birds").getContext("2d");
  const wind = document.getElementById("wind").getContext("2d");
  if (!birds || !wind) return;

  const root = document.documentElement;
  const themeButton = document.getElementById("theme-toggle");
  const motion = document.getElementById("motion");
  const gust = document.getElementById("gust");
  const status = document.getElementById("wind-status");
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const tau = 2 * Math.PI;
  const clamp = v => Math.max(0, Math.min(v, 1));
  const mix = (a, b, f) => a + (b - a) * f;

  // Seed the grain so a resize, a pause or a change of light keeps the same print.
  let seed;
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  seed = 119;
  const field = Float32Array.from({ length: 65536 }, () => random() * 2 - 1);
  function noise(x, y) {
    const i = Math.floor(x);
    const j = Math.floor(y);
    const k = i + j * 251;
    const u = x - i;
    const v = y - j;
    const a = u * u * (3 - 2 * u);
    return mix(
      mix(field[k & 65535], field[(k + 1) & 65535], a),
      mix(field[(k + 251) & 65535], field[(k + 252) & 65535], a),
      v * v * (3 - 2 * v)
    );
  }

  function paper() {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 184;
    const pen = tile.getContext("2d");
    const image = pen.createImageData(tile.width, tile.height);
    for (let i = 0; i < image.data.length; i += 4) {
      const grey = random() > .5 ? 255 : 0;
      image.data.set([grey, grey, grey, random() * 235], i);
    }
    pen.putImageData(image, 0, 0);
    scene.style.setProperty("--grain", "url(" + tile.toDataURL() + ")");
  }

  // Every row is a ridge, with control points in fractions of the viewport.
  // Each has its own density of ink, its own mist depth and its own treeline.
  const ridges = [
    [[0,.47],[.08,.43],[.2,.55],[.27,.50],[.33,.55],[.4,.53],[.5,.6],[.56,.52],[.61,.55],[.68,.49],[.78,.56],[.91,.4],[1,.46]],
    [[0,.49],[.07,.47],[.16,.54],[.23,.57],[.28,.62],[.35,.58],[.42,.64],[.56,.58],[.62,.60],[.72,.53],[.8,.51],[.88,.46],[.95,.48],[1,.43]],
    [[0,.52],[.06,.56],[.139,.457],[.17,.486],[.21,.56],[.28,.61],[.35,.63],[.41,.69],[.5,.67],[.57,.7],[.7,.6],[.76,.62],[.86,.53],[.935,.5],[1,.51]],
    [[0,.59],[.12,.64],[.19,.62],[.32,.68],[.40,.75],[.47,.74],[.51,.71],[.56,.72],[.64,.65],[.69,.61],[.75,.56],[.78,.57],[.845,.487],[.88,.51],[.95,.57],[1,.56]],
    [[0,.55],[.065,.595],[.14,.66],[.2,.70],[.25,.695],[.31,.72],[.41,.8],[.48,.82],[.55,.8],[.7,.72],[.79,.71],[.89,.61],[.95,.58],[1,.53]],
    [[0,.72],[.07,.70],[.15,.74],[.25,.82],[.32,.84],[.38,.89],[.52,.8],[.60,.785],[.66,.74],[.745,.68],[.83,.69],[.92,.63],[1,.62]],
    [[0,.66],[.075,.72],[.14,.735],[.24,.81],[.34,.85],[.48,.89],[.58,.88],[.72,.82],[.81,.8],[.9,.775],[.97,.71],[1,.695]]
  ];
  const day = [
    [202,205,199],[169,177,173],[123,135,134],[89,104,105],
    [59,76,78],[34,49,53],[15,26,30]
  ];
  const night = [
    [64,81,94],[55,72,85],[41,57,71],[29,44,57],
    [19,33,47],[13,23,35],[6,14,23]
  ];
  const haze = [.88,.85,.86,.8,.64,.41,.035];
  const forest = [0,0,0,.008,.017,.029,.064];
  const layers = [];
  let w, h, scale, dpr, portrait;
  let dark = root.dataset.theme === "dark";
  let dusk = Number(dark), targetDusk = dusk;
  const disc = { x: 0, y: 0, radius: 0, baseX: 0, baseY: 0 };

  function heightAt(layer, x) {
    const points = ridges[layer];
    const i = points.findIndex(p => p[0] > x);
    const [x0, y0] = points[Math.max(0, i === -1 ? points.length - 2 : i - 1)];
    const [x1, y1] = points[Math.max(1, i === -1 ? points.length - 1 : i)];
    const base = mix(y0, y1, clamp((x - x0) / (x1 - x0)));
    const nx = x * Math.min(1.55, w / h);
    const key = 17 * layer;
    let detail = 0;
    for (let k = 0, f = 12, a = .029; k < 8; k++, f *= 2.13, a *= .57) {
      detail += noise(nx * f + 19, key + k) * a;
    }
    const bias = portrait ? .043 * (1 - layer / 7) : 0;
    return base + bias + detail * (1 - .075 * layer);
  }

  function pine(ctx, x, y, size, ink) {
    const lean = (random() - .5) * size * .18;
    const width = (.09 + random() * .12) * size;
    ctx.beginPath();
    ctx.moveTo(x - size * .018, y + size * .15);
    ctx.lineTo(x + lean, y - size);
    ctx.lineTo(x + size * .018, y + size * .15);
    for (const side of [-1, 1]) {
      for (let j = .055; j < .94; j += .025 + random() * .085) {
        const ry = y - size * (1 - j);
        const rx = x + (1 - j) * lean;
        const dx = side * width * Math.pow(j, .7) * (.4 + .7 * random());
        const drop = Math.abs(dx) * (.5 + random() * .7);
        ctx.moveTo(rx - side * .4, ry - size * .045);
        ctx.lineTo(rx + dx * .8, ry + drop * .65);
        ctx.lineTo(rx + dx, ry + drop * .5);
        ctx.lineTo(rx + dx * .72, ry + drop);
        ctx.lineTo(rx + dx * .48, ry + drop * .82);
        ctx.lineTo(rx + dx * .33, ry + drop * 1.1);
        ctx.lineTo(rx, ry + size * .07);
      }
    }
    ctx.fillStyle = ink;
    ctx.fill();
  }

  // Each flight starts on one visible ridge. The grains at its edge gather
  // into the actual outline of the first upstroke before the wings move.
  function swallow(lift) {
    const path = new Path2D();
    const reach = 1 - .19 * lift * lift;
    const left = -.9 * lift, right = -1.1 * lift;
    // Wind both wings in the same direction as the body so they overlap
    // without cutting a seam through the shoulder.
    path.moveTo(.035, -.115);
    path.bezierCurveTo(-.38, left * .75 - .21, -.5, left - .08, -reach, left);
    path.quadraticCurveTo(-.56, left * .66 + .025, -.38, left * .44 + .06);
    path.quadraticCurveTo(-.19, left * .17 + .085, -.055, .11);
    path.closePath();
    path.moveTo(.045, .11);
    path.quadraticCurveTo(.19, right * .17 + .085, .38, right * .44 + .06);
    path.quadraticCurveTo(.56, right * .66 + .025, reach, right);
    path.bezierCurveTo(.5, right - .08, .38, right * .75 - .21, .1, -.115);
    path.closePath();
    // A tapered body, short beak and the two long tail feathers.
    path.moveTo(.34, -.16);
    path.lineTo(.24, -.18);
    path.bezierCurveTo(.12, -.3, -.04, -.12, -.12, .07);
    path.quadraticCurveTo(-.19, .22, -.55, .44);
    path.lineTo(-.14, .285);
    path.lineTo(-.24, .57);
    path.quadraticCurveTo(-.05, .27, .11, .11);
    path.quadraticCurveTo(.23, .01, .25, -.1);
    path.closePath();
    return path;
  }

  // Sample once in local wing coordinates, independently of the device scale.
  const imprint = document.createElement("canvas").getContext("2d");
  const openWings = swallow(.74);
  const feather = [];
  for (let i = 0; i < 1800; i++) {
    const x = random() * 2 - 1;
    const y = random() * 1.6 - 1;
    if (imprint.isPointInPath(openWings, x, y)) feather.push({ x, y });
  }

  const flights = [];
  let lastFlight = -5, lastGrove = -1;
  function liftFlock(x, y, direction, count) {
    // A click after a hover should not produce two flocks on top of each other.
    if (flights.length >= 10 || (elapsed - lastFlight < .75 && Math.abs(x - lastGrove) < w * .12)) return;
    const origin = Math.min(.91, Math.max(.09, x / w));
    const dir = origin < .32 ? 1 : origin > .68 ? -1 : direction;
    const span = Math.min(w, h * 1.5);
    const destination = origin + dir * (.43 + .09 * random());
    const ridge = [3, 4, 5, 6].reduce((best, k) =>
      Math.abs(heightAt(k, origin) * h - y) < Math.abs(heightAt(best, origin) * h - y) ? k : best);
    const depth = ridge * ridge * .6 - 6;
    const spacing = Math.min(span * .048, h * .047);
    const rows = Math.floor(count / 2);
    const margin = (portrait ? .423 : .465) * h + spacing * (rows + .3);
    const duration = 4.4 + random() * .4;
    lastFlight = elapsed;
    lastGrove = x;
    // The lead bird is nearest. The rest leave in pairs at different heights.
    for (let i = 0; i < count && flights.length < 10; i++) {
      const row = Math.ceil(i / 2);
      const side = i % 2 ? -1 : 1;
      const offset = row ? row * .013 + side * .011 : 0;
      const start = origin - dir * (offset + .012 * (random() - .5)) * span / w;
      const startX = start * w - shiftX * depth;
      const startY = h * heightAt(ridge, start) - shiftY * depth * .45;
      const radius = Math.min(31, Math.max(17, span * .026)) * (i ? .56 + random() * .25 : 1);
      const grains = [];
      for (let j = 0; j < 120; j++) {
        const tip = feather[Math.floor(random() * feather.length)];
        const offset = (random() - .5) * radius * 2.5;
        grains.push({
          x: startX + offset,
          y: heightAt(ridge, start + offset / w) * h - shiftY * depth * .45 + random() * 5,
          wingX: tip.x * radius * dir,
          wingY: tip.y * radius,
          curl: (random() - .5) * radius,
          delay: random() * .24,
          size: .7 + 1.5 * random()
        });
      }
      flights.push({
        startX, startY, radius, dir, grains, margin,
        birth: elapsed + i * .13 + random() * .045,
        duration: duration + random() * .12,
        endX: destination * w,
        level: side * row * spacing * (.93 + random() * .14),
        trailing: row * dir * spacing * (.86 + random() * .38),
        speed: 12 + random() * 4
      });
    }
  }

  function fly() {
    wind.fillStyle = dark ? "#fff4d7" : "#111b1c";
    for (let i = flights.length - 1; i >= 0; i--) {
      const b = flights[i];
      const age = elapsed - b.birth;
      if (age <= 0) continue;
      const t = age / b.duration;
      if (t >= 1) {
        flights.splice(i, 1);
        continue;
      }
      // The leader crosses the valley below the title. Each pair has
      // its own flight level, then the flock closes up in the distance.
      const climb = 1 - (1 - t) ** 5;
      const far = smooth((t - .55) / .45);
      const spread = climb * (1 - far * .65);
      const x = mix(b.startX, b.endX, t * (.72 + .28 * t)) - b.trailing * spread;
      const centre = smooth(((portrait ? .62 : .36) - Math.abs(x / w - .5)) / .19);
      const pass = mix(.34 * h, b.margin, centre);
      const level = mix(pass, Math.max(pass, .5 * h), far);
      const sway = Math.sin(age * 3 + b.speed) * Math.sin(Math.PI * t);
      const y = mix(b.startY, level, climb) + b.level * spread + sway * 7;
      const fold = smooth((age - .48) / .21);
      const angle = (-.18 * Math.sin(t * tau) + .135 * sway) * fold;
      const r = b.radius * (1 - .83 * smooth((t - .22) / .78));
      if (fold < 1) {
        for (const p of b.grains) {
          const f = smooth((age - p.delay) / .33);
          const bend = Math.sin(Math.PI * f);
          wind.globalAlpha = (.2 + .74 * f) * (1 - fold) * smooth(age / .095);
          const gx = mix(p.x, x + p.wingX, f) + bend * (p.curl + b.dir * r * .42);
          const gy = mix(p.y, y + p.wingY, f) - bend * r * .4;
          wind.fillRect(gx, gy, p.size, p.size);
        }
      }
      if (!fold) continue;
      const flight = Math.max(0, age - .75);
      const glide = smooth((flight - 1.1) / .9);
      const lift = mix(.19 + .55 * Math.cos(flight * b.speed), .27 + .12 * Math.sin(flight * 4), glide);
      wind.save();
      wind.translate(x, y + lift * 1.6);
      wind.scale(b.dir * r, r);
      wind.rotate(angle);
      wind.globalAlpha = fold * (1 - smooth((t - .66) / .34));
      wind.fill(swallow(lift));
      wind.restore();
    }
    wind.globalAlpha = 1;
  }

  // Read the same outlines the visitor sees. Each ink grain shares a release
  // time with its patch of the letter, so the moving edge never reveals a copy.
  const word = document.querySelector(".lettering");
  const titleInk = document.getElementById("letter-ink")?.getContext("2d");
  const subtitle = document.querySelector(".intro p");
  const smooth = value => {
    const t = clamp(value);
    return t * t * (3 - 2 * t);
  };
  const idleDelay = 5;
  const departureSeconds = 3.8, returnSeconds = 1.12;
  let wordPrint, quiet = 0, phase = 0, rate = 0;
  function prepareWord() {
    const box = word.getBoundingClientRect();
    const { width, height } = word.viewBox.baseVal;
    const stamp = document.createElement("canvas");
    stamp.width = width * 2;
    stamp.height = height * 2;
    const pen = stamp.getContext("2d");
    const color = getComputedStyle(word).color;
    pen.fillStyle = color;
    pen.scale(2, 2);
    for (const path of word.querySelectorAll("path")) {
      pen.save();
      const translate = path.transform.baseVal[0]?.matrix;
      if (translate) pen.transform(translate.a, translate.b, translate.c, translate.d, translate.e, translate.f);
      pen.fill(new Path2D(path.getAttribute("d")), path.getAttribute("fill-rule") || "nonzero");
      pen.restore();
    }
    const pixels = pen.getImageData(0, 0, stamp.width, stamp.height);
    const alpha = new Uint8Array(stamp.width * stamp.height);
    const births = new Float32Array(alpha.length);
    const points = [];
    const oldSeed = seed;
    seed = 1009;
    for (let i = 0; i < alpha.length; i++) {
      alpha[i] = pixels.data[i * 4 + 3];
      if (!alpha[i]) continue;
      const u = (i % stamp.width + .5) / stamp.width;
      const v = (Math.floor(i / stamp.width) + .5) / stamp.height;
      const trail = noise(7 * u, 3 * v);
      const birth = .04 + .263 * (1 - u) + .115 * (1 - v)
        + .033 * trail + .018 * noise(u * 39, v * 12) + .043 * random();
      births[i] = birth;
      if (random() > .105 || alpha[i] < 90) continue;
      const end = .2 + .6 * u + .12 * trail + .17 * (random() - .5);
      const ridge = 2 + Math.floor(random() * 4);
      points.push({
        x: box.left + box.width * u,
        y: box.top + box.height * v,
        endX: end * w,
        endY: h * (heightAt(ridge, end) + random() * .07),
        birth, duration: .99 - birth - .24 * random() ** 2,
        bend: .07 + .065 * trail + .035 * (random() - .5),
        curl: 6 * v + 3 * u + random() * 1.4,
        size: (.52 + 1.38 * random() ** 2) * Math.min(1.2, Math.sqrt(box.width / 385))
      });
    }
    seed = oldSeed;
    return { box, color, stamp, pen, pixels, alpha, births, points };
  }

  function wake() { quiet = 0; }
  function restoreWord() {
    wake();
    if (!titleInk || !phase) return;
    phase = rate = 0;
    word.style.removeProperty("opacity");
    subtitle.style.removeProperty("opacity");
    titleInk.clearRect(0, 0, w, h);
  }

  function lettering(dt) {
    if (!titleInk || paused || document.body.hasAttribute("data-art")) return;
    quiet += dt;
    const leaving = quiet > idleDelay;
    if ((!leaving && phase === 0) || (leaving && phase === 1)) return;
    // Ease the speed itself through zero on interruption. Activity during
    // the return only postpones the next departure, never restarts the trip.
    const speed = leaving ? 1 / departureSeconds : -1 / returnSeconds;
    rate = mix(rate, speed, 1 - Math.exp(-dt * 13));
    const next = phase + dt * rate;
    if (next <= 0) return restoreWord();
    phase = clamp(next);
    if (phase === 1) rate = 0;
    wordPrint ??= prepareWord();
    const { box, color, stamp, pen, pixels, alpha, births, points } = wordPrint;
    titleInk.clearRect(0, 0, w, h);
    word.style.opacity = 0;
    subtitle.style.opacity = 1 - smooth(phase / .14);
    if (phase === 1) return;

    if (phase < .58) {
      for (let i = 0; i < alpha.length; i++) {
        if (alpha[i]) pixels.data[i * 4 + 3] = alpha[i] * (1 - smooth((phase - births[i]) / .045));
      }
      pen.putImageData(pixels, 0, 0);
      titleInk.drawImage(stamp, box.left, box.top, box.width, box.height);
    }
    titleInk.fillStyle = color;
    const span = Math.min(w, h * 1.45);
    for (const p of points) {
      const t = (phase - p.birth) / p.duration;
      if (t <= 0 || t >= 1) continue;
      const fall = smooth(t);
      const drift = Math.sin(Math.PI * t);
      const eddy = p.curl + 6 * t + elapsed * .52;
      const x = mix(p.x, p.endX, fall) + drift * span * (p.bend + .032 * Math.sin(eddy));
      const y = mix(p.y, p.endY, fall) + drift * h * (.047 * Math.cos(eddy) - .036);
      titleInk.globalAlpha = smooth(t * 14) * (1 - smooth((t - .71) / .29)) * .88;
      titleInk.fillRect(x, y, p.size, p.size);
    }
    titleInk.globalAlpha = 1;
  }

  const profiles = [];
  const paperMist = [246,245,238], nightMist = [107,130,146];
  function inkPixel(data, offset, ink, mist, depth, relief, contrast, grain, alpha, haze) {
    const density = clamp(depth + relief);
    const wash = haze * density;
    const scatter = relief * (1 - density) * contrast + 7 * grain;
    data[offset] = mix(ink[0], mist[0], wash) + scatter;
    data[offset + 1] = mix(ink[1], mist[1], wash) + scatter;
    data[offset + 2] = mix(ink[2], mist[2], wash) + scatter;
    data[offset + 3] = alpha;
  }

  function paintRidge(layer) {
    const group = layers[layer];
    const [canvas, shadow] = group.children;
    const width = Math.ceil((w + 80) * scale);
    const profile = new Float32Array(width);
    const maxTree = Math.min(w * 1.35, h) * forest[layer];
    let top = h;
    for (let x = 0; x < width; x++) {
      profile[x] = h * heightAt(layer, (x / scale - 40) / w);
      top = Math.min(top, profile[x]);
    }
    top = Math.floor(top - maxTree * 1.7 - 5);
    profiles[layer] = profile;
    canvas.width = width;
    canvas.height = Math.ceil((h - top + 30) * scale);
    canvas.style.cssText = 'width:' + width / scale + 'px;height:' + canvas.height / scale + 'px;left:-40px;bottom:-30px';
    const ctx = canvas.getContext("2d");
    shadow.width = canvas.width;
    shadow.height = canvas.height;
    shadow.style.cssText = canvas.style.cssText;
    const shade = shadow.getContext("2d");
    const daylight = day[layer], moonlight = night[layer];
    const depth = h * (.135 + .018 * layer);
    const local = 1 / (scale * Math.min(h, 1100));
    const image = ctx.createImageData(width, canvas.height);
    const dim = shade.createImageData(width, canvas.height);
    // Downhill striations, fine dry brush and banks of horizontal mist.
    // The next solid ridge covers the unpainted interior below the visible strip.
    for (let x = 0; x < width; x++) {
      const start = (profile[x] - top) * scale;
      const end = layer === 6 ? canvas.height : Math.min(canvas.height, Math.ceil((h *
        heightAt(layer + 1, (x / scale - 40) / w) + 75 - top) * scale));
      const u = x * local + layer * 7.39;
      const slope = (noise(u * 6, 17) + .2) * .72;
      const cliff = noise(u * 12, 11);
      for (let y = Math.floor(start); y < end; y++) {
        const t = (y - start) / (scale * depth);
        const v = y * local;
        const fine = noise(u * 110, v * 110);
        const cloud = noise(u * 6 + fine * .025, v * 25) * .18 + noise(u * 16, v * 66) * .08;
        const flow = u + v * slope + .013 * noise(u * 30, v * 14) + .003 * fine;
        const rock = noise(flow * 74, v * 11) * .48 + noise(flow * 220, v * 38) * .23
          + fine * .16 + cliff * .28;
        const grain = random() - .5;
        // Both exposures share the same rock, wash and paper grain.
        const relief = rock + grain * .65;
        const offset = 4 * (y * width + x);
        const alpha = y < start ? 255 * (y + 1 - start) : 255;
        const mist = t * .95 + cloud - .045;
        inkPixel(image.data, offset, daylight, paperMist, mist, relief * .19, 96, grain, alpha, haze[layer]);
        inkPixel(dim.data, offset, moonlight, nightMist, mist, relief * .081, 60, grain, alpha, haze[layer]);
      }
    }
    ctx.putImageData(image, 0, 0);
    shade.putImageData(dim, 0, 0);
    if (!maxTree) return;
    ctx.scale(scale, scale);
    shade.scale(scale, scale);
    const color = 'rgb(' + daylight.join(',') + ')';
    const darkColor = 'rgb(' + moonlight.join(',') + ')';
    const spacing = Math.max(.95, maxTree * .075);
    for (let x = 0; x < width - 1; x += (random() + .35) * spacing * scale) {
      const cluster = .57 + .4 * noise(x * local * 22, layer);
      const size = (.18 + random() ** 2 * 1.3) * cluster * maxTree;
      const y = profile[Math.floor(x)] - top + 1;
      const treeSeed = seed;
      pine(ctx, x / scale, y, size, color);
      seed = treeSeed;
      pine(shade, x / scale, y, size, darkColor);
    }
  }

  function paint() {
    w = scene.clientWidth;
    h = scene.clientHeight;
    if (!w || !h) return;
    sun.style.transform = "none";
    const box = sun.getBoundingClientRect();
    disc.radius = box.width / 2;
    disc.baseX = box.left + disc.radius;
    disc.baseY = box.top + disc.radius;
    portrait = h >= w;
    dpr = window.devicePixelRatio || 1;
    scale = Math.min(dpr, 2, 2000 / w, 1650 / h);
    seed = 847;
    wordPrint = null;
    for (const ctx of [wind, birds, titleInk]) {
      if (!ctx) continue;
      ctx.canvas.width = Math.floor(w * scale);
      ctx.canvas.height = Math.floor(h * scale);
      ctx.scale(scale, scale);
    }
    for (let i = 0; i < ridges.length; i++) {
      if (!layers[i]) {
        const layer = document.createElement("div");
        layer.className = "ridge";
        layer.append(document.createElement("canvas"), document.createElement("canvas"));
        scene.insertBefore(layer, wind.canvas);
        layers.push(layer);
      }
      paintRidge(i);
    }
    root.classList.add("animated");
  }

  // Render the soft edges once. Each fog bank drifts behind a different treeline.
  function fogBank(index, ridge) {
    const bank = document.createElement("canvas");
    const ctx = bank.getContext("2d");
    bank.width = 600;
    bank.height = 90;
    const image = ctx.createImageData(bank.width, bank.height);
    const data = image.data;
    for (let x = 0; x < bank.width; x++) {
      const centre = 42 + noise(x / 55, index) * 18;
      for (let y = 0; y < bank.height; y++) {
        const stripe = 1 - Math.abs(centre - y) / 40;
        const strength = noise(x / 72, y / 14 + index) + .46 * noise(x / 24, y / 5) + .35;
        const i = (x + y * bank.width) * 4;
        data[i] = 247;
        data[i + 1] = 248;
        data[i + 2] = 245;
        data[i + 3] = 100 * clamp(stripe * strength) * clamp(stripe);
      }
    }
    ctx.putImageData(image, 0, 0);
    bank.className = "fog";
    bank.style.top = (47 + index * 10) + "%";
    scene.insertBefore(bank, layers[ridge]);
    return bank;
  }

  // One reversible two-second timeline. The disc swaps behind the ridge,
  // with a brief interval of clear twilight between sunset and moonrise.
  const transitionSeconds = 2;
  const afterglow = document.createElement("div");
  afterglow.className = "afterglow";
  const skyStops = [
    // progress, zenith, sky behind the name, horizon
    [0,   [246,244,236], [246,244,236], [246,244,236]],
    [.23, [221,213,202], [250,220,188], [255,175,112]],
    [.40, [142,145,170], [232,167,144], [255,146,88]],
    [.54, [52,61,91],    [109,97,122],  [240,146,117]],
    [.72, [26,37,57],    [47,63,90],    [115,125,154]],
    [1,   [22,31,41],    [22,31,41],    [22,31,41]]
  ];
  function colorBetween(a, b, f) {
    return 'rgb(' + a.map((v, i) => Math.round(mix(v, b[i], f))).join(',') + ')';
  }

  function lightScene() {
    const next = skyStops.findIndex(stop => stop[0] >= dusk);
    const a = skyStops[Math.max(0, next - 1)], b = skyStops[next];
    const f = next ? (dusk - a[0]) / (b[0] - a[0]) : 0;
    const color = i => colorBetween(a[i], b[i], f);
    const warmth = smooth(dusk / .37) * (1 - smooth((dusk - .37) / .32));
    const glow = `radial-gradient(ellipse 52% 38% at ${disc.baseX}px 57%, rgba(255,192,106,${warmth * .68}), transparent)`;
    scene.style.background = glow + ', linear-gradient(' + color(1) + ', ' + color(2) + ' 34%, ' + color(3) + ' 56%)';
    afterglow.style.opacity = warmth;
    // The foreground loses daylight first. Distant peaks hold the last light.
    layers.forEach((group, i) => {
      const shade = smooth((dusk - .31 + i * .042) / .55);
      group.lastElementChild.style.opacity = shade;
      group.firstElementChild.style.visibility = shade === 1 ? "hidden" : "visible";
    });
    fog.forEach((bank, i) => {
      bank.style.opacity = 1 - .65 * smooth((dusk - .33 + i * .07) / .5);
    });
    // The sky at the masthead goes dark slightly before the valley.
    root.toggleAttribute("data-twilight", dusk >= .435 && dusk < .5);
    if (dark !== (dusk >= .5)) {
      dark = dusk >= .5;
      root.dataset.theme = dark ? "dark" : "light";
      wordPrint = null;
    }
    sun.style.opacity = 1 - smooth((.12 - Math.abs(dusk - .5)) / .085);
  }

  function positionDisc() {
    const descent = smooth(Math.min(dusk, 1 - dusk) / .47) ** 1.32;
    disc.x = disc.baseX + shiftX * 8 + (dark ? -1 : 1) * disc.radius * .18 * descent;
    disc.y = disc.baseY + shiftY * 4 + (disc.radius + .105 * h) * descent;
    sun.style.transform = 'translate(' + (disc.x - disc.baseX) + 'px,' + (disc.y - disc.baseY) + 'px)';
  }

  // Restrict the backlight to the part of the disc visible above all ridges.
  // Source-atop preserves even a partial wing, its soft edge and flight opacity.
  function silhouette() {
    if (!flights.length || Math.abs(dusk - .5) < .035) return;
    const { x, y, radius } = disc;
    wind.save();
    wind.beginPath();
    wind.arc(x, y, radius, 0, tau);
    wind.clip();
    wind.beginPath();
    wind.moveTo(x - radius, 0);
    for (let px = Math.floor(x - radius); px <= Math.ceil(x + radius); px++) {
      let horizon = h;
      for (let i = 0; i < profiles.length; i++) {
        const depth = i * i * .6 - 6;
        const column = Math.floor((px + shiftX * depth + 40) * scale);
        horizon = Math.min(horizon, profiles[i][column] - shiftY * depth * .45);
      }
      wind.lineTo(px, horizon);
    }
    wind.lineTo(x + radius, 0);
    wind.globalCompositeOperation = "source-atop";
    wind.fillStyle = "#080d12";
    wind.fill();
    wind.restore();
  }

  const flock = [
    [-.085, .014, .46], [-.055, -.022, .7], [-.03, .042, .54],
    [0, -.006, 1], [.027, -.054, .62], [.05, .022, .73], [.075, -.019, .4]
  ];
  const stars = Array.from({length: 155}, () => [random(), random() * .62, random()]);
  function sky() {
    birds.clearRect(0, 0, w, h);
    if (dusk > .45) {
      for (const [x,y,size] of stars) {
        if (Math.hypot(x * w - disc.x, y * h - disc.y) < disc.radius + 1) continue;
        birds.globalAlpha = smooth((dusk - .45 - (1 - size) * .27) / .28);
        birds.fillStyle = 'rgba(255,250,211,' + (.48 + .36 * Math.cos(x * 45 + elapsed * size)) + ')';
        birds.beginPath();
        birds.arc(x * w, y * h, .32 + size * .8, 0, tau);
        birds.fill();
      }
    }
    birds.globalAlpha = 1;
    const flight = elapsed * .152;
    const power = smooth(sinceGust / .55) * Math.exp(-sinceGust * .92);
    const centre = portrait ? .266 : w < 800 ? .157 : .218;
    const groupX = (centre + .028 * Math.sin(flight)) * w + shiftX * 12;
    const groupY = (.342 + (portrait ? .107 : -.02) + .024 * Math.cos(flight * .72)) * h;
    const span = Math.min(w * (portrait ? 1.5 : 1), h * 1.7);
    birds.fillStyle = dark ? "#f3ede1" : "#1d2423";
    flock.forEach(([dx,dy,size], i) => {
      const t = elapsed * (3 + size) + i * 8;
      const angle = Math.sin(t * .45) * .22 + dy * 5;
      const flap = .28 + Math.sin(t) * (.48 + .22 * Math.sin(t * .63));
      const x = groupX + (dx + .008 * Math.sin(t * .18)) * span;
      const y = groupY + dy * h * (portrait ? .56 : 1) + 5 * Math.cos(t * .41) - (portrait ? 17 : 42) * power * size;
      const r = Math.max(7, Math.min(13, span * .009)) * size;
      birds.save();
      birds.translate(x, y);
      birds.rotate(angle);
      birds.scale(r, r);
      birds.beginPath();
      birds.moveTo(-1,-flap);
      birds.quadraticCurveTo(-.52,-flap * .9 - .19,0,-.02);
      birds.quadraticCurveTo(.48,-flap - .16,1,-flap * 1.26);
      birds.quadraticCurveTo(.35,-flap * .52,0,.22);
      birds.quadraticCurveTo(-.41,-flap * .73,-1,-flap);
      birds.fill();
      birds.restore();
    });
  }

  const dust = Array.from({ length: 155 }, () => [random(), random(), random()]);
  function breeze() {
    wind.clearRect(0, 0, w, h);
    fly();
    silhouette();
    const rush = Math.exp(-sinceGust * 1.1);
    wind.fillStyle = "#fff9e2";
    for (const [u, v, d] of dust) {
      if (portrait && u > .65) continue;
      const x = ((u / (portrait ? .65 : 1) + distance * (.018 + .032 * d)) % 1) * w;
      const y = (.58 + v * .37 + .023 * Math.sin(13 * u + elapsed * d) - rush * d * .08) * h;
      wind.globalAlpha = .08 + d * .52 * (.5 + .5 * Math.cos(elapsed * .89 + u * 43));
      wind.beginPath();
      wind.arc(x, y, d * 1.35 + .25, 0, tau);
      wind.fill();
    }
    wind.globalAlpha = 1;
  }

  const sun = scene.querySelector(".sun");
  let frame = 0, last = 0, elapsed = 0, distance = 0, sinceGust = 12;
  let targetX = 0, targetY = 0, shiftX = 0, shiftY = 0;
  let paused = reduced.matches;
  const onCover = () => !document.hidden && !document.querySelector(".sheet:target");
  function draw(dt) {
    elapsed += dt;
    sinceGust += dt;
    if (sinceGust > 2.6 && gust.hasAttribute("data-blowing")) {
      gust.removeAttribute("data-blowing");
      status.textContent = "";
    }
    distance += dt * (1 + 18 * Math.exp(-sinceGust * 1.4));
    const ease = 1 - Math.exp(-dt * 4);
    shiftX += (targetX - shiftX) * ease;
    shiftY += (targetY - shiftY) * ease;
    layers.forEach((layer, i) => {
      const depth = i * i * .6 - 6;
      layer.style.transform = 'translate3d(' + (-shiftX * depth) + 'px,' + (-shiftY * depth * .45) + 'px,0)';
    });
    positionDisc();
    fog.forEach((bank, i) => {
      bank.style.transform = 'translateX(' + (Math.sin(distance * .092 + i * 7) * 13) + '%)';
    });
    sky();
    breeze();
    lettering(dt);
  }
  function animate(now) {
    const moving = dusk !== targetDusk || flights.length > 0 || sinceGust < 3 || (phase > 0 && phase < 1);
    if (!last || now - last >= 1000 / (moving ? 65 : 32)) {
      const dt = last ? (now - last) / 1000 : 0;
      if (dusk !== targetDusk) {
        dusk = clamp(dusk + (targetDusk ? 1 : -1) * dt / transitionSeconds);
        lightScene();
      }
      draw(Math.min(.065, dt));
      last = now;
    }
    frame = requestAnimationFrame(animate);
  }
  function refresh() {
    cancelAnimationFrame(frame);
    last = 0;
    const label = paused ? "Play animation" : "Pause animation";
    motion.title = label;
    motion.setAttribute("aria-label", label);
    motion.toggleAttribute("data-paused", paused);
    gust.disabled = paused;
    const visible = onCover();
    if (paused || reduced.matches || !visible) dusk = targetDusk;
    lightScene();
    if (paused || !visible) restoreWord();
    if (!visible) {
      flights.length = 0;
      lastFlight = elapsed - 5;
      positionDisc();
      sky();
      breeze();
      return;
    }
    draw(0);
    if (!paused) frame = requestAnimationFrame(animate);
  }

  paper();
  paint();
  scene.insertBefore(afterglow, layers[3]);
  const fog = [fogBank(0, 3), fogBank(1, 4), fogBank(2, 6)];
  refresh();

  let sizing;
  window.addEventListener("resize", () => {
    clearTimeout(sizing);
    sizing = setTimeout(() => {
      if (scene.clientWidth === w && scene.clientHeight === h && dpr === (window.devicePixelRatio || 1)) return;
      flights.length = 0;
      paint();
      refresh();
    }, 125);
  });
  new MutationObserver(() => {
    targetDusk = Number(themeButton.getAttribute("aria-pressed") === "true");
    if (paused || reduced.matches || !onCover()) refresh();
  }).observe(themeButton, { attributes: true, attributeFilter: ["aria-pressed"] });
  if (titleInk) {
    for (const event of ["pointermove", "pointerdown", "keydown", "focusin", "wheel"]) {
      document.addEventListener(event, wake, { passive: true });
    }
    new MutationObserver(() => {
      // Keep the visible grains still while the interface fades. Restore the
      // original outlines only once the visitor leaves landscape-only mode.
      if (!document.body.hasAttribute("data-art")) restoreWord();
    }).observe(document.body, { attributes: true, attributeFilter: ["data-art"] });
  }
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("hashchange", refresh);
  reduced.addEventListener("change", () => {
    paused = reduced.matches;
    refresh();
  });
  motion.addEventListener("click", () => {
    paused = !paused;
    refresh();
  });
  let prevX, prevY;
  function brush(event) {
    if (paused || !onCover() || event.target.closest("a,button,summary")) {
      prevX = prevY = undefined;
      return;
    }
    const { clientX: x, clientY: y } = event;
    targetX = x / w * 2 - 1;
    targetY = y / h * 2 - 1;
    if (prevX != null && Math.hypot(x - prevX, y - prevY) < 16) return;
    const dir = prevX == null ? (x < w / 2 ? 1 : -1) : Math.sign(x - prevX) || 1;
    prevX = x;
    prevY = y;
    if (event.type === "pointerdown" || y < .3 * h) return;
    const horizon = Math.min(heightAt(0, x / w), heightAt(1, x / w), heightAt(2, x / w));
    if (y < h * horizon - 16) return;
    const rest = elapsed - lastFlight;
    if (rest > 1.2 && (rest > 3.5 || Math.abs(x - lastGrove) > w * .16)) {
      liftFlock(x, y, dir, 3);
    }
  }
  document.addEventListener("pointermove", brush);
  document.addEventListener("pointerdown", brush);
  document.documentElement.addEventListener("pointerleave", () => {
    targetX = targetY = 0;
    prevX = prevY = undefined;
  });
  document.addEventListener("click", event => {
    if (paused || !onCover() || event.target.closest("a,button,summary") || !window.getSelection()?.isCollapsed) return;
    sinceGust = 0;
    const { clientX: x, clientY: y } = event;
    if (Math.hypot(x - disc.x, y - disc.y) <= disc.radius) {
      // A tap on the light calls birds from the trees to its right.
      liftFlock(disc.x + .12 * w, .67 * h, -1, 3);
    } else {
      liftFlock(x, y, x < w / 2 ? 1 : -1, 5);
    }
  });
  gust.addEventListener("click", () => {
    sinceGust = 0;
    gust.setAttribute("data-blowing", "");
    status.textContent = "A flock of swallows rises from the trees.";
    liftFlock(.32 * w, .74 * h, 1, 7);
  });
})();
