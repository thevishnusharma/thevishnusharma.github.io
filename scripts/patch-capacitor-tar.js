// Capacitor CLI 6 `tar.default.extract` use karta hai; surakshit tar (v7+) me `default` export nahi hai.
// Ye npm install/ci ke baad wahi ek line theek karta hai. Capacitor 7+ par upgrade karte waqt ise hata dein.
const fs = require('fs'), path = require('path');
const f = path.join(__dirname, '..', 'node_modules', '@capacitor', 'cli', 'dist', 'util', 'template.js');
if (!fs.existsSync(f)) process.exit(0);   // CLI install hi nahi (jaise --omit) — kuch karne ko nahi
const OLD = 'tar_1.default.extract(', NEW = '(tar_1.default || require("tar")).extract(';
const s = fs.readFileSync(f, 'utf8');
if (s.includes(NEW)) process.exit(0);
if (!s.includes(OLD)) { console.error('patch-capacitor-tar: Capacitor CLI badal gaya hai — ye script dobara jaanchein'); process.exit(1); }
fs.writeFileSync(f, s.replace(OLD, NEW));
console.log('patch-capacitor-tar: ok');
