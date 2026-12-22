// RUNO Baagdum (বাগডুম): the drum memory game. Pure rules: no screen, no network.
// The drums play a beat. On your turn you play the whole beat back, drum by drum, then add one beat of your own.
// Miss a beat and you lose a life; lose every life and you are out. The last drummer standing wins.
// 2 to 4 players, each for themselves.
export function seeded(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const DRUMS = ['ঢোল', 'ঢাক', 'তবলা', 'খোল', 'কাঁসর'];
export const RULES = { classic: { drums: 5, start: 2, lives: 2, cap: 24 }, quick: { drums: 4, start: 3, lives: 1, cap: 16 } };

export class Game {
  constructor({ n = 2, rnd = Math.random, rules = 'classic' } = {}) {
    n = Math.max(2, Math.min(4, n | 0)); const R = RULES[rules] || RULES.classic;
    Object.assign(this, { n, rnd, rules, drums: R.drums, cap: R.cap, round: 1, over: false, winner: -1, winners: [], gained: 0, prize: 0, phase: 'play',
      seq: [...Array(R.start)].map(() => Math.floor(rnd() * R.drums)), idx: 0, lives: Array(n).fill(R.lives), out: Array(n).fill(false), best: Array(n).fill(0), last: null });
    this.turn = Math.floor(rnd() * n); this.first = this.turn;
  }
  moves() { if (this.over) return []; return [...Array(this.drums).keys()].map(d => ({ t: this.phase === 'add' ? 'add' : 'beat', d })); }
  act(p, a) {
    if (this.over || p !== this.turn || !a) return false; const d = a.d | 0; if (d < 0 || d >= this.drums) return false;
    if (a.t === 'beat' && this.phase === 'play') {
      if (d === this.seq[this.idx]) { this.idx++; const res = { t: 'beat', d, ok: true, idx: this.idx, len: this.seq.length };
        if (this.idx >= this.seq.length) { this.phase = 'add'; this.best[p] = Math.max(this.best[p], this.seq.length); res.done = true; if (this.seq.length >= this.cap) { this.finish('cap'); res.end = true; } }
        this.last = { p, ...res }; return res; }
      const res = { t: 'beat', d, ok: false, want: this.seq[this.idx], idx: this.idx }; this.lives[p]--;
      if (this.lives[p] <= 0) { this.out[p] = true; res.out = true; }
      this.last = { p, ...res, want: undefined };
      if (this.out.filter(x => !x).length <= 1) { this.finish('last'); res.end = true; return res; }
      this.pass(res); return res;
    }
    if (a.t === 'add' && this.phase === 'add') { this.seq.push(d); const res = { t: 'add', d, len: this.seq.length }; this.last = { p, ...res }; this.pass(res); return res; }
    return false;
  }
  pass(res) { let q = this.turn; do { q = (q + 1) % this.n; if (q === this.first) this.round++; } while (this.out[q]); this.turn = q; this.phase = 'play'; this.idx = 0; res.replay = this.seq.slice(); res.next = q; }
  finish(why) {
    this.phase = 'over'; this.over = true; this.why = why; const live = [...Array(this.n).keys()].filter(p => !this.out[p]), top = Math.max(...live.map(p => this.lives[p]));
    this.winners = live.filter(p => this.lives[p] === top); this.winner = this.winners[0]; this.turn = this.winner; this.gained = 20 + this.seq.length * 4; this.prize = this.gained;
  }
  snapshot() { const { rnd, ...s } = this; return JSON.parse(JSON.stringify(s)); }
  static fromSnapshot(s, rnd = Math.random) { const g = Object.create(Game.prototype); Object.assign(g, JSON.parse(JSON.stringify(s)), { rnd }); return g; }
}
export const viewFor = g => g.snapshot();
export const adopt = s => Game.fromSnapshot(s);
export function legal(g, p) { return g.over || p !== g.turn ? [] : g.moves(); }
// bots: a memory that slips more as the beat grows; they add a beat that breaks the pattern
export function think(g, rnd = Math.random) {
  if (g.over) return null;
  if (g.phase === 'add') { const last = g.seq[g.seq.length - 1]; let d; do { d = Math.floor(rnd() * g.drums); } while (d === last && rnd() < .7); return { t: 'add', d }; }
  const len = g.seq.length, slip = Math.min(.5, .0025 * Math.pow(len, 1.55) * (g.drums / 4)), want = g.seq[g.idx];
  if (rnd() < slip) { let d; do { d = Math.floor(rnd() * g.drums); } while (d === want); return { t: 'beat', d }; }
  return { t: 'beat', d: want };
}
export function applyMove(g, p, a) { if (!a || (a.t !== 'beat' && a.t !== 'add')) return false; return g.act(p, a); }
export function sanitize(m) { const t = String(m?.t || ''); if (t !== 'beat' && t !== 'add') return null; return { t, d: Math.max(0, Math.min(4, m.d | 0)) }; }
export function waitFor(g, a, res) { if (a.t === 'deal') return 1500; return res?.replay ? 900 + res.replay.length * 420 : 450; }
export const GAME = { id: 'baagdum', min: 2, max: 4, modes: [2, 3, 4], mode: 2 };
export const VARIANTS = ['classic', 'quick'];
export const create = ({ n, rnd, rules }) => new Game({ n, rnd, rules });
