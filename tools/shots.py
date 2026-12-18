"""Pictures and frame times of the game, taken in a headless Chrome. This is how changes are checked.

  python3 tools/shots.py                       # every view, as one contact sheet
  python3 tools/shots.py nyhavn harbour        # some views
  python3 tools/shots.py nyhavn --night        # at night; --lite for the version phones get
  python3 tools/shots.py --at 20,7,845 --to 150,2,948 --fov 60     # any camera: x (east), y (up), z (south) in metres
  python3 tools/shots.py --time                # ms per frame for TIMED, no pictures
  python3 tools/shots.py --time --rev HEAD     # the same for index.html as committed (data/ stays as it is on disk)
  python3 tools/shots.py --js '__dbg.city.trees.length/4'          # run something in the page and print it

Pictures go to tools/raw/shots/ (git-ignored): <view>.png and sheet.png, with -night, -lite and -<rev> added to the names.
Anything the page logs, shader errors included, is printed at the end.
Needs Google Chrome (or CHROME=/path/to/it), numpy, opencv-python and websocket-client.

From another script: `from shots import Game`, then `with Game(night=True) as g: g.look(*VIEWS['nyhavn']); g.shot('x.png')`.
g.js() reaches the game through window.__dbg and __step(seconds), which index.html sets up for #debug.
"""
import argparse, base64, functools, http.server, json, os, shutil, subprocess, sys, tempfile, threading, time, urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'tools', 'raw', 'shots')
CHROME = os.environ.get('CHROME', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome')
W, H = 1400, 900

# name: camera, what it looks at, field of view
VIEWS = {
    # water
    'nyhavn': ([600, 9, 80], [332, 3, -30], 60),
    'nyhavn_ships': ([394, 5.4, 2], [344, 4.8, -26], 52),
    'houseboats': ([470, 9, -2], [445, 3, 28], 50),
    'houseboats_north': ([533, 6, 82], [545, 2.5, 46], 50),
    'harbourbus': ([796, 7.6, 82], [768, 2.2, 54], 48),
    'nyhavn_low': ([455, 3.2, 18], [425, 0.8, -2], 50),
    'canal': ([560, 6, 745], [395, 2, 935], 60),
    'harbour': ([790, 12, 112], [800, 4, -400], 62),
    'high': ([700, 160, 200], [820, 0, -500], 60),
    'sun': ([905, 10, -250], [560, 4, -60], 62),
    'down': ([790, 28, -150], [800, 0, -180], 60),
    'north_edge': ([1150, 60, -1500], [1250, 0, -2300], 62),
    # the Gefion Fountain
    'gefion': ([810.5, 11, -1044.4], [819, 4, -1070], 46),
    'gefion_low': ([812.2, 5.2, -1054.3], [818.3, 7.2, -1068.6], 30),
    # for PLAN.md's steps: Kongens Nytorv, cars, trees, roofs, facades
    'nytorv': ([185, 24, 40], [125, 2, -35], 60),
    'nytorv_top': ([130, 190, 30], [130, 0, 0], 55),
    'nytorv_statue': ([146.5, 6.4, -41.5], [135.5, 5.2, -52.8], 34),
    'nytorv_low': ([154, 6.2, -26], [135.5, 4.8, -52.8], 52),
    'nytorv_kiosk': ([106, 7, -112], [94.4, 6.5, -123.3], 45),
    'nytorv_king': ([141, 9.2, -53.5], [135.6, 8.3, -52.8], 34),
    'nytorv_lift': ([72, 4.5, 12], [83, 4, 19], 50),
    'nytorv_stand': ([86, 5, -32], [94.3, 3, -25.9], 38),
    'nytorv_metro_w': ([75.5, 4.8, -11.5], [79.5, 1.8, 1.0], 48),
    'nytorv_metro_se': ([173.0, 5.2, 43.0], [168.0, 2.2, 28.5], 48),
    'nytorv_grille': ([159.0, 5.8, -4.0], [169.3, 2.0, -11.4], 45),
    'nytorv_m1m2': ([118.0, 7.5, 98.0], [95.0, 3.2, 98.0], 48),
    'nytorv_m1m2_stair': ([98.8, 5.2, 146.5], [94.1, 2.2, 133.0], 48),
    'magasin': ([136, 10, 96], [76, 20, 101], 52),
    'magasin_center': ([112, 11, 106], [76, 23, 101], 46),
    'magasin_ne': ([125, 8, 36], [72, 18, 92], 50),
    'magasin_roof': ([140, 85, 30], [35, 18, 105], 50),
    'angleterre': ([122, 12, -32], [56, 13, -55], 48),
    'angleterre_front': ([96, 11, -42], [60, 12, -55], 46),
    'angleterre_north': ([86, 18, -108], [28, 12, -62], 52),
    'angleterre_roof': ([90, 82, -10], [22, 14, -52], 50),
    'charlottenborg': ([142, 11, -50], [206, 12, -22], 46),
    'charlottenborg_front': ([172, 10, -37], [206, 11, -22], 46),
    'charlottenborg_nyhavn': ([216, 12, -74], [234, 11, -28], 50),
    'charlottenborg_back': ([286, 15, -38], [248, 10, -10], 50),
    'charlottenborg_court': ([218, 12, -26], [244, 9, -8], 54),
    'charlottenborg_roof': ([182, 74, -84], [228, 11, -16], 48),
    'cars': ([700, 45, 560], [640, 12, 640], 45),
    'cars_low': ([630, 3.8, 629], [655, 3, 598], 52),
    'cyclist': ([256.5, 8.15, 599.4], [252.2, 7.7, 602.2], 42),
    'traffic': ([-217, 16, 1153], [-300, 6, 1072], 50),
    'junction': ([-640, 24, -440], [-666, 2, -465], 55),
    'parked_lane': ([-800, 9, -795], [-812, 2, -765], 55),
    'citybus': ([-316, 10.2, 1039], [-315, 8.35, 1056], 44),
    'hatchback': ([628, 3.5, 629], [632.2, 2.7, 629.8], 50),
    'estate': ([642, 4, 611], [646.6, 2.7, 612.1], 48),
    'van': ([631.5, 4, 584.6], [636.7, 2.9, 583.4], 48),
    'taxi': ([670.5, 4, 746], [675.2, 2.8, 748], 48),
    'citybike': ([528, 3.4, 647], [529.7, 2.6, 646.4], 52),
    'cargo': ([537.1, 3.65, 639.7], [534.2, 2.55, 640.8], 48),
    'park': ([-560, 40, -700], [-700, 0, -800], 55),
    'trees': ([-420, 9, -480], [-430, 6, -560], 55),
    'trees_lime': ([12, 6, -420], [32, 7, -500], 55),            # street limes, close
    'trees_chestnut': ([-925, 14, -1295], [-1000, 6, -1380], 55),  # horse chestnuts
    'trees_cherry': ([-760, 12, 545], [-820, 4, 505], 55),        # cherries
    'roofs': ([-300, 55, 150], [-420, 15, 60], 45),
    'facade': ([350, 9, -45], [365, 8, -75], 50),                  # 1700s: six-pane windows and corner stones
    'facade_1860s': ([-1554, 8, 1211], [-1545, 10, 1201], 50),     # pediments, hoods, string courses at every floor
    'facade_shops': ([995, 6, 1470], [1000, 9, 1491], 50),         # shop signs, awnings, doors and a downpipe
    'facade_cornice': ([995, 14, 1465], [995, 18, 1491], 55),      # a cornice in two steps under the eave
    'facade_balcony': ([-1548, 4, 1178], [-1545, 12, 1201], 60),   # iron balconies from below
    'facade_blank': ([-110, 14, -950], [-153, 12, -994], 60),      # walls that were blank above BBR's storeys
    'facade_modern': ([1295, 6, 1305], [1278, 13, 1322], 45),      # glazed doors behind a modern block's balconies
    'hedge': ([929, 4, -1249], [933, 2.5, -1255], 60),             # clipped hedges by Langelinie
    'shrubs': ([-1154, 4, -39], [-1140, 1.6, -25], 60),            # shrub beds and understorey in Ørstedsparken
    'grass': ([-280, 2.6, -360], [-250, 1.8, -385], 60),           # Kongens Have's lawn, its blades close up
}
TIMED = ['nyhavn', 'harbour', 'high', 'down', 'nytorv', 'cars', 'cars_low', 'park', 'roofs', 'grass']


class Server:
    """The project folder on a free local port, plus pages held in memory (path -> bytes)."""
    def __init__(self, pages=None):
        pages = {'/favicon.ico': b'', **(pages or {})}   # there is none, and Chrome would log that
        class Handler(http.server.SimpleHTTPRequestHandler):
            def do_GET(self):
                page = pages.get(self.path.split('?')[0])
                if page is None: return super().do_GET()
                self.send_response(200); self.send_header('Content-Type', 'text/html; charset=utf-8')
                self.send_header('Content-Length', str(len(page))); self.end_headers(); self.wfile.write(page)
            def end_headers(self): self.send_header('Cache-Control', 'no-store'); super().end_headers()
            def log_message(self, *a): pass
        self.http = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Handler, directory=ROOT))
        self.url = f'http://127.0.0.1:{self.http.server_port}'
        threading.Thread(target=self.http.serve_forever, daemon=True).start()
    def close(self): self.http.shutdown(); self.http.server_close()


class Chrome:
    """A headless Chrome with its own throwaway profile, driven over the DevTools protocol."""
    def __init__(self):
        import websocket
        self.profile = tempfile.mkdtemp(prefix='copenaerie-chrome-'); self.n = 0; self.log = []
        self.proc = subprocess.Popen([CHROME, '--headless=new', '--remote-debugging-port=0', '--remote-allow-origins=*', f'--user-data-dir={self.profile}',
            '--no-first-run', '--mute-audio', '--enable-gpu', '--ignore-gpu-blocklist', *(['--use-angle=metal'] if sys.platform == 'darwin' else []),
            f'--window-size={W},{H}', 'about:blank'], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        try:
            target = None
            for _ in range(80):
                try:
                    with open(os.path.join(self.profile, 'DevToolsActivePort')) as f: port = f.readline().strip()
                    with urllib.request.urlopen(f'http://127.0.0.1:{port}/json') as r: target = next(t for t in json.load(r) if t['type'] == 'page')
                    break
                except (OSError, ValueError, StopIteration): time.sleep(0.25)
            if not target: raise RuntimeError('Chrome did not start')
            self.ws = websocket.create_connection(target['webSocketDebuggerUrl'], timeout=240)
            for m in ('Runtime.enable', 'Log.enable', 'Page.enable'): self.cmd(m)
            self.cmd('Emulation.setDeviceMetricsOverride', width=W, height=H, deviceScaleFactor=1, mobile=False)
        except BaseException: self.close(); raise
    def cmd(self, method, **params):
        self.n += 1; self.ws.send(json.dumps({'id': self.n, 'method': method, 'params': params}))
        while True:
            r = json.loads(self.ws.recv()); p = r.get('params', {})
            if r.get('id') == self.n:
                if 'error' in r: raise RuntimeError(f"{method}: {r['error']}")
                return r['result']
            if r.get('method') == 'Runtime.consoleAPICalled': self.log.append(' '.join(str(a.get('value', a.get('description'))) for a in p['args']))
            elif r.get('method') == 'Runtime.exceptionThrown': self.log.append('EXCEPTION ' + json.dumps(p['exceptionDetails'])[:800])
            elif r.get('method') == 'Log.entryAdded': self.log.append(p['entry']['text'][:400])
    def js(self, code):
        r = self.cmd('Runtime.evaluate', expression=code, awaitPromise=True, returnByValue=True)
        if 'exceptionDetails' in r:
            e = r['exceptionDetails']; raise RuntimeError(e.get('exception', {}).get('description', e['text']))
        return r['result'].get('value')
    def go(self, url): self.cmd('Page.navigate', url=url)
    def wait(self, code, seconds):
        end = time.time() + seconds
        while time.time() < end:
            try:
                if self.js(code) is True: return
            except RuntimeError: pass   # the page is still changing
            time.sleep(0.3)
        raise RuntimeError(f'gave up after {seconds} s waiting for {code}\n' + '\n'.join(self.log[-10:]))
    def shot(self, path):
        with open(path, 'wb') as f: f.write(base64.b64decode(self.cmd('Page.captureScreenshot', format='png')['data']))
    def close(self):
        try: self.ws.send(json.dumps({'id': 0, 'method': 'Browser.close'}))
        except Exception: self.proc.terminate()   # it never started, or has gone
        try: self.proc.wait(10)
        except subprocess.TimeoutExpired: self.proc.kill(); self.proc.wait()
        for _ in range(20):   # its helper processes may still be writing for a moment
            shutil.rmtree(self.profile, ignore_errors=True)
            if not os.path.exists(self.profile): break
            time.sleep(0.25)


class Game:
    """The game, loaded and held still: it draws only when told to."""
    def __init__(self, night=False, lite=False, rev=None):
        pages = {'/__blank.html': b'<!doctype html>'}
        if rev: pages['/__rev.html'] = subprocess.run(['git', 'show', f'{rev}:index.html'], cwd=ROOT, check=True, capture_output=True).stdout
        self.server = Server(pages); self.chrome = None
        try:
            c = self.chrome = Chrome(); self.js = c.js; self.shot = c.shot
            c.go(self.server.url + '/__blank.html'); c.wait('location.pathname==="/__blank.html"', 10)
            c.js(f"localStorage.setItem('copenaerie-night', '{'on' if night else 'off'}')")
            c.go(self.server.url + ('/__rev.html' if rev else '/index.html') + f'?lite={int(lite)}#debug')
            c.wait('!!(window.__dbg && document.getElementById("loader").hidden)', 180)
            c.js('window.__hold=true')
        except BaseException: self.close(); raise
    def look(self, eye, target, fov=50, settle=12):
        """Point the camera; settle gives the aerial photos near it time to stream in."""
        for _ in range(settle): self.js(f'__dbg.look({list(eye)},{list(target)},{fov});1'); time.sleep(0.12)
        if settle: time.sleep(0.4)
        self.js(f'__step(0.5);__dbg.look({list(eye)},{list(target)},{fov});1')
    def ms(self, eye, target, fov=50):
        """Milliseconds per frame, best of three. Several frames go between reads so the screen's 60 Hz doesn't cap it."""
        self.look(eye, target, fov)
        return min(self.js(f'''(()=>{{const gl=document.getElementById('gl').getContext('webgl2'), b=new Uint8Array(4), t0=performance.now();
          for (let i=0;i<60;i++){{ __dbg.look({list(eye)},{list(target)},{fov}); if (i%6===5) gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b); }}
          return (performance.now()-t0)/60; }})()''') for _ in range(4))
    @property
    def log(self):
        # what Chrome says about sound before the first click, and a harmless note from building the trees
        return [l for l in self.chrome.log if 'AudioContext' not in l and 'already non-indexed' not in l]
    def close(self):
        if self.chrome: self.chrome.close()
        self.server.close()
    def __enter__(self): return self
    def __exit__(self, *a): self.close()


def sheet(paths, out, cols=2, width=1000):
    import cv2, numpy as np
    ims = [cv2.resize(cv2.imread(p), (width, width*H//W), interpolation=cv2.INTER_AREA) for p in paths]
    while len(ims) % cols: ims.append(np.zeros_like(ims[0]))
    cv2.imwrite(out, np.vstack([np.hstack(ims[k:k+cols]) for k in range(0, len(ims), cols)]))


def main():
    xyz = lambda s: [float(v) for v in s.split(',')]
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('views', nargs='*', metavar='view', help=', '.join(VIEWS))
    a.add_argument('--at', type=xyz, metavar='X,Y,Z'); a.add_argument('--to', type=xyz, metavar='X,Y,Z'); a.add_argument('--fov', type=float, default=50)
    a.add_argument('--night', action='store_true'); a.add_argument('--lite', action='store_true')
    a.add_argument('--rev', help='a git commit to take index.html from'); a.add_argument('--time', action='store_true'); a.add_argument('--js')
    o = a.parse_args()
    bad = [v for v in o.views if v not in VIEWS]
    if bad: a.error(f"no view called {', '.join(bad)}; there are {', '.join(VIEWS)}")
    if bool(o.at) != bool(o.to): a.error('--at and --to go together')
    views = {v: VIEWS[v] for v in o.views}
    if o.at: views['custom'] = (o.at, o.to, o.fov)
    if not views and not o.js: views = {v: VIEWS[v] for v in (TIMED if o.time else VIEWS)}
    tag = ('-night' if o.night else '') + ('-lite' if o.lite else '') + (f"-{o.rev.replace('/', '_')}" if o.rev else '')
    with Game(o.night, o.lite, o.rev) as g:
        if o.js: print(g.js(o.js))
        if o.time:
            for name, v in views.items(): print(f'{name:12} {g.ms(*v):5.1f} ms', flush=True)
        elif views:
            os.makedirs(OUT, exist_ok=True); paths = []
            for name, v in views.items():
                # Keep the subject in frame regardless of how many other stills came first.
                if name in ('cyclist', 'traffic', 'citybus', 'junction', 'parked_lane'): g.js('__dbg.movers.previewTime=1.8')
                g.look(*v); paths.append(os.path.join(OUT, f'{name}{tag}.png')); g.shot(paths[-1])
                if name in ('cyclist', 'traffic', 'citybus', 'junction', 'parked_lane'): g.js('delete __dbg.movers.previewTime')
            out = os.path.join(OUT, f'sheet{tag}.png'); sheet(paths, out, *((4, 700) if len(paths) > 8 else ())); print(out)
        for l in g.log: print('page:', l)

if __name__ == '__main__': main()
