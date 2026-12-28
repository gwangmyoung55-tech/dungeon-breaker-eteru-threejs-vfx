#!/usr/bin/env python3
"""캐릭터 그림 다듬기 (numpy · Pillow · scipy). 저장소 뿌리에서: python3 tools/polish_chars.py [원본 커밋] [그림 이름…]
원본 커밋의 그림을 읽어 고친 그림을 img/ 와 js/sheets.js 에 써요. 칸 자리와 크기는 그대로예요.
 1 색: 같은 직업인데 동작마다 다르던 머리 · 옷 · 포인트 색을 서 있는 그림에 맞춰요 (부위는 dye_*.png)
 2 얼룩: 동작 마지막 칸에 비친 하얀 별 얼룩을 없애요 (같은 자세의 깨끗한 칸을 쓰거나 그 자리만 되살려요)
 3 배경 찌꺼기: 적 그림의 틈과 테두리에 남은 분홍 배경색을 없애고, 몸에 뚫린 바늘구멍을 메워요"""
import io, json, re, subprocess, sys
import numpy as np
from PIL import Image
from scipy import ndimage as nd

SRC = sys.argv[1] if len(sys.argv) > 1 else '17f4765'
git = lambda p: subprocess.run(['git', 'show', f'{SRC}:{p}'], capture_output=True, check=True).stdout
def load(p):
    i = Image.open(io.BytesIO(git(p))); return np.array(i if i.mode == 'L' else i.convert('RGBA'))
text = git('js/sheets.js').decode()
table = {k: json.loads(re.search(rf'^const {k} = (\{{.*?\}});?$', text, re.M).group(1)) for k in ('SHEETS', 'ESHEETS')}
H, E = table['SHEETS'], table['ESHEETS']
M1 = np.array([[.4124, .2126, .0193], [.3576, .7152, .1192], [.1805, .0722, .9505]]); WP = np.array([.9505, 1, 1.089])

def lab(c):
    c = c / 255.; c = np.where(c > .04045, ((c + .055) / 1.055) ** 2.4, c / 12.92); x = c @ M1 / WP
    f = np.where(x > .008856, np.cbrt(x), 7.787 * x + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)
def rgb(l):
    y = (l[..., 0] + 16) / 116; f = np.stack([y + l[..., 1] / 500, y, y - l[..., 2] / 200], -1)
    x = np.where(f > .2069, f ** 3, (f - 16 / 116) / 7.787) * WP; c = np.clip(x @ np.linalg.inv(M1), 0, 1)
    return np.round(np.where(c > .0031308, 1.055 * c ** (1 / 2.4) - .055, 12.92 * c) * 255).astype(np.uint8)

# ── 1 색 ──
N = ['awk', 'stomp', 's5', 'grab', 'as']
TONE = {
    'aren': {'': N + ['run', 'n_dive', 'n_thrust', 'n_swords', 'n_ward', 'n_guard', 'n_lance'], 'wind_': ['awk', 'n_thrust'], 'heavy_': ['awk', 'n_thrust', 'dashatk']},
    'mujin': {'': N + ['n_star', 'n_trip', 'n_clone', 'n_gale', 'n_smoke', 'n_btrap'], 'shade_': ['A', 'S', 'D', 'awk', 'n_clone', 'n_gale', 'n_smoke', 'n_btrap', 'n_star', 'n_trip'],
              'frenzy_': ['A', 'S', 'D', 'awk', 'n_clone', 'n_gale', 'n_smoke', 'n_btrap', 'n_star', 'n_trip']},
    'serin': {'': N + ['n_hawk', 'n_pierce', 'n_rope', 'n_bomb', 'n_whirl', 'n_venom'], 'bow_': ['A', 'S', 'D', 'F', 'awk', 'n_hawk', 'n_bomb', 'n_rope', 'n_whirl', 'n_pierce', 'n_venom'],
              'xbow_': ['A', 'as', 'stomp', 'awk', 'n_pierce', 'n_bomb', 'n_rope', 'n_hawk']}}
def region(shape, cells):
    m = np.zeros(shape, bool)
    for x, y, w, h, *_ in cells: m[y:y + h, x:x + w] = True
    return m
def tone(c, im, dye):
    out = im.copy(); q = np.linspace(2, 98, 25)
    for job, acts in TONE[c].items():
        base = region(dye.shape, H[c][job + 'idle'] + H[c][job + 'walk'])
        for a in acts:
            R = region(dye.shape, H[c][job + a])
            for k in (80, 160, 240):
                s, r = R & (dye == k) & (im[..., 3] > 0), base & (dye == k) & (im[..., 3] > 0)
                if s.sum() < 60 or r.sum() < 60: continue
                S, T = lab(im[s][:, :3].astype(float)), lab(im[r][:, :3].astype(float))
                L = np.interp(S[:, 0], np.maximum.accumulate(np.percentile(S[:, 0], q)) + np.arange(25) * 1e-6, np.percentile(T[:, 0], q))
                w = np.clip(S[:, :1] / max(1, np.median(S[:, 0])), 0, 1.3)   # 어두운 테두리는 덜 옮겨요
                S[:, 1:] += (T[:, 1:].mean(0) - S[:, 1:].mean(0)) * w; S[:, 0] = L
                out[s, :3] = rgb(S)
    return out

# ── 2 얼룩 ── 같은 자세의 깨끗한 칸으로 바꿀 것: (동작, 칸) → (동작, 칸)
SAME = {
    'aren': {'s1': ('idle', 0), 'n_dive': ('n_dive', 0), 'heavy_D': ('heavy_idle', 0), 'heavy_n_ward': ('heavy_n_ward', 0), 'heavy_n_lance': ('heavy_n_lance', 0), 'heavy_victory': ('heavy_idle', 0),
             **{'wind_' + a: ('wind_idle', 0) for a in ('S', 'F', 'atk1', 'atk2', 'backstep', 'dashatk', 'grab', 'stomp', 'victory', 'n_dive', 'jump')}},
    'mujin': {'getup': ('idle', 0), 'atk3': ('idle', 0), 'shade_idle': ('shade_idle', 1),
              **{'shade_' + a: ('shade_idle', 0) for a in ('jump', 'backstep', 'atk1', 'atk2', 'atk3', 'getup', 'victory', 'dashatk', 'stomp', 'grab')},
              **{j + a: (j + a, 0) for j in ('shade_', 'frenzy_') for a in ('n_btrap', 'n_smoke', 'n_star')}},
    'serin': {'s2': ('idle', 0), 'xbow_idle': ('xbow_idle', 1), **{'xbow_' + a: ('xbow_idle', 0) for a in ('D', 'F', 'dashatk', 'grab', 'getup', 'backstep')}}}
# 자세가 달라 그 자리만 되살릴 것: 칸 안의 네모 [x0, y0, x1, y1]
BOX = json.load(open('tools/polish_spots.json'))
def spot(im, q, b):
    x, y = q[:2]; x0, y0, x1, y1 = b; p = 3
    X0, Y0 = max(0, x0 - p), max(0, y0 - p); X1, Y1 = min(q[2], x1 + p + 1), min(q[3], y1 + p + 1)
    s = im[y + Y0:y + Y1, x + X0:x + X1]; op = s[..., 3] > 0; v = s[..., :3].astype(float); g = v.sum(2)
    core = np.zeros(op.shape, bool); core[y0 - Y0:y1 - Y0 + 1, x0 - X0:x1 - X0 + 1] = True
    ring = op & ~core & (g > np.percentile(g[op], 12)); base = np.median(v[ring], 0)
    d = v - base; pale = nd.binary_dilation(core & op & (d.min(2) > 4) & (d.sum(2) > 24), np.ones((3, 3))) & core & op & (d.sum(2) > 9)
    if pale.sum(): v[pale] = np.clip(base + (v[pale] - np.median(v[pale], 0)) * .35, 0, 255)
    s[..., :3] = np.round(v).astype(np.uint8); return int(pale.sum())

# ── 3 배경 찌꺼기 ──
CLEAN = ['windknight', 'titan', 'harpy', 'priestess', 'sprite', 'griffon', 'fishman', 'shark', 'crab', 'turret', 'r_darkknight', 'r_boss', 'r_boar', 'r_gob', 'r_sling', 'r_shield']
def fill(s):   # 몸 안에 뚫린 구멍: 작은 것은 둘레 색으로, 큰 것은 지워졌던 균열 빛으로 메워요 (팔다리 사이 틈은 둘레가 어두워서 남겨요)
    op = s[..., 3] > 0; l, k = nd.label(~op, np.ones((3, 3))); n = 0
    for i in range(1, k + 1):
        m = l == i; z = int(m.sum()); e = nd.binary_dilation(m, np.ones((3, 3))) & op
        if z > 24 or m[0].any() or m[-1].any() or m[:, 0].any() or m[:, -1].any(): continue
        c = np.median(s[e][:, :3], 0)
        if z > 3 and c.max() < 62: continue
        s[m, :3] = c if z <= 3 else c * .5 + np.array([178, 104, 220]) * .5; s[m, 3] = 255; n += z
    return n
def hsv(a):
    a = a[..., :3].astype(float) / 255; mx, mn = a.max(-1), a.min(-1); d = mx - mn + 1e-9; r, g, b = a[..., 0], a[..., 1], a[..., 2]
    h = np.where(mx == r, ((g - b) / d) % 6, np.where(mx == g, (b - r) / d + 2, (r - g) / d + 4)) * 60
    return h, d / (mx + 1e-9), mx
def clean(c, im):
    rift = c.startswith('r_'); n = [0, 0, 0]
    for cells in E[c].values():
        for x, y, w, h, *_ in cells:
            s = im[y:y + h, x:x + w]
            if c in ('r_boss', 'r_boar', 'r_shield'): n[2] += fill(s)
            op = s[..., 3] > 0; hu, sa, va = hsv(s)
            bg = op & (hu > 288) & (hu < 322) & (sa > (.7 if rift else .6)) & (va > (.68 if rift else .45))
            if c == 'priestess': bg[:max(1, int(h * .24))] = False   # 왕관 보석은 그대로
            if rift and c != 'r_darkknight': bg[:] = False           # 균열 적은 보랏빛이 제 색
            l, k = nd.label(bg, np.ones((3, 3)))
            for i in range(1, k + 1):
                m = l == i; big = m.sum() >= 4
                if big: s[m] = 0; n[0] += int(m.sum())
                else: s[m, :3] = (30, 24, 36); n[1] += int(m.sum())
            op = s[..., 3] > 0; pad = np.pad(op, 1); near = ~(pad[:-2, 1:-1] & pad[2:, 1:-1] & pad[1:-1, :-2] & pad[1:-1, 2:])
            rim = op & near & (hu > 276) & (hu < 330) & (sa > .42) & (va > .16)
            if c == 'priestess': rim[:max(1, int(h * .24))] = False
            s[rim, :3] = (26, 18, 32); n[1] += int(rim.sum())
    return n

def save(p, a):
    a[a[..., 3] == 0] = 0; u, ix = np.unique(a.reshape(-1, 4), axis=0, return_inverse=True)
    if len(u) > 256: return Image.fromarray(a).save(p, optimize=True)
    i = Image.fromarray(ix.reshape(a.shape[:2]).astype(np.uint8), 'P'); i.putpalette(u[:, :3].tobytes()); i.save(p, optimize=True, transparency=bytes(u[:, 3].tolist()))   # 색이 적으면 원본처럼 색표로
if __name__ == '__main__':
    only = sys.argv[2:]   # 뒤에 이름을 적으면 그 그림만 다시 써요
    for c in H:
        if c not in TONE or only and c not in only: continue
        im, dye = load(f'img/{c}.png'), load(f'img/dye_{c}.png'); im = tone(c, im, dye)
        for a, b in BOX.get(c, {}).items(): print(c, a, '얼룩', spot(im, H[c][a][-1], b), '픽셀')
        save(f'img/{c}.png', im)
    for c in SAME:
        for a, (r, i) in SAME[c].items(): H[c][a][-1] = list(H[c][r][i])
    H['aren']['s1'][4] = list(H['aren']['atk3'][3])            # 칼이 두 자루로 보이던 칸
    H['mujin']['frenzy_s4'][6] = list(H['mujin']['frenzy_atk2'][2])   # 칼날이 손에서 떨어져 있던 칸
    for c in E:
        if c != 'dummy' and 'hurt' in E[c]: E[c]['hurt'][-1] = list(E[c]['idle'][0])
    for c in CLEAN:
        if only and c not in only: continue
        im = load(f'img/e_{c}.png'); n = clean(c, im); save(f'img/e_{c}.png', im); print(c, '틈', n[0], '테두리', n[1], '구멍', n[2])
    for k in table:
        text = re.sub(rf'^(const {k} = )\{{.*?\}}(;?)$', lambda m: m.group(1) + json.dumps(table[k], ensure_ascii=False, separators=(',', ':')) + m.group(2), text, count=1, flags=re.M)
    open('js/sheets.js', 'w').write(text)
