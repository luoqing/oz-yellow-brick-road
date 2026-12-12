"""Pack the finished game into one offline HTML file. No runtime network requests."""
import base64
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'assets'
target = ROOT.parent / '实测/Tripo版/黄砖路尽头-Tripo.html'
target.parent.mkdir(parents=True,exist_ok=True)
media_source = (ASSETS / 'world-media.js').read_text()
world_media = json.loads(media_source.split('=', 1)[1][:-1])
files = {}
def uri(path):
    name = path.relative_to(ROOT).as_posix()
    if name not in files:
        mime = 'audio/mpeg' if path.suffix == '.mp3' else 'model/gltf-binary' if path.suffix=='.glb' else 'image/webp'
        files[name] = 'data:' + mime + ';base64,' + base64.b64encode(path.read_bytes()).decode()
    return name

for f in (ASSETS / 'tripo').glob('*.glb'):
    uri(f)
for f in ASSETS.glob('*.webp'):
    if f.stem.startswith(('tree', 'film-')) or f.stem in ('vista','kansas-quilt'):
        continue
    uri(f)
for f in [*(ASSETS / 'voice').glob('*.mp3'), ASSETS / 'music' / 'road-home.mp3']:
    uri(f)

html = (ROOT / 'index.html').read_text()
css = (ROOT / 'book.css').read_text().replace('url(assets/vista.webp)', 'none')
css = re.sub(r'url\(assets/([\w-]+)\.webp\)',lambda m:'url('+ (world_media.get(m[1]) or files['assets/'+m[1]+'.webp'])+')',css)
html = html.replace('<link rel="stylesheet" href="book.css">', '<style>'+css+'</style>')
html = html.replace('href="assets/item-cap.webp"', 'href="'+files['assets/item-cap.webp']+'"')
def embed(match):
    name = match[1]
    js = (ROOT / name).read_text()
    if name == 'story.js':
        js = 'const OFFLINE='+json.dumps(files,separators=(',',':'))+';\n'+js
    if name == 'book.js':
        js=js.replace("return 'assets/'+(k==='road'?'cover':k)+'.webp'", "return OFFLINE['assets/'+(k==='road'?'cover':k)+'.webp']")
        js=js.replace("return 'assets/'+(portraits.has(k)?'p-':'item-')+k+'.webp'", "return OFFLINE['assets/'+(portraits.has(k)?'p-':'item-')+k+'.webp']")
    return '<script>'+js.replace('</script','<\\/script')+'</script>'
html = re.sub(r'<script src="([^"]+)"></script>',embed,html)
html=html.replace('</head>','<!--\n'+(ROOT/'src/THREE-LICENSE.txt').read_text()+'\n'+(ROOT/'src/SCENERY-CREDITS.txt').read_text()+'\n--></head>')
target.write_text(html)
print(target.name, target.stat().st_size, 'bytes')
