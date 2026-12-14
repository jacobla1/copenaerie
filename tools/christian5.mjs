// Sculpts Christian V on horseback with Envy and the four allegorical plinth figures (Abraham-César Lamoureux, 1688;
// recast in bronze by Einar Utzon-Frank, 1946) and writes data/christian5.bin.gz.
// Run from the repo root: node tools/christian5.mjs
//
// The 0.4 m laser scan and 10 cm aerial photo give the statue's centre, orientation (facing ESE toward Charlottenborg)
// and total height (6.90 m above the street). The king, his helmet, mantle and baton and the saddlecloth are modelled by
// eye from photographs on Wikimedia Commons (Category:Christian V (equestrian statue)); Envy and the four figures round
// the plinth are freer, from descriptions. Same SDF + surface nets + QEM + baked occlusion/patina pipeline and binary format as tools/gefion.mjs.
//
// Statue frame: f = forward (ESE toward Charlottenborg), y = up from the lower plinth ledge (GROUND + 1.35 m),
// r = to Christian V's right (SSW). Metres. Equestrian group stands at y = 2.35 m (top of pedestal cornice) to 5.55 m.
import fs from 'fs';
import zlib from 'zlib';
import path from 'path';
import { fileURLToPath } from 'url';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'data', 'christian5.bin.gz');
const CELL = 0.024, TRIS = 48000;
const LO = [-2.15, -0.06, -1.95], HI = [2.25, 5.65, 1.95];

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
const groups = [];
let G = null;
const group = disp => { G={ parts:[], disp }; groups.push(G); };
const part = (f, lo, hi, k) => G.parts.push({ f, lo, hi, k });
const carve = make => { make(); G.parts[G.parts.length-1].cut=true; };   // the part just made is hollowed out instead of added
function cone(a, b, ra, rb, k=0.08){
  const ba=sub(b,a), l2=dot(ba,ba)||1e-9, R=Math.max(ra,rb);
  part(p=>{ const pa=sub(p,a), h=clamp(dot(pa,ba)/l2,0,1), x=pa[0]-ba[0]*h, y=pa[1]-ba[1]*h, z=pa[2]-ba[2]*h; return Math.sqrt(x*x+y*y+z*z)-(ra+(rb-ra)*h); },
    [0,1,2].map(i=>Math.min(a[i],b[i])-R), [0,1,2].map(i=>Math.max(a[i],b[i])+R), k);
}
const chain = (pts, k=0.05) => { for (let i=0;i+1<pts.length;i++) cone(pts[i].slice(0,3), pts[i+1].slice(0,3), pts[i][3], pts[i+1][3], k); };
const curve = (pts, k=0.05, m=4) => { const at=i=>pts[clamp(i,0,pts.length-1)], out=[];
  for (let i=0;i+1<pts.length;i++) for (let j=0;j<m;j++){ const t=j/m, [a,b,c,d]=[at(i-1),at(i),at(i+1),at(i+2)];
    out.push(b.map((_,q)=>0.5*(2*b[q]+(c[q]-a[q])*t+(2*a[q]-5*b[q]+4*c[q]-d[q])*t*t+(3*b[q]-a[q]-3*c[q]+d[q])*t*t*t))); }
  out.push(at(pts.length-1)); chain(out,k); };
const I3=[[1,0,0],[0,1,0],[0,0,1]];
function ell(c, r, k=0.08, B=I3){
  const R=Math.max(...r);
  part(p=>{ const d=sub(p,c), x=dot(d,B[0]), y=dot(d,B[1]), z=dot(d,B[2]);
    const k0=Math.hypot(x/r[0],y/r[1],z/r[2]), k1=Math.hypot(x/(r[0]*r[0]),y/(r[1]*r[1]),z/(r[2]*r[2])); return k1<1e-9 ? -Math.min(...r) : k0*(k0-1)/k1; },
    c.map(v=>v-R), c.map(v=>v+R), k);
}
const D = Math.PI/180;

/* ------------------------------------------------------------ 1. the horse (Baroque charger) */
const Y0 = 2.35;   // top of pedestal cornice
let bitL, bitR;    // the corners of the horse's mouth, where the reins start
{
  const P = (f,y,r) => [f, Y0+y, r];
  group((p,d)=>d<0.08 ? (noise(p[0]*9,p[1]*9,p[2]*9)-0.5)*0.012 : 0);

  // heavy Baroque barrel, broad chest, arched withers, muscular croup and haunches
  cone(P(0.56, 1.24, 0), P(-0.68, 1.26, 0), 0.40, 0.37, 0.16);
  ell(P(0.60, 1.24, 0), [0.46, 0.44, 0.36], 0.16);             // chest & brisket
  ell(P(0.36, 1.50, 0), [0.34, 0.24, 0.25], 0.14);             // withers
  ell(P(-0.10, 1.18, 0), [0.52, 0.36, 0.36], 0.16);            // ribcage / belly
  ell(P(-0.72, 1.32, 0), [0.46, 0.40, 0.38], 0.16);            // rounded Baroque croup
  for (const e of [1,-1]){
    ell(P(0.52, 1.12, 0.22*e), [0.26, 0.38, 0.18], 0.08);      // shoulders
    ell(P(-0.78, 1.18, 0.23*e), [0.30, 0.38, 0.19], 0.08);     // hindquarters / thighs
  }

  // proud arched Baroque neck (Frederiksborg stallion crest), slightly turned left (-r)
  curve([
    [...P(0.56, 1.36, 0.0), 0.33],
    [...P(0.76, 1.66, -0.01), 0.28],
    [...P(0.92, 1.98, -0.03), 0.22],
    [...P(1.06, 2.26, -0.05), 0.17],
  ], 0.10, 4);
  // crest muscle along top of neck + throatlatch
  curve([
    [...P(0.42, 1.56, 0.0), 0.16],
    [...P(0.68, 1.92, -0.02), 0.19],
    [...P(0.96, 2.28, -0.05), 0.15],
  ], 0.09, 3);
  cone(P(0.80, 1.18, 0), P(1.04, 1.90, -0.04), 0.22, 0.13, 0.12);

  // horse head: collected Baroque carriage (nose tucked downward, facing slightly left)
  const yawH = -10*D, ch = Math.cos(yawH), sh = Math.sin(yawH);
  const poll = P(1.10, 2.34, -0.06);
  // local axes: fn down-forward along face bridge, up out of forehead, sd to horse's right
  const fn = norm([0.46*ch, -0.89, 0.46*sh]);
  const sd = norm([-sh, 0, ch]);
  const br = norm(cross(sd, fn));
  const H = (a,b,c) => add(poll, add(mul(fn,a), add(mul(br,b), mul(sd,c))));
  const HB = [fn, br, sd];
  ell(H(0.08, 0.02, 0), [0.16, 0.14, 0.12], 0.05, HB);         // cranium
  ell(H(0.22, -0.09, 0), [0.17, 0.15, 0.13], 0.05, HB);        // cheek / jowl
  cone(H(0.12, 0.02, 0), H(0.54, 0.01, 0), 0.13, 0.075, 0.05); // nasal bridge
  cone(H(0.22, -0.06, 0), H(0.50, -0.05, 0), 0.11, 0.068, 0.05); // lower jaw
  ell(H(0.56, -0.01, 0), [0.085, 0.075, 0.085], 0.03, HB);     // muzzle & nostrils
  for (const e of [1,-1]){
    ell(H(0.20, 0.06, 0.10*e), [0.045, 0.035, 0.035], 0.015, HB); // eye ridge
    cone(H(-0.02, 0.07, 0.075*e), H(-0.14, 0.23, 0.095*e), 0.048, 0.024, 0.02); // pricked ears
  }
  // flowing wavy mane cascading down left (-r) side of neck
  for (let i=0; i<5; i++){
    const t = i/4;
    const f0 = 0.98 - t*0.48, y0m = 2.26 - t*0.66, r0 = -0.14 - t*0.04;
    curve([
      [...P(f0, y0m, r0+0.04), 0.07],
      [...P(f0-0.06, y0m-0.18, r0-0.06), 0.065],
      [...P(f0-0.02, y0m-0.38, r0-0.04), 0.045],
    ], 0.04, 3);
  }

  // four legs: left fore planted, right fore raised proudly over Envy, left hind back, right hind advancing
  const leg = pts => {
    chain(pts.map(([f,y,r,rad]) => [...P(f,y,r), rad]), 0.045);
    const v = pts[pts.length-1];
    // hoof
    cone(P(v[0], v[1]+0.03, v[2]), P(v[0]+0.05, Math.max(v[1]-0.05, 0.03), v[2]), 0.062, 0.072, 0.02);
  };
  // left foreleg (weight-bearing)
  leg([[0.54, 1.05, -0.22, 0.145], [0.58, 0.62, -0.23, 0.082], [0.60, 0.24, -0.23, 0.062], [0.65, 0.07, -0.23, 0.064]]);
  // right foreleg (raised high in Baroque passage over Envy)
  leg([[0.58, 1.08, 0.22, 0.145], [1.06, 0.96, 0.24, 0.086], [0.96, 0.56, 0.23, 0.062], [0.90, 0.45, 0.22, 0.064]]);
  // left hindleg (braced back)
  leg([[-0.76, 1.05, -0.24, 0.165], [-0.96, 0.64, -0.25, 0.095], [-0.94, 0.24, -0.25, 0.064], [-0.88, 0.07, -0.25, 0.066]]);
  // right hindleg (stepping forward under belly)
  leg([[-0.66, 1.05, 0.24, 0.165], [-0.62, 0.62, 0.25, 0.095], [-0.46, 0.24, 0.25, 0.064], [-0.40, 0.07, 0.25, 0.066]]);

  // heavy sweeping Baroque tail reaching nearly to the plinth
  curve([
    [...P(-0.98, 1.44, 0.0), 0.13],
    [...P(-1.26, 1.28, -0.02), 0.155],
    [...P(-1.42, 0.92, -0.04), 0.17],
    [...P(-1.48, 0.48, -0.05), 0.15],
    [...P(-1.54, 0.16, -0.06), 0.10],
  ], 0.07, 4);
  // secondary tail lock for volume
  curve([
    [...P(-1.12, 1.34, 0.04), 0.10],
    [...P(-1.34, 0.94, 0.05), 0.13],
    [...P(-1.40, 0.36, 0.04), 0.10],
  ], 0.06, 3);

  bitL = H(0.47, -0.05, -0.08); bitR = H(0.47, -0.05, 0.08);
}

/* ------------------------------------------------------------ 2. Envy (Avind) crouching beneath the horse */
{
  const P = (f,y,r) => [f, Y0+y, r];
  group((p,d)=>d<0.07 ? (noise(p[0]*12,p[1]*12,p[2]*12)-0.5)*0.010 : 0);
  // low flat draped plinth rock under Envy
  ell(P(0.24, 0.08, 0.04), [0.58, 0.11, 0.30], 0.06);
  // crouching twisting torso under the raised right hoof
  cone(P(0.02, 0.24, -0.02), P(0.44, 0.46, 0.06), 0.17, 0.16, 0.07);
  cone(P(0.40, 0.48, -0.14), P(0.46, 0.50, 0.22), 0.095, 0.095, 0.05);   // clear shoulders
  cone(P(0.46, 0.50, 0.06), P(0.58, 0.58, 0.09), 0.062, 0.058, 0.03);    // distinct neck
  ell(P(0.66, 0.62, 0.11), [0.11, 0.125, 0.10], 0.03);                   // upturned agonised head
  // arms: left braced on plinth, right raised defensively toward the hoof
  chain([[...P(0.42, 0.48, -0.14), 0.072], [...P(0.36, 0.26, -0.22), 0.062], [...P(0.50, 0.10, -0.20), 0.052]], 0.035);
  chain([[...P(0.48, 0.50, 0.22), 0.072], [...P(0.68, 0.60, 0.28), 0.062], [...P(0.76, 0.52, 0.18), 0.052]], 0.035);
  // bent legs curled underneath the horse's barrel
  chain([[...P(0.00, 0.24, 0.12), 0.11], [...P(-0.22, 0.36, 0.20), 0.09], [...P(-0.20, 0.11, 0.06), 0.07]], 0.045);
  chain([[...P(-0.02, 0.22, -0.08), 0.10], [...P(-0.26, 0.22, -0.14), 0.085], [...P(-0.36, 0.09, -0.04), 0.065]], 0.045);
}

/* ------------------------------------------------------------ 3. King Christian V (Roman armour, crested helmet) */
// Laid over the horse's own surface, so cloth and straps follow its back instead of cutting into it.
{
  const horse = groups[0], body = p => dist(horse, p), P = (f,y,r) => [f, Y0+y, r];
  group();
  // saddlecloth: a thick hem round a thinner field, its lower edge sagging between rounded corners
  const edge = p => { const u=(p[0]+0.25)/0.45, hem=Y0+1.00+0.10*u*u*u*u+0.03*u; return Math.max(Math.abs(p[0]+0.25)-0.45, hem-p[1]); };
  part(p=>{ const e=edge(p), b=body(p); return Math.max(b-0.030-0.018*clamp(1-Math.abs(e+0.035)/0.03,0,1)-0.012*clamp(1-Math.abs(e+0.13)/0.02,0,1), e); }, P(-0.74,0.92,-0.56), P(0.24,1.80,0.56), 0.02);
  // breast strap, round the chest from the saddle
  part(p=>Math.max(body(p)-0.034, Math.abs((p[1]-Y0-1.62)+(p[0]-0.18)*0.52)-0.036, 0.16-p[0]), P(0.12,0.9,-0.6), P(1.2,1.8,0.6), 0.015);
  // reins: along both sides of the neck to his hand, and through the air to the bit
  part(p=>Math.max(body(p)-0.030, Math.abs(p[1]-Y0-2.01+(p[0]-0.45)*0.10)-0.026, 0.45-p[0], p[0]-1.00), P(0.40,1.8,-0.5), P(1.05,2.2,0.5), 0.015);
  for (const [bit,e] of [[bitL,-1],[bitR,1]]) cone(bit, P(0.98, 1.957, -0.035+0.20*e), 0.020, 0.022, 0.015);
}
{
  const P = (f,y,r) => [f, Y0+y, r];
  // skirt of the tunic: pleats spread over the saddle behind him and over his thighs
  group((p,d)=>d<0.05 && p[1]<Y0+1.94 ? 0.010*Math.sin(Math.atan2(p[2], p[0]+0.02)*26) : 0);
  cone(P(-0.05, 2.00, 0), P(-0.12, 1.74, 0), 0.19, 0.27, 0.08);
  ell(P(-0.26, 1.69, 0), [0.30, 0.13, 0.33], 0.08);
  for (const e of [1,-1]) cone(P(0.00, 1.80, 0.19*e), P(0.24, 1.69, 0.335*e), 0.165, 0.135, 0.07);

  // cuirass: narrow waist under a broad chest, a belt, and short sleeves
  group();
  cone(P(-0.05, 1.94, 0), P(-0.03, 2.40, 0), 0.18, 0.215, 0.08);
  ell(P(0.035, 2.36, 0), [0.175, 0.20, 0.245], 0.07);
  cone(P(-0.05, 2.50, -0.25), P(-0.05, 2.50, 0.25), 0.105, 0.105, 0.06);
  for (let i=0;i<16;i++){ const a=i/16*Math.PI*2, b=(i+1)/16*Math.PI*2, q=t=>P(-0.05+Math.cos(t)*0.185, 1.99, Math.sin(t)*0.195); cone(q(a), q(b), 0.026, 0.026, 0.012); }
  cone(P(-0.01, 2.50, 0), P(0.015, 2.76, 0), 0.088, 0.078, 0.04);   // neck

  // bare legs, the knees forward, sandalled feet pointing ahead and a little out
  for (const e of [1,-1]){
    chain([[...P(0.10, 1.74, 0.28*e), 0.135], [...P(0.36, 1.62, 0.405*e), 0.098], [...P(0.39, 1.42, 0.45*e), 0.092], [...P(0.44, 1.26, 0.465*e), 0.088], [...P(0.50, 1.00, 0.48*e), 0.052]], 0.045);
    ell(P(0.385, 1.645, 0.415*e), [0.10, 0.09, 0.09], 0.04);        // knee
    chain([[...P(0.465, 0.945, 0.48*e), 0.056], [...P(0.58, 0.91, 0.50*e), 0.052], [...P(0.71, 0.875, 0.525*e), 0.036]], 0.03);
  }
  // right arm bent at his side, its hand closed round a marshal's baton that points down and out
  chain([[...P(-0.05, 2.49, 0.29), 0.112], [...P(-0.06, 2.25, 0.42), 0.085], [...P(0.15, 2.15, 0.48), 0.075], [...P(0.33, 2.12, 0.48), 0.052]], 0.04);
  cone(P(-0.05, 2.46, 0.31), P(-0.06, 2.31, 0.39), 0.128, 0.122, 0.02);
  ell(P(0.37, 2.12, 0.47), [0.072, 0.066, 0.066], 0.03);
  cone(P(0.45, 2.39, 0.20), P(0.26, 1.80, 0.83), 0.040, 0.044, 0.012);
  // left arm, its hand holding the reins over the horse's withers
  chain([[...P(-0.05, 2.49, -0.29), 0.112], [...P(-0.04, 2.23, -0.42), 0.085], [...P(0.18, 2.10, -0.36), 0.075], [...P(0.38, 2.03, -0.17), 0.052]], 0.04);
  cone(P(-0.05, 2.46, -0.31), P(-0.045, 2.30, -0.39), 0.128, 0.122, 0.02);
  ell(P(0.42, 2.02, -0.13), [0.070, 0.064, 0.064], 0.03);
  // sword hanging from the belt at his left
  cone(P(-0.04, 2.02, -0.30), P(-0.14, 1.82, -0.43), 0.026, 0.030, 0.015); cone(P(-0.14, 1.82, -0.43), P(-0.52, 1.08, -0.56), 0.030, 0.022, 0.012);

  // short mantle: gathered across the chest, over both shoulders, hanging to the elbow behind and on his left
  group((p,d)=>d<0.05 ? 0.005*Math.sin(p[2]*34+p[1]*9-p[0]*16) : 0);
  curve([[...P(-0.02, 2.585, 0.27), 0.055], [...P(0.13, 2.53, 0.15), 0.052], [...P(0.18, 2.47, -0.03), 0.058], [...P(0.12, 2.50, -0.21), 0.068], [...P(-0.02, 2.585, -0.33), 0.065]], 0.05, 4);
  curve([[...P(-0.06, 2.58, 0.28), 0.055], [...P(-0.17, 2.59, 0.10), 0.062], [...P(-0.17, 2.59, -0.12), 0.062], [...P(-0.06, 2.58, -0.33), 0.06]], 0.05, 3);
  // its folds, fanning out as they fall from the shoulders: [top f, r] -> [hem f, y, r]
  for (const [f0,r0,f1,y1,r1] of [[-0.15,0.27,-0.24,2.20,0.40],[-0.18,0.17,-0.32,2.13,0.25],[-0.19,0.05,-0.36,2.09,0.09],[-0.19,-0.08,-0.37,2.07,-0.08],[-0.18,-0.19,-0.35,2.06,-0.25],[-0.15,-0.29,-0.29,2.07,-0.42],[-0.09,-0.36,-0.17,2.10,-0.54],[0.00,-0.37,-0.03,2.15,-0.57],[0.06,-0.33,0.09,2.22,-0.53]])
    cone(P(f0, 2.53, r0), P(f1, y1, r1), 0.066, 0.076, 0.085);

  // head, turned a little to his left
  const yw=-10*D, hc=Math.cos(yw), hs=Math.sin(yw), HB=[[hc,0,hs],[0,1,0],[-hs,0,hc]], H=(a,y,b)=>P(0.03+a*hc-b*hs, y, a*hs+b*hc);
  group();
  ell(H(0.02, 2.885, 0), [0.125, 0.15, 0.104], 0.03, HB);                       // skull
  ell(H(0.065, 2.815, 0), [0.088, 0.10, 0.082], 0.035, HB);                     // cheeks and jaw
  ell(H(0.125, 2.742, 0), [0.036, 0.032, 0.040], 0.025, HB);                    // chin
  for (const e of [1,-1]) carve(()=>ell(H(0.146, 2.876, 0.043*e), [0.026, 0.017, 0.026], 0.018, HB));   // eye sockets
  for (const e of [1,-1]){ ell(H(0.119, 2.873, 0.043*e), [0.020, 0.013, 0.019], 0.006, HB); cone(H(0.141, 2.906, 0.016*e), H(0.126, 2.906, 0.066*e), 0.012, 0.011, 0.014); }   // eyeballs and brows
  cone(H(0.142, 2.890, 0), H(0.174, 2.828, 0), 0.013, 0.021, 0.014);            // nose
  for (const e of [1,-1]) ell(H(0.154, 2.822, 0.015*e), [0.015, 0.012, 0.013], 0.010, HB);
  ell(H(0.146, 2.789, 0), [0.016, 0.0095, 0.033], 0.006, HB); ell(H(0.142, 2.768, 0), [0.016, 0.010, 0.027], 0.006, HB);   // lips
  // curls to the shoulders, parted round the face
  group((p,d)=>d<0.06 ? (noise(p[0]*21,p[1]*15,p[2]*21)-0.5)*0.050 : 0);
  ell(H(-0.075, 2.84, 0), [0.11, 0.16, 0.135], 0.04, HB);
  for (const e of [1,-1]) curve([[...H(0.030, 2.94, 0.112*e), 0.040], [...H(0.028, 2.84, 0.138*e), 0.056], [...H(-0.005, 2.73, 0.150*e), 0.064], [...H(-0.065, 2.655, 0.150*e), 0.054]], 0.03, 3);
  ell(H(-0.12, 2.70, 0), [0.085, 0.085, 0.15], 0.04, HB);

  // helmet: a round skull, a peak over the brow, a neck guard, laurel round the foot and a lion lying on the comb
  group();
  ell(H(0.000, 2.975, 0), [0.168, 0.148, 0.148], 0.02, HB);
  ell(H(0.130, 2.944, 0), [0.135, 0.017, 0.118], 0.018, HB);
  ell(H(-0.145, 2.915, 0), [0.075, 0.020, 0.115], 0.02, HB);
  for (let i=0;i<14;i++){ const t=(i+0.5)/14*Math.PI*2, c=Math.cos(t), q=Math.sin(t), v=i&1 ? 0.014 : -0.006; cone(H(0.0+c*0.160, 2.968+v, q*0.142), H(0.0+Math.cos(t+0.30)*0.170, 3.004+v, Math.sin(t+0.30)*0.152), 0.018, 0.009, 0.008); }
  curve([[...H(-0.165, 2.93, 0), 0.024], [...H(-0.195, 3.04, 0), 0.026], [...H(-0.150, 3.125, 0), 0.030], [...H(-0.075, 3.130, 0), 0.030]], 0.02, 3);
  cone(H(-0.080, 3.135, 0), H(0.020, 3.145, 0), 0.032, 0.030, 0.02); ell(H(0.045, 3.172, 0), [0.034, 0.032, 0.030], 0.015, HB);
  cone(H(0.030, 3.135, 0.016), H(0.075, 3.110, 0.016), 0.014, 0.013, 0.01); cone(H(0.030, 3.135, -0.016), H(0.075, 3.110, -0.016), 0.014, 0.013, 0.01);
}

/* ------------------------------------------------------------ 4. the four allegorical figures around the plinth */
// Seated classical figures on the four diagonal corner ledges (y = 0..1.65 m).
// pos: [f, r] centre of the seated hip base; yaw: direction the figure faces (0 = +f, +PI/2 = +r).
function seatedFigure({ pos, yaw, kind }){
  const cy = Math.cos(yaw), sy = Math.sin(yaw);
  // local (a=forward, y=up from ledge, b=right) -> statue [f, y, r]
  const W = (a, y, b) => [pos[0] + a*cy - b*sy, y, pos[1] + a*sy + b*cy];
  const B = [[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]];
  const isMale = kind === 'hercules' || kind === 'alexander';
  const sc = isMale ? 1.03 : 0.96;

  group((p,d)=>d<0.07 && p[1]<1.15 ? 0.008*Math.sin((p[0]-p[2])*22 + p[1]*10) : 0);

  // low draped plinth block under hips (sits flat on the stone corner pedestal at y=0)
  cone(W(-0.08, 0.04, 0), W(-0.08, 0.44, 0), 0.25*sc, 0.22*sc, 0.06);

  // torso & hips
  ell(W(0.0, 0.56, 0), [0.21*sc, 0.16*sc, 0.23*sc], 0.07, B);
  cone(W(-0.04, 0.62, 0), W(0.03, 1.16*sc, 0), 0.19*sc, (isMale ? 0.22 : 0.18)*sc, 0.08);
  cone(W(0.02, 1.18*sc, -0.23*sc), W(0.02, 1.18*sc, 0.23*sc), 0.095*sc, 0.095*sc, 0.06);

  // head & neck (slightly turned for Baroque contrapposto)
  const turn = (kind === 'minerva' || kind === 'alexander') ? 0.04 : -0.04;
  cone(W(0.03, 1.22*sc, 0), W(0.07, 1.37*sc, turn*0.5), 0.068, 0.062, 0.03);
  ell(W(0.11, 1.49*sc, turn), [0.12, 0.145, 0.11], 0.03, B);

  // legs: seated bent knees, shins descending to feet on the ledge
  if (isMale){
    // muscular seated legs (Hercules / Alexander) with tunic/drapery over lap
    ell(W(0.14, 0.56, 0.0), [0.24, 0.14, 0.23], 0.06, B);
    chain([[...W(0.04, 0.54,  0.14), 0.115], [...W(0.40, 0.54,  0.22), 0.095], [...W(0.42, 0.14,  0.20), 0.072], [...W(0.54, 0.06,  0.22), 0.062]], 0.045);
    chain([[...W(0.02, 0.54, -0.14), 0.115], [...W(0.32, 0.48, -0.20), 0.095], [...W(0.24, 0.12, -0.18), 0.072], [...W(0.38, 0.06, -0.20), 0.062]], 0.045);
  } else {
    // classical draped skirt & folded mantle covering knees down to feet (Minerva / Artemisia)
    curve([[...W(0.00, 0.58, 0.0), 0.23], [...W(0.28, 0.50, 0.02), 0.23], [...W(0.32, 0.20, 0.0), 0.24], [...W(0.34, 0.06, 0.0), 0.24]], 0.07, 3);
    ell(W(0.34, 0.48,  0.15), [0.16, 0.13, 0.13], 0.06, B);
    ell(W(0.28, 0.46, -0.14), [0.15, 0.13, 0.13], 0.06, B);
    ell(W(0.48, 0.06,  0.12), [0.10, 0.055, 0.07], 0.03, B);
    ell(W(0.40, 0.06, -0.14), [0.10, 0.055, 0.07], 0.03, B);
  }

  // individual pose, headgear & Baroque attribute
  if (kind === 'minerva'){
    // Corinthian plumed helmet
    ell(W(0.07, 1.54*sc, turn), [0.14, 0.14, 0.13], 0.04, B);
    curve([[...W(0.14, 1.66*sc, turn), 0.05], [...W(0.02, 1.78*sc, turn), 0.07], [...W(-0.14, 1.62*sc, turn), 0.06]], 0.03, 3);
    // right arm raised holding spear/staff, left arm resting on oval shield
    chain([[...W(0.02, 1.15*sc, 0.22), 0.085], [...W(0.18, 0.94*sc, 0.30), 0.07], [...W(0.32, 1.16*sc, 0.28), 0.055]], 0.04);
    chain([[...W(0.02, 1.15*sc, -0.22), 0.085], [...W(0.10, 0.88*sc, -0.34), 0.07], [...W(0.26, 0.72*sc, -0.30), 0.055]], 0.04);
    // oval shield resting beside left knee
    ell(W(0.24, 0.44, -0.36), [0.22, 0.34, 0.06], 0.03, B);
    // shoulder cloak
    curve([[...W(-0.04, 1.16*sc, 0.20), 0.09], [...W(-0.16, 0.82*sc, 0.14), 0.11], [...W(-0.14, 0.36, 0.18), 0.10]], 0.06, 3);
  } else if (kind === 'hercules'){
    // bearded head & Nemean lion-skin hood/drape over shoulder
    ell(W(0.14, 1.38*sc, turn), [0.09, 0.09, 0.09], 0.04, B);  // beard
    curve([[...W(-0.02, 1.24*sc, -0.22), 0.12], [...W(-0.14, 0.94*sc, -0.26), 0.13], [...W(-0.10, 0.56, -0.22), 0.11]], 0.07, 3);
    // right arm gripping heavy gnarled club resting vertically on ledge
    chain([[...W(0.02, 1.16*sc, 0.24), 0.10], [...W(0.20, 0.92*sc, 0.34), 0.085], [...W(0.36, 0.86*sc, 0.30), 0.07]], 0.04);
    cone(W(0.36, 0.96, 0.32), W(0.46, 0.08, 0.34), 0.048, 0.115, 0.03); // Hercules' club
    // left arm braced on knee
    chain([[...W(0.02, 1.16*sc, -0.24), 0.10], [...W(0.16, 0.88*sc, -0.32), 0.085], [...W(0.28, 0.62*sc, -0.20), 0.07]], 0.04);
  } else if (kind === 'alexander'){
    // crested Roman warrior helmet & mantle
    ell(W(0.07, 1.54*sc, turn), [0.145, 0.145, 0.135], 0.04, B);
    curve([[...W(0.12, 1.66*sc, turn), 0.055], [...W(-0.02, 1.77*sc, turn), 0.075], [...W(-0.16, 1.58*sc, turn), 0.06]], 0.03, 3);
    // right arm resting on baton/sword across lap, left arm raised on hip
    chain([[...W(0.02, 1.16*sc, 0.24), 0.095], [...W(0.18, 0.88*sc, 0.32), 0.08], [...W(0.24, 0.68*sc, 0.12), 0.065]], 0.04);
    chain([[...W(0.02, 1.16*sc, -0.24), 0.095], [...W(0.12, 0.94*sc, -0.36), 0.08], [...W(0.28, 1.12*sc, -0.30), 0.06]], 0.04);
    cone(W(0.12, 0.66, -0.10), W(0.46, 0.72, 0.38), 0.032, 0.028, 0.015); // sword/baton
    curve([[...W(-0.06, 1.18*sc, -0.20), 0.10], [...W(-0.16, 0.84*sc, -0.14), 0.12], [...W(-0.16, 0.36, -0.18), 0.10]], 0.06, 3);
  } else {
    // Artemisia (Honour): veiled/crowned classical head, holding ceremonial urn/chalice
    ell(W(0.04, 1.50*sc, turn), [0.15, 0.16, 0.15], 0.05, B);   // veil/draped hair
    curve([[...W(-0.02, 1.52*sc, 0.08), 0.08], [...W(-0.14, 1.12*sc, 0.16), 0.11], [...W(-0.16, 0.56, 0.18), 0.11]], 0.06, 3);
    chain([[...W(0.02, 1.14*sc, 0.22), 0.08], [...W(0.18, 0.88*sc, 0.28), 0.068], [...W(0.28, 0.84*sc, 0.10), 0.055]], 0.04);
    chain([[...W(0.02, 1.14*sc, -0.22), 0.08], [...W(0.16, 0.86*sc, -0.26), 0.068], [...W(0.26, 0.82*sc, -0.08), 0.055]], 0.04);
    // ceremonial urn / chalice held at chest/lap
    ell(W(0.30, 0.86*sc, 0.0), [0.095, 0.14, 0.095], 0.03, B);
  }
}

// Minerva & Hercules face Charlottenborg (+f); Alexander & Artemisia sit on the rear (-f) corners
seatedFigure({ pos:[ 1.32, -1.04], yaw: -38*D, kind:'minerva' });
seatedFigure({ pos:[ 1.32,  1.04], yaw:  38*D, kind:'hercules' });
seatedFigure({ pos:[-1.32, -1.04], yaw:-142*D, kind:'alexander' });
seatedFigure({ pos:[-1.32,  1.04], yaw: 142*D, kind:'artemisia' });

/* ------------------------------------------------------------ the field */
for (const g of groups){ const m=0.25; g.lo=[0,1,2].map(i=>Math.min(...g.parts.map(p=>p.lo[i]))-m); g.hi=[0,1,2].map(i=>Math.max(...g.parts.map(p=>p.hi[i]))+m); }
const boxD = (p,lo,hi) => Math.hypot(Math.max(lo[0]-p[0],0,p[0]-hi[0]), Math.max(lo[1]-p[1],0,p[1]-hi[1]), Math.max(lo[2]-p[2],0,p[2]-hi[2]));
function dist(g, p){
  let d=1e3;
  for (const q of g.parts){
    if (boxD(p,q.lo,q.hi) > Math.min(d,0.4)+q.k) continue;
    const e=q.f(p);
    if (q.cut){ const h=Math.max(q.k-Math.abs(d+e),0)/q.k; d=Math.max(d,-e)+h*h*q.k*0.25; }
    else { const h=Math.max(q.k-Math.abs(d-e),0)/q.k; d=Math.min(d,e)-h*h*q.k*0.25; }
  }
  return d;
}
// groups meet in a small fillet: a hard crease between two surfaces comes out of the grid as a row of spikes
const FILLET=0.022;
function field(p){
  let best=0.4;
  for (const g of groups){
    if (p[0]<g.lo[0]||p[1]<g.lo[1]||p[2]<g.lo[2]||p[0]>g.hi[0]||p[1]>g.hi[1]||p[2]>g.hi[2]) continue;
    let d=dist(g,p);
    if (g.disp && d<0.12) d+=g.disp(p,d);
    const h=Math.max(FILLET-Math.abs(best-d),0)/FILLET; best=Math.min(best,d)-h*h*FILLET*0.25;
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
const inHead=p=>p[1]>Y0+2.66 && Math.abs(p[0])<0.36 && Math.abs(p[2])<0.26;
{
  const Q=V.map(()=>new Float64Array(10)), tri=T.map(t=>t.slice()), live=tri.map(()=>true), of=V.map(()=>new Set()), ver=new Int32Array(V.length), dead=new Uint8Array(V.length);
  const fn=t=>cross(sub(V[t[1]],V[t[0]]),sub(V[t[2]],V[t[0]]));
  tri.forEach((t,i)=>{ const m=fn(t), A=len(m), n=mul(m,1/(A||1)), d=-dot(n,V[t[0]]), [a,b,c]=n, q=[a*a,a*b,a*c,a*d,b*b,b*c,b*d,c*c,c*d,d*d]; for (const v of t){ of[v].add(i); for (let j=0;j<10;j++) Q[v][j]+=q[j]*A; } });
  V.forEach((p,v)=>{ if (inHead(p)) for (let j=0;j<10;j++) Q[v][j]*=12; });   // spend more triangles on the king's head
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
  const map=new Int32Array(V.length).fill(-1), W=[]; T=tri.filter((_,i)=>live[i]).map(t=>t.map(v=>{ if (map[v]<0){ map[v]=W.length; W.push(V[v]); } return map[v]; }));
  V.length=0; for (const v of W) V.push(v);
}

/* ------------------------------------------------------------ normals, occlusion, patina */
const nv=V.length, nt=T.length, pad=n=>(n+3)&~3, wide=nv>65535;
const pos=new Int16Array(nv*3), nor=new Int8Array(nv*3), ao=new Uint8Array(nv), pat=new Uint8Array(nv);
V.forEach((p,i)=>{
  const e=0.015, n=norm([0,1,2].map(a=>{ const q=p.slice(), w=p.slice(); q[a]+=e; w[a]-=e; return field(q)-field(w); }));
  let o=0; for (const [d,w] of [[0.04,0.3],[0.10,0.3],[0.20,0.25],[0.34,0.15]]) o+=w*clamp(field(add(p,mul(n,d)))/d,0,1);
  const sky=0.75+0.25*n[1], a=clamp((0.24+0.76*o)*sky,0,1);
  // aged bronze verdigris where rain runs over the horse's back, shoulders and figures
  const streak=noise(p[0]*11,p[1]*1.8,p[2]*11), blot=noise(p[0]*3.4+5,p[1]*3.4,p[2]*3.4);
  const m=clamp(0.18+0.42*Math.max(n[1],0)+0.7*(streak-0.35)+0.5*(blot-0.4)-0.25*(1-o),0,1);
  for (let a3=0;a3<3;a3++){ pos[i*3+a3]=Math.round(p[a3]*1000); nor[i*3+a3]=Math.round(n[a3]*127); }
  ao[i]=Math.round(a*255); pat[i]=Math.round(m*255);
});
let flips=0; for (const t of T){ const [a,b,c]=t.map(i=>V[i]), n=cross(sub(b,a),sub(c,a)), i=t[0]*3; if (n[0]*nor[i]+n[1]*nor[i+1]+n[2]*nor[i+2]<0) flips++; }
if (flips>nt/2) for (const t of T) t.reverse();
const idx=wide ? new Uint32Array(T.flat()) : new Uint16Array(T.flat());
const buf=Buffer.alloc(8+pad(nv*6)+pad(nv*3)+pad(nv)+pad(nv)+idx.byteLength); let o=0;
buf.writeUInt32LE(nv,0); buf.writeUInt32LE(nt,4); o=8;
for (const a of [pos,nor,ao,pat]){ Buffer.from(a.buffer).copy(buf,o); o+=pad(a.byteLength); }
Buffer.from(idx.buffer).copy(buf,o);
const gz=zlib.gzipSync(buf,{ level:9 }); fs.writeFileSync(OUT, gz);
const top=Math.max(...V.map(v=>v[1]));
console.log(`christian5: ${nv} vertices, ${nt} triangles, top ${top.toFixed(2)} m, ${(gz.length/1024).toFixed(0)} KB (${flips} faces against their normals)`);
