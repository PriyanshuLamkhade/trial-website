// Loading wall: the tagline on a wall, red cracks that grow with the real loading progress, then the break.
const PI=Math.PI,RED='#bc1f2d';
const el=document.getElementById('load'),wc=document.createElement('canvas'),wx=wc.getContext('2d'),bg=document.createElement('canvas'),pic=document.createElement('canvas');
let cracks=[],shards=[],words=[],WW=0,WH=0,K=1,shown=0,font='';
export function buildWall(){
 WW=innerWidth;WH=innerHeight;K=Math.min(devicePixelRatio,1.5);for(const c of[wc,bg,pic]){c.width=WW*K;c.height=WH*K}
 let seed=7;const r=()=>(seed=(seed*16807)%2147483647)/2147483647;
 const g=bg.getContext('2d');g.setTransform(K,0,0,K,0,0);g.fillStyle='#17181b';g.fillRect(0,0,WW,WH);
 const bh=Math.max(46,WH/11),bw=bh*2.4;g.strokeStyle='#26282e';g.lineWidth=2;
 for(let j=0,y=0;y<WH;j++,y+=bh)for(let x=-(j%2)*bw/2;x<WW;x+=bw){g.fillStyle=`rgba(241,239,234,${r()*.028})`;g.fillRect(x,y,bw,bh);g.strokeRect(x,y,bw,bh)}
 const cs=getComputedStyle(el.querySelector('p'));font=`800 ${cs.fontSize} 'Hanken Grotesk',system-ui,sans-serif`;
 words=[...el.querySelectorAll('p span')].map((s,i)=>{const b=s.getBoundingClientRect();return{s:s.textContent,x:b.left+b.width/2,y:b.top+b.height/2,col:i?RED:'#f1efea'}});
 // cracks start under the tagline and run to the edges, forking on the way
 const ox=WW/2,oy=Math.min(WH-40,WH/2+Math.max(70,Math.min(120,Math.min(WW,WH)*.11))),step=Math.hypot(WW,WH)/16;
 const walk=(x,y,a,n)=>{const pts=[[x,y]];for(let i=0;i<n;i++){const b=a+(r()-.5)*1.1;x+=Math.cos(b)*step*(.6+r()*.8);y+=Math.sin(b)*step*(.6+r()*.8);pts.push([x,y]);if(x<0||x>WW||y<0||y>WH)break}return pts};
 cracks=[];for(let i=0;i<9;i++){const a=i/9*PI*2+r()*.4,main=walk(ox,oy,a,16);cracks.push({pts:main,from:0,w:3.2});
  for(let n=2;n<main.length-1;n+=3)cracks.push({pts:walk(...main[n],a+(r()<.5?-1:1)*(.6+r()*.5),4),from:n/(main.length-1),w:1.6})}
 // shards: a jittered grid cut into triangles
 const nx=Math.max(5,Math.round(WW/170)),ny=Math.max(6,Math.round(WH/170)),P=[];
 for(let j=0;j<=ny;j++){P[j]=[];for(let i=0;i<=nx;i++){const ex=i===0||i===nx,ey=j===0||j===ny;P[j][i]=[i*WW/nx+(ex?0:(r()-.5)*WW/nx*.7),j*WH/ny+(ey?0:(r()-.5)*WH/ny*.7)]}}
 shards=[];const far=Math.hypot(WW,WH)/2;
 for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const a=P[j][i],b=P[j][i+1],c=P[j+1][i+1],d=P[j+1][i];
  for(const t of r()<.5?[[a,b,c],[a,c,d]]:[[a,b,d],[b,c,d]]){const cx=(t[0][0]+t[1][0]+t[2][0])/3,cy=(t[0][1]+t[1][1]+t[2][1])/3,dx=cx-WW/2,dy=cy-WH/2,q=Math.hypot(dx,dy)/far,xs=t.map(p=>p[0]),ys=t.map(p=>p[1]);
   shards.push({t,cx,cy,dx,dy,delay:q*.34+r()*.08,spin:(r()-.5)*2.4,push:1.1+r(),x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)})}}
}
// the wall with its cracks grown to p (0..1), the words always on top
function paint(g,p){
 g.setTransform(1,0,0,1,0,0);g.drawImage(bg,0,0);g.setTransform(K,0,0,K,0,0);g.strokeStyle=RED;g.lineCap='round';g.lineJoin='round';
 for(const c of cracks){const n=c.pts.length-1,u=Math.max(0,Math.min(1,(p-c.from*.9)/(c.from?.25:1)))*n;if(u<=0)continue;
  g.lineWidth=c.w;g.beginPath();g.moveTo(...c.pts[0]);for(let i=1;i<=n&&i-1<u;i++){const f=Math.min(1,u-i+1),a=c.pts[i-1],b=c.pts[i];g.lineTo(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f)}g.stroke()}
 g.font=font;g.textBaseline='middle';g.textAlign='center';for(const w of words){g.fillStyle=w.col;g.fillText(w.s,w.x,w.y)}
}
export function drawLoading(p){
 if(WW!==innerWidth||WH!==innerHeight)buildWall();
 if(!wc.parentNode)el.appendChild(wc);el.classList.add('drawn');paint(wx,p);
}
// move the cracks up to the given point of the load; resolves once they are drawn that far
export function progress(to){
 if(window.__hold)return Promise.resolve();
 return new Promise(done=>{let last=0;const tick=now=>{shown=Math.min(to,shown+(last?Math.min(.05,(now-last)/1000):.016)/1.6);last=now;drawLoading(shown);shown<to?requestAnimationFrame(tick):setTimeout(done)};requestAnimationFrame(tick)});
}
export function drawBreak(t){
 if(WW!==innerWidth||WH!==innerHeight)buildWall();
 if(!wc.parentNode)el.appendChild(wc);if(!el.classList.contains('broken')){paint(pic.getContext('2d'),1);el.classList.add('drawn','broken')}
 wx.setTransform(1,0,0,1,0,0);wx.clearRect(0,0,wc.width,wc.height);
 for(const s of shards){const u=Math.max(0,(t-s.delay)/.85);if(u>=1)continue;const e=u*u;
  wx.setTransform(K,0,0,K,0,0);wx.globalAlpha=1-e*u;
  wx.translate(s.cx+s.dx*e*s.push*1.6,s.cy+s.dy*e*s.push*1.6+e*WH*.18);wx.rotate(s.spin*e);const k=1+e*.9;wx.scale(k,k);wx.translate(-s.cx,-s.cy);
  wx.beginPath();wx.moveTo(...s.t[0]);wx.lineTo(...s.t[1]);wx.lineTo(...s.t[2]);wx.closePath();
  wx.save();wx.clip();wx.drawImage(pic,s.x*K,s.y*K,s.w*K,s.h*K,s.x,s.y,s.w,s.h);wx.restore();if(u>0){wx.strokeStyle=RED;wx.lineWidth=1.5;wx.stroke()}}
 wx.globalAlpha=1;
}
