"""Local viewer and fixed public-source relay. Standard library only."""
import json, time, threading, webbrowser
from pathlib import Path
from urllib.request import Request, build_opener, HTTPRedirectHandler
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
from mimetypes import guess_type

ROOT=Path(__file__).resolve().parent
SOURCES=json.loads((ROOT/'sources.json').read_text())
FILES={'index.html','atlas.css','earth.js','feeds.js','atlas.js','config.js'}
SOURCES['worldcams']='https://osirisai.live/api/cctv?region=all'
FILES.update({'hls.light.min.js','cameras.js','directory.js'})
cache={}
locks={key:threading.Lock() for key in SOURCES}
class Direct(HTTPRedirectHandler):
    def redirect_request(self,*args):
        return None

def get(key):
    with locks[key]:
        stamp,data=cache.get(key,(0,None))
        if data and time.monotonic()-stamp<55:
            return data
        req=Request(SOURCES[key],headers={'User-Agent':'PyramidBakti-Atlas/2.0'})
        with build_opener(Direct()).open(req,timeout=42) as response:
            limit=60000000 if key=="worldcams" else 9000000
            data=response.read(limit+1)
        if len(data)>limit:
            raise ValueError('Oversize feed')
        cache[key]=time.monotonic(),data
        return data

class Viewer(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.headers.get('Host') not in ('127.0.0.1:8787','localhost:8787'):
            return self.send_error(403)
        path=urlsplit(self.path).path[1:] or 'index.html'
        if path in FILES:
            data=(ROOT/path).read_bytes()
            if path=='config.js':
                data=b'window.relay=true;\n'+data
            kind=guess_type(path)[0] or 'application/octet-stream'
        elif path.startswith('feed/') and path[5:] in SOURCES:
            try:
                data=get(path[5:])
            except Exception as exc:
                return self.send_error(getattr(exc,'code',502))
            kind='text/plain'
        else:
            return self.send_error(404)
        self.send_response(200)
        self.send_header('Content-Type',kind+'; charset=utf-8')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('Cache-Control','no-store')
        self.send_header('Content-Length',str(len(data)))
        self.end_headers()
        self.wfile.write(data)
if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',8787),Viewer)
    print('4SIGHT Atlas at http://127.0.0.1:8787',flush=True)
    server.serve_forever()
