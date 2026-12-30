/* ---------- night rain (30 Dec 2026, owner picked B from the ideas page, all night if it could be done) ----------
   "It lands" (default): every drop is its own, at three depths, leaning with the real wind and as heavy as the real rain, and the nearer
   ones hit the clock's digits and splash. It runs all night because the iPad's processor does almost nothing: the graphics chip works out
   where every drop and splash is from the time alone (one draw call a frame, 30 a second), and the shape of the digits is read once a
   minute. "Softer": three sliding layers, no splashes, even less work. It is also what you get if the page can't draw the first kind, or
   if the iPad falls behind with it (three slow stretches of ten seconds): that night carries on with the softer rain.
   The rain is drawn behind the clock, never over it. Stopped whenever the night screen is off, hidden, or the away screen */
const NR={gl:null,cv:null,no:'',lv:null,lean:null,tlv:1,tln:.08,P:[0,0,0],tm:0,ra:0,lt:0,key:'',kt:0,n:0,slow:0,win:0,wn:0,ms:0,why:'',soft:''};
/* Seen from 5 ft, one pixel of this iPad is thinner than an eye can pick out, so a drop needs about two to be there at all, and drizzle is
   exactly when there are few of them. (The first version was tuned up close, in rain, at full brightness: on a real night the drops
   vanished and only their splashes showed. 30 Dec 2026.) rain.py checks it at every rain, at the night brightness people use */
const NRL=[{s:[430,620,760],len:[26,30,34],w:[1.7,1.7,1.7],a:[.46,.46,.48],d:[.3,.62,1],n:900},{s:[650,950,1200],len:[40,52,64],w:[2.2,2.3,2.4],a:[.66,.68,.7],d:[.3,.6,1],n:400},{s:[950,1500,1900],len:[60,90,116],w:[2.9,3.4,3.9],a:[.5,.5,.5],d:[.2,.45,1],n:92}];
const nrMix=(q,l)=>l<1?q[0]+(q[1]-q[0])*l:q[1]+(q[2]-q[1])*(l-1);
/* how heavy (0 drizzle, 1 rain, 2 downpour): the millimetres forecast for this quarter hour and the next, else the weather code */
function nrLevel(){const w=IS.W,f=fxFor(w?WX.code:0),wet=f[0]==='rain'||f[0]==='storm';if(!w||!wet)return 1;const now=Date.now(),M=(w.m15||[]).filter(x=>x.t>now-9e5&&x.t<=now+9e5);
  const h=M.length?M.reduce((a,x)=>a+x.mm,0)/M.length*4:0;if(h>0)return Math.max(.15,Math.min(2,Math.log2(1+h*2)/2));return f[1]<=70?.25:f[1]<=120?.7:f[1]<=200?1.2:1.8}
/* the lean: with the wind, as you'd see it looking north */
function nrLean(){const w=IS.W;if(!w)return .08;const v=((w.wind||0)+(w.gust||w.wind||0))/2,k=Math.min(.32,.03+v/240),x=-Math.sin((w.deg||0)*Math.PI/180);return Math.abs(x)<.15?.03:x*k}
const NRV=`precision highp float;attribute vec4 a;attribute vec3 c;uniform vec2 R;uniform vec3 P,S,N,W,A,D;uniform float K,C;uniform sampler2D H;varying vec3 q;varying float al;
float r(float n){return fract(sin(n)*43758.5453);}
void main(){float L=a.z,i=a.x;vec3 m=vec3(1.-step(.5,L),step(.5,L)*(1.-step(1.5,L)),step(1.5,L));
 float sp=dot(S,m),ln=dot(N,m)*(.6+.6*r(i*3.7)),wd=dot(W,m),v=(13.+floor(r(i*1.3)*6.99))/16.,cy=a.y+dot(P,m)*v/C,n=mod(floor(cy),1024.),f=fract(cy);
 float X=r(i*.731+n*1.619)*(R.x+240.)-120.,g=0.;vec4 h=texture2D(H,vec2(clamp(X/R.x,0.,1.),.5));float ty=(h.r*255.*256.+h.g*255.)/16.;
 if(L>.5&&X>0.&&X<R.x&&ty>1.&&r(i*2.9+n)<.5)g=1.;
 float e=mix(R.y+ln+4.,ty,g),fl=1.-.45*sp/C,y=e+(f-fl)*C,s=(f-fl)*C/(sp*v);vec2 p;al=clamp((dot(D,m)-a.w)*24.,0.,1.)*dot(A,m)*(.65+.5*r(i*5.1));
 if(c.z<.5){float y0=min(y,e),y1=min(y-ln,e),t=mix(y0,y1,c.y);vec2 d=normalize(vec2(K,1.));p=vec2(X+K*(t-e),t)+vec2(d.y,-d.x)*c.x*(wd*.5+.5);q=vec3(c.x*(wd*.5+.5),1.-c.y,0.);if(y0<=y1+.5)al=0.;q.z=wd*.5;}
 else{float k=c.z+i*7.3+n;vec2 o=vec2((r(k)-.5)*130.+K*90.,-60.-r(k*1.7)*(L>1.5?130.:85.));p=vec2(X,e-1.)+o*s+vec2(0.,270.*s*s)+c.xy*2.6;q=vec3(c.xy,-1.);al=(g>.5&&s>0.&&s<.4)?min(1.,al*1.5)*(1.-s/.4):0.;}
 if(al<=0.)p=vec2(-99.);gl_Position=vec4(p.x/R.x*2.-1.,1.-p.y/R.y*2.,0.,1.);}`;
const NRF=`precision mediump float;varying vec3 q;varying float al;void main(){float k=q.z<0.?smoothstep(1.,.35,length(q.xy)):clamp(q.z+.5-abs(q.x),0.,1.)*q.y*(.35+.65*q.y);float o=al*k;gl_FragColor=vec4(vec3(.72,.82,.97)*o,o);}`;
function nrInit(){if(NR.gl)return true;if(NR.no)return false;
  try{const cv=NR.cv=document.createElement('canvas'),gl=cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
    if(!gl||!gl.getParameter(gl.MAX_VERTEX_TEXTURE_IMAGE_UNITS))throw new Error('no graphics support');
    const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o)||'shader');return o},pr=gl.createProgram();
    gl.attachShader(pr,sh(gl.VERTEX_SHADER,NRV));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,NRF));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw new Error('link');gl.useProgram(pr);
    const V=[],Q=[[-1,0],[1,0],[-1,1],[-1,1],[1,0],[1,1]],Z=[[-1,-1],[1,-1],[-1,1],[-1,1],[1,-1],[1,1]];let id=1;
    NRL.forEach((l,L)=>{for(let i=0;i<l.n;i++){const A=[id++*1.37,Math.random(),L,(i+.5)/l.n];Q.forEach(q=>V.push(...A,q[0],q[1],0));if(L)for(let k=1;k<=(L>1?4:3);k++)Z.forEach(q=>V.push(...A,q[0],q[1],k))}});
    NR.n=V.length/7;gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(V),gl.STATIC_DRAW);
    [['a',4,0],['c',3,16]].forEach(([n,z,o])=>{const x=gl.getAttribLocation(pr,n);gl.enableVertexAttribArray(x);gl.vertexAttribPointer(x,z,gl.FLOAT,false,28,o)});
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());[[gl.TEXTURE_MIN_FILTER,gl.NEAREST],[gl.TEXTURE_MAG_FILTER,gl.NEAREST],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(x=>gl.texParameteri(gl.TEXTURE_2D,...x));
    gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.clearColor(0,0,0,0);NR.u={};'RPSNWADKCH'.split('').forEach(k=>NR.u[k]=gl.getUniformLocation(pr,k));
    cv.addEventListener('webglcontextlost',e=>{e.preventDefault();NR.gl=null;NR.why='the iPad took the graphics back';nrSoft(NR.why)});
    NR.gl=gl;NR.key='';return true}catch(e){NR.no=String(e&&e.message||e).slice(0,90);return false}}
/* the top of the clock's digits, column by column: drawn small on a spare canvas from the real letters' places, read back once */
function nrTops(W,H){const gl=NR.gl,k=.5,w=Math.max(1,Math.ceil(W*k)),bx=$('nit').getBoundingClientRect(),y0=Math.max(0,Math.floor(bx.top-bx.height*.1)),h=Math.max(1,Math.ceil(bx.height*1.2*k)),cv=NR.tc||(NR.tc=document.createElement('canvas'));cv.width=w;cv.height=h;
  const x=cv.getContext('2d',{willReadFrequently:true}),out=new Uint8Array(w*4),rg=document.createRange();x.textBaseline='alphabetic';
  $('nit').querySelectorAll('span').forEach(e=>{const t=e.firstChild;if(!t||t.nodeType!==3)return;const s=getComputedStyle(e);x.font=s.fontWeight+' '+parseFloat(s.fontSize)*k+'px '+s.fontFamily;
    const T=s.textTransform==='uppercase'?t.data.toUpperCase():t.data;for(let i=0;i<T.length;i++){rg.setStart(t,i);rg.setEnd(t,i+1);const r=rg.getBoundingClientRect(),m=x.measureText(T[i]),as=m.fontBoundingBoxAscent||r.height*k*.8,ds=m.fontBoundingBoxDescent||r.height*k*.2;
      x.fillText(T[i],r.left*k,(r.top-y0+r.height/2)*k+(as-ds)/2)}});
  const d=x.getImageData(0,0,w,h).data;let hit=0;for(let c=0;c<w;c++)for(let y=0;y<h;y++)if(d[(y*w+c)*4+3]>110){const v=Math.round((y0+y/k)*16);out[c*4]=v>>8;out[c*4+1]=v&255;hit++;break}
  NR.hit=hit;gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,1,0,gl.RGBA,gl.UNSIGNED_BYTE,out)}
const nrBox=()=>document.getElementById('nrw');
const nrOk=()=>DM.on&&!document.hidden&&!REDUCE&&!!nrBox()&&!$('nite').classList.contains('away')&&!$('nfx').classList.contains('nrz');
const nrStop=()=>{clearTimeout(NR.tm);cancelAnimationFrame(NR.ra);NR.tm=NR.ra=0;NR.lt=0};
function nrFrame(t){NR.ra=0;if(!nrOk()||NR.soft){nrStop();return}const t0=pnow(),gl=NR.gl,W=innerWidth,b=$('nite').clientHeight||innerHeight;
  if(NR.lt){const g=t-NR.lt;NR.win+=g;NR.wn++;if(NR.win>1e4){NR.slow=NR.win/NR.wn>75?NR.slow+1:0;NR.fps=Math.round(1e3*NR.wn/NR.win);NR.win=NR.wn=0;D['night rain']='lands on the clock · '+NR.fps+' frames a second · '+NR.ms.toFixed(2)+' ms each';if(NR.slow>2){NR.why='the iPad was falling behind';nrSoft(NR.why);return}}}
  const dt=NR.lt?Math.min(.1,(t-NR.lt)/1000):0;NR.lt=t;
  const px=Math.min(1.5,devicePixelRatio||1),cw=Math.round(W*px),ch=Math.round(b*px);if(NR.cv.width!==cw||NR.cv.height!==ch){NR.cv.width=cw;NR.cv.height=ch;gl.viewport(0,0,cw,ch);NR.key=''}
  if(t-NR.kt>1000||!NR.key){NR.kt=t;const r=$('nit').getBoundingClientRect(),k=$('nit').textContent+'|'+Math.round(r.left)+'|'+Math.round(r.top)+'|'+Math.round(r.width);if(k!==NR.key){NR.key=k;nrTops(W,b)}}
  const ez=Math.min(1,dt/6);NR.lv+=(NR.tlv-NR.lv)*ez;NR.lean+=(NR.tln-NR.lean)*ez;const l=NR.lv,C=b+1100,u=NR.u,v3=(k,f)=>gl.uniform3f(u[k],f(NRL[0],0),f(NRL[1],1),f(NRL[2],2));
  NRL.forEach((q,i)=>{NR.P[i]=(NR.P[i]+nrMix(q.s,l)*dt)%(C*16384)});
  gl.clear(gl.COLOR_BUFFER_BIT);gl.uniform2f(u.R,W,b);v3('P',(q,i)=>NR.P[i]);v3('S',q=>nrMix(q.s,l));v3('N',q=>nrMix(q.len,l));v3('W',q=>nrMix(q.w,l));v3('A',q=>nrMix(q.a,l));v3('D',q=>nrMix(q.d,l));gl.uniform1f(u.K,NR.lean);gl.uniform1f(u.C,C);gl.uniform1i(u.H,0);
  gl.drawArrays(gl.TRIANGLES,0,NR.n);const ms=pnow()-t0;NR.ms+=(ms-NR.ms)*.05;heatAdd('Night rain',ms,!HEAT.in);nrNext()}
/* a timer first, then the screen's next frame: 30 a second, instead of being woken for all 120 the iPad can show */
function nrNext(){clearTimeout(NR.tm);NR.tm=setTimeout(()=>{NR.ra=requestAnimationFrame(t=>{try{nrFrame(t)}catch(e){logErr('Night rain',e);NR.why='an error';nrSoft(NR.why)}})},24)}
/* the softer rain: three layers drawn once, each big enough that you don't see it repeat, slid by the graphics chip */
function nrLayers(){const l=NR.lv,W=[613,787,941],H=[907,1013,1181],k=NR.lean;return NRL.map((q,i)=>{const w=W[i],h=H[i],c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.lineCap='round';
    const n=Math.round(q.n*.44*nrMix(q.d,l)*w*h/1.02e6);for(let a=0;a<n;a++){const X=Math.random()*w,Y=Math.random()*h,L=nrMix(q.len,l)*(.6+.6*Math.random());for(const o of[0,h]){const g=x.createLinearGradient(0,Y+o-L,0,Y+o);g.addColorStop(0,'rgba(184,209,247,0)');g.addColorStop(1,'rgba(184,209,247,'+(nrMix(q.a,l)*(.65+.5*Math.random())).toFixed(3)+')');x.strokeStyle=g;x.lineWidth=nrMix(q.w,l);x.beginPath();x.moveTo(X,Y+o-L);x.lineTo(X,Y+o);x.stroke()}}
    const s=h/nrMix(q.s,l);return '<div class="nra" style="transform:rotate('+(-Math.atan(k)*57.3).toFixed(2)+'deg)"><i style="top:-'+h+'px;background-image:url('+c.toDataURL()+');--h:'+h+'px;animation-duration:'+s.toFixed(2)+'s;animation-timing-function:steps('+Math.round(s*30)+',end)"></i></div>'}).join('')}
function nrSoft(why){NR.soft=why;D['night rain']='softer rain: '+why;nrStop();const b=nrBox();if(b)b.innerHTML=nrLayers()}
/* called whenever the night screen, the weather, the timer or the setting changes. Safe to call any time */
function nrStart(){const b=nrBox();if(!b){nrStop();return}NR.tlv=nrLevel();NR.tln=nrLean();if(NR.lv==null||!DM.on){NR.lv=NR.tlv;NR.lean=NR.tln}
  const st=LS.g('nrStyle','b')==='a'?'your setting':REDUCE?'Reduce Motion is on':nrInit()?NR.why||'':NR.no;
  if(st){const s=st+Math.round(NR.tlv*3)+Math.round(NR.tln*20);if(!b.querySelector('.nra')||b.dataset.s!==s){NR.lv=NR.tlv;NR.lean=NR.tln;b.dataset.s=s;nrSoft(st)}return}
  NR.soft='';if(NR.cv.parentNode!==b){b.innerHTML='';b.appendChild(NR.cv)}if(!nrOk())nrStop();else if(!NR.tm&&!NR.ra)nrNext()}
document.addEventListener('visibilitychange',()=>{if(document.hidden)nrStop();else safe('Night rain',nrStart)});
