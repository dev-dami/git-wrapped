/* Commit skyline: the year's calendar as a 3D city of bars on a plinth (three.js). One bar per day, weeks run into
   the distance, height is that day's commits. Bars rise week by week on the system's ease-out; the camera drifts.
   GWSkyline(host, {days:[{v,dow}], key, glow, peakLabel}) -> {play(), reset()} */
import * as THREE from 'three';

const easeOut = (x) => { // cubic-bezier(0.3, 0.95, 0.85, 1), the entrance curve
  const A = (a, b) => 1 - 3 * b + 3 * a, B = (a, b) => 3 * b - 6 * a, C = (a) => 3 * a;
  const calc = (t, a, b) => ((A(a, b) * t + B(a, b)) * t + C(a)) * t, slope = (t, a, b) => 3 * A(a, b) * t * t + 2 * B(a, b) * t + C(a);
  if (x <= 0) return 0; if (x >= 1) return 1; let t = x;
  for (let i = 0; i < 8; i++) { const s = slope(t, 0.3, 0.85); if (!s) break; t -= (calc(t, 0.3, 0.85) - x) / s; }
  return calc(Math.min(1, Math.max(0, t)), 0.95, 1);
};

window.GWSkyline = function (host, o) {
  const W = host.clientWidth || 402, H = host.clientHeight || 420;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio || 1)); renderer.setSize(W, H); renderer.setClearColor(0x000000, 0);
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace;
  host.appendChild(renderer.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(26, W / H, 1, 400);

  const days = o.days, max = Math.max(1, ...days.map(d => d.v)), lead = days[0].dow;
  const P = 1.22, weeks = Math.ceil((days.length + lead) / 7), L = weeks * P, D = 7 * P;
  const key = new THREE.Color(o.key), low = new THREE.Color(o.glow), empty = new THREE.Color('#2a2a2a'), white = new THREE.Color('#ffffff');

  // plinth with the year on its face
  const tex = (() => {
    const c = document.createElement('canvas'); c.width = 2048; c.height = 64; const g = c.getContext('2d');
    g.fillStyle = '#161616'; g.fillRect(0, 0, 2048, 64); g.fillStyle = o.key; g.globalAlpha = 0.9;
    g.font = '800 40px Archivo, sans-serif'; g.textBaseline = 'middle'; g.textAlign = 'left';
    const pad = 2048 * 1.2 / (L + 2.4), y0 = Date.UTC(o.year, 0, 1);       // a month name under its first week
    ['JAN','FEB','MAR','APR','MAY','JUN','JUL','AUG','SEP','OCT','NOV','DEC'].forEach((m, i) => {
      const wk = Math.floor(((Date.UTC(o.year, i, 1) - y0) / 864e5 + lead) / 7);
      g.fillText(m, pad + wk * P * 2048 / (L + 2.4), 34);
    });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  })();
  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.8 });
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(L + 2.4, 1.4, D + 2.4), [plinthMat, plinthMat, plinthMat, plinthMat, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.8 }), plinthMat]);
  plinth.position.y = -0.7; scene.add(plinth);
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 0, 128, 128, 128);
    r.addColorStop(0, o.key); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 256, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const glow = new THREE.Mesh(new THREE.PlaneGeometry(L * 1.5, D * 5), new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, opacity: 0.22, blending: THREE.AdditiveBlending, depthWrite: false }));
  glow.rotation.x = -Math.PI / 2; glow.position.y = -1.45; scene.add(glow);

  const geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.38, metalness: 0.06, emissive: new THREE.Color(o.key), emissiveIntensity: 0.08 });
  const mesh = new THREE.InstancedMesh(geo, mat, days.length); scene.add(mesh);
  const bars = []; let peak = 0;
  days.forEach((d, i) => {
    const k = i + lead, w = Math.floor(k / 7), r = k % 7, f = d.v / max;
    if (d.v > days[peak].v) peak = i;
    bars.push({ x: -L / 2 + (w + 0.5) * P, z: -D / 2 + (r + 0.5) * P, h: d.v ? 0.4 + 13 * Math.pow(f, 0.7) : 0.12, w });
    mesh.setColorAt(i, d.v ? low.clone().lerp(key, Math.pow(f, 0.45)) : empty);
  });
  mesh.setColorAt(peak, white);
  const peakGlow = new THREE.PointLight(0xffffff, 0, 14); scene.add(peakGlow);

  scene.add(new THREE.HemisphereLight(0xffffff, 0x222222, 1.15));
  const sun = new THREE.DirectionalLight(0xffffff, 2.1); sun.position.set(-30, 50, 25); scene.add(sun);
  const rim = new THREE.DirectionalLight(new THREE.Color(o.key), 1.2); rim.position.set(40, 10, -40); scene.add(rim);

  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v3 = new THREE.Vector3(), s3 = new THREE.Vector3();
  function layout(t) {          // t: ms since play
    bars.forEach((b, i) => {
      const p = easeOut((t - b.w * 26) / 650);
      m4.compose(v3.set(b.x, 0, b.z), q, s3.set(1, Math.max(0.001, b.h * p), 1));
      mesh.setMatrixAt(i, m4);
    });
    mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true;
    const pb = bars[peak]; peakGlow.position.set(pb.x, pb.h + 1.5, pb.z);
    peakGlow.intensity = 40 * easeOut((t - weeks * 26 - 300) / 650);
  }

  const tag = o.tag; let raf = 0, t0 = 0;
  function frame(now) {
    const t = now - t0, a = -0.95 + Math.sin(t / 5400 * Math.PI * 2) * 0.06;      // loop-field period
    cam.position.set(Math.cos(a) * 112 + 5, 82, Math.sin(a) * -112);
    cam.lookAt(5, 2.2, 0);
    layout(t);
    renderer.render(scene, cam);
    if (tag) {
      const pb = bars[peak]; v3.set(pb.x, pb.h * easeOut((t - pb.w * 26) / 650) + 0.6, pb.z).project(cam);
      const x = (v3.x + 1) / 2 * W, tw = tag.offsetWidth, flip = x - 10 + tw > W - 12;   // near the right edge, hang the tag to the left of its leader
      tag.classList.toggle('is-flip', flip);
      tag.style.transform = `translate(${(flip ? x - tw + 20 : x).toFixed(1)}px, ${((1 - v3.y) / 2 * H).toFixed(1)}px)`;
      tag.classList.toggle('is-in', t > weeks * 26 + 500);
    }
    raf = requestAnimationFrame(frame);
  }
  function play() { cancelAnimationFrame(raf); t0 = performance.now(); raf = requestAnimationFrame(frame); }
  function reset() { cancelAnimationFrame(raf); raf = 0; layout(-1e9); renderer.render(scene, cam); if (tag) tag.classList.remove('is-in'); }
  reset();
  return { play, reset };
};
window.dispatchEvent(new Event('gw-skyline'));
