/* v409 — live site ke security headers jaanchein: node scripts/verify-headers.js https://<aapki-site>/ */
const url = process.argv[2] || "https://thevishnusharma.github.io/";
const need = [["strict-transport-security", /max-age=\d{7,}/], ["x-content-type-options", /nosniff/i], ["x-frame-options", /SAMEORIGIN|DENY/i],
  ["referrer-policy", /./], ["permissions-policy", /camera/], ["content-security-policy", /frame-ancestors/], ["content-security-policy-report-only", /connect-src/]];
(async () => {
  const r = await fetch(url, { redirect: "follow" }); let bad = 0;
  console.log("URL:", r.url, "status", r.status, "\n");
  for (const [h, re] of need) { const v = r.headers.get(h); const ok = !!v && re.test(v); if (!ok) bad++; console.log(ok ? "  ✅" : "  ❌", h, ok ? "" : "(nahi mila — host headers support karta hai? Cloudflare Pages / Firebase Hosting chahiye)"); }
  console.log(bad ? `\n❌ ${bad} header kam hain` : "\n✅ Sab headers maujood"); process.exit(bad ? 1 : 0);
})().catch((e) => { console.error(e.message); process.exit(2); });
