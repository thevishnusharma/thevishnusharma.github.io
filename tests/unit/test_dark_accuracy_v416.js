// v416: dark / noisy / pencil photos must not produce silent wrong answers, and bright photos must stay perfect.
const S = require('./synth_sheet_v416');
const api = S.load();
const exam = { questions: 100, sets: 1, rollDigits: 2, includeRollNumber: true, scanIgnoreSet: false };
let fail = 0; const T = (name, ok, info) => { console.log((ok ? 'PASS ' : 'FAIL ') + name + (info ? '  ' + info : '')); if (!ok) fail++; };
const CONDS = {
  'bright photo':            { white: 225, noise: 3,  ink: 'mix', black: 6,  blur: 0, shadow: 0,   grad: .05 },
  'dim room + shadow':       { white: 130, noise: 8,  ink: 'mix', black: 10, blur: 1, shadow: .25, grad: .25 },
  'dark room, noisy':        { white: 95,  noise: 11, ink: 'mix', black: 12, blur: 1, shadow: .30, grad: .30 },
  'dark + pencil + erasers': { white: 90,  noise: 12, ink: .42,   black: 12, blur: 1, shadow: .25, grad: .20, erased: true },
  'pencil, medium light':    { white: 120, noise: 8,  ink: .45,   black: 10, blur: 1, shadow: .30, grad: .30, erased: true },
};
for (const name of Object.keys(CONDS)) {
  let err = 0, q = 0, rollOk = 0, N = 2;
  for (let i = 0; i < N; i++) {
    S.setSeed(900 + i * 53);
    const r = S.render(api, exam, CONDS[name]);
    const res = api.ln(S.canvasOf(r.gray, api.O), exam, r.gray);
    const sc = S.score(api, res, r.truth); err += sc.hardErr; q += sc.q; rollOk += sc.rollOk;
  }
  T(name + ': 0 wrong answers, roll read', err === 0 && rollOk === N, `errors ${err}/${q}`);
}
process.exit(fail ? 1 : 0);
