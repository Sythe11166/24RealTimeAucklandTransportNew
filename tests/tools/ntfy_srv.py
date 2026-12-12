import os as _os
ROOT=_os.path.abspath(_os.path.join(_os.path.dirname(__file__),'..','..'))+'/'
OUT=_os.environ.get('OUT','/tmp/glance-shots');_os.makedirs(OUT,exist_ok=True)
HERE=_os.path.dirname(_os.path.abspath(__file__))
import http.server,socketserver,json,time,threading,sys,urllib.parse
MSGS=[];LOCK=threading.Condition();NOSSE='--nosse' in sys.argv
class H(http.server.BaseHTTPRequestHandler):
  def cors(self):
    self.send_header('Access-Control-Allow-Origin','*');self.send_header('Access-Control-Allow-Headers','*');self.send_header('Access-Control-Allow-Methods','GET,POST,OPTIONS')
  def log_message(self,*a):pass
  def do_OPTIONS(self):self.send_response(204);self.cors();self.end_headers()
  def do_POST(self):
    t=self.path.strip('/').split('?')[0];n=int(self.headers.get('content-length',0));body=self.rfile.read(n).decode()
    with LOCK:
      m={'id':str(len(MSGS)),'time':int(time.time()),'event':'message','topic':t,'message':body};MSGS.append(m);LOCK.notify_all()
    self.send_response(200);self.cors();self.send_header('content-type','application/json');self.end_headers();self.wfile.write(json.dumps(m).encode())
  def do_GET(self):
    p=urllib.parse.urlparse(self.path);parts=p.path.strip('/').split('/');t=parts[0];kind=parts[1] if len(parts)>1 else ''
    if kind=='sse':
      if NOSSE:self.send_response(500);self.cors();self.end_headers();return
      self.send_response(200);self.cors();self.send_header('content-type','text/event-stream');self.end_headers()
      q=urllib.parse.parse_qs(p.query);sn=q.get('since',[''])[0]   # like ntfy: replay messages since a unix time
      i=next((j for j,m in enumerate(MSGS) if sn.isdigit() and m['time']>=int(sn)),len(MSGS))
      self.wfile.write(b'event: open\ndata: {}\n\n');self.wfile.flush()
      try:
        while True:
          with LOCK:
            LOCK.wait(timeout=15)
            new=MSGS[i:];i=len(MSGS)
          for m in new:
            if m['topic']==t:self.wfile.write(('data: '+json.dumps(m)+'\n\n').encode())
          self.wfile.write(b': k\n\n');self.wfile.flush()
      except Exception:return
    if kind=='json':
      q=urllib.parse.parse_qs(p.query);s=q.get('since',['0'])[0];since=int(s) if s.isdigit() else int(time.time())-120
      out=[m for m in MSGS if m['topic']==t and m['time']>=since]
      self.send_response(200);self.cors();self.send_header('content-type','application/x-ndjson');self.end_headers();self.wfile.write(('\n'.join(json.dumps(m) for m in out)+'\n').encode())
class S(socketserver.ThreadingMixIn,http.server.HTTPServer):daemon_threads=True
S(('127.0.0.1',int(sys.argv[1])),H).serve_forever()
