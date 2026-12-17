// node tools/traffic.mjs [path/to/osm_streets.json]
// Join directed OSM segments into through lanes, without rebuilding the city.
import fs from 'node:fs';
const data = new URL('../data/',import.meta.url);
const {origin,bounds,cars} = JSON.parse(fs.readFileSync(new URL('city.json',data)));
const streets = JSON.parse(fs.readFileSync(process.argv[2] || new URL('raw/osm_streets.json',import.meta.url)));

// Same EPSG:25832 projection as build.mjs.
function utm32(lon, lat){
  const a=6378137, f=1/298.257222101, k0=0.9996, rad=Math.PI/180, e2=f*(2-f), ep2=e2/(1-e2);
  const p=lat*rad, s=Math.sin(p), c=Math.cos(p), t=Math.tan(p);
  const N=a/Math.sqrt(1-e2*s*s), T=t*t, C=ep2*c*c, A=c*(lon-9)*rad;
  const e4=e2*e2, e6=e4*e2;
  const M=a*((1-e2/4-3*e4/64-5*e6/256)*p - (3*e2/8+3*e4/32+45*e6/1024)*Math.sin(2*p) + (15*e4/256+45*e6/1024)*Math.sin(4*p) - (35*e6/3072)*Math.sin(6*p));
  const x=k0*N*(A+(1-T+C)*A**3/6+(5-18*T+T*T+72*C-58*ep2)*A**5/120)+500000;
  const y=k0*(M+N*t*(A*A/2+(5-T+9*C+4*C*C)*A**4/24+(61-58*T+T*T+600*C-330*ep2)*A**6/720));
  return [x,y];
}
// A kerbside parking row can take part of the outer lane. Limit the
// rightward offset there, staying on this side of a two-way centreline.
const parking=new Map(), key=(x,z)=>Math.floor(x/10)*4096+Math.floor(z/10);
for(let i=0;i<cars.length;i+=3){
  const x=cars[i]/10,z=cars[i+1]/10,k=key(x,z);
  if(!parking.has(k)) parking.set(k,[]);
  parking.get(k).push([x,z]);
}
function fitLane(e,one){
  for(let d=0;d<e.l+5;d+=5){
    const x=e.a.x+e.dx*d,z=e.a.z+e.dz*d;
    for(let i=-1;i<=1;i++) for(let j=-1;j<=1;j++){
      const row=parking.get(key(x,z)+4096*i+j); if(!row) continue;
      for(const [a,b] of row){
        const along=(a-x)*e.dx+(b-z)*e.dz, right=(b-z)*e.dx-(a-x)*e.dz;
        if(Math.abs(along)<5 && right>0) e.offset=Math.max(one?0:1.15,Math.min(e.offset,right-2.4));
      }
    }
  }
}
const nodes=new Map(), edges=[];
function point({lon,lat}){
  const key=lon+','+lat;
  if(!nodes.has(key)){
    const [E,N]=utm32(lon,lat);
    nodes.set(key,{x:E-origin[0],z:origin[1]-N,incoming:[],out:[]});
  }
  return nodes.get(key);
}
for(const {tags:t,geometry} of streets.elements){
  const rank=['tertiary','secondary','primary'].indexOf(t?.highway);
  if(rank<0 || !geometry || t.tunnel || t.area==='yes' || t.junction==='roundabout') continue;
  if(['no','private','destination'].includes(t.motorcar ?? t.motor_vehicle ?? t.vehicle ?? t.access)) continue;
  const one=['yes','1','true','-1'].includes(t.oneway), lanes=Number(t.lanes)|| (one?1:2);
  // x east, z south: right of (dx,dz) is (-dz,dx). Divided carriageways
  // have separate centrelines. Keep clear of the parking lane on their right.
  const offset=one ? (lanes===2?1.35:0) : lanes>=4?2.15:1.55;
  const line=geometry.map(point);
  if(t.oneway==='-1') line.reverse();
  for(let d=0;d<(one?1:2);d++,line.reverse()){
    for(let i=1;i<line.length;i++){
      const a=line[i-1], b=line[i], l=Math.hypot(b.x-a.x,b.z-a.z);
      if(l<.05 || [a,b].some(p=>p.x<bounds[0] || p.x>bounds[2] || p.z<bounds[1] || p.z>bounds[3])) continue;
      const e={a,b,rank,offset,name:t.name,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l,l};
      fitLane(e,one);
      a.out.push(e); b.incoming.push(e); edges.push(e);
    }
  }
}
// Match each incoming segment to at most one continuation and vice versa.
// Prefer a straight crossing, then the same street name through a bend.
for(const p of nodes.values()){
  const pairs=[];
  for(const a of p.incoming) for(const b of p.out){
    const dot=a.dx*b.dx+a.dz*b.dz;
    if(dot>.68) pairs.push({a,b,score:dot+(a.name && a.name===b.name ? .08 : 0)});
  }
  for(const {a,b} of pairs.sort((u,v)=>v.score-u.score)){
    if(!a.next && !b.prev){ a.next=b; b.prev=a; }
  }
}
const routes=[];
for(const start of [...edges.filter(e=>!e.prev),...edges]){
  if(start.used) continue;
  const path=[];
  for(let e=start;e && !e.used;e=e.next){ path.push(e); e.used=true; }
  const length=path.reduce((s,e)=>s+e.l,0);
  if(length<135) continue;
  const rank=Math.round(path.reduce((s,e)=>s+e.rank*e.l,0)/length);
  // Average adjacent normals and lane offsets. Store decimetre deltas.
  const route=[rank];
  let x=0,z=0;
  for(let i=0;i<=path.length;i++){
    const a=path[i-1]||path[0], b=path[i]||a, p=i? a.b:b.a;
    const k=(a.offset+b.offset)/(2*(1+a.dx*b.dx+a.dz*b.dz));
    const X=Math.round(10*(p.x-(a.dz+b.dz)*k)), Z=Math.round(10*(p.z+(a.dx+b.dx)*k));
    if(i && i<path.length && Math.hypot(X-x,Z-z)<25) continue;
    if(X!==x || Z!==z || !i) route.push(X-x,Z-z);
    x=X; z=Z;
  }
  routes.push(route);
}
fs.writeFileSync(new URL('traffic.json',data),JSON.stringify(routes)+'\n');
console.log(routes.length,'lanes');
