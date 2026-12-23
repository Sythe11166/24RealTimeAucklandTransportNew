/* ---------- time (once a minute; seconds bar and colon are CSS), sun, sky ---------- */
let qDay=null,SR=360,SS=1200;
/* where the weather is for: the suburb set in Settings › Widgets, else the area around your bus stop (about 1 km, from AT), else central Auckland */
const WXL=()=>{const la=+LS.g('wxLat',''),lo=+LS.g('wxLon','');if(la&&lo)return{lat:la,lon:lo,src:'set'};
  if(typeof stopPos!=='undefined'&&stopPos&&stopPos.lat&&stopPos.lon)return{lat:Math.round(stopPos.lat*100)/100,lon:Math.round(stopPos.lon*100)/100,src:'stop'};return{lat:-36.85,lon:174.76,src:'akl'}};
function sunCalc(){
  const p=aklParts(),N=Math.floor((Date.UTC(+p.year,+p.month-1,+p.day)-Date.UTC(+p.year,0,0))/864e5),R=Math.PI/180,L0=WXL(),lat=L0.lat*R,lh=L0.lon/15,u=new Date();
  const off=(((nowMin()-(u.getUTCHours()*60+u.getUTCMinutes()+u.getUTCSeconds()/60))+600)%1440+1440)%1440-600;
  const f=up=>{const t=N+((up?6:18)-lh)/24,M=.9856*t-3.289,L=((M+1.916*Math.sin(M*R)+.02*Math.sin(2*M*R)+282.634)%360+360)%360;
    let RA=Math.atan(.91764*Math.tan(L*R))/R;RA=(RA%360+360)%360;RA+=Math.floor(L/90)*90-Math.floor(RA/90)*90;RA/=15;
    const sd=.39782*Math.sin(L*R),ch=(Math.cos(90.833*R)-sd*Math.sin(lat))/(Math.cos(Math.asin(sd))*Math.cos(lat)),H=(up?360-Math.acos(ch)/R:Math.acos(ch)/R)/15,T=H+RA-.06571*t-6.622;
    return Math.round((((((T-lh)%24)+24)%24)*60+off)%1440);};
  return [f(true),f(false)];
}
function secBar(s){if(ECO)return;const b=$('tsb');b.style.transition='none';b.style.transform='scaleX('+(s/60)+')';void b.offsetWidth;b.style.transition='transform '+(60-s)+'s linear';b.style.transform='scaleX(1)'}
function tick(){
  const p=aklParts();
  safe('Clock',()=>{roll($('th'),p.hour);roll($('tn'),p.minute);$('ap').textContent=p.dayPeriod||''});
  safe('Date',()=>{const day=Math.floor(Date.UTC(+p.year,+p.month-1,+p.day)/864e5);
    if(day!==qDay){qDay=day;{const d=new Date(),o={timeZone:TZ};setTimeout(()=>safe('Clock fit',clkFit),50);$('dt').innerHTML='<b>'+esc(d.toLocaleDateString('en-NZ',{...o,weekday:'long'}))+'</b><span>'+esc(d.toLocaleDateString('en-NZ',{...o,day:'numeric',month:'long'}))+'</span>'}[SR,SS]=sunCalc()}});
  safe('Valorant',()=>{if(TK.exp&&Date.now()>TK.exp)valRender()});
  safe('Clock',()=>secBar(+p.second));safe('Stocks',mkt);safe('Quote',quote);safe('Sky',skyBg);safe('Countdowns',tickCountdowns);
  safe('Island',()=>{ilRefresh('s');ilRefresh('l')});
}
function schedTick(){const d=new Date();setTimeout(()=>{safe('Clock',tick);safe('Alerts',minuteChecks);schedTick()},60000-(d.getSeconds()*1000+d.getMilliseconds())+40)}
const hx=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(a,b,t)=>a.map((c,i)=>{const x=hx(c),y=hx(b[i]);return '#'+x.map((v,k)=>Math.round(v+(y[k]-v)*t).toString(16).padStart(2,'0')).join('')});
let WX={kind:'sun',code:0,day:1};
/* ---------- sky: worked out from where the sun actually is over Auckland (elevation and compass direction), not from fixed times.
   Facing north (where the NZ sun sits), the glow rises on the right in the morning, crosses high at midday and sets on the left.
   Twilight steps through the real phases (golden hour, sunset, civil "blue hour", nautical, night); clouds grey it in proportion
   to the cloud cover, and a cloudy night picks up Auckland's warm city glow. It's one still gradient, repainted once a minute. ---------- */
function sunPos(d){const R=Math.PI/180,L0=WXL(),lat=L0.lat,lon=L0.lon,jd=d.getTime()/864e5+2440587.5,n=jd-2451545,L=(280.46+.9856474*n)%360,g=(357.528+.9856003*n)%360*R,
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
/* ---------- keeping every card distinct from the sky behind it ----------
   The cards float with no rims, so what separates a card from the page is only its tone. For each card this measures
   the lightness (CIE L*, the scale the eye perceives as even steps) of the card and of the sky right behind it, and if
   they're too close it moves the card's tone away from the sky: darker if the card is the darker of the two, lighter if
   it's the lighter, never by more than it needs. On a dark sky a smaller step is enough (the eye is more sensitive to
   differences in the dark), and shadows are made stronger on bright skies, where they actually show. */
const sRGB=v=>{v/=255;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)};
const Yof=c=>.2126*sRGB(c[0])+.7152*sRGB(c[1])+.0722*sRGB(c[2]);
const Lof=Y=>Y>.008856?116*Math.cbrt(Y)-16:903.3*Y;
const rgb2hsl=c=>{const [r,g,b]=c.map(v=>v/255),mx=Math.max(r,g,b),mn=Math.min(r,g,b),l=(mx+mn)/2,d=mx-mn;if(!d)return[0,0,l];
  const s2=d/(1-Math.abs(2*l-1));let h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;return[(h*60+360)%360,s2,l]};
const hsl2rgb=(h,s2,l)=>{const c=(1-Math.abs(2*l-1))*s2,x=c*(1-Math.abs((h/60)%2-1)),m=l-c/2,[r,g,b]=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];return[r,g,b].map(v=>(v+m)*255)};
const pcol=str=>{const out=[];String(str).replace(/rgba?\(([^)]+)\)/g,(_,a)=>{const p=a.split(/[ ,\/]+/).filter(Boolean).map(Number);out.push([p[0],p[1],p[2],p.length>3?p[3]:1])});return out};
/* the sky is drawn again, small, on a canvas with the same layers as the page background (base gradient, the sun's glow,
   the opposite glow, the horizon), so the colour behind each card is measured rather than guessed */
function skyCanvas(){const P=WX.pal,W=64,H=Math.round(64*innerHeight/innerWidth),cv=skyCanvas.c||(skyCanvas.c=document.createElement('canvas'));cv.width=W;cv.height=H;
  const x=cv.getContext('2d',{willReadFrequently:true}),cs=getComputedStyle(document.documentElement),num=v=>parseFloat(cs.getPropertyValue(v))||0;
  const g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,P[0]);g.addColorStop(.52,P[1]);g.addColorStop(1,P[2]);x.fillStyle=g;x.fillRect(0,0,W,H);
  const rad=(cx,cy,rx,ry,col,a,stop)=>{if(a<=0)return;x.save();x.translate(cx,cy);x.scale(1,ry/rx);const r=x.createRadialGradient(0,0,0,0,0,rx);const c=hx(col);
    r.addColorStop(0,'rgba('+c+','+a+')');r.addColorStop(stop,'rgba('+c+',0)');x.fillStyle=r;x.fillRect(-rx*2,-rx*2,rx*4,rx*4);x.restore()};
  const sx=num('--sx')/100||.8,sy=num('--sy')/100||.9;
  rad(sx*W,sy*H,.58*W,.52*H,P[3],num('--sun'),.72);rad((1-sx)*W,.82*H,.6*W,.4*H,P[4],.7,.7);rad(.5*W,1.06*H,.9*W,.38*H,P[5],1,.72);
  const gl=document.querySelector('.glow');if(gl&&getComputedStyle(gl).display!=='none'){const q=gl.getBoundingClientRect(),k=W/innerWidth;rad((q.left+q.width/2)*k,(q.top+q.height/2)*k,q.width/2*k,q.height/2*k,P[6],.62,.62)}
  return {x,W,H}}
function sepCards(){const P=WX.pal;if(!P)return;const K=skyCanvas(),sc=K.W/innerWidth;
  const avg=r=>{const x0=Math.max(0,Math.floor(r.left*sc)),y0=Math.max(0,Math.floor(r.top*sc)),w=Math.max(1,Math.min(K.W-x0,Math.ceil(r.width*sc))),h=Math.max(1,Math.min(K.H-y0,Math.ceil(r.height*sc)));
    const d=K.x.getImageData(x0,y0,w,h).data;let m=[0,0,0],n=0;for(let i=0;i<d.length;i+=4){m[0]+=d[i];m[1]+=d[i+1];m[2]+=d[i+2];n++}return m.map(v=>v/n)};
  const at=y=>avg({left:0,top:y-2,width:innerWidth,height:4});
  const Lsky=Lof(Yof(at(innerHeight*.5)));document.documentElement.style.setProperty('--sha',Lsky>55?'.42':Lsky>30?'.5':'.6');
  const out=[];
  document.querySelectorAll('main>section.g').forEach(c=>{if(!c.offsetParent)return;const r=c.getBoundingClientRect(),B=avg(r);
    /* the card's own colour: its background, or the layer that covers it (stack card, news cover or photo) */
    let src=c;const big=[...c.querySelectorAll('.stc.on,.stc,#nwbg i.on')].find(e=>e.offsetWidth>=c.offsetWidth*.8&&e.offsetHeight>=c.offsetHeight*.8);
    let cs=getComputedStyle(big||c),cols=pcol(cs.backgroundImage).concat(pcol(cs.backgroundColor)).filter(x=>x[3]>0);
    if(!cols.length&&big){cs=getComputedStyle(c);cols=pcol(cs.backgroundImage).concat(pcol(cs.backgroundColor)).filter(x=>x[3]>0)}
    if(!cols.length||(big&&/url\(/.test(cs.backgroundImage))){c.style.removeProperty('--tone');return}   /* photos look after themselves */
    let w=0;const m=[0,0,0];cols.forEach(x=>{const a=x[3];for(let j=0;j<3;j++)m[j]+=(x[j]*a+B[j]*(1-a));w++});for(let j=0;j<3;j++)m[j]/=w;
    const Lc=Lof(Yof(m)),Lb=Lof(Yof(B)),need=(Lb<25&&Lc<25?10:16),d=Lc-Lb;let tone='';
    if(Math.abs(d)<need){
      /* bright sky: cards go deeper (richer, never washed out); dark sky: cards lift; in between, away from the sky */
      let up=Lb<30?true:Lb>50?false:d>=0;if(up&&Lb+need>97)up=false;if(!up&&Lb-need<3)up=true;
      /* dark card on a dark (night) sky: go deeper, never lift to grey. Lifting washed the Valorant card grey and dimmed its
         small text (user, 13 Dec 2026). When the sky is too dark to go deeper, leave the card as it is; its shadow separates it. */
      const night=Lb<30&&Lc<30;if(night)up=false;
      /* the overlay is the card's own hue, very deep or very light, so the card gets richer or paler, never greyer */
      /* a white card (Your routes) on a bright or overcast sky: going deeper with its own hue meant a grey wash (white has no hue),
         so it read dull grey (user, 19 Dec 2026). Leave light, colourless cards white: their shadow separates them */
      /* colourless = red, green and blue close together (HSL saturation is unreliable near white: 250,251,253 reads 60%, so the
         white cards never qualified and still got the wash; 20 Dec 2026) */
      if(!up&&Lc>85&&Math.max(...m)-Math.min(...m)<24){c.style.removeProperty('--tone');if(big)big.style.removeProperty('--tone');out.push((c.id||'?')+' '+Math.round(Lc)+'/'+Math.round(Lb)+' (white card, left alone)');return}
      const tL=up?Lb+need:Lb-need,[h,sa]=rgb2hsl(m),O=hsl2rgb(h,Math.min(1,sa*1.15+.05),up?.9:.13),L=a=>Lof(Yof(m.map((v,j)=>v+(O[j]-v)*a)));
      if(night&&Lb-need<2){c.style.removeProperty('--tone');if(big)big.style.removeProperty('--tone');out.push((c.id||'?')+' '+Math.round(Lc)+'/'+Math.round(Lb)+' (night, left alone)');return}
      let lo=0,hi=.6;for(let i=0;i<14;i++){const mid=(lo+hi)/2;(up?L(mid)<tL:L(mid)>tL)?lo=mid:hi=mid}
      tone='rgba('+O.map(Math.round).join(',')+','+hi.toFixed(3)+')'}
    if(tone){c.style.setProperty('--tone',tone);if(big)big.style.setProperty('--tone',tone)}else{c.style.removeProperty('--tone');if(big)big.style.removeProperty('--tone')}
    out.push((c.id||'?')+' '+Math.round(Lc)+'/'+Math.round(Lb)+(tone?' → '+tone:''))});
  D['card separation']=out.join(' · ')}
function skyBg(at){
  const now=at||new Date(),s=sunPos(now),s2=sunPos(new Date(now.getTime()+6e5)),rising=s2.el>s.el,k=WX.kind;
  let pal=skyPal(s.el,rising);
  const cc=IS.W&&IS.W.cc!=null?IS.W.cc/100:(k==='cloud'||k==='fog'||k==='rain'||k==='storm'?.9:k==='part'?.45:.1);
  let cl=Math.max(0,cc-.15)/.85;if(k==='rain'||k==='fog')cl=Math.max(cl,.85);if(k==='storm')cl=1;
  if(cl>0){const L=Math.max(.05,Math.min(1,lum(pal[1])*1.25)),grey=OVC.map(c=>mix([c],['#000000'],1-L)[0]);
    if(s.el<-6)grey[2]=mix([grey[2]],['#3b2a22'],.55)[0],grey[5]=mix([grey[5]],['#4a3424'],.5)[0];   /* city glow under night cloud */
    pal=mix(pal,grey,cl*.88)}
  if(k==='rain'||k==='storm')pal=mix(pal,pal.map(()=>'#05070c'),k==='storm'?.35:.18);
  document.documentElement.classList.toggle('warm',s.el>-6&&s.el<12&&cl<.6);   /* golden hour: the clock-tile wordmark goes white */
  WX.pal=pal;const st=document.documentElement.style;['b1','b2','b3','o1','o2','o3','glow'].forEach((x,j)=>st.setProperty('--'+x,pal[j]));
  const sx=50+Math.sin(s.az*Math.PI/180)*46,sy=s.el<0?100+Math.min(12,-s.el):100-Math.min(1,s.el/60)*104;
  st.setProperty('--sx',sx.toFixed(1)+'%');st.setProperty('--sy',sy.toFixed(1)+'%');
  st.setProperty('--sun',(Math.max(0,Math.min(1,(s.el+10)/14))*(1-cl*.75)).toFixed(2));                 /* how strong the sun glow is (fades out in deep twilight) */
  st.setProperty('--stars',(Math.max(0,Math.min(1,(-s.el-5)/8))*(1-cl*.92)).toFixed(2));
  document.querySelector('meta[name=theme-color]').content=pal[1];
  D.sky='sun '+s.el.toFixed(1)+'° · '+Math.round(s.az)+'° · cloud '+Math.round(cl*100)+'%';
  setTimeout(()=>safe('Card separation',sepCards),60);
}

/* ---------- weather effects: canvas only for rain/snow/storm, 30fps, 1x pixel ratio ---------- */
/* One mode (owner, 19 Dec 2026): Dynamic mode is gone. Eco is always on and carries the smart motion: changes move once, on the
   graphics chip (transform and opacity only), and nothing loops to get attention. The old setting is cleared. */
if(LS.g('eco')!==null)try{localStorage.removeItem('eco')}catch(e){}
const ECO=true;
function applyEco(){document.body.classList.add('eco')}
applyEco();
const fxc=$('fx'),fx=fxc.getContext('2d');let FW=0,FH=0,FP=[],FM='none',FN=0,FL=0,FT=0,NX=4,raf=0;
function fxSet(m,n){FM=m;FN=n;const k=innerWidth*innerHeight/800000*.6;FP=Array.from({length:Math.round(n*k*(ECO?.6:1))},()=>({x:Math.random()*FW,y:Math.random()*FH,v:.6+Math.random()*.8,r:Math.random()}))}
function fxSize(){FW=fxc.width=innerWidth;FH=fxc.height=document.documentElement.classList.contains('vhfit')?parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--vhfit'))||innerHeight:innerHeight;fxSet(FM,FN)}
let fxTm=0;const fxStop=()=>{cancelAnimationFrame(raf);clearTimeout(fxTm)},fxOk=()=>!ECO||LS.g('fx','0')==='1';
function fxLoop(t){try{fxFrame(t)}catch(e){logErr('Weather effects',e);FM='none';fxStop()}}
function fxFrame(t){
  if(ECO)fxTm=setTimeout(()=>fxLoop(performance.now()),90);else raf=requestAnimationFrame(fxLoop);if(t-FT<(ECO?66:33))return;const dt=Math.min(.1,(t-FT)/1000);FT=t;fx.clearRect(0,0,FW,FH);
  if(FM==='rain'||FM==='storm'){fx.strokeStyle='rgba(255,255,255,.4)';fx.lineWidth=1.2;fx.beginPath();
    FP.forEach(p=>{const L=14+p.r*16,sp=900+p.v*700;fx.moveTo(p.x,p.y);fx.lineTo(p.x-L*.18,p.y+L);p.y+=sp*dt;p.x-=sp*dt*.18;if(p.y>FH||p.x<-40){p.y=-L;p.x=Math.random()*FW*1.15}});fx.stroke()}
  else if(FM==='snow'){fx.fillStyle='rgba(255,255,255,.85)';fx.beginPath();FP.forEach(p=>{const r=1.5+p.r*2.5;fx.moveTo(p.x+r,p.y);fx.arc(p.x,p.y,r,0,6.283);p.y+=(40+p.v*50)*dt;p.x+=Math.sin(t/1000*p.v+p.r*10)*22*dt;if(p.y>FH+8){p.y=-8;p.x=Math.random()*FW}});fx.fill()}
  if(FM==='storm'){NX-=dt;if(NX<=0){FL=1;NX=5+Math.random()*9}FL=Math.max(0,FL-dt*2.2);if(FL>0){fx.fillStyle='rgba(255,255,255,'+FL*.3+')';fx.fillRect(0,0,FW,FH)}}
}
function fxStart(){fxStop();fx.clearRect(0,0,FW,FH);if(FM!=='none'&&fxOk()&&!REDUCE&&!document.hidden&&!(typeof DM!=='undefined'&&DM.on))ECO?fxLoop(performance.now()):raf=requestAnimationFrame(fxLoop)}
function fxFor(c){return c>=95?['storm',300]:c>=85?['snow',200]:c>=80?['rain',c>=82?300:170]:c>=71&&c<=77?['snow',c>=75?280:140]:c>=66&&c<=67?['rain',200]:c>=61&&c<=65?['rain',c===65?300:c===63?200:120]:c>=51&&c<=57?['rain',70]:['none',0]}

/* ---------- weather icons (GlanceOS set): the logo's sun (a disc with a halo, no rays), one cloud shape in two depths,
   solid sky-blue rain streaks, orange only for thunder. Every gradient runs top to bottom. Static, so they cost nothing ---------- */
const HCL='M17 50h31a11 11 0 0 0 1.6-21.9A15 15 0 0 0 21 26.5 12 12 0 0 0 17 50z';
const hCl=(f,t)=>'<path d="'+HCL+'" fill="url(#'+f+')" transform="'+(t||'')+'"/>';
const hSun=(x,y,r)=>'<circle cx="'+x+'" cy="'+y+'" r="'+(r*1.75)+'" fill="url(#hH)"/><circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="url(#hS)"/>';
const hMoon=(x,y,r)=>'<path d="M'+(x+r*.35)+' '+(y-r)+'A'+r+' '+r+' 0 1 0 '+(x+r)+' '+(y+r*.45)+'A'+(r*.95)+' '+(r*.95)+' 0 0 1 '+(x+r*.35)+' '+(y-r)+'z" fill="url(#hM)"/>';
const hStar=(x,y,k)=>'<path d="M'+x+' '+(y-k)+'l'+(k*.3)+' '+(k*.7)+' '+(k*.7)+' '+(k*.3)+'-'+(k*.7)+' '+(k*.3)+'-'+(k*.3)+' '+(k*.7)+'-'+(k*.3)+'-'+(k*.7)+'-'+(k*.7)+'-'+(k*.3)+' '+(k*.7)+'-'+(k*.3)+'z" fill="#fff6e6"/>';
const hRain=[[25,46],[34,49],[43,46]].map(([x,y])=>'<path d="M'+x+' '+y+'l-2.6 7.5" stroke="#3b82d6" stroke-width="4.4" stroke-linecap="round"/>').join('');
const ICONS={
  sun:d=>d?hSun(32,32,16):hMoon(32,32,14)+hStar(48,14,3)+hStar(52,26,2),
  part:d=>(d?hSun(42,22,12):hMoon(42,21,11)+hStar(56,9,2.2))+hCl('hC','translate(-6 6)'),
  cloud:()=>hCl('hCr','translate(4 -9) scale(.8)')+hCl('hC','translate(-4 4)'),
  fog:()=>hCl('hC','translate(0 -6)')+'<rect x="12" y="50" width="32" height="4.5" rx="2.25" fill="#c9d3ea"/><rect x="20" y="57" width="34" height="4.5" rx="2.25" fill="#c9d3ea"/>',
  rain:()=>hCl('hCr','translate(0 -9)')+hRain,
  snow:()=>hCl('hC','translate(0 -8)')+[[22,52],[32,57],[42,52],[27,61],[37,62]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="2.8" fill="#fff" stroke="#c9d3ea" stroke-width="1"/>').join(''),
  storm:()=>hCl('hCs','translate(0 -8)')+'<path d="M35 40l-9 13h7l-4 10 11-15h-7l4-8z" fill="url(#hB)"/>'};
const ic=(k,d)=>'<svg class="wi" viewBox="0 0 64 64" aria-hidden="true">'+ICONS[k](d?1:0)+'</svg>';
const kind=c=>c===0?'sun':c<3?'part':c===3?'cloud':c<50?'fog':c<70?'rain':c<80?'snow':c<83?'rain':c<90?'snow':'storm';
const LAB={sun:'Clear',part:'Partly cloudy',cloud:'Overcast',fog:'Fog',rain:'Rain',snow:'Snow',storm:'Thunderstorms'};
/* Card skies (owner picked A, 20 Dec 2026): one vertical gradient per condition in brand blues and nothing warm at the bottom;
   partly cloudy's old sand (#e8b86a) turned to olive mud under the card-separation shade. Sunset is the one warm moment (skyFor) */
const SKYD={sun:['#1B57B3','#4F90DC'],part:['#24508F','#5F88BD'],cloud:['#3E5470','#6A7F99'],fog:['#4A5A70','#76879C'],rain:['#1B3049','#38557A'],snow:['#3F6492','#7FA2C8'],storm:['#141C2E','#2E3A58']},
  SKYN={sun:['#0B1426','#17295A'],part:['#0B1426','#1B2C58'],cloud:['#121A2A','#26324A'],fog:['#151C28','#2C3646'],rain:['#0A1320','#1F3450'],snow:['#16223A','#34507A'],storm:['#08090F','#232845']};
/* the hour before sunset on a clear or partly cloudy day: gold at the bottom */
function skyFor(k,day){const s=(day?SKYD:SKYN)[k]||SKYD.part;if(!day||(k!=='sun'&&k!=='part'))return s;
  const ss=sunCalc()[1],m=nowMin();return ss-m>=0&&ss-m<=60?['#244A86','#C98F6A']:s}
/* Strong wind (20 Dec 2026: the card said Rain on a day every forecast called windy and partly cloudy): sustained 30 km/h or gusts of 50 */
const windy=c=>(c.wind_speed_10m||0)>=30||(c.wind_gusts_10m||0)>=50;
/* The model's "now" code can be a light shower or drizzle while nothing is falling and nothing is due in the next hour;
   then the sky is described by its cloud cover instead of calling it rain */
function kindNow(c,m){const k=kind(c.weather_code),light=[51,53,56,61,80].includes(c.weather_code);if(k!=='rain'||!light)return k;
  const next=((m&&m.precipitation)||[]).slice(0,4).reduce((a,b)=>a+(b||0),0);if((c.precipitation||0)>0||next>=.2)return k;
  const cc=c.cloud_cover==null?60:c.cloud_cover;return cc<30?'sun':cc<75?'part':'cloud'}
const DIRS=['N','NNE','NE','ENE','E','ESE','SE','SSE','S','SSW','SW','WSW','W','WNW','NW','NNW'];

/* ---------- weather pages: now, next 6 hours, 5 days ---------- */
/* the one thing worth knowing next, for the pill under the temperature */
function wxNext(w){const td=F5.format(new Date()),nh=Math.floor(nowMin()/60),H=(w.hx||[]).filter(x=>x.d>td||(x.d===td&&x.hr>=nh)).slice(0,26);
  const wet=x=>x.p>=50||x.k==='rain'||x.k==='storm'||x.k==='snow',lab=x=>(x.hr%12||12)+(x.hr<12?'am':'pm')+(x.d===td?'':' tomorrow'),nm=k=>k==='storm'?'Storms':k==='snow'?'Snow':'Rain',k=w.kind;
  if(k==='rain'||k==='storm'||k==='snow'){const e=H.find((x,q)=>q>0&&!wet(x));return {k,t:nm(k)+(e?' until '+lab(e):' for the next day')}}
  const r=H.find(wet);if(r)return {k:r.k==='storm'||r.k==='snow'?r.k:'rain',t:nm(r.k)+' from '+lab(r)};
  return {k:'sun',d:w.day,t:'Dry for the next day'}}
const PG={
  now:w=>{const n=wxNext(w);return '<div class="w2n"><div class="w2l"><div class="w2t"><span data-rk="t">'+w.t+'</span>°</div><div class="w2c">'+w.lab+asOf('weather')+'</div><div class="w2h">H '+w.hi+'° · L '+w.lo+'° · '+(w.wy?'Gusts '+w.gust+' km/h':'Feels '+w.fl+'°')+'</div>'+
    '<div class="w2x">'+ic(n.k,n.d==null?1:n.d)+'<span>'+esc(n.t)+'</span></div></div><div class="w2i">'+ic(w.kind,w.day)+'</div></div>'},
  hours:w=>{const H=[{l:'Now',k:w.kind,d:w.day,t:w.t,p:0}].concat(w.h).slice(0,5),t0=Math.max(...H.map(x=>x.t)),t1=Math.min(...H.map(x=>x.t)),sp=Math.max(t0-t1,6),mx=(t0+t1)/2+sp/2,
      y=x=>(30+(mx-x.t)/sp*50),n=H.length,pts=H.map((x,q)=>((q+.5)/n*1000).toFixed(1)+' '+y(x).toFixed(1));
    const L=q=>((q+.5)/n*100).toFixed(2)+'%';
    return '<div class="w2hr" style="--n:'+n+'"><div class="w2top">'+H.map((x,q)=>'<div class="w2col'+(q?'':' on')+'"><span class="w2lb">'+x.l+'</span>'+ic(x.k,x.d)+'<span class="w2p">'+(x.p>=20?x.p+'%':'')+'</span></div>').join('')+'</div>'+
      '<div class="w2pl"><svg class="w2ln" viewBox="0 0 1000 100" preserveAspectRatio="none"><path d="M'+pts.join(' L')+'" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="3" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/></svg>'+
      H.map((x,q)=>'<b style="left:'+L(q)+';top:'+y(x).toFixed(1)+'%">'+x.t+'°</b><i class="'+(q?'':'on')+'" style="left:'+L(q)+';top:'+y(x).toFixed(1)+'%"></i>').join('')+'</div></div>'},
  days:w=>{const D=[{n:'Today',k:w.kind,hi:w.hi,lo:w.lo}].concat(w.d).slice(0,5),mn=Math.min(...D.map(x=>x.lo)),mx=Math.max(...D.map(x=>x.hi)),sp=Math.max(1,mx-mn);
    return '<div class="w2dy">'+D.map((x,q)=>{const p=w.dd&&w.dd[q]?w.dd[q].p:0;return '<div class="w2col'+(q?'':' on')+'"><span class="w2lb">'+x.n+'</span>'+ic(x.k,1)+'<span class="w2p">'+(p>=30?p+'%':'')+'</span><b>'+x.hi+'°</b><div class="w2bar"><i style="top:'+((mx-x.hi)/sp*100).toFixed(0)+'%;bottom:'+((x.lo-mn)/sp*100).toFixed(0)+'%"></i></div><small>'+x.lo+'°</small></div>'}).join('')+'</div>'}
};
rotor('wx','wb','wdt',pg=>IS.W?PG[PG[pg]?pg:'now'](IS.W):IS.werr?ES('off','Weather unavailable','Trying again soon'):ES('load','Loading weather'),12000,{tr:'tr-sky',time:900,key:pg=>pg});
/* pages each card rotates through: Settings > Widgets can switch any of them off (at least one always stays) */
const PGS={wx:[['now','Now'],['hours','Next hours'],['days','5 days']],nw:[['rnz','RNZ news'],['tr','Transit news'],['val','Valorant news']],tmo:[['sp','Music'],['bin','Bin night'],['wash','Washing'],['net','Network watch'],['yt','New videos']]};
const pgOn=(c,p)=>LS.g('pg_'+c+'_'+p,'1')!=='0';
const wxPages=()=>{const p=PGS.wx.map(x=>x[0]).filter(x=>pgOn('wx',x));return p.length?p:['now']};
setItems('wx',wxPages());
/* the last forecast (up to 6 hours old, same place) shows until the first answer comes, or while there is no connection */
function wxKept(){const p=KEEP.get('stop',30*864e5);if(!stopPos&&p&&p.v.code===cfg().stop)stopPos={...p.v,kept:1};   /* where the weather is for; the bus card still looks the stop up */
  const k=KEEP.get('wx',6*36e5);if(!k||IS.W||!k.v.W||k.v.at!==WXL().lat+','+WXL().lon)return;IS.W=k.v.W;WX=k.v.WX||WX;SRC.weather.ok=k.t;const sk=WX.sk;if(sk){$('wx').style.setProperty('--c1',sk[0]);$('wx').style.setProperty('--c2',sk[1])}paint('wx')}
async function weather(){
  try{
    const r=await fetch('https://api.open-meteo.com/v1/forecast?latitude='+WXL().lat+'&longitude='+WXL().lon+'&current=temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m,wind_direction_10m,wind_gusts_10m,precipitation,cloud_cover,is_day&hourly=temperature_2m,relative_humidity_2m,precipitation_probability,weather_code,wind_speed_10m,apparent_temperature,is_day,uv_index,pressure_msl,cloud_cover&daily=sunrise,weather_code,temperature_2m_max,temperature_2m_min,uv_index_max,precipitation_probability_max,wind_speed_10m_max&minutely_15=precipitation&forecast_minutely_15=16&timezone=Pacific%2FAuckland&forecast_days=6&wind_speed_unit=kmh');
    if(!r.ok)throw new Error(r.status);
    const j=await r.json(),c=j.current,k=kindNow(c,j.minutely_15),h=j.hourly,d=j.daily,wy=windy(c);
    WX={kind:k,code:c.weather_code,day:c.is_day};
    let i=h.time.findIndex(t=>t>c.time);if(i<0)i=1;
    const idx=[0,1,2,3,4,5].map(n=>i+n).filter(n=>n<h.time.length);
    const dd=[1,2,3,4,5].map(n=>({n:new Date(d.time[n]+'T12:00:00').toLocaleDateString('en-NZ',{weekday:'short'}),k:kind(d.weather_code[n]),hi:Math.round(d.temperature_2m_max[n]),lo:Math.round(d.temperature_2m_min[n])}));
    const gmin=Math.min(...dd.map(x=>x.lo)),gmax=Math.max(...dd.map(x=>x.hi));
    const tmd=d.time[1],tmh=h.time.map((t,q)=>q).filter(q=>h.time[q].startsWith(tmd)&&+h.time[q].slice(11,13)>=6&&+h.time[q].slice(11,13)<=22),rq=tmh.find(q=>(h.precipitation_probability[q]||0)>=50),tk=kind(d.weather_code[1]),pm=d.precipitation_probability_max?d.precipitation_probability_max[1]||0:0,rh=rq!=null?+h.time[rq].slice(11,13):null;
    const TM={wd:d.wind_speed_10m_max?Math.round(d.wind_speed_10m_max[1]||0):0,sr:d.sunrise&&d.sunrise[1]?d.sunrise[1].slice(11,16):null,uv:d.uv_index_max?Math.round(d.uv_index_max[1]||0):null,pm,k:tk,hi:Math.round(d.temperature_2m_max[1]),lo:Math.round(d.temperature_2m_min[1]),txt:rh!=null?'Rain from '+((rh%12||12)+(rh<12?'am':'pm')):pm>=30?'Chance of rain · '+pm+'%':LAB[tk]};
    const DD=d.time.map(dt=>{const Q=h.time.map((t,q)=>q).filter(q=>h.time[q].startsWith(dt)&&+h.time[q].slice(11,13)>=9&&+h.time[q].slice(11,13)<=16),av=a=>a&&Q.length?Q.reduce((s2,q)=>s2+(a[q]||0),0)/Q.length:0;
      return{d:dt,p:Q.length?Math.max(...Q.map(q=>h.precipitation_probability[q]||0)):100,hu:Math.round(av(h.relative_humidity_2m)),w:Math.round(av(h.wind_speed_10m)),cc:Math.round(av(h.cloud_cover)),
        hr:Q.concat(Q.length?[Q[Q.length-1]+1]:[]).filter(q=>q<h.time.length).map(q=>({hr:+h.time[q].slice(11,13),p:h.precipitation_probability[q]||0,hu:h.relative_humidity_2m?h.relative_humidity_2m[q]||0:60}))}});
    const had=IS.W;IS.W={dd:DD,kind:k,day:c.is_day,t:Math.round(c.temperature_2m),fl:Math.round(c.apparent_temperature),hi:Math.round(d.temperature_2m_max[0]),lo:Math.round(d.temperature_2m_min[0]),lab:wy?(k==='rain'||k==='storm'||k==='snow'?LAB[k]+' and wind':'Windy'):(k==='sun'&&!c.is_day)?'Clear night':LAB[k],wy,gust:Math.round(c.wind_gusts_10m||0),hum:c.relative_humidity_2m,wind:Math.round(c.wind_speed_10m),deg:c.wind_direction_10m,dir:DIRS[Math.round(c.wind_direction_10m/22.5)%16],
      h:idx.map(n=>{const hr=+h.time[n].slice(11,13);return{l:(hr%12||12)+(hr<12?'am':'pm'),k:kind(h.weather_code[n]),d:h.is_day[n],t:Math.round(h.temperature_2m[n]),p:h.precipitation_probability[n]||0}}),d:dd,gmin,gsp:Math.max(1,gmax-gmin),uv:h.uv_index?Math.round(h.uv_index[Math.max(0,i-1)]):null,uvMax:d.uv_index_max?Math.round(d.uv_index_max[0]):null,pr:h.pressure_msl?Math.round(h.pressure_msl[Math.max(0,i-1)]):null,cc:h.cloud_cover?Math.round(h.cloud_cover[Math.max(0,i-1)]):null,pd:h.pressure_msl?h.pressure_msl[Math.max(0,i-1)]-h.pressure_msl[Math.max(0,i-4)]:0,tm:TM,m15:j.minutely_15&&j.minutely_15.time?j.minutely_15.time.map((t,q)=>({t:akTs(t),mm:+j.minutely_15.precipitation[q]||0})):null,
      hx:h.time.slice(Math.max(0,i-2),i+40).map((t,q)=>{const n=q+Math.max(0,i-2);return{d:t.slice(0,10),hr:+t.slice(11,13),p:h.precipitation_probability[n]||0,k:kind(h.weather_code[n]),c:h.weather_code[n],t:Math.round(h.temperature_2m[n]),w:h.wind_speed_10m?Math.round(h.wind_speed_10m[n]||0):0,fl:h.apparent_temperature?Math.round(h.apparent_temperature[n]):null,day:h.is_day?h.is_day[n]:null}})};
    const sk=skyFor(k,c.is_day);$('wx').style.setProperty('--c1',sk[0]);$('wx').style.setProperty('--c2',sk[1]);WX.sk=sk;
    KEEP.put('wx',{W:IS.W,WX,at:WXL().lat+','+WXL().lon});IS.werr='';srcOk('weather');if(typeof nowSoon==='function')nowSoon();if(RT.wx.items[0]==='err')setItems('wx',wxPages());else had?redraw('wx'):paint('wx');const f=fxFor(c.weather_code);fxSet(f[0],f[1]);fxStart();skyBg();ilRefreshAll();tmRender();niteRender();niteSky();safe('Bus card',bNote);rsSync();
  }catch(e){srcBad('weather',e.message);IS.werr=e.message;if(!IS.W){RT.wx.s='';setItems('wx',['err']);ilRefresh()}}
}

