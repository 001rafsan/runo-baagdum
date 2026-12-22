// The Baagdum stage on the table: five drums in an arc. Tap a drum to play it; the drums play the whole beat back
// before every turn, each with its own colour and sound.
import { THREE, PI, V, INK, ink, lights, slab, clock, boardRoot, hit, sign, inkText, canvas, rr } from './kit3d.js';
import { toTexture } from './cards.js';
import * as sfx from './sound.js';
import { DRUMS } from './engine.js';
import { L } from './scene.js';

export const DC = ['#e5233a', '#1f78e0', '#1a9c48', '#f2b705', '#8b3fd9'];
const W = 7, D = 4.4, BN = '"Anek Bangla","Hind Siliguri",sans-serif';
const at = (k, n) => { const a = (k - (n - 1) / 2) * (n === 5 ? .36 : .44); return V(Math.sin(a) * 3.7, .13, 2.85 - Math.cos(a) * 3.7); };
function paint(g, w, h) {
  const grd = g.createRadialGradient(w / 2, h * .9, 40, w / 2, h / 2, w * .7); grd.addColorStop(0, '#7a2b17'); grd.addColorStop(1, '#3d1409'); g.fillStyle = grd; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(255,210,120,.13)'; g.lineWidth = 6; for (let r = 80; r < w; r += 70) { g.beginPath(); g.arc(w / 2, h * 1.05, r, PI, 0); g.stroke(); }
  for (let i = 0; i < 26; i++) { const x = (i + .5) * w / 26; g.fillStyle = ['#e5233a', '#f2b705', '#1a9c48', '#1f78e0'][i % 4]; g.beginPath(); g.moveTo(x - w / 52, 0); g.lineTo(x + w / 52, 0); g.lineTo(x, h * .07); g.fill(); }
  inkText(g, 'BAAGDUM', w / 2, h * .9, 58, '#ffd36a');
  g.lineWidth = 10; g.strokeStyle = INK; g.strokeRect(5, 5, w - 10, h - 10);
}
function bodyTex(c) { const [k, g] = canvas(256, 128); g.fillStyle = c; g.fillRect(0, 0, 256, 128); g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(0, 0, 256, 16); g.fillRect(0, 112, 256, 16); g.strokeStyle = '#fff4d6'; g.lineWidth = 5; g.beginPath(); for (let x = 0; x <= 256; x += 32) { g.lineTo(x, 18); g.lineTo(x + 16, 110); } g.stroke(); return toTexture(k); }
export function createBoard({ scene, camera }) {
  lights(scene);
  const root = boardRoot(scene, .3), C = clock(); slab(root, W, D, paint, { edge: '#2a0d05' });
  const drums = DC.map((c, k) => {
    const g = new THREE.Group(), body = new THREE.Mesh(new THREE.CylinderGeometry(.5, .44, .5, 32, 1, true), new THREE.MeshLambertMaterial({ map: bodyTex(c), side: THREE.DoubleSide }));
    const skinM = new THREE.MeshLambertMaterial({ color: '#f6ead0', emissive: '#000' }), skin = new THREE.Mesh(new THREE.CircleGeometry(.5, 32).rotateX(-PI / 2), skinM); skin.position.y = .25;
    const o = new THREE.Mesh(new THREE.CylinderGeometry(.5, .44, .5, 32), ink); o.scale.set(1.07, 1.05, 1.07); body.position.y = skin.position.y - .25; g.add(o, body, skin); o.position.copy(body.position);
    const ring = new THREE.Mesh(new THREE.RingGeometry(.56, .66, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#fff36a', transparent: true, opacity: .9, depthWrite: false })); ring.position.y = -.24; ring.visible = false; g.add(ring);
    const name = sign((x, w, h) => { x.fillStyle = c; rr(x, 4, 4, w - 8, h - 8, 18); x.fill(); x.lineWidth = 6; x.strokeStyle = INK; x.stroke(); x.fillStyle = '#fff'; x.font = `700 ${h * .55}px ${BN}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(DRUMS[k], w / 2, h / 2 + 3); }, { w: .7, h: .26, px: 200 });
    name.position.y = .62; g.add(name);
    g.userData = { skinM, ring, name }; g.scale.setScalar(1.22); g.position.copy(at(k, 5)).setY(.42); root.add(g); return g;
  });
  const dots = [...Array(24)].map(() => { const m = new THREE.Mesh(new THREE.CylinderGeometry(.08, .08, .04, 18), new THREE.MeshBasicMaterial({ color: '#5a3a2a' })), o = new THREE.Mesh(m.geometry, ink); o.scale.set(1.25, 1.3, 1.25); m.add(o); root.add(m); return m; });
  let state = null, me = 0, on = false, heard = '';
  const keyOf = G => `${G.round}:${G.turn}:${G.seq.length}:${G.lives.join()}`;
  function layout(G) { const n = G.drums; drums.forEach((g, k) => { g.visible = k < n; if (k < n) g.position.copy(at(k, n)).setY(.42); });
    dots.forEach((d, i) => { d.visible = i < G.seq.length; d.material.color.set(i < G.idx ? '#ffe14a' : G.phase === 'add' && i < G.seq.length ? '#7dff8a' : '#5a3a2a'); d.position.set((i - (Math.min(G.seq.length, 24) - 1) / 2) * .24, .15, 1.1); }); }
  async function strike(k, wrong = false, quiet = false) {
    const g = drums[k]; if (!g) return; if (!quiet) { sfx.hit(k * 6); if (wrong) sfx.no(); }
    g.userData.skinM.emissive.set(wrong ? '#8a0000' : DC[k]);
    await C.tween(.16, e => { const s = 1 + Math.sin(e * PI) * .12; g.scale.set(s * 1.22, (1 - Math.sin(e * PI) * .15) * 1.22, s * 1.22); });
    g.userData.skinM.emissive.set('#000');
  }
  async function replay(seq) { await C.wait(.45); for (const k of seq) { await strike(k); await C.wait(.24); } }
  function glow() { const G = state, can = on && G && !G.over && G.turn === me; drums.forEach(g => { g.userData.ring.visible = can; }); }
  return {
    root,
    async sync(G, viewer, { instant = false, res, a, preview } = {}) {
      me = viewer; layout(G);
      if (instant && !preview && !G.over && G.phase === 'play' && G.idx === 0 && heard !== keyOf(G)) { heard = keyOf(G); state = G; replay(G.seq); }
      if (!instant && res && (a?.t === 'beat' || a?.t === 'add')) {
        await strike(res.d, res.t === 'beat' && !res.ok);
        if (res.t === 'beat' && !res.ok && res.want != null) { await C.wait(.15); await strike(res.want, false, true); }
        if (res.replay && !G.over) { state = G; glow(); heard = keyOf(G); await replay(res.replay); }
      }
      state = G; glow();
    },
    hilite(G, viewer, v) { me = viewer; state = G; on = v; glow(); },
    pointer(type, { x, y, G, can, choose }) {
      if (!can || !on || !G || G.over || G.turn !== me) return type === 'move' ? '' : false;
      const k = hit(camera, drums.slice(0, G.drums), x, y); if (type === 'move') return k >= 0 ? 'pointer' : '';
      if (type !== 'down' || k < 0) return false; choose({ t: G.phase === 'add' ? 'add' : 'beat', d: k }); return true;
    },
    screen(k) { const w = drums[k].getWorldPosition(V(0, 0, 0)).project(camera); return [(w.x + 1) / 2 * innerWidth, (1 - w.y) / 2 * innerHeight]; },
    async replayNow() { if (state) await replay(state.seq); },
    update(dt, T) { root.scale.setScalar(L.tall ? .86 : 1); root.position.z = L.tall ? -.45 : .3; C.update(dt); drums.forEach(g => { g.userData.name.quaternion.copy(camera.quaternion); if (g.userData.ring.visible) { const s = 1 + Math.sin(T * 6) * .06; g.userData.ring.scale.set(s, 1, s); } }); },
    clear() { on = false; glow(); },
  };
}
