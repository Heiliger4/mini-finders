# Pulls chosen files out of a BusyTeX (Emscripten LZ4) data package.
import json, re, sys
def lz4_block(src, out_len):
    dst = bytearray(); i = 0
    while i < len(src):
        tok = src[i]; i += 1
        lit = tok >> 4
        if lit == 15:
            while True:
                b = src[i]; i += 1; lit += b
                if b != 255: break
        dst += src[i:i+lit]; i += lit
        if i >= len(src): break
        off = src[i] | (src[i+1] << 8); i += 2
        ml = tok & 15
        if ml == 15:
            while True:
                b = src[i]; i += 1; ml += b
                if b != 255: break
        ml += 4
        start = len(dst) - off
        for k in range(ml): dst.append(dst[start + k])
    return bytes(dst[:out_len])

def load(js_path, data_path):
    s = open(js_path).read()
    files = []
    for m in re.finditer(r'loadPackage\(\{"files": ', s):
        meta, _ = json.JSONDecoder().raw_decode(s[m.end()-len('{"files": '):])
        files += meta["files"]
    i = s.index('compressedData = {') + len('compressedData = ')
    cd, _ = json.JSONDecoder().raw_decode(s[i:])
    return files, cd, open(data_path, 'rb').read()

CHUNK = 2048
def read(cd, data, start, end, cache={}):
    out = bytearray()
    c0, c1 = start // CHUNK, (end - 1) // CHUNK
    for c in range(c0, c1 + 1):
        if c not in cache:
            off, size = cd['offsets'][c], cd['sizes'][c]
            raw = data[off:off+size]
            cache[c] = lz4_block(raw, CHUNK) if cd['successes'][c] else raw
        out += cache[c]
    base = c0 * CHUNK
    return bytes(out[start-base:end-base])
