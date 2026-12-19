"""Builds the app from src/app.html:  python3 src/build.py
   docs/index.html    the version with its own web address (GitHub Pages, the QR code)
   google/Index.html  the version that runs inside Google Apps Script"""
import hashlib, os, re
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
at = lambda *p: os.path.join(ROOT, *p)
src = open(at('src', 'app.html'), encoding='utf-8').read()
book = hashlib.sha256(open(at('docs', 'gutka.json'), 'rb').read()).hexdigest()[:8]
SITE = 'https://eklavya2008.github.io/hawan-hall/'  # the app's web address; change together with PICTURES in google/Code.gs
PICTURES = SITE + 'img/'
HEAD = '''<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#8a1028"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Hawan &amp; Hall">
<link rel="apple-touch-icon" href="icons/icon-180.png"><link rel="icon" href="icons/icon-192.png"><script src="config.js"></script>
<meta property="og:type" content="website"><meta property="og:title" content="Hawan &amp; Hall"><meta property="og:description" content="Book a hawan or the hall, and get tickets for events. Tap to open the app."><meta property="og:url" content="''' + SITE + '''"><meta property="og:image" content="''' + SITE + '''img/lit.jpg"><meta name="twitter:card" content="summary_large_image">
'''
TAIL = '<script>if("serviceWorker"in navigator)navigator.serviceWorker.register("sw.js").catch(()=>{})</script>\n'
def make(out, **v):
    page = re.sub(r'\{\{([A-Z]+)\}\}', lambda m: v[m.group(1)], src)
    page = re.sub(r'<meta name="claude:search"[^>]*>', '<meta name="description" content="Book a hawan or the hall, join an event and read the mantras.">', page)
    open(at(*out), 'w', encoding='utf-8').write(page)
make(('docs', 'index.html'), LOGO='icons/icon-192.png', LIT='img/lit.jpg', FIRE='img/fire.gif', STRIP='img/strip.jpg', BOOKV=book, HEAD=HEAD, TAIL=TAIL)
make(('google', 'Index.html'), LOGO=SITE + 'icons/icon-192.png', LIT=PICTURES + 'lit.jpg', FIRE=PICTURES + 'fire.gif', STRIP=PICTURES + 'strip.jpg', BOOKV=book, HEAD='', TAIL='')
# the ticket scanner's QR reader: jsQR 1.4.0 by Cosmo Wolfe, Apache 2.0 licence, https://github.com/cozmo/jsQR
if not os.path.exists(at('docs', 'jsqr.js')):
    import urllib.request
    lib = urllib.request.urlopen('https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js', timeout=60).read()
    assert hashlib.sha256(lib).hexdigest() == 'bc40c8a15196236b2314db0856f72ca0b49980cd5413b8c852a7349f5fee0859', 'unexpected file'
    open(at('docs', 'jsqr.js'), 'wb').write(lib)
if os.path.exists(at('docs', 'img', 'logo.jpg')): os.remove(at('docs', 'img', 'logo.jpg'))  # no longer used
# on GitHub, the QR code and the poster are redrawn for the address above
if os.environ.get('GITHUB_ACTIONS'):
    import subprocess, sys
    subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', '--break-system-packages', 'qrcode', 'pillow'], check=True)
    subprocess.run([sys.executable, at('src', 'make_qr.py'), SITE], check=True)
print('built')
