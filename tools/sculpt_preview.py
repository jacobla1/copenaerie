"""Pictures of a sculpture on its own, without loading the city: six sides of a data/*.bin.gz in gefion.mjs's format.

  python3 tools/sculpt_preview.py                      # data/gefion.bin.gz
  python3 tools/sculpt_preview.py data/other.bin.gz

Writes tools/raw/shots/sculpt-<name>.png. Needs what tools/shots.py needs.
"""
import os, sys, tempfile
from shots import ROOT, OUT, H, W, Chrome, Server, sheet

PAGE = '''<!doctype html><body style="margin:0"><canvas id="c" width="%d" height="%d"></canvas>
<script src="https://cdn.jsdelivr.net/npm/three@0.149.0/build/three.min.js"></script><script>
(async () => {
  let b = await (await fetch('/%s')).arrayBuffer();
  if (new Uint8Array(b)[0] === 0x1f) b = await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  // the format is described at the top of tools/gefion.mjs
  const [nv, nt] = new Uint32Array(b, 0, 2), pad = n => (n+3)&~3; let o = 8;
  const P = new Int16Array(b, o, nv*3); o += pad(nv*6); const N = new Int8Array(b, o, nv*3); o += pad(nv*3);
  const A = new Uint8Array(b, o, nv); o += pad(nv); const M = new Uint8Array(b, o, nv); o += pad(nv);
  const I = nv > 65535 ? new Uint32Array(b, o, nt*3) : new Uint16Array(b, o, nt*3);
  const g = new THREE.BufferGeometry(), C = new Float32Array(nv*3);
  for (let i=0;i<nv;i++){ const a=A[i]/255, m=M[i]/255; C[i*3]=(0.17+0.16*m)*a; C[i*3+1]=(0.19+0.31*m)*a; C[i*3+2]=(0.17+0.28*m)*a; }
  g.setAttribute('position', new THREE.BufferAttribute(Float32Array.from(P, v => v/1000), 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 3, true));
  g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(new THREE.BufferAttribute(I, 1)); g.computeBoundingBox();
  const r = new THREE.WebGLRenderer({ canvas:document.getElementById('c'), antialias:true, preserveDrawingBuffer:true }); r.setClearColor(0x9fb4c8);
  const s = new THREE.Scene(); s.add(new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors:true, roughness:0.45, metalness:0.25 })));
  const mid = g.boundingBox.getCenter(new THREE.Vector3()), R = g.boundingBox.getSize(new THREE.Vector3()).length()/2;
  const L = new THREE.DirectionalLight(0xffffff, 2.2); L.position.set(3, 6, -4); s.add(L, new THREE.HemisphereLight(0xcfe0ff, 0x55504a, 1.4));
  const cam = new THREE.PerspectiveCamera(26, %d/%d, 0.1, 200);
  // from direction d, close enough for a sphere of k times its size to fill the picture
  window.view = (d, k) => { cam.position.set(...d).normalize().multiplyScalar(R*k/Math.sin(13*Math.PI/180)).add(mid); cam.lookAt(mid); r.render(s, cam); return true; };
  document.title = nv + ' vertices, ' + nt + ' triangles, ' + g.boundingBox.max.y.toFixed(2) + ' m high'; window.ready = true;
})();
</script>'''
# x is forward, y up, z to the right
SIDES = [([1, 0.05, 0.0001], 0.8), ([0.0001, 0.05, -1], 0.8), ([1, 0.12, 0.8], 0.8), ([-1, 0.25, 0.1], 0.8), ([0.0001, 1, 0.01], 0.9), ([0.8, 0.25, -1], 0.5)]

def main():
    if len(sys.argv) > 1 and sys.argv[1] in ('-h', '--help'): print(__doc__); return
    path = os.path.relpath(os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(ROOT, 'data', 'gefion.bin.gz'), ROOT)
    if path.startswith('..') or not os.path.exists(os.path.join(ROOT, path)): sys.exit(f'{path}: not a file in the project')
    server = Server({'/__sculpt.html': (PAGE % (W, H, path.replace(os.sep, '/'), W, H)).encode()}); c = None
    try:
        c = Chrome(); c.go(server.url + '/__sculpt.html'); c.wait('window.ready===true', 40); print(c.js('document.title'))
        os.makedirs(OUT, exist_ok=True); out = os.path.join(OUT, 'sculpt-' + os.path.basename(path).split('.')[0] + '.png')
        with tempfile.TemporaryDirectory() as tmp:
            paths = []
            for k, (d, zoom) in enumerate(SIDES): c.js(f'view({d},{zoom})'); paths.append(os.path.join(tmp, f'{k}.png')); c.shot(paths[-1])
            sheet(paths, out)
        print(out)
        for l in c.log: print('page:', l)
    finally:
        if c: c.close()
        server.close()

if __name__ == '__main__': main()
