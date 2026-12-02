"""Uygulamadaki emojileri Microsoft Fluent Emoji 3D (MIT) resimlerine çevirir.

Kullanım:  python -I -X utf8 scripts/fluent_emoji.py [önbellek_klasörü]
- src/data/words*.json ve src/**/*.ts(x) içindeki emojileri toplar
- Fluent deposundaki metadata.json dosyalarıyla eşler (önbellek klasörüne kaydeder)
- Eksik olanları public/emoji/<kod>.webp olarak 160 px indirir
- Mevcut listeyi src/data/emoji3d.json dosyasına yazar
Gerekenler: Python 3, Pillow.
"""
import glob, io, json, os, re, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
CACHE = sys.argv[1] if len(sys.argv) > 1 else os.path.join(ROOT, '.fluent-cache')
OUT = os.path.join(ROOT, 'public', 'emoji')
LIST = os.path.join(ROOT, 'src', 'data', 'emoji3d.json')
RAW = 'https://raw.githubusercontent.com/microsoft/fluentui-emoji/main/'
SKINS = {'1f3fb', '1f3fc', '1f3fd', '1f3fe', '1f3ff'}
os.makedirs(CACHE, exist_ok=True); os.makedirs(OUT, exist_ok=True)

def get(url):
    with urllib.request.urlopen(url, timeout=30) as r:
        return r.read()

def code(e):  # uygulamadaki Emoji bileşeniyle aynı: fe0f atılır, onaltılık, '-' ile
    return '-'.join('%x' % ord(c) for c in e if ord(c) != 0xFE0F)

def norm(u):
    return '-'.join(x for x in ('%x' % int(p, 16) for p in u.replace('-', ' ').split()) if x != 'fe0f')

# 1) Kullanılan emojiler
pat = re.compile(r'(?:[\U0001F000-\U0001FAFF☀-➿⬀-⯿⌀-⏿]️?[\U0001F3FB-\U0001F3FF]?(?:‍[\U0001F000-\U0001FAFF☀-➿]️?)*|[0-9#*]️?⃣)')
used = set()
for f in glob.glob(os.path.join(ROOT, 'src', 'data', 'words*.json')):
    used |= {row[7].strip() for row in json.load(io.open(f, encoding='utf-8')) if row[7].strip()}
for f in glob.glob(os.path.join(ROOT, 'src', '**', '*.ts*'), recursive=True):
    used |= set(pat.findall(io.open(f, encoding='utf-8').read()))

# 2) Fluent dosya ağacı ve metadata (önbellekli)
tree_f = os.path.join(CACHE, 'tree.json')
if not os.path.exists(tree_f):
    io.open(tree_f, 'wb').write(get('https://api.github.com/repos/microsoft/fluentui-emoji/git/trees/main?recursive=1'))
tree = [e['path'] for e in json.load(io.open(tree_f, encoding='utf-8'))['tree']]
pngs = {}
for p in tree:
    if p.endswith('.png') and '/3D/' in p and ('/Default/3D/' in p or p.count('/') == 3):
        pngs.setdefault(p.split('/')[1], p)
meta_f = os.path.join(CACHE, 'unicode_map.json')
if os.path.exists(meta_f):
    umap = json.load(io.open(meta_f, encoding='utf-8'))
else:
    folders = [p.split('/')[1] for p in tree if p.endswith('/metadata.json') and p.count('/') == 2]
    def meta(folder):
        try:
            m = json.loads(get(RAW + urllib.parse.quote(f'assets/{folder}/metadata.json')))
            return folder, m.get('unicode') if isinstance(m, dict) else None
        except Exception:
            return folder, None
    with ThreadPoolExecutor(16) as ex:
        umap = {norm(u): f for f, u in ex.map(meta, folders) if isinstance(u, str)}
    json.dump(umap, io.open(meta_f, 'w', encoding='utf-8'))

# 3) Eşle ve eksikleri indir
def job(e):
    c = code(e)
    if os.path.exists(os.path.join(OUT, c + '.webp')):
        return c
    key = c if c in umap else '-'.join(x for x in c.split('-') if x not in SKINS)
    folder = umap.get(key)
    if not folder or folder not in pngs:
        return None
    im = Image.open(io.BytesIO(get(RAW + urllib.parse.quote(pngs[folder])))).convert('RGBA')
    im.thumbnail((160, 160), Image.LANCZOS)
    im.save(os.path.join(OUT, c + '.webp'), 'WEBP', quality=80, method=6)
    return c
with ThreadPoolExecutor(12) as ex:
    ok = sorted({c for c in ex.map(job, used) if c})
json.dump(ok, io.open(LIST, 'w', encoding='utf-8'))
print(f'{len(used)} emoji kullanılıyor, {len(ok)} tanesi 3D olarak hazır.')
