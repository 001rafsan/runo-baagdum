// What RUNO Baagdum shows: lives, how long the beat is, how far you are, and a button to hear the beat again
import { DRUMS } from './engine.js';
import { DC } from './board.js';
const bn = n => String(n).replace(/\d/g, d => '০১২৩৪৫৬৭৮৯'[d]), heart = (n, of) => '♥'.repeat(Math.max(0, n)) + '♡'.repeat(Math.max(0, of - n));
const SEAT = ['#e5233a', '#1f78e0', '#1a9c48', '#f2b705'];
export default {
  tapRolls: false,
  badge: (G, p) => G.out[p] ? '×' : bn(G.lives[p]),
  made: (G, p) => !G.out[p] && G.best[p] === Math.max(...G.best) && G.best[p] > 0,
  color: (G, p) => SEAT[p],
  status(G, p, me, on) { if (G.out[p]) return 'বিদায়'; if (on && !G.over) return G.phase === 'add' ? 'নতুন তাল দিচ্ছে' : `বাজাচ্ছে ${bn(G.idx)}/${bn(G.seq.length)}`; return heart(G.lives[p], G.lives[p] + (G.out[p] ? 0 : 0)); },
  score(G, name, me) {
    let h = `<b>তাল: ${bn(G.seq.length)}টা বোল</b> · তোমার জীবন ${heart(G.lives[me], Math.max(G.lives[me], (G.rules === 'quick' ? 1 : 2)))}`;
    if (!G.over && G.turn === me) h += G.phase === 'add' ? '<br>দারুণ! এবার যেকোনো একটা ঢোলে <b>নতুন বোল</b> দাও' : `<br>পুরো তাল বাজাও: ${bn(G.idx)}/${bn(G.seq.length)} হয়েছে`;
    else if (!G.over) h += `<br>${name(G.turn)} বাজাচ্ছে, মন দিয়ে শোনো`;
    return h;
  },
  buttons(G, me) { if (G.over || G.turn !== me || G.phase !== 'play' || G.idx > 0) return []; return [{ label: 'তাল আবার শোনো', cls: 'alt', run: ({ S }) => S.board.replayNow?.() }]; },
  botWait: () => 380,
  why: () => 'এখন তোমার পালা নয়',
  async show(ctx, p, a, res) {
    const { sfx } = ctx; if (!res) return;
    if (res.t === 'beat' && !res.ok) { ctx.burst(res.out ? 'বিদায়!' : 'ভুল তাল!', '#ff5a6e'); ctx.say(p, res.out ? 'তাল কেটে গেল, আমি বাদ' : 'উফ, ভুল ঢোল!', 'cry'); ctx.act(p, 'cry', 1); }
    else if (res.done) { sfx.special(); ctx.say(p, `${bn(res.len)} বোল, পুরো ঠিক!`, 'joy'); }
    else if (res.t === 'add') ctx.say(p, `নতুন বোল: ${DRUMS[res.d]}`, '');
  },
  end(G) {
    const rows = [...Array(G.n).keys()].sort((a, b) => (G.winners.includes(b) - G.winners.includes(a)) || G.best[b] - G.best[a]).map(p => [p, G.winners.includes(p) ? 'জয়ী' : G.out[p] ? 'বাদ' : 'হার', `সেরা তাল ${bn(G.best[p])} বোল`]);
    return { rows, goal: `শেষ তাল ${bn(G.seq.length)} বোলের` };
  },
};
