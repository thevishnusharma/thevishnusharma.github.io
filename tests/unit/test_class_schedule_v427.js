// v427: weekly schedule + chhutti helpers (class-schedule.js)
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const win = { VSBatch: { ext: { adminViews: {} } } };
vm.runInNewContext(fs.readFileSync(__dirname + '/../../class-schedule.js', 'utf8'), { window: win, console });
const S = win.VSSched;
let n = 0; const t = (name, fn) => { fn(); n++; console.log('ok -', name); };
const slots = [{ id: 's1', day: 1, start: '09:00', end: '10:00', subject: 'Maths', mode: 'offline' }, { id: 's2', day: 1, start: '08:00', end: '08:45', subject: 'Sci', mode: 'both', link: 'https://youtu.be/abcdefghijk' }, { id: 's3', day: 2, start: '09:00', end: '10:00', subject: 'Eng', mode: 'online' }];
t('Monday me 2 classes, samay ke hisab se', () => { const o = S.occurrences(slots, [], '2026-12-14'); assert.deepStrictEqual(o.map(x => x.id), ['s2', 's1']); });
t('chhutti wale din koi class nahi', () => { assert.strictEqual(S.occurrences(slots, [{ d: '2026-12-14', t: 'X' }], '2026-12-14').length, 0); });
t('Tuesday ki alag class', () => { assert.deepStrictEqual(S.occurrences(slots, [], '2026-12-15').map(x => x.id), ['s3']); });
t('item id stable aur safe', () => { assert.strictEqual(S.itemId({ id: 's1' }, '2026-12-14'), 'sl_s1_20261214'); });
t('minutes', () => { assert.strictEqual(S.mins(slots[0]), 60); assert.strictEqual(S.mins(slots[1]), 45); });
console.log(n + ' tests passed');
