const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function boot(config, capacitor, withEnterprise) {
  const calls = [];
  const firebase = {
    apps: [],
    initializeApp() { this.apps.push({}); },
    /* v430: firebase-config.js ab app-instance (firebase.app()) se firestore/storage/auth leta hai */
    app() { const fb = this; return { name: '[DEFAULT]', firestore: () => fb.firestore(), storage: () => fb.storage(), auth: () => fb.auth() }; },
    appCheck() { return { activate(key, refresh) { calls.push(['web', key, refresh]); return Promise.resolve(); } }; },
    firestore() { calls.push(['firestore']); return { enablePersistence() { return Promise.resolve(); } }; },
    storage() { return {}; },
    auth() { return { onAuthStateChanged() { return function () {}; }, signInAnonymously() { return Promise.resolve(); } }; }
  };
  if (withEnterprise) firebase.appCheck.ReCaptchaEnterpriseProvider = class ReCaptchaEnterpriseProvider { constructor(key) { this.key = key; } };
  const window = { VS_CONFIG: { appCheck: config }, Capacitor: capacitor, addEventListener() {} };
  const context = { window, firebase, console: { warn() {} }, Promise, String, Object };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', '..', 'firebase-config.js'), 'utf8'), context);
  return { window, calls };
}

async function main() {
  const web = boot({ enabled: true, webSiteKey: 'public-site-key', tokenAutoRefresh: true, nativeEnabled: true });
  assert.deepStrictEqual(web.calls[0], ['web', 'public-site-key', true]);
  assert.strictEqual(web.window.vishnuFirebase.appCheckState, 'off'); // async activation status settles below
  await web.window.vishnuFirebase.appCheckReady;
  assert.strictEqual(web.window.vishnuFirebase.appCheckState, 'initialized:web-recaptcha-v3');
  assert.ok(web.calls.findIndex((c) => c[0] === 'web') < web.calls.findIndex((c) => c[0] === 'firestore'));

  let nativeCall;
  const native = boot({ enabled: true, nativeEnabled: true, tokenAutoRefresh: true }, {
    platform: 'android', isNativePlatform: () => true,
    nativePromise(plugin, method, options) { nativeCall = { plugin, method, options }; return Promise.resolve(); }
  });
  await native.window.vishnuFirebase.appCheckReady;
  assert.strictEqual(JSON.stringify(nativeCall), JSON.stringify({ plugin: 'FirebaseAppCheck', method: 'initialize', options: { isTokenAutoRefreshEnabled: true } }));
  assert.strictEqual(native.window.vishnuFirebase.appCheckState, 'initialized:android-play-integrity');

  // v409: reCAPTCHA Enterprise key (Google Cloud) => ReCaptchaEnterpriseProvider
  const enterprise = boot({ enabled: true, webSiteKey: 'ent-key-id', webProvider: 'enterprise', tokenAutoRefresh: true }, null, true);
  assert.strictEqual(enterprise.calls[0][0], 'web'); assert.strictEqual(enterprise.calls[0][1].constructor.name, 'ReCaptchaEnterpriseProvider'); assert.strictEqual(enterprise.calls[0][1].key, 'ent-key-id');
  await enterprise.window.vishnuFirebase.appCheckReady;
  assert.strictEqual(enterprise.window.vishnuFirebase.appCheckState, 'initialized:web-recaptcha-enterprise');
  const noEnt = boot({ enabled: true, webSiteKey: 'ent-key-id', webProvider: 'enterprise' }, null, false);
  await noEnt.window.vishnuFirebase.appCheckReady;
  assert.strictEqual(noEnt.window.vishnuFirebase.appCheckState, 'web-enterprise-provider-missing');
  assert.strictEqual(noEnt.calls.filter((c) => c[0] === 'web').length, 0);

  const unconfigured = boot({ enabled: true, webSiteKey: '' }, null);
  assert.strictEqual(unconfigured.window.vishnuFirebase.appCheckState, 'web-site-key-missing');
  console.log('App Check bootstrap checks passed.');
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
