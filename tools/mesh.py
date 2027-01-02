#!/usr/bin/env python3
"""
Градиент верхней карточки концерта и картинки для чата.

  python3 tools/mesh.py          нарисовать все
  python3 tools/mesh.py muse     только одного артиста

Цвета и форма: поле look в data/artists/<имя>.json и data/festivals/<имя>.json.
text: white или black, base: цвет под текстом, points: пятна [x, y, цвет, радиус, сила]
в долях карточки. Слева и внизу стоит текст, там пятен быть не должно.
row: какой кусок рисунка виден в раскрытой карточке списка (0% верх, 100% низ).
Другой рисунок из тех же цветов: поменять seed. Результат кладём в git:
  src/static/img/mesh/<имя>.webp   фон карточки на странице
  build/og/mesh/<имя>.jpg          фон картинки для чата
Нужны numpy и Pillow. На сборку сайта скрипт не влияет.
"""
import json
import re
import sys
import unicodedata
from pathlib import Path
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent

FILES = [json.loads(f.read_text()) for d in ('artists', 'festivals') for f in sorted((ROOT / 'data' / d).glob('*.json'))]
LOOKS = {x['name']: x['look'] for x in FILES if 'look' in x}
# Точки спокойного фона под текстом, общие для всех
CALM = [(0, .05, .3, 1.2), (.25, 0, .22, 1), (0, .5, .26, 1.2), (0, 1, .5, 1.6), (.5, 1, .5, 1.6),
        (1, 1, .5, 1.6), (.5, .76, .3, 1.3), (1, .78, .28, 1.3)]

# Смешиваем в OKLab: в обычном RGB переходы получаются грязными
M1 = np.array([[.4122214708, .5363325363, .0514459929], [.2119034982, .6806995451, .1073969566], [.0883024619, .2817188376, .6299787005]])
M2 = np.array([[.2104542553, .793617785, -.0040720468], [1.9779984951, -2.428592205, .4505937099], [.0259040371, .7827717662, -.808675766]])


def lab(color):
    c = np.array([int(color[i:i + 2], 16) for i in (1, 3, 5)]) / 255
    return M2 @ np.cbrt(M1 @ np.where(c <= .04045, c / 12.92, ((c + .055) / 1.055) ** 2.4))


def rgb(field):
    x = (np.linalg.inv(M1) @ ((np.linalg.inv(M2) @ field.reshape(-1, 3).T) ** 3)).T.clip(0, 1)
    x = np.where(x <= .0031308, x * 12.92, 1.055 * x ** (1 / 2.4) - .055)
    return x.reshape(field.shape) * 255


def smooth(t):
    t = t.clip(0, 1)
    return t * t * (3 - 2 * t)


def mesh(look, X, Y):
    rng = np.random.default_rng(look['seed'])
    u, v = X.copy(), Y.copy()
    for o in range(3):
        a, q, s = rng.uniform(0, 6.28, 4), look['freq'] * 1.5 ** o * 3.1, look['warp'] / 1.7 ** o * .5
        u, v = (u + s * np.sin(q * v + a[0] + 1.1 * np.sin(q * .6 * u + a[1])),
                v + s * .8 * np.sin(q * .8 * u + a[2] + np.cos(q * .5 * v + a[3])))
    fade = smooth((.66 - Y) / .25)  # к нижней половине с текстом изгибы гаснут
    u, v = X + (u - X) * fade, Y + (v - Y) * fade
    total, color = np.zeros(X.shape), np.zeros(X.shape + (3,))
    for px, py, c, r, w in [(x, y, look['base'], r, w) for x, y, r, w in CALM] + look['points']:
        d = ((u - px) ** 2 + (v - py) ** 2) / r ** 2
        z = w * np.exp(-1.15 * d) + w * 1e-4 / (d + .1)
        total += z
        color += z[..., None] * lab(c)
    return color / total[..., None]


def grid(w, h):
    y, x = np.mgrid[0:h, 0:w]
    return x / (w - 1), y / (h - 1)


for artist, look in LOOKS.items():
    name = re.sub(r'[^a-z0-9]+', '-', unicodedata.normalize('NFKD', artist).encode('ascii', 'ignore').decode().lower()).strip('-')
    if len(sys.argv) > 1 and name not in sys.argv[1:]:
        continue
    card = ROOT / f'src/static/img/mesh/{name}.webp'
    chat = ROOT / f'build/og/mesh/{name}.jpg'
    for f in (card, chat):
        f.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(rgb(mesh(look, *grid(390, 394))).round().astype('uint8')).save(card, quality=95, method=6)
    # Картинка для чата: тот же рисунок крупнее и правее, слева темно под крупным текстом
    X, Y = grid(1200, 630)
    field = mesh(look, .30 + (X - .36) * 1.10, .0 + Y * .62)
    keep = smooth((X - .30) / .34)[..., None]
    field = lab(look['base']) * (1 - keep) + field * keep
    noise = np.random.default_rng(1).normal(0, .35, X.shape)[..., None]  # против полос
    Image.fromarray((rgb(field) + noise).round().clip(0, 255).astype('uint8')).save(chat, quality=90, subsampling=0)
