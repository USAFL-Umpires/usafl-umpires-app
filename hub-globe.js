/* The globe in the Nationals 2027 sign-up. Land is drawn as dots (hub-land.js), the flight is a great circle
   from the umpire's home airport to Cincinnati, and the camera follows the plane. It only draws while something
   is moving, and jumps straight to the end state when the device asks for reduced motion. */
window.HubGlobe = function (canvas) {
  "use strict";
  const ctx = canvas.getContext("2d"), RAD = Math.PI / 180;
  const vec = (lon, lat) => { const a = lon * RAD, b = lat * RAD, c = Math.cos(b); return [c * Math.sin(a), Math.sin(b), c * Math.cos(a)]; };
  const lonlat = (v) => [Math.atan2(v[0], v[2]) / RAD, Math.asin(Math.max(-1, Math.min(1, v[1]))) / RAD];
  const slerp = (a, b, t) => {
    const d = Math.acos(Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))), s = Math.sin(d) || 1;
    const x = Math.sin((1 - t) * d) / s, y = Math.sin(t * d) / s;
    return [a[0] * x + b[0] * y, a[1] * x + b[1] * y, a[2] * x + b[2] * y];
  };
  const raw = window.HUB_LAND, land = new Float32Array((raw.length / 2) * 3);
  for (let i = 0, k = 0; i < raw.length; i += 2) { const v = vec(raw[i] / 10, raw[i + 1] / 10); land[k++] = v[0]; land[k++] = v[1]; land[k++] = v[2]; }

  const CVG = [-84.67, 39.05];
  // now = what is on screen, to = where it's heading
  let from = [134, -27], now = { lon: 134, lat: -27, zoom: 1, t: 0 }, to = Object.assign({}, now), start = null, t0 = 0, ms = 0, raf = 0;
  let cities = [], picked = "", showRoute = false, colors = {}, W = 0, H = 0, R = 0;

  const readColors = () => { const c = getComputedStyle(canvas); ["--globe-land", "--globe-sea", "--ink", "--brand", "--bg", "--ink-3"].forEach((k) => { colors[k] = c.getPropertyValue(k).trim(); }); };
  function size() {
    const r = canvas.getBoundingClientRect(), d = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; canvas.width = W * d; canvas.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    R = +canvas.dataset.r * Math.min(W, H * 1.15) || Math.min(W, H) / 2;
  }
  const near = (a, b) => { let d = b - a; while (d > 180) d -= 360; while (d < -180) d += 360; return a + d; }; // shortest way round

  function draw() {
    if (!W) size();
    ctx.clearRect(0, 0, W, H);
    const r = R * now.zoom, cx = W / 2, cy = H * (+canvas.dataset.cy || 0.5);
    const sl = Math.sin(now.lon * RAD), cl = Math.cos(now.lon * RAD), sp = Math.sin(now.lat * RAD), cp = Math.cos(now.lat * RAD);
    const proj = (x, y, z, lift) => { // -> [sx, sy, depth]
      const x1 = x * cl - z * sl, z1 = x * sl + z * cl, y1 = y * cp - z1 * sp, z2 = y * sp + z1 * cp, k = r * (lift || 1);
      return [cx + x1 * k, cy - y1 * k, z2];
    };
    ctx.fillStyle = colors["--globe-sea"]; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();
    ctx.fillStyle = colors["--globe-land"];
    const dot = Math.max(1, r * 0.0062);
    for (let i = 0; i < land.length; i += 3) {
      const p = proj(land[i], land[i + 1], land[i + 2]);
      if (p[2] < 0.02 || p[0] < -4 || p[1] < -4 || p[0] > W + 4 || p[1] > H + 4) continue;
      const s = dot * (0.45 + 0.55 * p[2]); // dots shrink towards the edge, which is what makes it read as round
      ctx.beginPath(); ctx.arc(p[0], p[1], s, 0, 7); ctx.fill();
    }
    if (showRoute) {
      const a = vec(from[0], from[1]), b = vec(CVG[0], CVG[1]), lift = (t) => 1 + 0.1 * Math.sin(Math.PI * t);
      const leg = (t1, t2, style, width, dash) => {
        ctx.beginPath(); let pen = false;
        for (let i = 0; i <= 90; i++) {
          const t = t1 + ((t2 - t1) * i) / 90, v = slerp(a, b, t), p = proj(v[0], v[1], v[2], lift(t));
          if (p[2] < -0.05) { pen = false; continue; }
          pen ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); pen = true;
        }
        ctx.setLineDash(dash || []); ctx.strokeStyle = style; ctx.lineWidth = width; ctx.lineCap = "round"; ctx.stroke(); ctx.setLineDash([]);
      };
      leg(now.t, 1, colors["--ink-3"], 1.5, [1, 6]);
      if (now.t > 0.002) leg(0, now.t, colors["--brand"], 3);
      [[a, true], [b, now.t > 0.995]].forEach(([v, on]) => {
        const p = proj(v[0], v[1], v[2]); if (p[2] < 0) return;
        ctx.beginPath(); ctx.arc(p[0], p[1], 5.5, 0, 7); ctx.fillStyle = colors["--bg"]; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = on ? colors["--brand"] : colors["--ink"]; ctx.stroke();
      });
      if (now.t < 0.995) {
        const v = slerp(a, b, now.t), w = slerp(a, b, Math.min(1, now.t + 0.012));
        const p = proj(v[0], v[1], v[2], lift(now.t)), q = proj(w[0], w[1], w[2], lift(Math.min(1, now.t + 0.012)));
        ctx.save(); ctx.translate(p[0], p[1]); ctx.rotate(Math.atan2(q[1] - p[1], q[0] - p[0]));
        ctx.fillStyle = colors["--ink"]; ctx.strokeStyle = colors["--bg"]; ctx.lineWidth = 3; ctx.lineJoin = "round"; ctx.scale(1.5, 1.5);
        const plane = new Path2D("M11 0C11-1.300 9-1.600 7-1.600H2.500L-3-9h-2.500l2.800 7.400H-7.500L-9.700-4.500h-1.600L-10 0l-1.300 4.500h1.600L-7.500 1.600h4.800L-5.500 9H-3l5.500-7.400H7C9 1.600 11 1.300 11 0z");
        ctx.stroke(plane); ctx.fill(plane); ctx.restore();
      }
    }
    if (cities.length) {
      ctx.font = `600 13px "Open Sauce One", sans-serif`; ctx.textBaseline = "middle";
      cities.forEach((c) => {
        const v = vec(c.lon, c.lat), p = proj(v[0], v[1], v[2]); if (p[2] < 0.1) return;
        const on = c.id === picked; c.x = p[0]; c.y = p[1];
        ctx.beginPath(); ctx.arc(p[0], p[1], on ? 8 : 5.5, 0, 7); ctx.fillStyle = on ? colors["--brand"] : colors["--ink"]; ctx.fill();
        ctx.lineWidth = 3; ctx.strokeStyle = colors["--bg"]; ctx.stroke();
        const right = c.side !== "l" && p[0] + 18 + ctx.measureText(c.name).width < W; ctx.textAlign = right ? "left" : "right";
        ctx.lineWidth = 5; ctx.lineJoin = "round"; const tx = p[0] + (right ? 14 : -14), ty = p[1] + (c.dy || 0);
        ctx.strokeText(c.name, tx, ty); ctx.fillStyle = colors["--ink"]; ctx.fillText(c.name, tx, ty);
      });
    }
  }
  function frame(ts) {
    const k = Math.min(1, (ts - t0) / ms), e = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
    ["lon", "lat", "zoom", "t"].forEach((p) => { now[p] = start[p] + (to[p] - start[p]) * e; });
    draw(); if (api.ontick) api.ontick(now.t);
    raf = k < 1 && canvas.isConnected ? requestAnimationFrame(frame) : 0;
  }
  const api = {
    ontick: null,
    // o: { from:[lon,lat], t:0..1, zoom, at:[lon,lat] (default: follow the plane), cities, picked, route }, jump = no animation
    go(o, jump) {
      if (o.from) from = o.from; cities = o.cities || []; picked = o.picked || ""; showRoute = !!o.route;
      const at = o.at || lonlat(slerp(vec(from[0], from[1]), vec(CVG[0], CVG[1]), o.t));
      to = { lon: near(now.lon, at[0]), lat: Math.max(-55, Math.min(55, at[1])), zoom: o.zoom || 1, t: o.t || 0 };
      cancelAnimationFrame(raf); raf = 0; readColors(); size();
      if (jump || matchMedia("(prefers-reduced-motion: reduce)").matches || document.hidden) { now = Object.assign({}, to); draw(); if (api.ontick) api.ontick(now.t); return; }
      start = Object.assign({}, now); ms = o.ms || 1300; t0 = performance.now(); raf = requestAnimationFrame(frame);
    },
    hit(x, y) { const c = cities.filter((k) => k.x !== undefined).map((k) => [Math.hypot(k.x - x, k.y - y), k]).sort((a, b) => a[0] - b[0])[0]; return c && c[0] < 34 ? c[1].id : ""; },
    repaint() { readColors(); size(); draw(); },
    // Lets people spin it. On touch only sideways drags turn it, so the page still scrolls.
    spinnable() {
      let last = null, v = [0, 0], glide = 0, moved = 0;
      const turn = (dx, dy) => { const k = 160 / (R * now.zoom); now.lon = now.lon - dx * k; now.lat = Math.max(-70, Math.min(70, now.lat + dy * k)); draw(); };
      canvas.style.cursor = "grab";
      canvas.addEventListener("pointerdown", (e) => {
        if (e.button) return; cancelAnimationFrame(raf); cancelAnimationFrame(glide); raf = 0; now.t = to.t;
        last = { x: e.clientX, y: e.clientY, at: e.timeStamp, touch: e.pointerType === "touch" }; v = [0, 0]; moved = 0;
        if (!last.touch) { e.preventDefault(); canvas.setPointerCapture(e.pointerId); canvas.style.cursor = "grabbing"; }
      });
      canvas.addEventListener("pointermove", (e) => {
        if (!last) return; const dx = e.clientX - last.x, dy = last.touch ? 0 : e.clientY - last.y, dt = Math.max(1, e.timeStamp - last.at);
        moved += Math.abs(dx) + Math.abs(dy); v = [dx / dt, dy / dt]; last = Object.assign(last, { x: e.clientX, y: e.clientY, at: e.timeStamp }); turn(dx, dy);
      });
      const up = () => {
        if (!last) return; last = null; canvas.style.cursor = "grab";
        if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        let t = performance.now(); const step = (ts) => { const dt = ts - t; t = ts; v = v.map((x) => x * Math.pow(0.94, dt / 16)); turn(v[0] * dt, v[1] * dt); if (Math.hypot(v[0], v[1]) > 0.01 && canvas.isConnected) glide = requestAnimationFrame(step); };
        glide = requestAnimationFrame(step);
      };
      ["pointerup", "pointercancel", "lostpointercapture"].forEach((n) => canvas.addEventListener(n, up));
      canvas.style.touchAction = "pan-y";
      // A drag inside a link shouldn't also open it.
      canvas.addEventListener("click", (e) => { if (moved > 6) { e.preventDefault(); e.stopPropagation(); } }, true);
    },
    look(at) { api.go({ from, t: 1, at, zoom: 1, route: true, ms: 1100 }); },
    km(a) { const p = vec(a[0], a[1]), q = vec(CVG[0], CVG[1]); return Math.acos(p[0] * q[0] + p[1] * q[1] + p[2] * q[2]) * 6371; },
  };
  return api;
};
