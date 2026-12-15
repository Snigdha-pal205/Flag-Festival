#!/usr/bin/env python3
"""Build a self-contained S3 site. Media is copied unchanged; assets are flat ASCII."""
import hashlib,json,mimetypes,re,shutil,gzip
from pathlib import Path
from urllib.parse import unquote
ROOT=Path(__file__).resolve().parent.parent
OUT=ROOT/'dist'
sha=lambda b:hashlib.sha256(b).hexdigest()
roots=[ROOT/'assets',ROOT/'animation/sparky-animations 3']
files=sorted(p for base in roots for p in base.rglob('*') if p.is_file() and p.name!='.DS_Store' and not p.name.endswith('.prompt.txt'))
files=[p for p in files if p.suffix.lower() in {'.png','.jpg','.jpeg','.webp','.svg','.json','.wav','.mp3','.ttf','.woff','.woff2','.atlas','.skel','.js','.txt','.bin'}]
build_id=sha(b"".join(p.read_bytes() for p in files))[:10]
asset_map={}
for p in files:
 rel=p.relative_to(ROOT).as_posix();stem=re.sub('[^a-z0-9]+','-',str(Path(rel).with_suffix('')).lower()).strip('-')
 if stem.startswith('assets-'):stem=stem[7:]
 if stem.startswith('animation-sparky-animations-3-'):stem='sparky-'+stem[len('animation-sparky-animations-3-'):]
 version='-'+build_id if p.suffix.lower() in {'.js','.json','.atlas'} else ''
 asset_map[rel]='assets/'+stem[:125]+'-'+sha(p.read_bytes())[:12]+version+p.suffix.lower()

def mapped(value,source,local=False):
 if not isinstance(value,str) or not value or value.startswith(('data:','http:','https:','#')):return value
 clean=unquote(value.split('?')[0].split('#')[0]);target=None
 if clean in asset_map:target=asset_map[clean]
 else:
  try:target=asset_map.get((source.parent/clean).resolve().relative_to(ROOT).as_posix())
  except ValueError:pass
 if target:return './'+Path(target).name if local else target
 return value

def json_values(obj,source,local=False):
 if isinstance(obj,str):return mapped(obj,source,local)
 if isinstance(obj,list):return [json_values(x,source,local) for x in obj]
 if isinstance(obj,dict):return {k:json_values(v,source,local) for k,v in obj.items()}
 return obj

if OUT.exists():shutil.rmtree(OUT)
(OUT/'assets').mkdir(parents=True)
records=[];image_count=0
for p in files:
 raw=p.read_bytes();data=raw;ext=p.suffix.lower();dest=OUT/asset_map[p.relative_to(ROOT).as_posix()]
 runtime=p.relative_to(ROOT).parts[0]=='animation'
 if ext=='.json':data=json.dumps(json_values(json.loads(raw),p,runtime),ensure_ascii=True,separators=(',',':')).encode()
 elif runtime and ext=='.js':
  text=raw.decode();text=re.sub(r'([\'\"])(\.{1,2}/[^\'\"\n]+)\1',lambda m:m[1]+mapped(m[2],p,True)+m[1],text);data=text.encode()
 elif ext=='.atlas':
  text=raw.decode();text='\n'.join(mapped(line,p,True).removeprefix('./') if re.search(r'\.(png|jpg|webp)$',line) else line for line in text.split('\n'));data=text.encode()
 dest.write_bytes(data)
 if ext in {'.png','.jpg','.jpeg','.webp','.svg'}:
  assert data==raw,'Image changed during build';image_count+=1
 records.append({'source':p.relative_to(ROOT).as_posix(),'file':asset_map[p.relative_to(ROOT).as_posix()],'bytes':len(data),'sha256':sha(data),'originalSha256':sha(raw),'contentType':mimetypes.guess_type(str(dest))[0] or 'application/octet-stream'})

html=(ROOT/'index.html').read_text()
scripts=re.findall(r'<script(?: defer)? src="([^"?]+)(?:\?[^\"]*)?"></script>',html)
app='window.FF_ASSET_MAP='+json.dumps(asset_map,ensure_ascii=True,separators=(',',':'))+';\n'
app+='\n;\n'.join((ROOT/path).read_text() for path in scripts)
app_name='app-'+sha(app.encode())[:12]+'.js';(OUT/app_name).write_text(app)
styles=[]
for path in re.findall(r'<link rel="stylesheet" href="([^"?]+)(?:\?[^\"]*)?">',html):
 p=ROOT/path;css=p.read_text();css=re.sub(r'url\([\'\"]?([^\'\")]+)[\'\"]?\)',lambda m:'url("'+mapped(m[1],p)+'")',css);styles.append(css)
css='\n'.join(styles);css_name='styles-'+sha(css.encode())[:12]+'.css';(OUT/css_name).write_text(css)
html=re.sub(r'  <script(?: defer)? src="[^\"]+"></script>\n?','',html);html=re.sub(r'  <link rel="stylesheet" href="[^\"]+">\n?','',html)
html=html.replace('</head>','  <link rel="stylesheet" href="'+css_name+'">\n</head>');html=html.replace('</body>','  <script defer src="'+app_name+'"></script>\n</body>')
for source,target in asset_map.items():html=html.replace('"'+source+'"','"'+target+'"')
modules=[target for source,target in asset_map.items() if source.startswith('animation/') and source.endswith('.js') and '/vendor/' not in source]
preloads='\n'.join('  <link rel="modulepreload" href="'+p+'">' for p in modules)
critical=['assets/intro/badge.webp','assets/intro/loading-world-clean-v2.webp','assets/intro/loading-frame-v3.webp','assets/intro/loading-fill-aqua.webp']
preloads+='\n'+'\n'.join('  <link rel="preload" as="image" href="'+asset_map[p]+'">' for p in critical)
html=html.replace('</head>',preloads+'\n</head>');(OUT/'index.html').write_text(html)
manifest=json_values(json.loads((ROOT/'manifest.json').read_text()),ROOT/'manifest.json');(OUT/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=True))
(OUT/'asset-manifest.json').write_text(json.dumps({'imagesUnchanged':image_count,'assets':records},ensure_ascii=True,separators=(',',':')))
(OUT/'credits.txt').write_text('Flag Festival\nGame: Snigdha-pal205\nCountry catalog: mledoze/countries, ODbL; license included among the flat assets.\nGeographic data: Natural Earth 1:10m Admin 0 (public domain).\nFlag SVGs: hampusborgos/country-flags / Wikimedia Commons (public domain designs).\nFonts: Google Fonts Fredoka and Lilita One (SIL Open Font License; licenses included).\nRenderer: Three.js r158 (MIT). Character runtime: Spine 4.2; original runtime license retained in its source.\nSee repository assets/world/SOURCES.md and docs/s3-deployment.md for full provenance.\n')
for path in list(OUT.rglob('*')):
 if path.is_file() and path.suffix in {'.js','.json','.css','.atlas'} and path.stat().st_size>65536:
  packed=gzip.compress(path.read_bytes(),compresslevel=9,mtime=0)
  path.with_name(path.name+'.gz').write_bytes(packed)
for path in OUT.rglob('*'):
 if path.is_file():assert re.fullmatch(r'[a-z0-9./-]+',path.relative_to(OUT).as_posix())
assert not any(p.is_dir() for p in (OUT/'assets').iterdir()),'Nested asset directory'
print(f'Built {OUT}: {len(records)} flat assets; {image_count} image files verified byte-for-byte unchanged.')
