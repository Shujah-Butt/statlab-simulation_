(function() {
  // Tab, Theme & Modal Controls
  const tabs = document.querySelectorAll('.nav-tab');
  const modules = document.querySelectorAll('.module');
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      tabs.forEach(t => t.classList.remove('active'));
      modules.forEach(m => m.classList.remove('active'));
      tab.classList.add('active');
      document.getElementById(tab.dataset.tab).classList.add('active');
      resizeAllCanvases();
      renderActive();
    });
  });

  const themeBtn = document.getElementById('themeBtn');
  themeBtn.addEventListener('click', () => {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    if (isLight) document.documentElement.removeAttribute('data-theme');
    else document.documentElement.setAttribute('data-theme', 'light');
    renderActive();
  });

  const modal = document.getElementById('aboutModal');
  document.getElementById('aboutBtn').addEventListener('click', () => modal.classList.add('open'));
  document.getElementById('closeModalBtn').addEventListener('click', () => modal.classList.remove('open'));
  modal.addEventListener('click', e => { if (e.target === modal) modal.classList.remove('open'); });

  function prepCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(200, Math.floor(rect.width));
    const h = parseInt(canvas.getAttribute('height'), 10) || 240;
    if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
      canvas.width = w * dpr;
      canvas.height = h * dpr;
    }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, w, h };
  }

  function cssVar(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  // ================= MODULE 1: CENTRAL LIMIT THEOREM =================
  const cltDistSel = document.getElementById('cltDist');
  const cltNSlider = document.getElementById('cltN');
  const cltSpeedSlider = document.getElementById('cltSpeed');
  const cltPopCanvas = document.getElementById('cltPopCanvas');
  const cltSampCanvas = document.getElementById('cltSampCanvas');

  let customBins = new Array(60).fill(0.5);
  let sampleMeans = [];
  let cltRunning = false;
  let isDrawingPop = false;

  function setPresetCustom(type) {
    for (let i = 0; i < 60; i++) {
      const x = i / 59;
      if (type === 'uniform') customBins[i] = 0.5;
      else if (type === 'skewed') customBins[i] = Math.exp(-3.2 * x);
      else if (type === 'bimodal') customBins[i] = 0.85 * Math.exp(-((x - 0.25) ** 2) / 0.012) + 0.95 * Math.exp(-((x - 0.78) ** 2) / 0.015);
      else if (type === 'normal') customBins[i] = Math.exp(-((x - 0.5) ** 2) / (2 * 0.15 * 0.15));
    }
  }
  setPresetCustom('uniform');

  function getPopStats() {
    const sum = customBins.reduce((a, b) => a + b, 0) || 1;
    const probs = customBins.map(v => v / sum);
    let mean = 0;
    for (let i = 0; i < probs.length; i++) mean += ((i + 0.5) / probs.length) * probs[i];
    let variance = 0;
    for (let i = 0; i < probs.length; i++) {
      const x = (i + 0.5) / probs.length;
      variance += ((x - mean) ** 2) * probs[i];
    }
    return { probs, mean, std: Math.sqrt(Math.max(1e-6, variance)) };
  }

  function drawOneSampleMean(n, probs) {
    const cdf = [];
    let acc = 0;
    for (const p of probs) { acc += p; cdf.push(acc); }
    cdf[cdf.length - 1] = 1;
    let s = 0;
    for (let i = 0; i < n; i++) {
      const u = Math.random();
      let idx = cdf.findIndex(v => u <= v);
      if (idx < 0) idx = cdf.length - 1;
      s += (idx + Math.random()) / cdf.length;
    }
    return s / n;
  }

  function renderCLT() {
    const n = parseInt(cltNSlider.value, 10);
    const { probs, mean: mu, std: sigma } = getPopStats();
    const se = sigma / Math.sqrt(n);

    document.getElementById('cltNVal').textContent = n;
    document.getElementById('cltSpeedVal').textContent = cltSpeedSlider.value;
    document.getElementById('cltCount').textContent = sampleMeans.length;
    document.getElementById('cltPopMean').textContent = mu.toFixed(3);
    document.getElementById('cltPopStdLabel').textContent = `σ = ${sigma.toFixed(3)}`;
    document.getElementById('cltTheorySE').textContent = se.toFixed(3);

    if (sampleMeans.length > 0) {
      const avg = sampleMeans.reduce((a, b) => a + b, 0) / sampleMeans.length;
      document.getElementById('cltSampMean').textContent = avg.toFixed(3);
    } else {
      document.getElementById('cltSampMean').textContent = '—';
    }

    const { ctx: pCtx, w: pw, h: ph } = prepCanvas(cltPopCanvas);
    pCtx.clearRect(0, 0, pw, ph);
    const maxP = Math.max(...probs);
    const barW = pw / probs.length;
    for (let i = 0; i < probs.length; i++) {
      const bh = (probs[i] / (maxP || 1)) * (ph - 28);
      pCtx.fillStyle = cssVar('--accent-2');
      pCtx.globalAlpha = 0.8;
      pCtx.fillRect(i * barW + 1, ph - 14 - bh, Math.max(1, barW - 1.5), bh);
    }
    pCtx.globalAlpha = 1;

    const { ctx: sCtx, w: sw, h: sh } = prepCanvas(cltSampCanvas);
    sCtx.clearRect(0, 0, sw, sh);

    const bins = 40;
    const hist = new Array(bins).fill(0);
    for (const val of sampleMeans) {
      const idx = Math.min(bins - 1, Math.max(0, Math.floor(val * bins)));
      hist[idx]++;
    }
    const maxCount = Math.max(1, ...hist);
    const sBarW = sw / bins;
    for (let i = 0; i < bins; i++) {
      const bh = (hist[i] / maxCount) * (sh - 34);
      sCtx.fillStyle = cssVar('--accent');
      sCtx.fillRect(i * sBarW + 1, sh - 18 - bh, Math.max(1, sBarW - 2), bh);
    }

    if (sampleMeans.length >= 2) {
      const binWidth = 1 / bins;
      const expectedScale = sampleMeans.length * binWidth;
      let peakExpected = 0;
      for (let px = 0; px < sw; px += 3) {
        const x = px / sw;
        const pdf = (1 / (se * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * ((x - mu) / se) ** 2);
        peakExpected = Math.max(peakExpected, pdf * expectedScale);
      }
      const scaleFactor = ((sh - 34) / maxCount) * (maxCount / Math.max(1e-6, peakExpected)) * 0.85;

      sCtx.beginPath();
      for (let px = 0; px <= sw; px += 2) {
        const x = px / sw;
        const pdf = (1 / (se * Math.sqrt(2 * Math.PI))) * Math.exp(-0.5 * ((x - mu) / se) ** 2);
        const y = sh - 18 - Math.min(sh - 36, pdf * expectedScale * scaleFactor);
        if (px === 0) sCtx.moveTo(px, y);
        else sCtx.lineTo(px, y);
      }
      sCtx.strokeStyle = cssVar('--warn');
      sCtx.lineWidth = 2.5;
      sCtx.stroke();
    }
  }

  function paintPopAt(e) {
    if (cltDistSel.value !== 'custom') return;
    const rect = cltPopCanvas.getBoundingClientRect();
    const xRatio = Math.min(0.999, Math.max(0, (e.clientX - rect.left) / rect.width));
    const yRatio = Math.min(1, Math.max(0.02, 1 - (e.clientY - rect.top) / rect.height));
    const idx = Math.floor(xRatio * customBins.length);
    customBins[idx] = yRatio * 2;
    sampleMeans = [];
    renderCLT();
  }

  cltPopCanvas.addEventListener('mousedown', e => { isDrawingPop = true; paintPopAt(e); });
  window.addEventListener('mousemove', e => { if (isDrawingPop) paintPopAt(e); });
  window.addEventListener('mouseup', () => { isDrawingPop = false; });

  cltDistSel.addEventListener('change', () => {
    if (cltDistSel.value !== 'custom') setPresetCustom(cltDistSel.value);
    sampleMeans = [];
    renderCLT();
  });
  cltNSlider.addEventListener('input', () => { sampleMeans = []; renderCLT(); });
  cltSpeedSlider.addEventListener('input', renderCLT);

  document.getElementById('cltPlayBtn').addEventListener('click', function() {
    cltRunning = !cltRunning;
    this.textContent = cltRunning ? 'Pause' : 'Run Sampling';
  });
  document.getElementById('cltStepBtn').addEventListener('click', () => {
    const n = parseInt(cltNSlider.value, 10);
    const { probs } = getPopStats();
    sampleMeans.push(drawOneSampleMean(n, probs));
    renderCLT();
  });
  document.getElementById('cltResetBtn').addEventListener('click', () => {
    cltRunning = false;
    document.getElementById('cltPlayBtn').textContent = 'Run Sampling';
    sampleMeans = [];
    renderCLT();
  });

  // ================= MODULE 2: GRADIENT DESCENT =================
  const gdSurfaceSel = document.getElementById('gdSurface');
  const gdLrSlider = document.getElementById('gdLr');
  const gdMomSlider = document.getElementById('gdMom');
  const gdContourCanvas = document.getElementById('gdContourCanvas');
  const gdLossCanvas = document.getElementById('gdLossCanvas');

  let gdStart = { x: 1.5, y: 1.5 };
  let gdRunning = false;
  let gdIter = 0;
  let optimizers = [];

  function lossFn(x, y, type) {
    if (type === 'bowl') return 0.5 * (x * x + y * y);
    if (type === 'ravine') return 0.15 * x * x + 2.5 * y * y;
    if (type === 'rosenbrock') return (1 - x) ** 2 + 10 * (y - x * x) ** 2;
    return ((x * x + y - 11) ** 2 + (x + y * y - 7) ** 2) * 0.02;
  }

  function gradFn(x, y, type) {
    const eps = 1e-4;
    const dx = (lossFn(x + eps, y, type) - lossFn(x - eps, y, type)) / (2 * eps);
    const dy = (lossFn(x, y + eps, type) - lossFn(x, y - eps, type)) / (2 * eps);
    return { dx, dy };
  }

  function initOptimizers() {
    gdIter = 0;
    const defs = [
      { name: 'SGD', color: '#f87171', vx: 0, vy: 0, sx: 0, sy: 0, mx: 0, my: 0 },
      { name: 'Momentum', color: '#fbbf24', vx: 0, vy: 0, sx: 0, sy: 0, mx: 0, my: 0 },
      { name: 'RMSProp', color: '#a78bfa', vx: 0, vy: 0, sx: 0, sy: 0, mx: 0, my: 0 },
      { name: 'Adam', color: '#34d399', vx: 0, vy: 0, sx: 0, sy: 0, mx: 0, my: 0 }
    ];
    const type = gdSurfaceSel.value;
    optimizers = defs.map(d => ({
      ...d,
      x: gdStart.x,
      y: gdStart.y,
      path: [{ x: gdStart.x, y: gdStart.y }],
      losses: [lossFn(gdStart.x, gdStart.y, type)]
    }));
    document.getElementById('gdStartCoord').textContent = `Start: (${gdStart.x.toFixed(2)}, ${gdStart.y.toFixed(2)})`;
  }
  initOptimizers();

  function stepOptimizers() {
    if (gdIter >= 250) { gdRunning = false; document.getElementById('gdRunBtn').textContent = 'Start Race'; return; }
    gdIter++;
    const lr = parseFloat(gdLrSlider.value);
    const beta = parseFloat(gdMomSlider.value);
    const type = gdSurfaceSel.value;
    const eps = 1e-8;

    for (const opt of optimizers) {
      const { dx, dy } = gradFn(opt.x, opt.y, type);
      const cx = Math.max(-6, Math.min(6, dx));
      const cy = Math.max(-6, Math.min(6, dy));

      if (opt.name === 'SGD') {
        opt.x -= lr * cx;
        opt.y -= lr * cy;
      } else if (opt.name === 'Momentum') {
        opt.vx = beta * opt.vx + lr * cx;
        opt.vy = beta * opt.vy + lr * cy;
        opt.x -= opt.vx;
        opt.y -= opt.vy;
      } else if (opt.name === 'RMSProp') {
        opt.sx = 0.9 * opt.sx + 0.1 * cx * cx;
        opt.sy = 0.9 * opt.sy + 0.1 * cy * cy;
        opt.x -= (lr / (Math.sqrt(opt.sx) + eps)) * cx;
        opt.y -= (lr / (Math.sqrt(opt.sy) + eps)) * cy;
      } else if (opt.name === 'Adam') {
        const b1 = 0.9, b2 = 0.999;
        opt.mx = b1 * opt.mx + (1 - b1) * cx;
        opt.my = b1 * opt.my + (1 - b1) * cy;
        opt.sx = b2 * opt.sx + (1 - b2) * cx * cx;
        opt.sy = b2 * opt.sy + (1 - b2) * cy * cy;
        const mxh = opt.mx / (1 - b1 ** gdIter);
        const myh = opt.my / (1 - b1 ** gdIter);
        const sxh = opt.sx / (1 - b2 ** gdIter);
        const syh = opt.sy / (1 - b2 ** gdIter);
        opt.x -= lr * mxh / (Math.sqrt(sxh) + eps);
        opt.y -= lr * myh / (Math.sqrt(syh) + eps);
      }
      opt.x = Math.max(-3, Math.min(3, opt.x));
      opt.y = Math.max(-3, Math.min(3, opt.y));
      opt.path.push({ x: opt.x, y: opt.y });
      opt.losses.push(lossFn(opt.x, opt.y, type));
    }
  }

  function toCanvasCoord(wx, wy, w, h) {
    return {
      px: ((wx + 3) / 6) * w,
      py: ((3 - wy) / 6) * h
    };
  }

  function renderGD() {
    document.getElementById('gdLrVal').textContent = parseFloat(gdLrSlider.value).toFixed(3);
    document.getElementById('gdMomVal').textContent = parseFloat(gdMomSlider.value).toFixed(2);
    document.getElementById('gdIter').textContent = gdIter;

    const sgd = optimizers.find(o => o.name === 'SGD');
    const adam = optimizers.find(o => o.name === 'Adam');
    document.getElementById('gdSgdLoss').textContent = sgd ? sgd.losses[sgd.losses.length - 1].toFixed(3) : '—';
    document.getElementById('gdAdamLoss').textContent = adam ? adam.losses[adam.losses.length - 1].toFixed(3) : '—';

    const { ctx, w, h } = prepCanvas(gdContourCanvas);
    ctx.clearRect(0, 0, w, h);
    const type = gdSurfaceSel.value;

    const step = 6;
    for (let gx = 0; gx < w; gx += step) {
      for (let gy = 0; gy < h; gy += step) {
        const wx = (gx / w) * 6 - 3;
        const wy = 3 - (gy / h) * 6;
        const val = Math.log1p(lossFn(wx, wy, type));
        const norm = Math.min(1, val / 4.5);
        ctx.fillStyle = `hsla(${210 + norm * 65}, 65%, ${18 + norm * 24}%, 0.75)`;
        ctx.fillRect(gx, gy, step, step);
      }
    }

    for (const opt of optimizers) {
      if (opt.path.length < 2) continue;
      ctx.beginPath();
      opt.path.forEach((pt, idx) => {
        const { px, py } = toCanvasCoord(pt.x, pt.y, w, h);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.strokeStyle = opt.color;
      ctx.lineWidth = 2.4;
      ctx.stroke();

      const last = opt.path[opt.path.length - 1];
      const endC = toCanvasCoord(last.x, last.y, w, h);
      ctx.beginPath();
      ctx.arc(endC.px, endC.py, 5, 0, Math.PI * 2);
      ctx.fillStyle = opt.color;
      ctx.fill();
    }

    const { ctx: lCtx, w: lw, h: lh } = prepCanvas(gdLossCanvas);
    lCtx.clearRect(0, 0, lw, lh);
    const maxLoss = Math.max(1, ...optimizers.flatMap(o => o.losses.map(v => Math.min(25, v))));
    for (const opt of optimizers) {
      if (opt.losses.length < 2) continue;
      lCtx.beginPath();
      opt.losses.forEach((v, idx) => {
        const px = (idx / 250) * (lw - 20) + 10;
        const py = lh - 12 - (Math.min(25, v) / maxLoss) * (lh - 24);
        if (idx === 0) lCtx.moveTo(px, py);
        else lCtx.lineTo(px, py);
      });
      lCtx.strokeStyle = opt.color;
      lCtx.lineWidth = 2;
      lCtx.stroke();
    }
  }

  gdContourCanvas.addEventListener('click', e => {
    const rect = gdContourCanvas.getBoundingClientRect();
    const wx = ((e.clientX - rect.left) / rect.width) * 6 - 3;
    const wy = 3 - ((e.clientY - rect.top) / rect.height) * 6;
    gdStart = { x: Math.max(-2.8, Math.min(2.8, wx)), y: Math.max(-2.8, Math.min(2.8, wy)) };
    initOptimizers();
    renderGD();
  });

  gdSurfaceSel.addEventListener('change', () => { initOptimizers(); renderGD(); });
  gdLrSlider.addEventListener('input', renderGD);
  gdMomSlider.addEventListener('input', renderGD);
  document.getElementById('gdRunBtn').addEventListener('click', function() {
    gdRunning = !gdRunning;
    this.textContent = gdRunning ? 'Pause' : 'Start Race';
  });
  document.getElementById('gdStepBtn').addEventListener('click', () => { stepOptimizers(); renderGD(); });
  document.getElementById('gdResetBtn').addEventListener('click', () => {
    gdRunning = false;
    document.getElementById('gdRunBtn').textContent = 'Start Race';
    initOptimizers();
    renderGD();
  });

  // ================= MODULE 3: CLUSTERING =================
  const clDatasetSel = document.getElementById('clDataset');
  const clKSlider = document.getElementById('clK');
  const clEpsSlider = document.getElementById('clEps');
  const clMinPtsSlider = document.getElementById('clMinPts');
  const clCanvas = document.getElementById('clCanvas');

  let points = [];
  let centroids = [];
  let assignments = [];
  let kIter = 0;

  function randn() {
    let u = 0, v = 0;
    while (u === 0) u = Math.random();
    while (v === 0) v = Math.random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  }

  function generateDataset(type) {
    const pts = [];
    if (type === 'blobs') {
      const centers = [[0.28, 0.35], [0.72, 0.35], [0.5, 0.72]];
      for (let i = 0; i < 180; i++) {
        const c = centers[i % 3];
        pts.push({ x: Math.min(0.95, Math.max(0.05, c[0] + randn() * 0.08)), y: Math.min(0.95, Math.max(0.05, c[1] + randn() * 0.08)) });
      }
    } else if (type === 'moons') {
      for (let i = 0; i < 90; i++) {
        const a = (i / 90) * Math.PI;
        pts.push({ x: 0.45 + Math.cos(a) * 0.25 + randn() * 0.025, y: 0.55 - Math.sin(a) * 0.25 + randn() * 0.025 });
        pts.push({ x: 0.65 - Math.cos(a) * 0.25 + randn() * 0.025, y: 0.45 + Math.sin(a) * 0.25 + randn() * 0.025 });
      }
    } else if (type === 'circles') {
      for (let i = 0; i < 180; i++) {
        const r = i < 60 ? 0.11 : 0.28;
        const theta = Math.random() * Math.PI * 2;
        pts.push({ x: 0.5 + Math.cos(theta) * r + randn() * 0.018, y: 0.5 + Math.sin(theta) * r + randn() * 0.018 });
      }
    } else {
      for (let i = 0; i < 180; i++) {
        const t = randn() * 0.14;
        const base = i % 3;
        pts.push({
          x: Math.min(0.95, Math.max(0.05, 0.25 + base * 0.22 + t)),
          y: Math.min(0.95, Math.max(0.05, 0.3 + base * 0.15 + t * 0.6))
        });
      }
    }
    return pts;
  }

  function initKMeans() {
    const k = parseInt(clKSlider.value, 10);
    kIter = 0;
    centroids = [];
    for (let i = 0; i < k; i++) {
      const p = points[Math.floor((i / k) * points.length)] || { x: 0.5, y: 0.5 };
      centroids.push({ x: p.x, y: p.y });
    }
    assignKMeans();
  }

  function assignKMeans() {
    assignments = points.map(p => {
      let best = 0, bestD = Infinity;
      centroids.forEach((c, idx) => {
        const d = (p.x - c.x) ** 2 + (p.y - c.y) ** 2;
        if (d < bestD) { bestD = d; best = idx; }
      });
      return best;
    });
  }

  function stepKMeans() {
    assignKMeans();
    const k = centroids.length;
    const sums = Array.from({ length: k }, () => ({ x: 0, y: 0, n: 0 }));
    points.forEach((p, i) => {
      const a = assignments[i];
      sums[a].x += p.x;
      sums[a].y += p.y;
      sums[a].n++;
    });
    centroids = centroids.map((c, i) => sums[i].n > 0 ? { x: sums[i].x / sums[i].n, y: sums[i].y / sums[i].n } : c);
    assignKMeans();
    kIter++;
  }

  function runDBSCAN(halfW, h) {
    const eps = parseFloat(clEpsSlider.value);
    const minPts = parseInt(clMinPtsSlider.value, 10);
    const pxPts = points.map(p => ({ x: p.x * halfW, y: p.y * h }));
    const labels = new Array(pxPts.length).fill(-2);
    let cid = 0;

    function regionQuery(idx) {
      const res = [];
      for (let j = 0; j < pxPts.length; j++) {
        const dx = pxPts[idx].x - pxPts[j].x;
        const dy = pxPts[idx].y - pxPts[j].y;
        if (dx * dx + dy * dy <= eps * eps) res.push(j);
      }
      return res;
    }

    for (let i = 0; i < pxPts.length; i++) {
      if (labels[i] !== -2) continue;
      const neighbors = regionQuery(i);
      if (neighbors.length < minPts) {
        labels[i] = -1;
        continue;
      }
      labels[i] = cid;
      const queue = [...neighbors];
      let qi = 0;
      while (qi < queue.length) {
        const curr = queue[qi++];
        if (labels[curr] === -1) labels[curr] = cid;
        if (labels[curr] !== -2) continue;
        labels[curr] = cid;
        const n2 = regionQuery(curr);
        if (n2.length >= minPts) {
          for (const nb of n2) if (labels[nb] === -2) queue.push(nb);
        }
      }
      cid++;
    }
    return labels;
  }

  const palette = ['#38bdf8', '#f472b6', '#34d399', '#fbbf24', '#a78bfa', '#fb923c'];

  function renderClustering() {
    document.getElementById('clKVal').textContent = clKSlider.value;
    document.getElementById('clEpsVal').textContent = clEpsSlider.value;
    document.getElementById('clMinPtsVal').textContent = clMinPtsSlider.value;
    document.getElementById('clKIter').textContent = kIter;
    document.getElementById('clPointCount').textContent = `${points.length} pts`;

    let inertia = 0;
    points.forEach((p, i) => {
      const c = centroids[assignments[i]] || centroids[0];
      if (c) inertia += ((p.x - c.x) ** 2 + (p.y - c.y) ** 2);
    });
    document.getElementById('clInertia').textContent = inertia.toFixed(2);

    const { ctx, w, h } = prepCanvas(clCanvas);
    ctx.clearRect(0, 0, w, h);
    const halfW = w / 2;

    ctx.strokeStyle = cssVar('--border');
    ctx.beginPath();
    ctx.moveTo(halfW, 0);
    ctx.lineTo(halfW, h);
    ctx.stroke();

    points.forEach((p, i) => {
      ctx.beginPath();
      ctx.arc(p.x * halfW, p.y * h, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = palette[assignments[i] % palette.length];
      ctx.fill();
    });
    centroids.forEach((c, idx) => {
      const cx = c.x * halfW, cy = c.y * h;
      ctx.beginPath();
      ctx.arc(cx, cy, 8, 0, Math.PI * 2);
      ctx.fillStyle = palette[idx % palette.length];
      ctx.fill();
      ctx.lineWidth = 2.5;
      ctx.strokeStyle = '#ffffff';
      ctx.stroke();
    });

    const dbLabels = runDBSCAN(halfW, h);
    const noiseCount = dbLabels.filter(l => l === -1).length;
    document.getElementById('clNoiseCount').textContent = noiseCount;

    points.forEach((p, i) => {
      const lbl = dbLabels[i];
      ctx.beginPath();
      ctx.arc(halfW + p.x * halfW, p.y * h, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = lbl === -1 ? cssVar('--muted') : palette[lbl % palette.length];
      ctx.fill();
    });
  }

  clCanvas.addEventListener('click', e => {
    const rect = clCanvas.getBoundingClientRect();
    const halfW = rect.width / 2;
    let relX = (e.clientX - rect.left) / halfW;
    if (relX > 1) relX -= 1;
    const relY = (e.clientY - rect.top) / rect.height;
    points.push({ x: Math.min(0.98, Math.max(0.02, relX)), y: Math.min(0.98, Math.max(0.02, relY)) });
    assignKMeans();
    renderClustering();
  });

  clDatasetSel.addEventListener('change', () => { points = generateDataset(clDatasetSel.value); initKMeans(); renderClustering(); });
  clKSlider.addEventListener('input', () => { initKMeans(); renderClustering(); });
  clEpsSlider.addEventListener('input', renderClustering);
  clMinPtsSlider.addEventListener('input', renderClustering);
  document.getElementById('clStepKMeansBtn').addEventListener('click', () => { stepKMeans(); renderClustering(); });
  document.getElementById('clRegenBtn').addEventListener('click', () => { points = generateDataset(clDatasetSel.value); initKMeans(); renderClustering(); });

  function resizeAllCanvases() {
    [cltPopCanvas, cltSampCanvas, gdContourCanvas, gdLossCanvas, clCanvas].forEach(prepCanvas);
  }

  function renderActive() {
    const activeId = document.querySelector('.module.active')?.id;
    if (activeId === 'clt') renderCLT();
    else if (activeId === 'gd') renderGD();
    else if (activeId === 'cluster') renderClustering();
  }

  function tick() {
    if (cltRunning && document.getElementById('clt').classList.contains('active')) {
      const n = parseInt(cltNSlider.value, 10);
      const speed = parseInt(cltSpeedSlider.value, 10);
      const { probs } = getPopStats();
      for (let i = 0; i < speed; i++) sampleMeans.push(drawOneSampleMean(n, probs));
      renderCLT();
    }
    if (gdRunning && document.getElementById('gd').classList.contains('active')) {
      for (let i = 0; i < 3; i++) stepOptimizers();
      renderGD();
    }
    requestAnimationFrame(tick);
  }

  points = generateDataset('blobs');
  initKMeans();
  window.addEventListener('resize', () => { resizeAllCanvases(); renderActive(); });
  resizeAllCanvases();
  renderCLT();
  requestAnimationFrame(tick);
})();
