/* v408: SnapInstitutes — Worker se public list (bina auth), cache (stale-while-revalidate), Worker fail par cache, Firestore fallback sirf login ke saath */
const assert = require("assert"); const fs = require("fs");
function boot(fetchImpl, extra) {
  const store = {}; const w = { SNAP_CONFIG: { workerUrl: "https://w.example" }, addEventListener() {}, ...(extra || {}) };
  const ctx = { window: w, document: { addEventListener() {} }, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    fetch: fetchImpl, setTimeout: (f) => { f(); return 0; }, requestIdleCallback: undefined, AbortController, console, Date, JSON, Promise };
  const fn = new Function(...Object.keys(ctx), fs.readFileSync("institute-public.js", "utf8"));
  fn(...Object.values(ctx)); return { w, store };
}
(async () => {
  let calls = 0, fail = false;
  const f = async (url) => { calls++; if (fail) throw new Error("net"); return { ok: true, json: async () => ({ ok: true, institutes: [{ id: "a", name: "A", active: true }, { id: "b", name: "B", requiresJoinCode: true }] }) }; };
  const { w, store } = boot(f);
  await new Promise((r) => setImmediate(r));
  const l1 = await w.SnapInstitutes.list(); assert.strictEqual(l1.length, 2); assert.ok(store["snap_pub_inst_list_v1"], "cache save");
  const c0 = calls; await w.SnapInstitutes.list(); assert.strictEqual(calls, c0, "fresh cache: koi naya fetch nahi");
  fail = true; const l2 = await w.SnapInstitutes.list(true); assert.strictEqual(l2.length, 2, "Worker fail => purani cache");
  const seen = []; await w.SnapInstitutes.listSWR((a, fromCache) => seen.push(fromCache), false); assert.strictEqual(seen[0], true, "SWR: pehle cache turant");
  const g = boot(async () => { throw new Error("net"); }); // koi cache nahi, Worker fail, firebase user nahi => reject (anonymous ke bharose Firestore nahi)
  await assert.rejects(() => g.w.SnapInstitutes.list(), /no auth|net/);
  console.log("OK test_institute_public_v408");
})().catch((e) => { console.error(e); process.exit(1); });
