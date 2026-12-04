/* The Vishnu Sharma — story city (student + teacher). Pure canvas, no library, works with download.html CSP. */
(function(){
var cv=document.getElementById('sc');if(!cv)return;
var ctx=cv.getContext('2d'),W=0,H=0,S=10,ox=0,oy=0,t=0,last=0,base=10;
function rs(){var r=cv.getBoundingClientRect(),d=Math.min(window.devicePixelRatio||1,2);W=r.width;H=r.height;cv.width=W*d;cv.height=H*d;ctx.setTransform(d,0,0,d,0,0);base=Math.min(W/50,H/26);}
addEventListener('resize',rs);rs();
function P(x,y,z){return[ox+(x-y)*S,oy+(x+y)*S*.5-(z||0)*S*.8];}
function poly(a,c){ctx.beginPath();ctx.moveTo(a[0][0],a[0][1]);for(var i=1;i<a.length;i++)ctx.lineTo(a[i][0],a[i][1]);ctx.closePath();ctx.fillStyle=c;ctx.fill();}
function flat(x,y,w,d,c,z){z=z||0;poly([P(x,y,z),P(x+w,y,z),P(x+w,y+d,z),P(x,y+d,z)],c);}
function box(x,y,w,d,h,c){poly([P(x,y+d,h),P(x+w,y+d,h),P(x+w,y+d,0),P(x,y+d,0)],c[1]);poly([P(x+w,y,h),P(x+w,y+d,h),P(x+w,y+d,0),P(x+w,y,0)],c[2]);flat(x,y,w,d,c[0],h);}
function wins(x,y,w,d,h,c){var i,k;for(i=0;i<w-.5;i++)for(k=.8;k<h-.5;k+=1.1)poly([P(x+i+.25,y+d,k),P(x+i+.75,y+d,k),P(x+i+.75,y+d,k+.55),P(x+i+.25,y+d,k+.55)],c);for(i=0;i<d-.5;i++)for(k=.8;k<h-.5;k+=1.1)poly([P(x+w,y+i+.25,k),P(x+w,y+i+.75,k),P(x+w,y+i+.75,k+.55),P(x+w,y+i+.25,k+.55)],c);}
function man(x,y,c,z,s){var p=P(x,y,z||0),u=S*.28*(s||1);ctx.fillStyle='rgba(0,0,0,.18)';ctx.beginPath();ctx.ellipse(p[0],P(x,y,0)[1],u*.8,u*.35,0,0,6.3);ctx.fill();ctx.fillStyle=c;ctx.fillRect(p[0]-u*.55,p[1]-u*2,u*1.1,u*1.8);ctx.fillStyle='#f1c9a5';ctx.beginPath();ctx.arc(p[0],p[1]-u*2.5,u*.55,0,6.3);ctx.fill();}
function tree(x,y){var a=P(x,y,0),b=P(x,y,1),c=P(x,y,1.6);ctx.strokeStyle='#6b4a2b';ctx.lineWidth=S*.15;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke();ctx.fillStyle='#3f8f4a';ctx.beginPath();ctx.arc(c[0],c[1],S*.7,0,6.3);ctx.fill();ctx.fillStyle='#4fa55a';ctx.beginPath();ctx.arc(c[0]-S*.15,c[1]-S*.15,S*.4,0,6.3);ctx.fill();}
function tag(txt,x,y,z,big){var p=P(x,y,z);ctx.font='700 '+(big?Math.max(11,S*.5):11)+'px Inter,system-ui,sans-serif';var w=ctx.measureText(txt).width+20,h=big?Math.max(24,S*.8):22,rx=p[0]-w/2,ry=p[1]-h;ctx.beginPath();if(ctx.roundRect)ctx.roundRect(rx,ry,w,h,h/2);else ctx.rect(rx,ry,w,h);ctx.fillStyle=big?'#140e00':'#1d4d3f';ctx.fill();ctx.strokeStyle=big?'#f2b705':'#9fd9c3';ctx.lineWidth=2;ctx.stroke();ctx.fillStyle=big?'#f7d154':'#fff';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(txt,p[0],ry+h/2);}
/* ---- story data ---- */
var L={home:[3.5,11.5],road:[8,9.5],ground:[5,8.6],gate:[16.5,8.7],cls:[14.5,8.7],res:[18.2,8.7]};
var FO={home:[4,12,2.4],road:[9,9.5,2.2],ground:[6,7,2.3],gate:[16,6.5,2.1],cls:[16,6.5,2.1],res:[16,6.5,2.1]};
var STORY={
student:[
{l:'home',h:'Subah 6 baje, Rohan ka ghar',p:'Rohan ka alarm bajta hai. Aaj The Vishnu Sharma me Physics ka unit test hai. Wo phone kholta hai: admit card ready hai aur notification aaya hai, "Test aaj 4 baje".'},
{l:'road',h:'Raaste me dost Aman',p:'Aman raaste me mil jata hai. Dono saath chalte hain aur chapter ke sawal ek-dusre se puchte hain. Rohan ke phone me kal ke galat sawal "My Mistakes" me saved hain, wahi dobara dekh leta hai.'},
{l:'ground',h:'Football ground',p:'Ground par bacche khel rahe hain. Aman kehta hai, "Test ke baad yahin khelenge." Rohan hasta hai, par pehle test.'},
{l:'gate',h:'Institute ka gate',p:'Gate par THE VISHNU SHARMA ka board. Rohan andar jata hai, attendance lag jati hai aur class ka time app me dikh jata hai.'},
{l:'cls',h:'Class aur practice',p:'Vishnu Sir chapter samjhate hain. Class ke baad Rohan app me practice test deta hai. Timer chalta hai aur har test ke baad result turant milta hai.'},
{l:'res',h:'Result aur rank',p:'Sir ne OMR sheet phone camera se scan ki. Rohan ka Rank 3 aaya, 48 students me. App batata hai ki Biology weak hai, wahi practice karni hai. Rohan muskurata hai: "Agli baar Rank 1."'}],
teacher:[
{l:'home',h:'Vishnu Sir ki subah',p:'Sir institute ke liye nikalte hain. Raaste me app par dekhte hain ki aaj kaun se tests hain aur kitne students ne kal ka test diya.'},
{l:'gate',h:'Institute khulta hai',p:'Gate par pahunchte hi attendance dekhte hain: kaun aaya, kaun absent. Pura record ek hi jagah, register ki zarurat nahi.'},
{l:'cls',h:'Class aur test taiyar',p:'Chapter padhane ke baad question bank se sawal chunte hain aur test ka paper aur online test dono taiyar. Students ko notification chala jata hai.'},
{l:'res',h:'OMR scan',p:'Test ke baad answer sheets phone camera se scan hoti hain. Marks turant aate hain, copy check karne me ghante nahi lagte.'},
{l:'res',h:'Rank aur admit card',p:'Ek tap me rank list publish hoti hai. Agle test ke admit card bhi students ke phone me aa jate hain.'},
{l:'ground',h:'Shaam ko progress',p:'Sir dekhte hain kaun se chapter me students kamzor hain. Agli class me wahi par focus. Sab kuch The Vishnu Sharma app me, aapke institute ke naam se.'}]};
var who='student',st=0,full=false,q=[],w={x:L.home[0],y:L.home[1]},fr={x:2.6,y:11.7},cam={x:4,y:12,z:2.4};
function $(i){return document.getElementById(i);}
function go(i){var s=STORY[who];st=Math.max(0,Math.min(s.length-1,i));full=false;var a=L[s[st].l];q=[[w.x,9.5],[a[0],9.5],a];if(Math.abs(w.y-9.5)<.3)q.shift();ui();}
function ui(){var s=STORY[who],e=s[st],last=st==s.length-1;$('stN').textContent=(who=='student'?'STUDENT':'TEACHER')+' \u2022 '+(st+1)+' / '+s.length;$('stH').textContent=e.h;$('stP').textContent=e.p;$('stPrev').style.visibility=st?'visible':'hidden';$('stNext').textContent=last?'Download app':'Aage \u2192';$('stWeb').hidden=!last;$('stFull').classList.toggle('on',full);[].forEach.call(document.querySelectorAll('.tabs button'),function(b){b.classList.toggle('on',b.dataset.w==who);});}
function setWho(k){who=k;w.x=L.home[0];w.y=L.home[1];fr.x=w.x-.9;fr.y=w.y+.2;q=[];go(0);}
$('stNext').onclick=function(){if(st==STORY[who].length-1){var d=$('download');if(d)d.scrollIntoView({behavior:'smooth'});}else go(st+1);};
$('stPrev').onclick=function(){go(st-1);};
$('stFull').onclick=function(){full=!full;ui();};
[].forEach.call(document.querySelectorAll('.tabs button'),function(b){b.onclick=function(){setWho(b.dataset.w);};});
/* ---- scene ---- */
var cars=[],cc=['#d9534f','#4a90d9','#f0ad4e','#5cb85c','#8e6bbf','#eee'],i;
var LN=[['x',9.25,1],['x',9.75,-1],['y',10.2,1],['y',10.75,-1]];
for(i=0;i<8;i++)cars.push({l:LN[i%4],p:(i*7)%30-6,sp:3+(i%3)*1.2,c:cc[i%6]});
var boats=[{p:2,y:-3,s:.9},{p:14,y:-6,s:.6},{p:-8,y:-9,s:.75}];
var TR=[[8.8,3],[8.8,6.5],[12,2.5],[12,8],[9,12.5],[12,12.5],[12,17],[9,18],[20.8,10.8],[1,9],[24,12],[1.2,20]];
var HS=[[2,13],[6.5,13],[2,17.5],[6.5,17.5]];
function frame(ts){requestAnimationFrame(frame);var dt=Math.min((ts-last)/1000,.05)||.016;last=ts;t+=dt;
if(q.length){var g=q[0],dx=g[0]-w.x,dy=g[1]-w.y,d=Math.hypot(dx,dy);if(d<.12)q.shift();else{w.x+=dx/d*3.2*dt;w.y+=dy/d*3.2*dt;}}
var k=Math.min(1,dt*3),f=full?[11,9,1]:FO[STORY[who][st].l],fw=w.x+.0;
var tx=full?f[0]:(STORY[who][st].l=='home'||STORY[who][st].l=='road'?w.x+(f[0]-w.x)*.35:f[0]),ty=full?f[1]:(STORY[who][st].l=='home'||STORY[who][st].l=='road'?w.y+(f[1]-w.y)*.35:f[1]);
cam.x+=(tx-cam.x)*k;cam.y+=(ty-cam.y)*k;cam.z+=(f[2]-cam.z)*k;
fr.x+=(w.x-.9-fr.x)*Math.min(1,dt*3);fr.y+=(w.y+.25-fr.y)*Math.min(1,dt*3);
S=base*cam.z;ox=W/2-(cam.x-cam.y)*S;oy=H*.36-(cam.x+cam.y)*S*.5;
ctx.fillStyle='#bfe3f2';ctx.fillRect(0,0,W,H);
flat(-14,-14,52,14.5,'#2f9fcf');flat(-14,-.5,52,1,'#e8d9b0');flat(-14,.5,52,40,'#d8d6cc');
for(i=0;i<12;i++){var wv=P(i*3-4+Math.sin(t+i)*.6,-2-i%4*2,0);ctx.fillStyle='rgba(255,255,255,.35)';ctx.fillRect(wv[0],wv[1],S*1.2,2);}
flat(2,3,6,5,'#6fb86b');flat(2,3,6,.12,'#fff');flat(2,7.88,6,.12,'#fff');flat(2,3,.12,5,'#fff');flat(7.88,3,.12,5,'#fff');flat(4.94,3,.12,5,'#fff');
flat(13,7.6,7.5,1.4,'#ece6da');flat(-14,9,52,1,'#3a3d42');flat(10,.5,1,30,'#3a3d42');
for(i=-12;i<26;i+=2){flat(i,9.45,.9,.1,'#eee');flat(10.45,i+8,.1,.9,'#eee');}
for(i=0;i<5;i++)flat(8.6+i*.35,9,.2,1,'#fff');
var O=[];
O.push({k:30,f:function(){box(13.5,3,6,4.5,5,['#f2c94c','#e8e0cc','#cfc6ad']);wins(13.5,3,6,4.5,5,'#3b5a78');poly([P(15.8,7.5,0),P(17.2,7.5,0),P(17.2,7.5,1.8),P(15.8,7.5,1.8)],'#5a4326');}});
O.push({k:14,f:function(){box(-1,3,3.5,3.5,7,['#c8c2b6','#b9c4cc','#98a4ad']);wins(-1,3,3.5,3.5,7,'#3b5a78');}});
O.push({k:44,f:function(){box(13.5,12,6,5,4,['#2a78a8','#9fb6c4','#8a9aa6']);wins(13.5,12,6,5,4,'#3b5a78');}});
O.push({k:38,f:function(){box(21,3.5,4,5,3.4,['#a85a44','#b5634a','#8b4a38']);wins(21,3.5,4,5,3.4,'#e9d9a6');}});
HS.forEach(function(h){O.push({k:h[0]+h[1]+6,f:function(){box(h[0],h[1],3,3,2,['#b4533c','#f0e0c8','#d9c9ae']);wins(h[0],h[1],3,3,2,'#3b5a78');}});});
TR.forEach(function(p){O.push({k:p[0]+p[1],f:function(){tree(p[0],p[1]);}});});
cars.forEach(function(c){var ax=c.l[0],lo=ax=='x'?-14:.5,hi=ax=='x'?26:30;c.p+=c.l[2]*c.sp*dt;if(c.p>hi)c.p=lo;if(c.p<lo)c.p=hi;var x=ax=='x'?c.p:c.l[1],y=ax=='x'?c.l[1]:c.p;O.push({k:x+y+1,f:function(){box(x-.5,y-.2,ax=='x'?1.1:.4,ax=='x'?.4:1.1,.5,[c.c,c.c,'#00000030']);}});});
boats.forEach(function(b){b.p+=b.s*dt*3;if(b.p>26)b.p=-14;var bb=Math.sin(t*1.5+b.s)*.05;O.push({k:b.p+b.y,f:function(){box(b.p,b.y,2.2,.9,.5+bb,['#fff','#e6e6e6','#c8c8c8']);box(b.p+.6,b.y+.1,.8,.7,1,['#f5c542','#e0b23a','#c79a2e']);}});});
for(i=0;i<5;i++){var px=4.9+2.3*Math.sin(t*.7+i*2),py=5.5+1.8*Math.cos(t*.9+i*1.7);(function(x,y,c){O.push({k:x+y,f:function(){man(x,y,c,0,.9);}});})(px,py,i%2?'#d9534f':'#4a90d9');}
[[15,8.3,'#8e6bbf'],[17.6,8.5,'#5cb85c'],[19,8.3,'#f0ad4e']].forEach(function(m){O.push({k:m[0]+m[1],f:function(){man(m[0],m[1],m[2],0,.9);}});});
var mv=q.length>0;
O.push({k:w.x+w.y,f:function(){man(w.x,w.y,who=='student'?'#ff7a1a':'#1f7a5a',mv?Math.abs(Math.sin(t*10))*.12:0,1.15);}});
if(who=='student'&&st>0)O.push({k:fr.x+fr.y,f:function(){man(fr.x,fr.y,'#4a90d9',mv?Math.abs(Math.sin(t*10+1))*.12:0,1.05);}});
O.sort(function(a,b){return a.k-b.k;});O.forEach(function(o){o.f();});
tag('THE VISHNU SHARMA',16.5,5.3,6,true);tag('Football ground',5,5.5,.6);tag(who=='student'?'Rohan ka ghar':'Sir ka ghar',3.5,14.5,3);
var wp=P(w.x,w.y,0);tag(who=='student'?'Rohan':'Vishnu Sir',w.x,w.y,2.9);
}
setWho('student');requestAnimationFrame(frame);
})();
