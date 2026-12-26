#!/bin/zsh
cd "${0:A:h}" || exit 1
if curl --silent --max-time 2 --fail http://127.0.0.1:8076/ | grep -q '中医诊所 · 空间漫游'; then
    open http://127.0.0.1:8076/
    exit 0
fi
python3 - <<'PY'
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
import webbrowser
try:
    httpd=ThreadingHTTPServer(('127.0.0.1',8076),partial(SimpleHTTPRequestHandler,directory='web'))
except OSError:
    httpd=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory='web'))
with httpd:
    url='http://127.0.0.1:%d/'%httpd.server_port
    print('浏览地址',url,'关闭此窗口可停止预览。')
    webbrowser.open(url)
    try: httpd.serve_forever()
    except KeyboardInterrupt: pass
PY
