#!/usr/bin/env python3
"""Preview dist with S3-style gzip Content-Encoding. No transformation of media."""
import argparse,os,mimetypes
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
ROOT=Path(__file__).resolve().parent.parent/'dist'
class Handler(SimpleHTTPRequestHandler):
 def __init__(self,*args,**kwargs):super().__init__(*args,directory=str(ROOT),**kwargs)
 def do_GET(self):
  target=self.path.split('?',1)[0]
  if target.endswith('/'):target+='index.html'
  file=Path(self.translate_path(target));compressed=file.with_name(file.name+'.gz')
  if compressed.is_file() and 'gzip' in self.headers.get('Accept-Encoding',''):
   self.send_response(200);self.send_header('Content-Type',mimetypes.guess_type(file.name)[0] or 'application/octet-stream');self.send_header('Content-Encoding','gzip');self.send_header('Vary','Accept-Encoding');self.send_header('Content-Length',str(compressed.stat().st_size));self.end_headers();self.wfile.write(compressed.read_bytes());return
  super().do_GET()
 def log_message(self,*args):pass
if __name__=='__main__':
 parser=argparse.ArgumentParser();parser.add_argument('--port',type=int,default=8081);args=parser.parse_args()
 print('S3 build preview: http://127.0.0.1:'+str(args.port),flush=True);ThreadingHTTPServer(('127.0.0.1',args.port),Handler).serve_forever()
