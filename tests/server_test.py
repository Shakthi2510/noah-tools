"""Start the real local server on an ephemeral port and verify the HTTP controls."""
import subprocess, sys, urllib.request, urllib.error
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
p=subprocess.Popen([sys.executable,str(ROOT/'server.py'),'--port','0'],stdout=subprocess.PIPE,stderr=subprocess.PIPE,text=True)
try:
 line=p.stdout.readline().strip()
 port=int(line.split('localhost:')[1].split()[0])
 base=f'http://127.0.0.1:{port}'
 def req(path,host=None):
  r=urllib.request.Request(base+path,headers={'Host':host} if host else {})
  try:return urllib.request.urlopen(r,timeout=5)
  except urllib.error.HTTPError as e:return e
 for path in ['/', '/worker.js?v=2.1.1','/safe-xml.js?v=2.1.1','/styles.css?v=2.1.1','/tool-finder.js?v=2.1.1']:
  with req(path) as r:
   assert r.status==200,(path,r.status)
   assert "connect-src 'none'" in r.headers['Content-Security-Policy']
   assert "frame-ancestors 'none'" in r.headers['Content-Security-Policy']
   assert r.headers['X-Frame-Options']=='DENY'
   assert r.headers['X-Content-Type-Options']=='nosniff'
 for path in ['/.git/config','/experimental/advanced.js','/server.py','/../README.md','/%2e%2e/README.md','/tests/security.test.mjs','/package.json','/dist/','/favicon.ico']:
  with req(path) as r:assert r.status==404,(path,r.status)
 with req('/',host='evil.example') as r:assert r.status==403
 print('PASS: 5 served assets, 9 blocked non-allowlisted paths, 1 untrusted Host rejected.')
finally:
 p.terminate();p.wait(timeout=5)
