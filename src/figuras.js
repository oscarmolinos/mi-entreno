// Dibujos de los ejercicios. Cada figura se construye a partir de unas pocas articulaciones:
// cadera (P), hombro (S), cabeza (H), pie (A) y mano (M); codos y rodillas se calculan.
// Devuelve trazos SVG para un lienzo de 120 × 100.

/** @typedef {{ d: string, f: string, s: string, w: number }} Trazo */

/**
 * @param {string} k id del ejercicio
 * @param {string} MC color del músculo que trabaja
 * @param {string} BG color del fondo, para separar brazos y discos del cuerpo
 * @returns {Trazo[]}
 */
export function figura(k, MC, BG) {
  const K = '#14171A', L = '#59626A', G = '#8E979F', D = '#454C53', out = [];
  const r1 = (n) => Math.round(n * 10) / 10;
  const fill = (d, f) => out.push({ d, f, s: 'none', w: 0 });
  const line = (pts, w, s) => out.push({ d: 'M' + pts.map((p) => r1(p[0]) + ' ' + r1(p[1])).join('L'), f: 'none', s, w });
  const circ = (x, y, r, f) => fill(`M${r1(x - r)} ${r1(y)}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`, f);
  const cap = (a, b, ra, rb, f) => {
    const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, t = Math.acos(Math.max(-1, Math.min(1, (ra - rb) / n))), g = Math.atan2(dy, dx);
    const q = (c, r, x) => r1(c[0] + r * Math.cos(x)) + ' ' + r1(c[1] + r * Math.sin(x));
    fill(`M${q(a, ra, g + t)}A${ra} ${ra} 0 ${t < Math.PI / 2 ? 1 : 0} 1 ${q(a, ra, g - t)}L${q(b, rb, g - t)}A${rb} ${rb} 0 ${t > Math.PI / 2 ? 1 : 0} 1 ${q(b, rb, g + t)}Z`, f);
  };
  const ik = (a, b, l1, l2, s) => {
    let dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy);
    if (n > l1 + l2 - 0.1) { const q = (l1 + l2 - 0.1) / n; b = [a[0] + dx * q, a[1] + dy * q]; dx *= q; dy *= q; n = l1 + l2 - 0.1; }
    const m = (l1 * l1 - l2 * l2 + n * n) / (2 * n), h = Math.sqrt(Math.max(0, l1 * l1 - m * m));
    return [[a[0] + dx * m / n + s * h * dy / n, a[1] + dy * m / n - s * h * dx / n], b];
  };
  const off = (a, b, o, t0, t1) => { const dx = b[0] - a[0], dy = b[1] - a[1], n = Math.hypot(dx, dy) || 1, ox = o * dy / n, oy = -o * dx / n; return [[a[0] + dx * t0 + ox, a[1] + dy * t0 + oy], [a[0] + dx * t1 + ox, a[1] + dy * t1 + oy]]; };
  // material
  const disco = (x, y, r) => { circ(x, y, r + 1.3, BG); circ(x, y, r, D); circ(x, y, r * 0.68, G); circ(x, y, r * 0.58, D); circ(x, y, 2.2, BG); };
  const manc = (x, y, a) => { const c = Math.cos(a || 0), s = Math.sin(a || 0), p = (t) => [x + c * t, y + s * t]; line([p(-9), p(9)], 2.6, G); [-8, 8].forEach((t) => { const q = p(t), u = [-s * 4.4, c * 4.4]; line([[q[0] - u[0], q[1] - u[1]], [q[0] + u[0], q[1] + u[1]]], 5, D); }); };
  const punta = (x, y) => { circ(x, y, 7.3, BG); circ(x, y, 6, D); circ(x, y, 2.2, G); };
  const suelo = (a, b) => line([[a, 97], [b, 97]], 2, G);
  const torre = (x, y0) => { line([[x - 6, 97], [x + 6, 97]], 3, G); line([[x, y0 || 5], [x, 96]], 3, G); [58, 64, 70, 76, 82, 88].forEach((y) => line([[x - 5, y], [x + 5, y]], 4.2, D)); };
  const banco = (a, b, y) => { line([[a, y], [b, y]], 5.5, D); line([[a + 7, y + 4], [a + 7, 96]], 3.2, G); line([[b - 7, y + 4], [b - 7, 96]], 3.2, G); };
  const silla = (x, y, a, b) => { line([a, b], 5.5, D); line([[x, y], [x + 20, y]], 5.5, D); line([[x + 10, y + 3], [x + 10, 96]], 3.2, G); line([[x + 2, 97], [x + 18, 97]], 3, G); };
  const flecha = (a, b) => { const g = Math.atan2(b[1] - a[1], b[0] - a[0]), q = (t) => [b[0] - 5.5 * Math.cos(g + t), b[1] - 5.5 * Math.sin(g + t)]; line([a, b], 2.6, MC); line([q(0.65), b, q(-0.65)], 2.6, MC); };
  // persona de lado
  const lado = (o) => {
    const f = o.f || 1, P = o.P, S = o.S, m = o.m || '', has = (x) => m.split(' ').includes(x);
    const n = Math.hypot(S[0] - P[0], S[1] - P[1]), u = [(S[0] - P[0]) / n, (S[1] - P[1]) / n];
    const H = o.H || [S[0] + u[0] * 14 - u[1] * 2 * f, S[1] + u[1] * 14 + u[0] * 2 * f];
    const pierna = (A, kb, toe, c, near) => {
      const [kn, a] = ik(P, A, 20, 20, (kb || 1) * f), t = toe || [a[0] + 8 * f, a[1] + 3];
      cap(P, kn, 6.6, 4.5, c); cap(kn, a, 4.6, 2.7, c); const g = off(kn, a, -1.2 * f, 0.15, 0.5); cap(g[0], g[1], 3.6, 2.4, c); cap([a[0], a[1] + 1], t, 2.9, 2, c);
      if (near) {
        if (has('cuad')) { const q = off(P, kn, 2.2 * f, 0.22, 0.85); cap(q[0], q[1], 3.5, 2.3, MC); }
        if (has('isq')) { const q = off(P, kn, -2.2 * f, 0.25, 0.85); cap(q[0], q[1], 3.3, 2.1, MC); }
        if (has('gem')) { const q = off(kn, a, -1.9 * f, 0.12, 0.52); cap(q[0], q[1], 3, 1.9, MC); }
      }
    };
    const brazo = (M, eb, c, near) => {
      const [e, h] = ik(S, M, 14, 13, (eb || -1) * f);
      if (near) { cap(S, e, 5.7, 4.8, BG); cap(e, h, 4.8, 3.9, BG); }
      cap(S, e, 4.6, 3.6, c); cap(e, h, 3.6, 2.4, c); circ(h[0], h[1], 3, c);
      if (near) {
        if (has('bi')) { const q = off(S, e, 1.5 * f, 0.3, 0.8); cap(q[0], q[1], 2.6, 2.1, MC); }
        if (has('tri')) { const q = off(S, e, -1.5 * f, 0.25, 0.82); cap(q[0], q[1], 2.6, 2.1, MC); }
        if (has('hom')) circ(S[0], S[1], 4, MC);
      }
    };
    if (o.A2) pierna(o.A2, o.kb2 || o.kb, o.t2, L, false);
    if (o.M2) brazo(o.M2, o.eb2 || o.eb, L, false);
    const mid = [(S[0] + P[0]) / 2, (S[1] + P[1]) / 2], pe = off(S, P, 1.6 * f, 0.08, 0.35);
    cap(S, H, 4, 3.4, K); cap(S, mid, 7, 6, K); cap(mid, P, 6, 7, K); cap(pe[0], pe[1], 6, 5, K); circ(H[0], H[1], 7.2, K);
    if (has('glu')) { const q = off(S, P, -3.6 * f, 0.96, 1.08); cap(q[0], q[1], 4, 3.8, MC); }
    pierna(o.A, o.kb, o.t, K, true);
    if (has('pec')) { const q = off(S, P, 4.8 * f, 0.18, 0.5); cap(q[0], q[1], 3.3, 2.5, MC); }
    if (has('esp')) { const q = off(S, P, -3.2 * f, 0.12, 0.62); cap(q[0], q[1], 3.6, 2.2, MC); }
    if (has('lum')) { const q = off(S, P, -3.3 * f, 0.55, 0.92); cap(q[0], q[1], 2.5, 2.9, MC); }
    if (has('abd')) { const q = off(S, P, 3.2 * f, 0.42, 0.88); cap(q[0], q[1], 2.6, 2.8, MC); }
    if (o.M) brazo(o.M, o.eb, K, true);
  };
  // persona de frente
  const frente = (o) => {
    const c = 60, s = o.s, h = o.h, m = o.m || '', has = (x) => m.split(' ').includes(x), mir = (fn) => [1, -1].forEach((z) => fn((p) => [c + z * p[0], p[1]], z));
    mir((t) => { cap(t([5, h]), t(o.K), 6.2, 4.4, K); cap(t(o.K), t(o.A), 4.4, 2.8, K); cap(t([o.A[0], o.A[1] + 1]), t([o.A[0] + 3, o.A[1] + 4]), 2.8, 2.2, K); });
    fill(`M${c - 13} ${s - 2}Q${c - 6} ${s - 5} ${c} ${s - 5}Q${c + 6} ${s - 5} ${c + 13} ${s - 2}Q${c + 14} ${s + 8} ${c + 8.5} ${h - 7}L${c + 10} ${h + 3}Q${c} ${h + 8} ${c - 10} ${h + 3}L${c - 8.5} ${h - 7}Q${c - 14} ${s + 8} ${c - 13} ${s - 2}Z`, K);
    cap([c, s - 3], [c, s - 13], 4.2, 3.8, K); circ(c, s - 15, 7.4, K);
    mir((t, z) => {
      if (has('pec')) fill(`M${c + z * 1} ${s + 1}Q${c + z * 10} ${s - 1} ${c + z * 10.5} ${s + 5}Q${c + z * 8} ${s + 11} ${c + z * 1} ${s + 9}Z`, MC);
      if (has('esp')) fill(`M${c + z * 2} ${s + 4}L${c + z * 11} ${s + 5}Q${c + z * 11} ${s + 13} ${c + z * 2} ${s + 20}Z`, MC);
      if (has('tras')) fill(`M${c + z * 1} ${s - 1}L${c + z * 12} ${s - 1}L${c + z * 10} ${s + 5}L${c + z * 1} ${s + 8}Z`, MC);
      cap(t([12, s + 1]), t(o.E), 4.9, 3.6, K); cap(t(o.E), t(o.M), 3.6, 2.5, K); circ(t(o.M)[0], t(o.M)[1], 3, K);
      if (has('hom') || has('tras')) circ(t([13, s + 1])[0], s + 1, 4, MC);
      if (has('glu')) { const a = [5, h], q = [[a[0] + (o.K[0] - a[0]) * 0.2, a[1] + (o.K[1] - a[1]) * 0.2 - 2], [a[0] + (o.K[0] - a[0]) * 0.75, a[1] + (o.K[1] - a[1]) * 0.75 - 1.5]]; cap(t(q[0]), t(q[1]), 3.4, 2.4, MC); }
    });
  };
  const pie = { P: [54, 51.2], S: [54, 27.2], A: [53, 91] }, tumb = { P: [70, 60], S: [45, 60], A: [86, 91] }, recl = { P: [52, 69], S: [40, 47], A: [80, 91] }, sent = { P: [48, 64], S: [46, 39], A: [70, 91] };
  const sf = { s: 38, h: 64, K: [17, 73], A: [18, 91] }, df = { s: 30, h: 55, K: [8, 73], A: [9, 91] };
  const bf = () => { line([[60, 34], [60, 66]], 30, '#B4BCC3'); line([[46, 72], [74, 72]], 5.5, D); line([[60, 75], [60, 96]], 3.2, G); line([[50, 97], [70, 97]], 3, G); };
  const X = {
    banca() { suelo(6, 112); banco(14, 78, 70); lado({ ...tumb, M: [47, 33.5], m: 'pec' }); disco(47, 31, 14); flecha([72, 42], [72, 24]); },
    inclinado() { silla(46, 79, [28, 40], [46, 77]); lado({ ...recl, M: [60, 29], m: 'pec' }); punta(61, 27); flecha([78, 38], [78, 20]); },
    planomanc() { suelo(6, 112); banco(14, 78, 70); lado({ ...tumb, M: [52, 37], m: 'pec' }); punta(52, 35); flecha([70, 42], [70, 24]); },
    aperturas() { bf(); frente({ ...sf, E: [26, 41], M: [25, 27], m: 'pec' }); [30, 90].forEach((x) => line([[x, 22], [x, 46]], 5.5, D)); line([[30, 20], [30, 8], [90, 8], [90, 20]], 3, G); flecha([38, 16], [51, 16]); flecha([82, 16], [69, 16]); },
    inclinadomaq() { torre(108); line([[64, 32], [84, 16], [108, 16]], 3, G); silla(46, 79, [28, 40], [46, 77]); lado({ ...recl, M: [63, 36], m: 'pec' }); line([[59, 30], [67, 40]], 4.5, D); flecha([72, 42], [86, 30]); },
    pressmaq() { torre(108); line([[71, 46], [90, 30], [108, 30]], 3, G); silla(40, 75, [34, 34], [36, 70]); lado({ ...sent, M: [69, 45], m: 'pec' }); line([[71, 39], [71, 52]], 4.5, D); flecha([78, 54], [95, 54]); },
    cruces() { torre(8); torre(112); line([[8, 8], [36, 50]], 1.8, G); line([[112, 8], [84, 50]], 1.8, G); frente({ ...df, E: [24, 41], M: [21, 52], m: 'pec' }); flecha([32, 62], [45, 66]); flecha([88, 62], [75, 66]); },
    fondos() { line([[38, 62], [88, 62]], 4, G); line([[84, 64], [84, 96]], 3.2, G); line([[42, 64], [42, 96]], 3.2, G); lado({ P: [54, 62], S: [62, 39], A: [32, 82], t: [25, 84], M: [62, 60], m: 'pec tri' }); flecha([98, 54], [98, 34]); },
    flexiones() { suelo(6, 112); lado({ f: -1, P: [60, 74], S: [36, 67], A: [98, 88], t: [97, 95], M: [35, 92], m: 'pec' }); flecha([62, 58], [62, 42]); },
    dominadas() { line([[18, 7], [102, 7]], 4.5, G); frente({ s: 32, h: 56, K: [9, 72], A: [7, 86], E: [27, 27], M: [22, 8], m: 'esp' }); line([[54, 60], [60, 70], [66, 60]], 2, G); disco(60, 77, 9); flecha([102, 46], [102, 26]); },
    colgado() { line([[0, 7], [120, 7]], 4.5, G); frente({ s: 32, h: 56, K: [9, 72], A: [7, 86], E: [27, 27], M: [22, 8], m: 'esp' }); line([[54, 60], [60, 70], [66, 60]], 2, G); },
    remo() { torre(108); line([[62, 50], [108, 50]], 1.8, G); line([[20, 77], [50, 77]], 5.5, D); line([[35, 80], [35, 96]], 3.2, G); line([[84, 70], [90, 90]], 4, G); lado({ P: [38, 68], S: [37, 43], A: [75, 79], t: [79, 71], M: [55, 50], m: 'esp' }); line([[58, 42], [58, 58]], 4, D); flecha([84, 38], [68, 38]); },
    pajaros() { bf(); frente({ ...sf, E: [27, 39], M: [40, 38], m: 'tras' }); [18, 102].forEach((x) => line([[x, 28], [x, 48]], 5, D)); flecha([32, 24], [18, 20]); flecha([88, 24], [102, 20]); },
    jalon() { torre(108); line([[108, 6], [60, 6], [60, 20]], 1.8, G); line([[66, 68], [66, 74]], 5.5, D); silla(38, 78, [40, 78], [44, 78]); lado({ P: [47, 68], S: [43, 43], A: [67, 91], M: [59, 24], eb: -1, m: 'esp' }); line([[50, 19], [68, 23]], 4, D); flecha([82, 22], [82, 40]); },
    remobarra() { suelo(20, 90); lado({ P: [38, 53], S: [60, 41], A: [46, 91], M: [60, 62], m: 'esp' }); disco(60, 66, 12); flecha([84, 70], [84, 52]); },
    remomanc() { suelo(8, 100); banco(12, 78, 73); lado({ P: [36, 50], S: [60, 44], A: [44, 91], A2: [16, 66], t2: [10, 67], M: [56, 64], M2: [70, 68], m: 'esp' }); punta(56, 66); flecha([92, 72], [92, 54]); },
    muerto() { suelo(20, 92); lado({ P: [36, 60], S: [55, 43], A: [50, 91], M: [60, 69], m: 'lum glu' }); disco(61, 80, 14.5); flecha([86, 76], [86, 56]); },
    hiper() { line([[96, 97], [56, 97]], 3, G); line([[92, 90], [60, 62]], 3.2, G); line([[74, 76], [74, 96]], 3.2, G); line([[56, 68], [68, 74]], 6, D); lado({ f: -1, P: [60, 60], S: [37, 51], A: [90, 86], t: [88, 94], M: [46, 58], m: 'lum glu' }); flecha([20, 74], [20, 54]); },
    pullover() { torre(106); line([[106, 7], [90, 7], [76, 42]], 1.8, G); suelo(30, 76); lado({ P: [44, 54], S: [51, 31], A: [47, 91], M: [76, 42], m: 'esp' }); line([[73, 37], [79, 46]], 4, D); flecha([88, 48], [80, 62]); },
    militar() { bf(); frente({ ...sf, E: [26, 33], M: [22, 19], m: 'hom' }); manc(38, 17); manc(82, 17); flecha([14, 34], [14, 16]); flecha([106, 34], [106, 16]); },
    militarbarra() { frente({ s: 41, h: 62, K: [8, 77], A: [9, 92], E: [24, 31], M: [19, 17], m: 'hom' }); line([[12, 15], [108, 15]], 3, G); [20, 100].forEach((x) => line([[x, 5], [x, 25]], 5, D)); [27, 93].forEach((x) => line([[x, 8], [x, 22]], 4, D)); flecha([106, 52], [106, 34]); },
    militarmaq() { torre(108); line([[62, 22], [84, 10], [108, 10]], 3, G); silla(40, 75, [36, 34], [37, 70]); lado({ ...sent, M: [60, 22], m: 'hom' }); line([[55, 20], [67, 24]], 4.5, D); flecha([78, 42], [78, 24]); },
    laterales() { frente({ ...df, E: [26, 33], M: [39, 32], m: 'hom' }); manc(20, 34, 1.57); manc(100, 34, 1.57); flecha([14, 64], [12, 50]); flecha([106, 64], [108, 50]); },
    frontales() { suelo(36, 74); lado({ ...pie, M: [81, 30], M2: [60, 54], m: 'hom' }); manc(83, 30, 1.57); flecha([92, 60], [96, 44]); },
    facepull() { torre(108); line([[70, 24], [108, 24]], 1.8, G); suelo(34, 74); lado({ P: [50, 53], S: [47, 29], A: [52, 91], M: [64, 24], m: 'hom' }); line([[66, 18], [70, 24], [66, 31]], 3, D); flecha([94, 38], [78, 38]); },
    curl() { suelo(36, 74); lado({ ...pie, M: [72, 36], m: 'bi' }); punta(74, 34); flecha([88, 54], [88, 36]); },
    predicador() { torre(108); line([[72, 40], [88, 64], [108, 64]], 3, G); line([[54, 54], [70, 70]], 6.5, D); line([[66, 72], [66, 96]], 3.2, G); line([[24, 76], [44, 76]], 5.5, D); line([[34, 79], [34, 96]], 3.2, G); lado({ P: [36, 67], S: [45, 44], A: [56, 91], M: [68, 40], m: 'bi' }); line([[66, 35], [74, 41]], 4.5, D); flecha([86, 46], [80, 30]); },
    curlbarra() { suelo(36, 74); lado({ ...pie, M: [70, 38], m: 'bi' }); disco(73, 36, 11); flecha([94, 54], [94, 34]); },
    martillo() { suelo(36, 74); lado({ ...pie, M: [72, 36], M2: [58, 54], m: 'bi' }); manc(73, 35, 1.35); flecha([90, 54], [90, 36]); },
    curlpolea() { torre(106); line([[72, 38], [98, 90], [106, 90]], 1.8, G); suelo(36, 78); lado({ ...pie, M: [70, 38], m: 'bi' }); line([[67, 33], [75, 41]], 4.5, D); flecha([88, 44], [88, 26]); },
    concentrado() { suelo(20, 90); line([[22, 78], [48, 78]], 5.5, D); line([[35, 81], [35, 96]], 3.2, G); lado({ P: [38, 69], S: [54, 50], A: [66, 91], M: [74, 56], M2: [62, 72], m: 'bi' }); punta(76, 54); flecha([92, 72], [92, 54]); },
    triceps() { torre(108); line([[108, 6], [72, 6], [68, 44]], 1.8, G); suelo(34, 78); lado({ P: [50, 53], S: [52, 29], A: [50, 91], M: [66, 50], m: 'tri' }); line([[62, 54], [68, 42], [74, 54]], 3.4, D); flecha([86, 44], [86, 62]); },
    tricepsalto() { torre(12); line([[40, 26], [18, 90], [12, 90]], 1.8, G); suelo(36, 80); lado({ P: [57, 57], S: [57, 34], A: [55, 92], H: [63, 21], M: [41, 24], m: 'tri' }); circ(40, 25, 3.6, D); flecha([30, 24], [34, 8]); },
    patada() { torre(12); line([[40, 43], [12, 62]], 1.8, G); suelo(30, 86); lado({ P: [44, 54], S: [67, 44], A: [51, 91], M: [41, 42], eb: 1, m: 'tri' }); circ(40, 42, 3.6, D); flecha([46, 26], [30, 26]); },
    frances() { suelo(6, 112); banco(14, 78, 70); lado({ ...tumb, M: [33, 41], m: 'tri' }); disco(31, 38, 9); flecha([50, 28], [64, 24]); },
    cerrado() { suelo(6, 112); banco(14, 78, 70); lado({ ...tumb, M: [49, 40], m: 'tri' }); disco(49, 37, 13); flecha([72, 42], [72, 24]); },
    fondosbanco() { suelo(6, 112); banco(8, 42, 66); lado({ P: [50, 72], S: [47, 48], A: [84, 90], t: [91, 86], M: [39, 62], m: 'tri' }); flecha([72, 62], [72, 44]); },
    prensa() { line([[52, 97], [112, 34]], 3, G); line([[20, 97], [112, 97]], 2.4, G); line([[14, 56], [32, 88]], 6, D); line([[34, 89], [48, 89]], 5.5, D); disco(91, 42, 11); line([[66, 38], [82, 58]], 5, D); lado({ P: [40, 80], S: [26, 60], A: [68, 52], t: [64, 44], M: [42, 80], m: 'cuad' }); flecha([92, 24], [106, 12]); },
    multipower() { line([[56, 4], [56, 96]], 3.2, G); line([[64, 4], [64, 96]], 2, G); line([[44, 97], [76, 97]], 3, G); lado({ P: [34, 64], S: [52, 44], H: [63, 32], A: [54, 91], M: [58, 46], m: 'cuad glu' }); disco(46, 39, 10.5); flecha([86, 70], [86, 48]); },
    sentadilla() { suelo(16, 92); lado({ P: [34, 64], S: [52, 44], H: [63, 32], A: [54, 91], M: [58, 46], m: 'cuad glu' }); disco(46, 39, 11.5); flecha([86, 70], [86, 48]); },
    femoral() { torre(110); line([[62, 64], [92, 74], [110, 74]], 2.4, G); banco(10, 68, 63); lado({ f: -1, P: [60, 53], S: [35, 53], A: [84, 31], t: [78, 27], M: [32, 74], m: 'isq' }); circ(89, 36, 4.6, D); flecha([100, 52], [96, 28]); },
    cuadriceps() { torre(110); line([[56, 72], [72, 76], [110, 76]], 2.4, G); silla(32, 74, [28, 36], [32, 70]); lado({ P: [39, 64], S: [36, 39], A: [78, 58], t: [82, 50], M: [46, 68], m: 'cuad' }); circ(76, 52, 4.6, D); flecha([90, 72], [92, 50]); },
    gemelo() { torre(108); line([[60, 17], [108, 17]], 3.2, G); line([[54, 97], [80, 97]], 5, D); lado({ P: [55, 46.4], S: [55, 23], A: [55, 86], t: [64, 92], M: [68, 24], m: 'gem' }); line([[46, 17], [54, 17]], 5, D); flecha([34, 84], [34, 66]); },
    rumano() { suelo(20, 90); lado({ P: [34, 53], S: [57, 45], A: [44, 91], M: [56, 70], m: 'isq glu' }); disco(56, 74, 12); flecha([82, 74], [82, 54]); },
    zancada() { suelo(12, 104); lado({ P: [54, 60], S: [54, 36], A: [76, 91], A2: [28, 86], t2: [30, 94], M: [55, 62], m: 'cuad glu' }); punta(55, 65); flecha([96, 64], [96, 44]); },
    bulgara() { suelo(12, 104); banco(8, 34, 78); lado({ P: [54, 60], S: [56, 36], A: [72, 91], A2: [24, 71], t2: [16, 72], M: [57, 62], m: 'cuad glu' }); punta(57, 65); flecha([94, 64], [94, 44]); },
    hipthrust() { suelo(6, 104); banco(6, 36, 66); lado({ P: [56, 60], S: [32, 55], A: [73, 91], M: [54, 50], m: 'glu isq' }); disco(58, 48, 12); flecha([88, 62], [88, 42]); },
    abductores() { bf(); frente({ ...sf, K: [25, 71], A: [22, 91], E: [19, 52], M: [15, 64], m: 'glu' }); [29, 91].forEach((x) => line([[x, 64], [x, 78]], 5.5, D)); flecha([22, 52], [8, 52]); flecha([98, 52], [112, 52]); },
    gemelosentado() { suelo(16, 108); line([[24, 77], [48, 77]], 5.5, D); line([[36, 80], [36, 96]], 3.2, G); lado({ P: [38, 68], S: [39, 43], A: [60, 84], t: [68, 91], M: [56, 58], m: 'gem' }); line([[56, 60], [98, 66], [98, 96]], 3, G); line([[52, 59], [64, 61]], 5.5, D); disco(86, 63, 10); flecha([78, 46], [78, 30]); },
    crunch() { suelo(6, 112); lado({ P: [60, 88], S: [39, 76], A: [90, 91], M: [30, 69], eb: 1, m: 'abd' }); flecha([24, 54], [38, 46]); },
    plancha() { suelo(6, 112); lado({ f: -1, P: [60, 78], S: [36, 74], A: [99, 89], t: [98, 95], M: [23, 92], m: 'abd' }); },
    elevpiernas() { line([[30, 6], [86, 6]], 4.5, G); lado({ P: [50, 59], S: [50, 34], H: [57, 21], A: [88, 52], t: [89, 44], M: [47, 8], m: 'abd' }); flecha([92, 78], [98, 60]); },
    crunchpolea() { torre(108); line([[108, 6], [84, 6], [77, 48]], 1.8, G); suelo(16, 92); lado({ P: [42, 72], S: [57, 53], H: [66, 42], A: [28, 92], t: [20, 94], M: [76, 50], m: 'abd' }); circ(77, 49, 3.6, D); flecha([92, 58], [88, 76]); },
    giroruso() { suelo(20, 104); lado({ P: [48, 87], S: [37, 65], A: [84, 84], t: [91, 80], M: [58, 66], m: 'abd' }); disco(61, 65, 8); flecha([80, 54], [92, 62]); },
    rueda() { suelo(4, 112); lado({ f: -1, P: [60, 70], S: [37, 66], A: [84, 91], t: [91, 94], M: [20, 84], m: 'abd' }); disco(18, 88, 7.5); flecha([40, 48], [22, 48]); }
  };
  (X[k] || X.banca)();
  return out;
}
