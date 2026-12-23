import json, re, sys, hashlib
sys.path.insert(0, __import__('os').path.dirname(__file__))
from extract import load, read
# Usage: python3 build.py <folder with texlive-basic.js and texlive-basic.data> <output folder>
SRC = sys.argv[1].rstrip('/') + '/texlive-basic'
OUT = sys.argv[2].rstrip('/') + '/'
files, cd, data = load(SRC + '.js', SRC + '.data')
D = '/texlive/texmf-dist/'
latex = 'base geometry graphics graphics-cfg graphics-def hycolor hyperref kvoptions kvsetkeys l3backend letltxmacro lm refcount rerunfilecheck url atveryend auxhook'.split()
generic = 'atbegshi bigintcalc bitset etexcmds gettitlestring iftex infwarerr intcalc kvdefinekeys ltxcmds pdfescape pdftexcmds uniquecounter'.split()
def want(p):
    if p in ('/texlive/texmf.cnf', D + 'web2c/texmf.cnf', D + 'texmf-var/web2c/pdftex/pdflatex.fmt', D + 'texmf-var/fonts/map/pdftex/updmap/pdftex.map', D + 'tex/context/base/mkii/supp-pdf.mkii', D + 'fonts/tfm/jknappen/ec/ecrm1000.tfm'):
        return True
    if p.startswith(D + 'fonts/enc/dvips/lm/'): return True
    # Font sizes for LaTeX's math fonts, loaded at any body size but 10pt. Only metrics, a few KB each.
    if p.startswith(D + 'fonts/tfm/public/cm/') or p.startswith(D + 'fonts/tfm/public/amsfonts/cmextra/'): return True
    if not p.startswith(D) and not p.startswith('/texlive/texmf-dist'): return True
    name = p.rsplit('/', 1)[-1]
    # Latin Modern Roman (regular, bold, italic, small capitals) and Sans, in the T1 and TS1 encodings.
    if p.startswith(D + 'fonts/tfm/public/lm/') and re.match(r'(ec|ts1)-lm(r|bx|ri|bxi|csc|ss|ssbx|sso|ssbo)\d', name): return True
    # Math fonts, which tables and boxes load: metrics only.
    if p.startswith(D + 'fonts/tfm/public/lm/') and re.match(r'(rm-lm(r|bx|ri)\d|lm(mi|sy|ex|bsy|mib)\d)', name): return True
    if p.startswith(D + 'fonts/type1/public/lm/') and re.match(r'lm(r(5|6|7|8|9|10|12|17)|bx(5|6|7|8|9|10|12)|ri(7|8|9|10|12)|bxi10|csc10|ss(8|9|10|12|17)|ssbx10|sso(8|9|10)|ssbo10)\.pfb$', name): return True
    if p.startswith(D + 'tex/latex/base/') and (name.endswith('.ltx') or name == 'latexrelease.sty' or name.startswith('ltx') ): return False
    if any(p.startswith(D + 'tex/latex/' + d + '/') for d in latex): return True
    if any(p.startswith(D + 'tex/generic/' + d + '/') for d in generic): return True
    return False
keep = [f for f in files if want(f['filename'])]
blobs = []
for f in keep:
    blobs.append((f['filename'], read(cd, data, f['start'], f['end'])))
# A fresh ls-R so kpathsea knows exactly what is here.
dirs = {}
for p, _ in blobs:
    if p.startswith(D):
        rel = p[len(D):]
        d, n = rel.rsplit('/', 1) if '/' in rel else ('', rel)
        dirs.setdefault(d, []).append(n)
lsr = ['% ls-R -- filename database for kpathsea; do not change this line.', '']
allsub = set()
for d in dirs:
    parts = d.split('/')
    for i in range(1, len(parts) + 1): allsub.add('/'.join(parts[:i]))
lsr += ['./:'] + sorted({d.split('/')[0] for d in allsub}) + ['']
for d in sorted(allsub):
    kids = sorted(set(dirs.get(d, [])) | {s[len(d)+1:].split('/')[0] for s in allsub if s.startswith(d + '/')})
    lsr += [f'./{d}:'] + kids + ['']
blobs.append((D + 'ls-R', ('\n'.join(lsr) + '\n').encode()))
raw = bytearray(); meta = []
for p, b in blobs:
    meta.append({'filename': p, 'start': len(raw), 'end': len(raw) + len(b)}); raw += b
CH = 2048
offsets = list(range(0, len(raw), CH)); sizes = [min(CH, len(raw) - o) for o in offsets]
out = bytes(raw) + bytes(2 * CH)
cdata = {'data': None, 'cachedOffset': len(raw), 'cachedIndexes': [-1, -1], 'cachedChunks': [None, None], 'offsets': offsets, 'sizes': sizes, 'successes': [0] * len(offsets)}
s = open(SRC + '.js').read()
# The header names the packages inside, for BusyTeX's resolver.
body_start = s.index('\n  var Module')  if '\n  var Module' in s else s.index('var Module')
provides = sorted({p.rsplit('/', 1)[-1][:-4] for p, _ in blobs if p.endswith('.sty')})
head = ''.join(f'// \\ProvidesPackage{{{n}}}\n' for n in provides)
s = head + '\n' + s[body_start:]
s = s.replace('build/wasm/texlive-basic.data', 'build/wasm/texlive-resume.data').replace("'texlive-basic.data'", "'texlive-resume.data'")
i = s.index('compressedData = {') + len('compressedData = ')
_, n = json.JSONDecoder().raw_decode(s[i:])
s = s[:i] + json.dumps(cdata, separators=(',', ':')) + s[i+n:]
m = re.search(r'loadPackage\(\{"files": ', s)
k = m.end() - len('{"files": ')
old, n = json.JSONDecoder().raw_decode(s[k:])
new = {'files': meta, 'remote_package_size': len(out), 'package_uuid': 'sha256-' + hashlib.sha256(out).hexdigest()}
s = s[:k] + json.dumps(new) + s[k+n:]
open(OUT + 'texlive-resume.js', 'w').write(s); open(OUT + 'texlive-resume.data', 'wb').write(out)
print(len(blobs), 'files', round(len(out)/1e6, 2), 'MB data', round(len(s)/1e3), 'KB js')
