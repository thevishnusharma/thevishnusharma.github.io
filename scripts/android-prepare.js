// `cap add android` ke baad: permissions, app icon, version. (android/ folder har build par naya banta hai)
const fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..'), A = path.join(ROOT, 'android', 'app');
// v404: campus geofence / "Allow all the time" HATA diya — ab default band (sirf ATT_GEOFENCE=1 dene par chalega, rakhna nahi hai)
const ATT_GEO = process.env.ATT_GEOFENCE === '1' && !/\.owner$/i.test(process.env.APP_ID || '');
if (!fs.existsSync(A)) { console.error('android/ nahi mila — pehle `npx cap add android` chalayein'); process.exit(1); }

// 1) Manifest: camera (OMR scan) + mic permission (sirf AI Call me user voice input dabaye tab); hardware optional
const mf = path.join(A, 'src/main/AndroidManifest.xml');
let m = fs.readFileSync(mf, 'utf8');
const perms = ['android.permission.INTERNET', 'android.permission.ACCESS_NETWORK_STATE', 'android.permission.CAMERA', 'android.permission.RECORD_AUDIO', 'android.permission.POST_NOTIFICATIONS', 'android.permission.VIBRATE'];
const feats = ['<uses-feature android:name="android.hardware.camera" android:required="false" />',
               '<uses-feature android:name="android.hardware.camera.autofocus" android:required="false" />',
               '<uses-feature android:name="android.hardware.microphone" android:required="false" />',
               '<uses-feature android:name="android.hardware.location.gps" android:required="false" />'];
// GPS location permission: Owner app (customer system) + Smart Attendance (student GPS+QR, admin school-location set) — har build me
perms.push('android.permission.ACCESS_FINE_LOCATION', 'android.permission.ACCESS_COARSE_LOCATION');
if (ATT_GEO) perms.push('android.permission.ACCESS_BACKGROUND_LOCATION', 'android.permission.RECEIVE_BOOT_COMPLETED');
let add = '';
perms.forEach(p => { if (!m.includes(p)) add += `    <uses-permission android:name="${p}" />\n`; });
feats.forEach(f => { if (!m.includes(f.slice(0, 60))) add += `    ${f}\n`; });
if (add) m = m.replace('</manifest>', add + '</manifest>');
fs.writeFileSync(mf, m);

// 2) Version (GitHub run number se har build ka versionCode badhta hai)
const code = parseInt(process.env.VERSION_CODE || '1', 10), name = process.env.VERSION_NAME || '1.0.' + code;
const g = path.join(A, 'build.gradle');
let b = fs.readFileSync(g, 'utf8');
b = b.replace(/versionCode\s+\d+/, 'versionCode ' + code).replace(/versionName\s+"[^"]*"/, 'versionName "' + name + '"');
// Release signing (sirf tab jab KEYSTORE_FILE env set ho — GitHub secrets se)
if (process.env.KEYSTORE_FILE && !b.includes('signingConfigs')) {
  b = b.replace('    buildTypes {', `    signingConfigs {
        release {
            storeFile file(System.getenv('KEYSTORE_FILE'))
            storePassword System.getenv('KEYSTORE_PASSWORD')
            keyAlias System.getenv('KEY_ALIAS')
            keyPassword System.getenv('KEY_PASSWORD')
        }
    }
    buildTypes {`).replace('        release {\n            minifyEnabled', '        release {\n            signingConfig signingConfigs.release\n            minifyEnabled');
  console.log('release signing configured');
}
fs.writeFileSync(g, b);

// 3) Icon: icon-512-maskable.png se (Capacitor ka default icon hata dete hain)
(async () => {
  let sharp; try { sharp = require('sharp'); } catch (e) { console.warn('sharp nahi mila — default icon rahega'); return; }
  const custom = (process.env.ICON_FILE || '').trim();
  const src = custom && fs.existsSync(custom) ? custom : path.join(ROOT, 'icon-512-maskable.png');
  if (!fs.existsSync(src)) { console.warn('icon nahi mila'); return; }
  const isCustom = src === custom; console.log(isCustom ? 'institute icon use ho raha hai' : 'default icon');
  const res = path.join(A, 'src/main/res');
  fs.rmSync(path.join(res, 'mipmap-anydpi-v26'), { recursive: true, force: true });
  const sizes = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
  for (const [d, s] of Object.entries(sizes)) {
    const dir = path.join(res, 'mipmap-' + d);
    fs.mkdirSync(dir, { recursive: true });
    for (const f of ['ic_launcher.png', 'ic_launcher_round.png', 'ic_launcher_foreground.png'])
      if (isCustom) {
        const inner = Math.round(s * 0.78), pad = Math.floor((s - inner) / 2), pad2 = s - inner - pad, W = { r: 255, g: 255, b: 255, alpha: 1 };
        const buf = await sharp(src).resize(inner, inner, { fit: 'contain', background: W }).flatten({ background: W }).png().toBuffer();
        await sharp(buf).extend({ top: pad, bottom: pad2, left: pad, right: pad2, background: W }).png().toFile(path.join(dir, f));
      } else await sharp(src).resize(s, s).png().toFile(path.join(dir, f));
  }
  console.log('icons generated');
})();
// 4) v222: institute ka native splash + status bar rang (brand data na ho to kuch nahi; fail ho to build nahi tootta)
(async () => { try { await require('./android-brand.js').apply(A, (process.env.ICON_FILE || '').trim()); } catch (e) { console.warn('native branding chhoda:', e.message); } })();
// 5) v401: Auto attendance — campus geofence plugin (native). Fail ho to baaki app/build nahi tootta (sirf ye feature nahi judta)
if (ATT_GEO) {
  try {
    let main = null;
    (function walk(d) { for (const f of fs.readdirSync(d, { withFileTypes: true })) { const q = path.join(d, f.name); if (f.isDirectory()) walk(q); else if (f.name === 'MainActivity.java') main = q; } })(path.join(A, 'src/main/java'));
    if (!main) throw new Error('MainActivity.java nahi mili');
    let src = fs.readFileSync(main, 'utf8');
    const pkg = (/^\s*package\s+([\w.]+)\s*;/m.exec(src) || [])[1];
    if (!pkg) throw new Error('package nahi mila');
    const dir = path.dirname(main), tpl = path.join(__dirname, 'android-native');
    // sab kuch pehle memory me taiyar karo, phir ek saath likho (adhura patch na rahe)
    const files = ['AttGeofencePlugin', 'AttGeofenceReceiver'].map(n => [path.join(dir, n + '.java'), fs.readFileSync(path.join(tpl, n + '.java.tpl'), 'utf8').replace(/__PKG__/g, pkg)]);
    if (!src.includes('AttGeofencePlugin')) {
      if (/super\.onCreate\s*\(/.test(src)) src = src.replace(/super\.onCreate\s*\(/, 'registerPlugin(AttGeofencePlugin.class);\n        super.onCreate(');
      else src = src.replace(/(public\s+class\s+MainActivity\s+extends\s+BridgeActivity\s*)\{\s*\}/, '$1{\n    @Override\n    public void onCreate(android.os.Bundle savedInstanceState) {\n        registerPlugin(AttGeofencePlugin.class);\n        super.onCreate(savedInstanceState);\n    }\n}');
      if (!src.includes('AttGeofencePlugin')) throw new Error('MainActivity me plugin register nahi ho paya');
    }
    let gr = fs.readFileSync(g, 'utf8');
    if (!gr.includes('play-services-location')) {
      if (!/^dependencies\s*\{/m.test(gr)) throw new Error('build.gradle me dependencies nahi mila');
      gr = gr.replace(/^dependencies\s*\{/m, "dependencies {\n    implementation 'com.google.android.gms:play-services-location:21.3.0'");
    }
    let mm = fs.readFileSync(mf, 'utf8');
    if (!mm.includes('AttGeofenceReceiver')) {
      if (!mm.includes('</application>')) throw new Error('manifest me </application> nahi mila');
      mm = mm.replace('</application>', '    <receiver android:name="' + pkg + '.AttGeofenceReceiver" android:enabled="true" android:exported="true">\n            <intent-filter><action android:name="android.intent.action.BOOT_COMPLETED" /></intent-filter>\n        </receiver>\n    </application>');
    }
    const dr = path.join(A, 'src/main/res/drawable'); fs.mkdirSync(dr, { recursive: true });
    files.forEach(([f, c]) => fs.writeFileSync(f, c));
    fs.writeFileSync(main, src); fs.writeFileSync(g, gr); fs.writeFileSync(mf, mm);
    fs.copyFileSync(path.join(tpl, 'ic_stat_attendance.xml'), path.join(dr, 'ic_stat_attendance.xml'));
    console.log('attendance geofence plugin added (package ' + pkg + ')');
  } catch (e) { console.warn('geofence plugin nahi joda (baaki app waisa hi):', e.message); }
}
console.log('android prepared: versionCode', code, 'versionName', name);
