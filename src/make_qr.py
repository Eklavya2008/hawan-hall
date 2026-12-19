"""Makes the app icons, the QR code and the printable QR page in docs/.
Run again after the app's web address changes:  python3 src/make_qr.py https://NAME.github.io/REPO/"""
import sys, os
from PIL import Image, ImageDraw
import qrcode
from qrcode.constants import ERROR_CORRECT_H
URL = sys.argv[1]
D = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'docs')
MAROON, GOLD, PAPER, INK = (138, 16, 40), (242, 189, 69), (255, 253, 248), (58, 13, 23)

# icon: the burning havan from the app's own picture, on maroon
art = Image.open(os.path.join(D, 'img', 'lit.jpg')).convert('RGB')
w, h = art.size
side = int(h * .94)
cx = int(w * .5)
crop = art.crop((cx - side // 2, int(h * .03), cx - side // 2 + side, int(h * .03) + side))
def icon(n, pad=0):
    im = Image.new('RGB', (n, n), MAROON)
    k = round(n * (1 - 2 * pad))
    im.paste(crop.resize((k, k), Image.LANCZOS), ((n - k) // 2, (n - k) // 2))
    return im
for name, n, pad in (('icon-180', 180, 0), ('icon-192', 192, 0), ('icon-512', 512, 0), ('icon-maskable-512', 512, .1)):
    icon(n, pad).quantize(128).save(os.path.join(D, 'icons', name + '.png'))

# QR: plain dark squares on white so every camera reads it, with the icon in the middle (level H allows it)
q = qrcode.QRCode(error_correction=ERROR_CORRECT_H, border=4, box_size=1)
q.add_data(URL); q.make(fit=True)
m = q.get_matrix(); n = len(m); box = 1200 // n; N = n * box
im = Image.new('RGB', (N, N), 'white'); d = ImageDraw.Draw(im)
for y, row in enumerate(m):
    for x, on in enumerate(row):
        if on: d.rectangle((x * box, y * box, x * box + box - 1, y * box + box - 1), fill=INK)
c = int((n - 8) * .2) * box; c += (c // box + n) % 2 * box
p = (N - c) // 2
d.rectangle((p - box // 2, p - box // 2, p + c + box // 2, p + c + box // 2), fill='white')
im.paste(icon(c), (p, p))
im.quantize(128, dither=0).save(os.path.join(D, 'qr.png'))
page = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'qr_page.html'), encoding='utf-8').read()
open(os.path.join(D, 'qr.html'), 'w', encoding='utf-8').write(page.replace('{{URL}}', URL).replace('{{SHORT}}', URL.replace('https://', '').rstrip('/')))
print(URL, n, 'modules')
