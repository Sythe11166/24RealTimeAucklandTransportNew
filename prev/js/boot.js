/* First thing the page runs, before anything is drawn (23 Dec 2026): the sky and the time, so the first frame is already the real
   thing. Also the home of the sky maths, shared with sky.js. Nothing here may wait for data or touch the page's elements.
   Start-up (owner: "how Apple would approach it"; Apple's guidance: a launch screen looks like the first screen, no logo, no wait):
   1 your sky for this minute, with the time large on it, like a lock screen · 2 the light comes up from where the sun is ·
   3 when the cards are ready the time flies into its own tile and the cards settle into place (bootGo in app.js) */
const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,t)=>a.map((c,i)=>{const x=hx(c),y=hx(b[i]);return '#'+x.map((v,k)=>Math.round(v+(y[k]-v)*t).toString(16).padStart(2,'0')).join('')});
/* ---------- sky: worked out from where the sun actually is over Auckland (elevation and compass direction), not from fixed times.
   Facing north (where the NZ sun sits), the glow rises on the right in the morning, crosses high at midday and sets on the left.
   Twilight steps through the real phases (golden hour, sunset, civil "blue hour", nautical, night); clouds grey it in proportion
   to the cloud cover, and a cloudy night picks up Auckland's warm city glow. It's one still gradient, repainted once a minute. ---------- */
function sunPos(d){const R=Math.PI/180,L0=typeof WXL==='function'?WXL():BOOT.loc,lat=L0.lat,lon=L0.lon,jd=d.getTime()/864e5+2440587.5,n=jd-2451545,L=(280.46+.9856474*n)%360,g=(357.528+.9856003*n)%360*R,
  lam=(L+1.915*Math.sin(g)+.02*Math.sin(2*g))*R,eps=(23.439-4e-7*n)*R,ra=Math.atan2(Math.cos(eps)*Math.sin(lam),Math.cos(lam)),dec=Math.asin(Math.sin(eps)*Math.sin(lam)),
  gmst=(18.697374558+24.06570982441908*n)%24,ha=((gmst*15+lon)*R-ra),la=lat*R,el=Math.asin(Math.sin(la)*Math.sin(dec)+Math.cos(la)*Math.cos(dec)*Math.cos(ha)),
  az=Math.atan2(-Math.sin(ha),Math.tan(dec)*Math.cos(la)-Math.sin(la)*Math.cos(ha));return{el:el/R,az:((az/R)+360)%360}}
/* zenith, middle, horizon, sun glow, opposite-sky glow, horizon band, accent — keyed by the sun's elevation in degrees */
const SKYK=[[-90,['#02040a','#050b1c','#0a142c','#0b1534','#0c1636','#101b3e','#24346e']],[-18,['#02040a','#060c1f','#0c1734','#0e1a3c','#0d173a','#141f46','#2a3a78']],
  [-12,['#040a1c','#0b1838','#1b2d5e','#26397a','#151f48','#2c3c7c','#3a52a8']],[-6,['#0b1a3f','#1d3772','#4b5f9e','#7a72bc','#2c3672','#8670ae','#5a6cd0']],
  [-2,['#1b3370','#4762a6','#d9927e','#ff9a5c','#a87cb4','#ffae7a','#ff8a5c']],[1,['#36639f','#7a9fd2','#ffbf86','#ffb04a','#d79ab8','#ffcf96','#ffa64d']],
  [6,['#3f82d4','#86bbee','#ffe0b2','#ffd27a','#a8cdf2','#ffe7c4','#ffc561']],[20,['#2f7ee0','#6eb2f2','#bfe2ff','#fff1c0','#8cc8ff','#d8efff','#6ec1ff']],
  [50,['#2873da','#5ea8ef','#b2dbff','#fffbe2','#7cbcff','#cde9ff','#79c4f4']]];
const OVC=['#7c8796','#98a3b1','#c0c8d2','#d9dee5','#aab4c0','#d0d6de','#c7d0dc'];
const lum=h=>{const c=hx(h);return (.2126*c[0]+.7152*c[1]+.0722*c[2])/255};
function skyPal(el,rising){let i=SKYK.findIndex(k=>el<k[0]);if(i<0)i=SKYK.length;let p;
  if(i===0)p=SKYK[0][1];else if(i===SKYK.length)p=SKYK[i-1][1];else{const a=SKYK[i-1],b=SKYK[i];p=mix(a[1],b[1],(el-a[0])/(b[0]-a[0]))}
  if(!rising&&el>-8&&el<8)p=mix(p,p.map((c,j)=>j>=2&&j!==4?mix([c],['#ff7a45'],.18)[0]:c),1-Math.abs(el)/8);   /* sunsets run warmer than sunrises */
  return p}
/* the whole sky for a moment: colours, where the glow sits, how strong it is, stars. cc = cloud cover 0-100 or null */
function skyNow(now,cc,k){const s=sunPos(now),rising=sunPos(new Date(now.getTime()+6e5)).el>s.el;let pal=skyPal(s.el,rising);
  const c=cc!=null?cc/100:(k==='cloud'||k==='fog'||k==='rain'||k==='storm'?.9:k==='part'?.45:.1);
  let cl=Math.max(0,c-.15)/.85;if(k==='rain'||k==='fog')cl=Math.max(cl,.85);if(k==='storm')cl=1;
  if(cl>0){const L=Math.max(.05,Math.min(1,lum(pal[1])*1.25)),grey=OVC.map(x=>mix([x],['#000000'],1-L)[0]);
    if(s.el<-6)grey[2]=mix([grey[2]],['#3b2a22'],.55)[0],grey[5]=mix([grey[5]],['#4a3424'],.5)[0];   /* city glow under night cloud */
    pal=mix(pal,grey,cl*.88)}
  if(k==='rain'||k==='storm')pal=mix(pal,pal.map(()=>'#05070c'),k==='storm'?.35:.18);
  return{pal,cl,el:s.el,az:s.az,warm:s.el>-6&&s.el<12&&cl<.6,sx:50+Math.sin(s.az*Math.PI/180)*46,sy:s.el<0?100+Math.min(12,-s.el):100-Math.min(1,s.el/60)*104,
    sun:Math.max(0,Math.min(1,(s.el+10)/14))*(1-cl*.75),stars:Math.max(0,Math.min(1,(-s.el-5)/8))*(1-cl*.92)}}
function skySet(S){const H=document.documentElement,st=H.style;H.classList.toggle('warm',S.warm);   /* golden hour: the clock-tile wordmark goes white */
  ['b1','b2','b3','o1','o2','o3','glow'].forEach((x,j)=>st.setProperty('--'+x,S.pal[j]));
  st.setProperty('--sx',S.sx.toFixed(1)+'%');st.setProperty('--sy',S.sy.toFixed(1)+'%');st.setProperty('--sun',S.sun.toFixed(2));st.setProperty('--stars',S.stars.toFixed(2))}
/* what the last visit knew: where, and the weather if it is under 6 hours old */
const BOOT={on:0,loc:{lat:-36.85,lon:174.76},cc:null,kind:''};
try{const J=k=>JSON.parse(localStorage.getItem(k)||'null'),la=+localStorage.getItem('wxLat'),lo=+localStorage.getItem('wxLon'),p=J('keep_stop'),w=J('keep_wx');
  if(la&&lo)BOOT.loc={lat:la,lon:lo};else if(p&&p.v&&p.v.lat)BOOT.loc={lat:+p.v.lat.toFixed(2),lon:+p.v.lon.toFixed(2)};
  if(w&&w.v&&w.v.W&&Date.now()-w.t<6*36e5){BOOT.cc=w.v.W.cc;BOOT.kind=w.v.W.kind||''}}catch(e){}
try{const H=document.documentElement,d=new Date(),f=o=>new Intl.DateTimeFormat('en-NZ',{timeZone:'Pacific/Auckland',...o}).formatToParts(d),g=(P,t)=>(P.find(x=>x.type===t)||{}).value||'';
  const T=f({hour:'numeric',minute:'2-digit',hour12:true}),A=f({weekday:'long',day:'numeric',month:'long'});
  skySet(skyNow(d,BOOT.cc,BOOT.kind));H.style.setProperty('--bt','"'+g(T,'hour')+':'+g(T,'minute')+'"');H.style.setProperty('--bd','"'+g(A,'weekday')+' '+g(A,'day')+' '+g(A,'month')+'"');
  /* night-screen hours: a dark room, so nothing bright, no big white time; the night screen comes up out of black */
  const N=f({hour:'2-digit',minute:'2-digit',hourCycle:'h23'}),n=g(N,'hour')+':'+g(N,'minute'),L=(k,x)=>{const v=localStorage.getItem(k);return v==null?x:v},a=L('dimOn','22:00'),b=L('dimOff','05:30');
  if(a&&b&&(a>b?n>=a||n<b:n>=a&&n<b))H.classList.add('bnight');
  H.classList.add('booting');BOOT.on=1}catch(e){}
