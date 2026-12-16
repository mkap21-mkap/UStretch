// @ts-nocheck -- compact drawing code, shared with the web prototype
// Each figure is a list of simple shapes on a 200 x 152 canvas.
import { LIB } from './data.ts';
export type Ink = 'near' | 'far' | 'hot' | 'prop' | 'bg';
export type Shape = { d?: string; s?: Ink; w?: number; f?: Ink; c?: [number, number, number]; rot?: [number, number, number] };
const ln=(d,s,w,rot)=>({d,s,w,rot}),fl=(d,f,rot)=>({d,f,rot}),dot=(x,y,r,f='hot',rot)=>({c:[x,y,r],f,rot});
const path=(a,w)=>`M${a[0]} ${a[1]}`+(w===21&&a.length===6?`Q${a[2]*2-(a[0]+a[4])/2} ${a[3]*2-(a[1]+a[5])/2} ${a[4]} ${a[5]}`:a.slice(2).reduce((s,v,i)=>s+(i%2?' ':'L')+v,''));
const limb=(a,s='far',w=13,rot)=>[ln(path(a),'bg',w+5,rot),ln(path(a),s,w,rot)]; // outlined so crossed arms stay readable
const oval=(x,y,rx,ry)=>`M${x-rx} ${y}A${rx} ${ry} 0 1 1 ${x+rx} ${y}A${rx} ${ry} 0 1 1 ${x-rx} ${y}Z`;
// round face with closed eyes and a smile; fx, fy slide the face to show where the head is turned
const n1=v=>+v.toFixed(1);
const face=(x,y,k,fx,fy,mouth=1)=>{const e=(dx)=>`M${n1(x+(fx+dx-3.6)*k)} ${n1(y+fy*k)}q${n1(3.6*k)} ${n1(3.6*k)} ${n1(7.2*k)} 0`;return e(-7)+e(7)+(mouth?`M${n1(x+(fx-4.5)*k)} ${n1(y+(fy*.9+11)*k)}q${n1(4.5*k)} ${n1(2.8*k)} ${n1(9*k)} 0`:'')};
const head=(rot=0,fx=0,fy=0,x=100,y=40)=>{const r=rot?[rot,x,y+34]:undefined;return[fl(oval(x,y,19.5,24),'near',r),ln(face(x,y,1,fx,fy),'hot',2.3,r)]};
const big=[fl('M10 152Q14 124 72 118L128 118Q186 124 190 152Z','near'),ln('M100 124L100 96','near',34)];
const bigHead=(slide,open)=>[fl(oval(100,58,39,48),'near'),fl(oval(100+slide,80+open,29,27),'near'),ln(face(100,56,2,0,0,0),'hot',4.4),open?fl(oval(100,82+open*.4,open>6?9:8,open>6?open*.75:2.6),'hot'):ln(`M${91+slide} 80q9 5.6 18 0`,'hot',4.4)];
const neck=[ln('M100 82L100 60','near',14)];
const torso=(y=0)=>fl(`M56 ${94+y}Q58 ${80+y} 84 ${76+y}L116 ${76+y}Q142 ${80+y} 144 ${94+y}L134 152L66 152Z`,'near');
const hang=(x,y=0)=>limb(x<0?[62,94+y,50,128,50,150]:[138,94+y,150,128,150,150],'near',13);
const sideBody=[ln('M92 106L90 150','near',36),ln('M93 96L98 70','near',14)];
const hook=(x,y,m)=>ln(`M${x-13*m} ${y+6}A14 14 0 1 ${m>0?1:0} ${x+13*m} ${y+6}M${x+5*m} ${y+4}L${x+13*m} ${y+7}L${x+17*m} ${y-3}`,'hot',4.5);
const over=h=>limb([138,94,166,52,...h]);
const BUST={
 eartoshoulder:()=>[...neck,torso(),...hang(-1),...head(27),...over([110,22]),dot(82,80,7)],
 nosetoarmpit:()=>[...neck,torso(),...hang(-1),...head(24,5,7),...over([108,22]),dot(84,79,7)],
 neckturn:()=>[...neck,torso(),...hang(-1),...hang(1),...head(0,7,0),ln('M76 12Q102 -2 127 12M116 14L128 13L127 2','hot',4.5),dot(90,74,6)],
 chinnod:()=>[...sideBody,...limb([92,108,100,150],'far'),...head(14,5,7,104,44),ln('M138 34Q146 48 138 62M147 56L138 63L133 52','hot',4.5),dot(86,78,7)],
 frontneck:()=>[...neck,torso(),...hang(1),...head(22,2,-7),...limb([62,94,44,126,88,98]),dot(84,77,7)],
 towelneck:()=>[...sideBody,...head(-14,5,-8,98,42),ln('M84 80L140 66','prop',9),...limb([92,108,122,114,140,68]),dot(90,76,6)],
 skullrelease:()=>[...sideBody,...head(14,5,7,104,44),...limb([92,108,142,96,90,50]),dot(86,78,7)],
 chairgrip:()=>[...neck,torso(),...hang(1),...head(25),ln('M34 148L166 148','prop',6),...limb([62,94,48,146],'near'),dot(82,80,7)],
 jawrelax:()=>[...big,...bigHead(0,3),dot(67,72,6),dot(133,72,6)],
 jawopen:()=>[...big,...bigHead(0,13),dot(67,72,6),dot(133,72,6),ln('M160 78L160 106M151 98L160 107L169 98','hot',5)],
 jawside:()=>[...big,...bigHead(11,0),dot(67,72,6),dot(133,72,6),ln('M150 92L176 92M168 84L177 92L168 100','hot',5)],
 shoulderrolls:()=>[...neck,torso(),...hang(-1),...hang(1),...head(),hook(30,72,-1),hook(170,72,1),dot(64,92,6),dot(136,92,6)],
 shrugdrop:()=>[...neck,torso(-9),...hang(-1,-9),...hang(1,-9),...head(),ln('M30 98L30 66M21 75L30 65L39 75M170 66L170 98M161 89L170 99L179 89','hot',5),dot(66,82,6),dot(134,82,6)],
 bladesqueeze:()=>[...neck,torso(),...hang(-1),...hang(1),fl(oval(100,40,19.5,24),'near'),fl('M74 98L90 102L84 126Z','far'),fl('M126 98L110 102L116 126Z','far'),ln('M20 112L38 112M30 104L39 112L30 120M180 112L162 112M170 104L161 112L170 120','hot',5),dot(100,112,6)],
 crossbody:()=>[...neck,torso(),...head(),...limb([62,96,150,102],'far',14),...limb([138,94,156,130,112,106]),dot(66,94,7)],
 triceps:()=>[...limb([138,94,140,18,108,82]),...limb([62,94,54,34,134,14]),...neck,torso(),...head(0,0,0,100,44),dot(139,58,7)],
 eaglearms:()=>[...neck,torso(),...head(0,0,-4,100,36),...limb([138,98,92,118,107,76]),...limb([62,98,108,122,94,76]),dot(64,95,7),dot(136,95,7)],
 selfhug:()=>[...neck,torso(),...head(0,0,6),...limb([138,96,116,128,66,92]),...limb([62,96,84,128,134,92]),dot(60,88,6),dot(140,88,6)],
 prayer:()=>[...neck,torso(),...head(),...limb([62,96,40,124,96,122,97,92],'far',12),...limb([138,96,160,124,104,122,103,92],'far',12),dot(68,123,6),dot(132,123,6)],
 revprayer:()=>[...neck,torso(),...head(),...limb([62,96,36,104,96,106,97,136],'far',12),...limb([138,96,164,104,104,106,103,136],'far',12),dot(66,105,6),dot(134,105,6)]
};
function shapes(id,p){
 if(BUST[id])return BUST[id]();
 const x=p.startsWith('x '),m={},el=[];let k;
 for(const w of (x?p.slice(2):p).split(' ')){if(isNaN(w)){k=w;el.push([k])}else el[el.length-1].push(+w)}
 for(const[a,...v]of el)if('htLlAag'.includes(a))m[a]=v;
 const ring=v=>ln(`M${v[0]-v[2]} ${v[1]}A${v[2]} ${v[2]} 0 1 1 ${v[0]} ${v[1]+v[2]}`,'hot',4.5);
 if(x){const o=[];for(const[a,...v]of el)if(a==='p')o.push(ln(path(v),'prop',6));else if(a==='w')o.push(ln(path(v.slice(1)),'near',v[0]));else if(a==='v')o.push(ln(path(v.slice(1)),'far',v[0]));else if(a==='c')o.push(ring(v));return[...o,dot(m.g[0],m.g[1],m.g[2]*.8)]}
 const o=[],pr=el.filter(e=>e[0]==='p').map(e=>e.slice(1));
 if(!pr.some(q=>q.length===10))o.push(ln('M8 143L192 143','prop',3));
 for(const q of pr)o.push(q.length===10?ln('M32 4L168 4Q182 4 182 18L182 134Q182 148 168 148L32 148Q18 148 18 134L18 18Q18 4 32 4Z','prop',3):ln(path(q),'prop',5));
 if(m.a)o.push(ln(path(m.a),'far',9));if(m.l)o.push(ln(path(m.l),'far',13));
 o.push(ln(path(m.t,21),'near',21),ln(path([m.h[0],m.h[1],m.t[0],m.t[1]]),'near',9),ln(path(m.L),'near',14),dot(m.h[0],m.h[1],12,'near'),ln(path(m.A),'far',9));
 for(const[a,...v]of el)if(a==='c')o.push(ring(v));
 return[...o,dot(m.g[0],m.g[1],m.g[2]*.7)];
}
const memo = new Map<string, Shape[]>();
export function figure(id: string): Shape[] {
  if (!memo.has(id)) memo.set(id, shapes(id, LIB[id].pose));
  return memo.get(id)!;
}
