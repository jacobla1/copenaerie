// Sculpts the Gefion Fountain's bronze group (Anders Bundgaard, 1908) and writes data/gefion.bin.gz.
// Run from the repo root: node tools/gefion.mjs
//
// The goddess Gefion stands at her plough behind four oxen. The laser scan gives where the group stands, how it is laid
// out and how high each figure reaches; poses were modelled by eye from photographs. Every figure is a signed distance
// field of rounded cones and ellipsoids melted together, meshed with surface nets and shaded with baked occlusion.
//
// Statue frame: f = the way the oxen pull, y = up from the rocks they stand on, r = to Gefion's right. Metres.
// File (gzipped, little-endian): Uint32 vertices, Uint32 triangles, then Int16 f,y,r in mm, Int8 normals x3,
// Uint8 occlusion, Uint8 patina (each block padded to 4 bytes), and Uint16 or Uint32 indices.
import fs from 'fs';
import zlib from 'zlib';
import path from 'path';
import { fileURLToPath } from 'url';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'gefion.bin.gz');
const CELL = 0.042, TRIS = 46000;
const LO = [-1.6, -0.12, -3.0], HI = [5.9, 4.05, 3.0];

/* ------------------------------------------------------------ vectors and noise */
const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2], len=a=>Math.hypot(a[0],a[1],a[2]), norm=a=>mul(a,1/(len(a)||1));
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const h3=(x,y,z)=>{ const s=Math.sin(x*127.1+y*311.7+z*74.7)*43758.5453; return s-Math.floor(s); };
function noise(x,y,z){
  const i=Math.floor(x), j=Math.floor(y), k=Math.floor(z), u=x-i, v=y-j, w=z-k, s=t=>t*t*(3-2*t), a=s(u), b=s(v), c=s(w), L=(p,q,t)=>p+(q-p)*t;
  return L(L(L(h3(i,j,k),h3(i+1,j,k),a),L(h3(i,j+1,k),h3(i+1,j+1,k),a),b), L(L(h3(i,j,k+1),h3(i+1,j,k+1),a),L(h3(i,j+1,k+1),h3(i+1,j+1,k+1),a),b), c);
}

/* ------------------------------------------------------------ primitives */
// a group is one figure: its parts melt into each other by k; separate groups only touch
const groups = [];
let G = null;
const group = disp => { G={ parts:[], disp }; groups.push(G); };
const part = (f, lo, hi, k) => G.parts.push({ f, lo, hi, k });
// rounded cone from a (radius ra) to b (radius rb)
function cone(a, b, ra, rb, k=0.1){
  const ba=sub(b,a), l2=dot(ba,ba)||1e-9, R=Math.max(ra,rb);
  part(p=>{ const pa=sub(p,a), h=clamp(dot(pa,ba)/l2,0,1), x=pa[0]-ba[0]*h, y=pa[1]-ba[1]*h, z=pa[2]-ba[2]*h; return Math.sqrt(x*x+y*y+z*z)-(ra+(rb-ra)*h); },
    [0,1,2].map(i=>Math.min(a[i],b[i])-R), [0,1,2].map(i=>Math.max(a[i],b[i])+R), k);
}
const chain = (pts, k=0.06) => { for (let i=0;i+1<pts.length;i++) cone(pts[i].slice(0,3), pts[i+1].slice(0,3), pts[i][3], pts[i+1][3], k); };
// the same through a smooth (Catmull-Rom) curve
const curve = (pts, k=0.06, m=4) => { const at=i=>pts[clamp(i,0,pts.length-1)], out=[];
  for (let i=0;i+1<pts.length;i++) for (let j=0;j<m;j++){ const t=j/m, [a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)];
    out.push(b.map((_,q)=>0.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t*t*t))); }
  out.push(at(pts.length-1)); chain(out,k); };
// ellipsoid with half-axes r along the basis B (three unit vectors)
const I3=[[1,0,0],[0,1,0],[0,0,1]];
function ell(c, r, k=0.1, B=I3){
  const R=Math.max(...r);
  part(p=>{ const d=sub(p,c), x=dot(d,B[0]), y=dot(d,B[1]), z=dot(d,B[2]);
    const k0=Math.hypot(x/r[0],y/r[1],z/r[2]), k1=Math.hypot(x/(r[0]*r[0]),y/(r[1]*r[1]),z/(r[2]*r[2])); return k1<1e-9 ? -Math.min(...r) : k0*(k0-1)/k1; },
    c.map(v=>v-R), c.map(v=>v+R), k);
}
// a wheel standing in the f-y plane: rim, hub and five spokes
function wheel(c, R, w){
  const rim=p=>{ const x=p[0]-c[0], y=p[1]-c[1], z=p[2]-c[2], q=Math.abs(Math.hypot(x,y)-R+0.075)-0.075, d=Math.abs(z)-w; return Math.hypot(Math.max(q,0),Math.max(d,0))+Math.min(Math.max(q,d),0)-0.015; };
  part(rim, [c[0]-R-0.05,c[1]-R-0.05,c[2]-w-0.05], [c[0]+R+0.05,c[1]+R+0.05,c[2]+w+0.05], 0.03);
  cone([c[0],c[1],c[2]-w*1.7],[c[0],c[1],c[2]+w*1.7],0.1,0.1,0.03);
  for (let i=0;i<5;i++){ const a=i/5*Math.PI*2+0.5; cone(c,[c[0]+Math.cos(a)*(R-0.08),c[1]+Math.sin(a)*(R-0.08),c[2]],0.055,0.07,0.04); }
}

/* ------------------------------------------------------------ an ox */
// pos: the ground under the hump; yaw turns it toward r; lift and pitch (nose up) move the body over the legs.
// head: poll (the point between the horns) and the way the nose points, in the ox's own frame. legs, tail: chains.
function ox({ pos, yaw, pitch=0, lift=0, s=1, poll, nose, roll=0, legs, tail }){
  const cy=Math.cos(yaw), sy=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch), piv=[-1.5,1.0];
  const turn=v=>[v[0]*cy-v[2]*sy, v[1], v[0]*sy+v[2]*cy], place=v=>add(turn(mul(v,s)), pos);
  const tilt=v=>{ const x=v[0]-piv[0], y=v[1]-piv[1]; return [piv[0]+x*cp-y*sp, piv[1]+x*sp+y*cp+lift, v[2]]; };
  const W=v=>place(tilt(v)), B=[turn([cp,sp,0]), turn([-sp,cp,0]), turn([0,0,1])], q=a=>a.map(v=>v*s);
  group((p,d)=>d<0.12 ? (noise(p[0]*7,p[1]*7,p[2]*7)-0.5)*0.022 + (noise(p[0]*17,p[1]*5,p[2]*17)-0.5)*0.012 : 0);
  // barrel, the great hump over the shoulders, rump, haunches, belly and dewlap
  cone(W([-0.15,1.28,0]), W([-1.75,1.12,0]), 0.56*s, 0.43*s, 0.2);
  ell(W([-0.02,1.52,0]), q([0.78,0.68,0.42]), 0.22, B);
  ell(W([0.3,1.2,0]), q([0.5,0.62,0.4]), 0.2, B);
  for (const e of [1,-1]){
    ell(W([-0.2,1.14,0.31*e]), q([0.34,0.6,0.26]), 0.07, B);
    ell(W([-0.3,0.84,0.38*e]), q([0.22,0.3,0.17]), 0.06, B);
    ell(W([-1.9,1.02,0.27*e]), q([0.33,0.52,0.22]), 0.07, B);
    ell(W([-1.72,1.46,0.2*e]), q([0.2,0.12,0.12]), 0.14, B);
  }
  ell(W([-1.85,1.16,0]), q([0.44,0.44,0.4]), 0.16, B);
  ell(W([-0.95,0.95,0]), q([0.85,0.38,0.4]), 0.18, B);
  cone(W([0.25,0.72,0]), W([0.62,0.8,0]), 0.2*s, 0.15*s, 0.2);
  cone(W([0.15,2.06,0]), W([-1.9,1.5,0]), 0.07*s, 0.06*s, 0.16);
  // head: skull, muzzle, jaw, brow, horns and ears about its own axes
  const P=place(poll), n=norm(turn(nose)), up0=Math.abs(n[1])>0.95 ? turn([1,0,0]) : [0,1,0];
  let sd=norm(cross(n, up0)); if (dot(sd, turn([0,0,1]))<0) sd=mul(sd,-1);
  let br=norm(cross(sd, n)); if (dot(br, add(turn([1,0,0]),[0,0.4,0]))<0) br=mul(br,-1);   // out of the forehead
  if (roll){ const c=Math.cos(roll), t=Math.sin(roll), a=add(mul(sd,c),mul(br,t)), b=add(mul(br,c),mul(sd,-t)); sd=a; br=b; }
  const H=(a,b,c)=>add(P, add(mul(n,a*s), add(mul(br,b*s), mul(sd,c*s)))), HB=[n,br,sd];
  cone(W([0.35,1.5,0]), H(0.02,-0.22,0), 0.44*s, 0.27*s, 0.2);
  cone(W([0.35,1.05,0]), H(0.2,-0.3,0), 0.3*s, 0.16*s, 0.2);
  ell(H(0.14,-0.07,0), q([0.3,0.23,0.265]), 0.07, HB);
  for (const e of [1,-1]) cone(H(0.2,-0.08,0.06*e), H(0.6,-0.11,0.045*e), 0.18*s, 0.125*s, 0.06);
  cone(H(0.2,-0.2,0), H(0.55,-0.17,0), 0.14*s, 0.09*s, 0.07);
  ell(H(0.66,-0.1,0), q([0.1,0.12,0.175]), 0.04, HB);
  ell(H(0.03,0.09,0), q([0.17,0.14,0.235]), 0.05, HB);                              // the curls between the horns
  for (const e of [1,-1]){
    ell(H(0.25,0.08,0.18*e), q([0.1,0.05,0.07]), 0.03, HB); ell(H(0.3,0.01,0.215*e), q([0.045,0.045,0.035]), 0.015, HB);
    curve([[...H(0.0,0.04,0.16*e),0.115*s],[...H(-0.02,0.07,0.36*e),0.1*s],[...H(-0.05,0.13,0.5*e),0.07*s],[...H(-0.1,0.25,0.57*e),0.03*s]], 0.03, 3);
    cone(H(0.08,-0.13,0.22*e), H(-0.04,-0.2,0.38*e), 0.05*s, 0.085*s, 0.03); cone(H(-0.04,-0.2,0.38*e), H(-0.1,-0.22,0.5*e), 0.085*s, 0.03*s, 0.03);
  }
  for (const L of legs) chain(L.map((v,i)=>[...(i===0 ? W(v) : place(v)), v[3]*s]), 0.09);
  for (const L of legs){ const v=L[L.length-1]; for (const e of [1,-1]) cone(place([v[0]+0.02,v[1]+0.02,v[2]+0.035*e]), place([v[0]+0.13,Math.max(v[1]-0.07,0.045),v[2]+0.06*e]), 0.085*s, 0.07*s, 0.025); }
  chain(tail.map(v=>[...(v.length>4 ? place(v) : W(v)), v[3]*s]), 0.05);
}
const D=Math.PI/180;
const hind = (e, x1, x2) => [[-1.85,0.85,0.27*e,0.23],[x1+0.12,0.62,0.29*e,0.15],[x1-0.16,0.42,0.29*e,0.1],[x2,0.12,0.29*e,0.085]];
// the outer ox on Gefion's left: braced, head down, horns level
ox({ pos:[3.1,0,-1.75], yaw:-7*D, poll:[1.0,0.98,0], nose:[-0.35,-0.94,-0.12],
  legs:[ [[-0.25,0.85,-0.32,0.2],[-0.42,0.56,-0.38,0.135],[-0.62,0.32,-0.38,0.1],[-0.82,0.11,-0.36,0.085]], [[-0.2,0.85,0.3,0.19],[-0.02,0.5,0.32,0.13],[-0.06,0.28,0.32,0.095],[0.02,0.11,0.32,0.085]],
    hind(-1,-2.2,-2.6), hind(1,-1.6,-1.75) ],
  tail:[[-2.2,1.42,0,0.075],[-2.42,1.58,0,0.06],[-2.68,1.52,0,0.05],[-2.85,1.36,0,0.07],[-2.95,1.3,0,0.05]] });
// the outer ox on her right, the same way about
ox({ pos:[3.25,0,1.85], yaw:7*D, s:0.97, poll:[1.02,1.02,0.02], nose:[-0.2,-0.97,-0.1],
  legs:[ [[-0.2,0.85,0.32,0.2],[0.02,0.54,0.46,0.135],[0.06,0.32,0.5,0.1],[0.2,0.11,0.56,0.085]], [[-0.2,0.85,-0.3,0.19],[0.16,0.56,-0.34,0.135],[0.2,0.32,-0.34,0.1],[0.32,0.11,-0.34,0.085]],
    hind(1,-2.1,-2.45), hind(-1,-1.7,-1.9) ],
  tail:[[-2.2,1.42,0,0.075],[-2.4,1.5,0.05,0.06],[-2.5,1.2,0.08,0.05],[-2.5,0.85,0.08,0.08]] });
// the second from her right rears up over its neighbour, forelegs off the ground, head thrown round to her left
ox({ pos:[3.75,0,0.72], yaw:-2*D, pitch:11*D, lift:0.0, s:0.97, poll:[0.86,1.68,-0.16], nose:[0.34,-0.72,-0.6], roll:-14*D,
  legs:[ [[-0.15,0.8,0.32,0.2],[0.52,1.3,0.52,0.145],[0.6,1.22,0.78,0.1],[0.6,1.12,1.0,0.085]], [[-0.15,0.8,-0.3,0.2],[0.55,1.12,-0.32,0.145],[0.68,0.84,-0.44,0.1],[0.84,0.62,-0.52,0.085]],
    hind(1,-1.9,-2.2), hind(-1,-1.5,-1.6) ],
  tail:[[-2.2,1.4,0,0.075],[-2.45,1.55,0,0.06],[-2.9,1.78,0,0.055],[-3.35,1.95,0,0.085],[-3.75,1.97,0,0.04]] });
// the third has gone down on its knees, its head against the ground and twisted to her left
ox({ pos:[3.8,0,-0.5], yaw:-5*D, pitch:-15*D, lift:-0.14, s:0.97, poll:[1.02,0.72,-0.12], nose:[0.3,-0.6,-0.42], roll:20*D,
  legs:[ [[-0.2,0.85,0.3,0.2],[0.3,0.2,0.34,0.14],[-0.1,0.12,0.36,0.1],[-0.4,0.1,0.36,0.085]], [[-0.2,0.85,-0.3,0.2],[0.42,0.22,-0.34,0.14],[0.05,0.12,-0.38,0.1],[-0.25,0.1,-0.4,0.085]],
    hind(1,-2.0,-2.3), hind(-1,-1.7,-1.9) ],
  tail:[[-2.2,1.42,0,0.075],[-2.38,1.7,0,0.06],[-2.44,1.95,0.03,0.05],[-2.5,2.08,0.1,0.07]] });

/* ------------------------------------------------------------ the plough and its harness */
group();
wheel([0.02,0.53,-0.66], 0.52, 0.06); wheel([0.02,0.53,0.66], 0.52, 0.06);
cone([0.02,0.53,-0.7],[0.02,0.53,0.7],0.07,0.07,0.04);
cone([-0.1,0.62,0],[0.85,0.5,0],0.3,0.2,0.12); cone([0.75,0.3,-0.1],[1.45,0.06,0.05],0.22,0.05,0.12); cone([0.3,0.32,0],[0.95,0.25,0.1],0.24,0.2,0.1);
cone([0.35,0.95,0],[2.3,0.95,0.05],0.1,0.075,0.05); cone([0.62,0.95,-0.5],[0.62,0.95,0.5],0.07,0.07,0.04); cone([0.55,1.75,-0.45],[0.55,1.75,0.45],0.05,0.05,0.03);
chain([[-0.1,2.42,-0.46,0.07],[0.12,2.42,-0.46,0.075],[0.4,2.26,-0.48,0.085],[0.6,1.85,-0.46,0.09],[0.68,1.35,-0.4,0.095],[0.66,0.85,-0.3,0.1]]);
chain([[-0.32,2.5,0.62,0.095],[-0.05,2.42,0.6,0.08],[0.3,2.25,0.55,0.085],[0.6,1.8,0.48,0.09],[0.68,1.3,0.4,0.095],[0.66,0.85,0.3,0.1]]);
for (const [a,b] of [[[1.9,0.95,0.05],[3.0,1.05,-1.22]],[[1.9,0.95,0.05],[3.0,1.05,1.32]],[[4.1,0.98,-1.62],[4.75,0.8,-0.95]],[[4.15,1.45,0.5],[4.62,0.95,-0.5]],[[4.15,1.5,0.6],[4.35,1.12,1.5]]]) cone(a,b,0.045,0.045,0.02);

/* ------------------------------------------------------------ Gefion */
// folds run with the cloth: across the bodice from the right shoulder, deeper low on the skirt, fine over the cloak
group((p,d)=>d<0.12 && p[1]>2.5 && p[1]<3.2 && Math.abs(p[2])<0.36 ? 0.012*Math.sin(p[1]*38-p[2]*24+Math.sin(p[2]*7)*1.2)*Math.min((3.2-p[1])*5,1) : 0);
cone([-0.02,2.98,0],[-0.1,2.62,0],0.28,0.24,0.12); ell([0.05,2.9,0],[0.22,0.27,0.3],0.12);
cone([-0.06,3.1,0.29],[-0.06,3.08,-0.3],0.145,0.135,0.1); ell([-0.14,2.24,0],[0.34,0.42,0.39],0.14);
cone([0.0,3.1,0],[0.12,3.36,0.02],0.11,0.1,0.06);
ell([0.17,3.53,0.02],[0.175,0.235,0.155],0.05); cone([0.31,3.56,0.02],[0.355,3.48,0.02],0.025,0.035,0.02); ell([0.27,3.38,0.02],[0.08,0.07,0.08],0.05);
ell([0.07,3.56,0.02],[0.2,0.21,0.2],0.04); cone([-0.02,3.45,0.1],[-0.12,3.12,0.18],0.12,0.09,0.06);        // hair
for (let i=0;i<16;i++){ const a=i/16*Math.PI*2, b=(i+1)/16*Math.PI*2, q=t=>[0.1+Math.cos(t)*0.198,3.61+Math.cos(t)*0.015,0.02+Math.sin(t)*0.185]; cone(q(a),q(b),0.022,0.022,0.015); }  // headband
for (let i=0;i<16;i++){ const a=i/16*Math.PI*2, b=(i+1)/16*Math.PI*2, q=t=>[-0.09+Math.cos(t)*0.26,2.57,Math.sin(t)*0.285]; cone(q(a),q(b),0.05,0.05,0.03); }                // belt
chain([[-0.04,3.1,0.32,0.13],[0.4,3.1,-0.36,0.095],[0.02,3.26,-1.06,0.065]]); ell([0.0,3.27,-1.16],[0.085,0.08,0.1],0.04);               // the arm with the whip
chain([[-0.08,3.08,-0.33,0.125],[-0.6,2.52,-0.52,0.1],[-0.06,2.44,-0.46,0.065]]); ell([0.03,2.44,-0.46],[0.1,0.085,0.085],0.04);            // the hand on the plough
{ // the skirt: a cone leaning back to her trailing foot
  const a=[-0.14,2.35,0], b=[-0.78,0.06,0.0], ba=sub(b,a), l2=dot(ba,ba);
  part(p=>{ const pa=sub(p,a), t=dot(pa,ba)/l2, h=clamp(t,0,1), c=add(a,mul(ba,h)), x=p[0]-c[0], z=p[2]-c[2], th=Math.atan2(z,x);
    const w=0.34+0.06*h+0.12*h*h, fold=(0.012+0.055*h)*Math.sin(th*7+h*4.5+Math.sin(th*2+1)*1.9)+(0.008+0.02*h)*Math.sin(th*15-h*7+Math.sin(th*3)*1.3);
    const d=Math.hypot(x/1.08, z)-(w+fold), e=Math.max(-t,t-1)*Math.sqrt(l2); return Math.max(d*0.72, e-0.02); }, [-1.6,0,-0.8], [0.6,2.5,0.8], 0.1);
}
ell([-1.16,0.09,-0.2],[0.24,0.09,0.1],0.05); cone([-0.95,0.2,-0.18],[-1.12,0.12,-0.2],0.12,0.09,0.06);
group((p,d)=>d<0.12 ? 0.017*Math.sin(p[0]*7+p[1]*27+p[2]*10+Math.sin(p[2]*9)*1.5) : 0);
// the cloak: blown up behind her head, across her back and out past her right elbow, and slung over her chest
curve([[0.0,3.2,0.28,0.13],[-0.3,3.4,0.12,0.17],[-0.62,3.55,-0.1,0.18],[-0.96,3.6,-0.3,0.19],[-1.16,3.44,-0.38,0.13]],0.1); ell([-0.74,3.34,-0.14],[0.34,0.13,0.2],0.12); curve([[-0.3,3.3,-0.05,0.12],[-0.66,3.38,-0.3,0.13],[-1.0,3.4,-0.48,0.1]],0.08);
curve([[-0.24,3.24,-0.08,0.13],[-0.38,3.02,0.26,0.18],[-0.36,2.82,0.58,0.17],[-0.22,2.7,0.82,0.1]],0.12); curve([[0.0,3.14,0.36,0.15],[0.2,2.92,0.3,0.14],[0.2,2.7,0.1,0.11],[0.12,2.6,-0.16,0.07]],0.08); ell([0.06,2.72,0.4],[0.17,0.15,0.16],0.1);
chain([[-0.34,2.8,0.2,0.1],[-0.42,2.3,0.12,0.08],[-0.5,1.9,0.1,0.05]],0.1);
group();
curve([[0.02,3.26,-1.18,0.045],[-0.5,3.12,-1.34,0.042],[-1.0,2.96,-1.26,0.04],[-1.12,2.84,-1.0,0.038],[-0.85,2.84,-0.76,0.036],[-0.5,2.94,-0.62,0.036]],0.02);   // the whip

/* ------------------------------------------------------------ the field */
for (const g of groups){ const m=0.3; g.lo=[0,1,2].map(i=>Math.min(...g.parts.map(p=>p.lo[i]))-m); g.hi=[0,1,2].map(i=>Math.max(...g.parts.map(p=>p.hi[i]))+m); }
const boxD = (p,lo,hi) => Math.hypot(Math.max(lo[0]-p[0],0,p[0]-hi[0]), Math.max(lo[1]-p[1],0,p[1]-hi[1]), Math.max(lo[2]-p[2],0,p[2]-hi[2]));
function field(p){
  let best=0.4;
  for (const g of groups){
    if (p[0]<g.lo[0]||p[1]<g.lo[1]||p[2]<g.lo[2]||p[0]>g.hi[0]||p[1]>g.hi[1]||p[2]>g.hi[2]) continue;
    let d=1e3;
    for (const q of g.parts){
      if (boxD(p,q.lo,q.hi) > Math.min(d,0.4)+q.k) continue;
      const e=q.f(p), h=Math.max(q.k-Math.abs(d-e),0)/q.k; d=Math.min(d,e)-h*h*q.k*0.25;
    }
    if (g.disp && d<0.15) d+=g.disp(p,d);
    if (d<best) best=d;
  }
  return best;
}

/* ------------------------------------------------------------ surface nets */
const N=[0,1,2].map(i=>Math.ceil((HI[i]-LO[i])/CELL)+1), [NX,NY,NZ]=N, id=(i,j,k)=>i+NX*(j+NY*k);
const F=new Float32Array(NX*NY*NZ);
for (let k=0;k<NZ;k++) for (let j=0;j<NY;j++) for (let i=0;i<NX;i++) F[id(i,j,k)]=field([LO[0]+i*CELL,LO[1]+j*CELL,LO[2]+k*CELL]);
const vid=new Int32Array(F.length).fill(-1), V=[], C8=[0,1,2,3,4,5,6,7].map(c=>[c&1,(c>>1)&1,(c>>2)&1]), ED=[];
for (let a=0;a<8;a++) for (const b of [1,2,4]) if (!(a&b)) ED.push([a,a|b]);
for (let k=0;k+1<NZ;k++) for (let j=0;j+1<NY;j++) for (let i=0;i+1<NX;i++){
  const v=C8.map(([a,b,c])=>F[id(i+a,j+b,k+c)]); let s=0; for (const x of v) if (x<0) s++; if (s===0||s===8) continue;
  let x=0,y=0,z=0,n=0; for (const [a,b] of ED) if ((v[a]<0)!==(v[b]<0)){ const t=v[a]/(v[a]-v[b]), A=C8[a], B=C8[b]; x+=A[0]+(B[0]-A[0])*t; y+=A[1]+(B[1]-A[1])*t; z+=A[2]+(B[2]-A[2])*t; n++; }
  vid[id(i,j,k)]=V.length; V.push([LO[0]+(i+x/n)*CELL, LO[1]+(j+y/n)*CELL, LO[2]+(k+z/n)*CELL]);
}
let T=[];
const quad=(a,b,c,d,flip)=>{ if (a<0||b<0||c<0||d<0) return; flip ? T.push([a,c,b],[a,d,c]) : T.push([a,b,c],[a,c,d]); };
for (let k=1;k+1<NZ;k++) for (let j=1;j+1<NY;j++) for (let i=1;i+1<NX;i++){
  const a=F[id(i,j,k)]<0;
  if (a!==(F[id(i+1,j,k)]<0)) quad(vid[id(i,j-1,k-1)],vid[id(i,j,k-1)],vid[id(i,j,k)],vid[id(i,j-1,k)],!a);
  if (a!==(F[id(i,j+1,k)]<0)) quad(vid[id(i-1,j,k-1)],vid[id(i-1,j,k)],vid[id(i,j,k)],vid[id(i,j,k-1)],!a);
  if (a!==(F[id(i,j,k+1)]<0)) quad(vid[id(i-1,j-1,k)],vid[id(i,j-1,k)],vid[id(i,j,k)],vid[id(i-1,j,k)],!a);
}
// drop crumbs: keep connected pieces of 60 vertices or more
{ const par=V.map((_,i)=>i), find=a=>{ while (par[a]!==a) a=par[a]=par[par[a]]; return a; }; for (const t of T){ par[find(t[1])]=find(t[0]); par[find(t[2])]=find(t[0]); }
  const cnt=new Map(); V.forEach((_,i)=>{ const r=find(i); cnt.set(r,(cnt.get(r)||0)+1); });
  const map=new Int32Array(V.length).fill(-1), W=[]; V.forEach((v,i)=>{ if (cnt.get(find(i))>=60){ map[i]=W.length; W.push(v); } });
  T=T.filter(t=>map[t[0]]>=0).map(t=>t.map(i=>map[i])); V.length=0; for (const v of W) V.push(v); }

/* ------------------------------------------------------------ simplification */
// quadric edge collapse (Garland & Heckbert) down to TRIS triangles, keeping the mesh closed and its faces unflipped
{
  const Q=V.map(()=>new Float64Array(10)), tri=T.map(t=>t.slice()), live=tri.map(()=>true), of=V.map(()=>new Set()), ver=new Int32Array(V.length), dead=new Uint8Array(V.length);
  const fn=t=>cross(sub(V[t[1]],V[t[0]]),sub(V[t[2]],V[t[0]]));
  tri.forEach((t,i)=>{ const m=fn(t), A=len(m), n=mul(m,1/(A||1)), d=-dot(n,V[t[0]]), [a,b,c]=n, q=[a*a,a*b,a*c,a*d,b*b,b*c,b*d,c*c,c*d,d*d]; for (const v of t){ of[v].add(i); for (let j=0;j<10;j++) Q[v][j]+=q[j]*A; } });
  const err=(q,[x,y,z])=>q[0]*x*x+2*q[1]*x*y+2*q[2]*x*z+2*q[3]*x+q[4]*y*y+2*q[5]*y*z+2*q[6]*y+q[7]*z*z+2*q[8]*z+q[9];
  const heap=[], push=e=>{ let i=heap.length; heap.push(e); while (i){ const p=(i-1)>>1; if (heap[p][0]<=e[0]) break; heap[i]=heap[p]; i=p; } heap[i]=e; };
  const pop=()=>{ const r=heap[0], e=heap.pop(); if (heap.length){ let i=0; for (;;){ let c=2*i+1; if (c>=heap.length) break; if (c+1<heap.length && heap[c+1][0]<heap[c][0]) c++; if (heap[c][0]>=e[0]) break; heap[i]=heap[c]; i=c; } heap[i]=e; } return r; };
  const cand=(a,b)=>{ const q=Q[a].map((x,i)=>x+Q[b][i]), m=mul(add(V[a],V[b]),0.5); let p=m, e=err(q,m); for (const o of [V[a],V[b]]){ const g=err(q,o); if (g<e){ e=g; p=o; } }
    const l=len(sub(V[a],V[b])); push([Math.max(e,0)+1e-7*l*l, a, b, ver[a], ver[b], p]); };
  const around=v=>{ const s=new Set(); for (const i of of[v]) for (const w of tri[i]) if (w!==v) s.add(w); return s; };
  V.forEach((_,v)=>{ for (const w of around(v)) if (w>v) cand(v,w); });
  let left=tri.length;
  while (left>TRIS && heap.length){
    const [,a,b,va,vb,p]=pop(); if (dead[a]||dead[b]||ver[a]!==va||ver[b]!==vb) continue;
    const na=around(a), nb=around(b); let com=0; for (const w of na) if (nb.has(w)) com++; if (com!==2) continue;
    let ok=true; for (const [v,o] of [[a,b],[b,a]]) for (const i of of[v]){ const t=tri[i]; if (t.includes(o)) continue; const n0=fn(t), old=V[v]; V[v]=p; const n1=fn(t); V[v]=old; if (dot(n0,n1)<0.35*len(n0)*len(n1)) { ok=false; break; } }
    if (!ok) continue;
    V[a]=p; for (let j=0;j<10;j++) Q[a][j]+=Q[b][j];
    for (const i of of[b]){ const t=tri[i]; if (t.includes(a)){ live[i]=false; left--; for (const w of t) if (w!==b) of[w].delete(i); } else { t[t.indexOf(b)]=a; of[a].add(i); } }
    dead[b]=1; of[b].clear(); ver[a]++; for (const w of around(a)) cand(a,w);
  }
  // renumber in the order the triangles use them, which also packs better
  const map=new Int32Array(V.length).fill(-1), W=[]; T=tri.filter((_,i)=>live[i]).map(t=>t.map(v=>{ if (map[v]<0){ map[v]=W.length; W.push(V[v]); } return map[v]; }));
  V.length=0; for (const v of W) V.push(v);
}

/* ------------------------------------------------------------ normals, occlusion, patina */
const nv=V.length, nt=T.length, pad=n=>(n+3)&~3, wide=nv>65535;
const pos=new Int16Array(nv*3), nor=new Int8Array(nv*3), ao=new Uint8Array(nv), pat=new Uint8Array(nv);
V.forEach((p,i)=>{
  const e=0.018, n=norm([0,1,2].map(a=>{ const q=p.slice(), w=p.slice(); q[a]+=e; w[a]-=e; return field(q)-field(w); }));
  let o=0; for (const [d,w] of [[0.05,0.3],[0.12,0.3],[0.24,0.25],[0.38,0.15]]) o+=w*clamp(field(add(p,mul(n,d)))/d,0,1);
  const sky=0.75+0.25*n[1], a=clamp((0.22+0.78*o)*sky,0,1);
  // verdigris where rain runs and collects: upward faces and vertical streaks, less in the hollows
  const streak=noise(p[0]*11,p[1]*1.6,p[2]*11), blot=noise(p[0]*3.1+7,p[1]*3.1,p[2]*3.1);
  const m=clamp(0.12+0.38*Math.max(n[1],0)+0.75*(streak-0.35)+0.55*(blot-0.4)-0.25*(1-o),0,1);
  for (let a3=0;a3<3;a3++){ pos[i*3+a3]=Math.round(p[a3]*1000); nor[i*3+a3]=Math.round(n[a3]*127); }
  ao[i]=Math.round(a*255); pat[i]=Math.round(m*255);
});
// triangles face along the normals
let flips=0; for (const t of T){ const [a,b,c]=t.map(i=>V[i]), n=cross(sub(b,a),sub(c,a)), i=t[0]*3; if (n[0]*nor[i]+n[1]*nor[i+1]+n[2]*nor[i+2]<0) flips++; }
if (flips>nt/2) for (const t of T) t.reverse();
const idx=wide ? new Uint32Array(T.flat()) : new Uint16Array(T.flat());
const buf=Buffer.alloc(8+pad(nv*6)+pad(nv*3)+pad(nv)+pad(nv)+idx.byteLength); let o=0;
buf.writeUInt32LE(nv,0); buf.writeUInt32LE(nt,4); o=8;
for (const a of [pos,nor,ao,pat]){ Buffer.from(a.buffer).copy(buf,o); o+=pad(a.byteLength); }
Buffer.from(idx.buffer).copy(buf,o);
const gz=zlib.gzipSync(buf,{ level:9 }); fs.writeFileSync(OUT, gz);
const top=Math.max(...V.map(v=>v[1]));
console.log(`gefion: ${nv} vertices, ${nt} triangles, top ${top.toFixed(2)} m, ${(gz.length/1024).toFixed(0)} KB (${flips} faces against their normals)`);
