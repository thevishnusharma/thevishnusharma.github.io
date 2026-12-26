import re
def sub(f,old,new,n=1):
    s=open(f).read(); c=s.count(old); assert c==n,(f,old,c); open(f,'w').write(s.replace(old,new))
sub('owner-ui.js','''\'<div class="oa-ib"><div class="oa-lg"\'''','''\'<div class="oa-ac" style="margin:0 0 10px">\' + A("ownerVoiceUpload('" + id + "')", "up", a.welcomeVoice ? "Naam ki awaaz badlein" : "Naam ki awaaz daalein") +
      (a.welcomeVoice ? A("ownerVoicePlay('" + id + "')", "chk", "Sunein") + A("ownerVoiceRemove('" + id + "')", "trash", "Hatayein", "d") : "") + "</div>" +
      \'<div class="oa-ib"><div class="oa-lg"\'''')
sub('owner-app.html','<script src="owner-ui.js"></script>','<script src="owner-ui.js"></script>\n<script src="owner-voice.js"></script>')
sub('index.html','<script defer src="otp-ui.js"></script>','<script defer src="otp-ui.js"></script>\n<script defer src="voice.js"></script>')
sub('script.js','rememberAdminEmail(a),enterAdminPanel();return}','rememberAdminEmail(a),enterAdminPanel(),window.VSVoice&&(VSVoice.say(7),VSVoice.remember(getCurrentAdminInstituteId()));return}')
sub('script.js','console.warn("[admin] Firebase sign-in failed",l.code)}','console.warn("[admin] Firebase sign-in failed",l.code);if(window.VSVoice&&n!==DEFAULT_ADMIN_ID&&/wrong-password|invalid-credential|invalid-login|user-not-found|invalid-email/.test(l.code||"")){VSVoice.say(8);return}}')
s=open('otp-ui.js').read()
sub('otp-ui.js','cool(60);\n','cool(60); if (opts.voice && window.VSVoice) VSVoice.say(5, 6);\n')
sub('otp-ui.js','catch (e) { err.textContent = msg(e); okB.disabled = false; code.select(); }','catch (e) { if (opts.voice && window.VSVoice) VSVoice.say(9); else err.textContent = msg(e); okB.disabled = false; code.select(); }')
sub('otp-ui.js','title: "Admin email verification",','title: "Admin email verification", voice: authInst === (window.vishnuFirebase || {}).auth || !!window.VSVoice,')
sub('otp-ui.js','document.body.appendChild(w);\n','document.body.appendChild(w);\n      if (opts.voice && window.VSVoice) $(w, ".so-info").style.display = "none";\n')
sub('otp-ui.js','voice: authInst === (window.vishnuFirebase || {}).auth || !!window.VSVoice,','voice: true,')
sub('push-worker/worker.js',"o.logoDataUrl = d.logoDataUrl;\n","o.logoDataUrl = d.logoDataUrl;\n  if (withLogo && typeof d.welcomeVoice === 'string' && d.welcomeVoice.length < 210000 && /^data:audio\\/mpeg;base64,[A-Za-z0-9+\\/=]+$/.test(d.welcomeVoice)) o.welcomeVoice = d.welcomeVoice;\n")
sub('sw.js','vishnusharma-v506','vishnusharma-v507')
sub('sw.js','"/otp-ui.js",','"/otp-ui.js","/voice.js",'+','.join(f'"/voice/{i}.mp3"' for i in range(1,10))+',')
sub('version.json','506','507')
