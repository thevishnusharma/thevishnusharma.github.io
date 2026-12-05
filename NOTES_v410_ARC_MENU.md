# v410 — Arc slide menu (Admin + Student) + bottom nav fix

## Kya badla
- push-menu.js / push-menu.css (v10): slide menu ab list nahi, gol ARC hai. Curvature ka center LEFT me. Beech wala item bada + orange. App-theme (neumorphism, light) jaisa hi.
  Items upar-niche slide se ghoomte hain, ungli chhodte hi kisi ek item par ruk jaate hain (atakna band). Beech wale par tap = khulta hai.
  Home screen/page pehle ki tarah side me khisakta hai (tap karke band).
- Har item par "Hard click" awaaz + hard vibration; chunne par bhaari click + 3-jhatke. Band karne ke liye: localStorage `vs_menu_fx` = "off".
- Icons: emoji hata kar SVG (card ke naam se auto).
- BUG FIX (bottom nav gayab ho jaata tha): push-menu.js har touchstart par #home-screen par `will-change:transform` lagata tha -> #sn-nav / #an-nav (position:fixed) scroll ke saath khisak jaate the.
  Ab will-change sirf asli horizontal drag me lagta hai.
- scripts/android-prepare.js: android.permission.VIBRATE joda (APK me vibration ke liye).
- sw.js cache v409, index.html me push-menu.css/js ?v=10.
- Login/signup page par menu band: role() ab login form dikhne par khali lautata hai; logout par khula menu bhi band.
