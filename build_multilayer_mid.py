# 제선 생산량 엑셀에서 35계열(다층연)의 실제 중간선 실적을 뽑아 multilayer_mid.json 생성
# 사용: python -I build_multilayer_mid.py "제선 생산량.xlsx"
import sys, re, json, collections, pandas as pd
df = pd.read_excel(sys.argv[1])
for c in ['완선경', '중간선', '자재DIA', '소선강도']:
    df[c] = pd.to_numeric(df[c], errors='coerce')
df = df[df['구조'].astype(str).str.contains('35')].dropna(subset=['완선경', '중간선', '자재DIA', '소선강도'])
cnt = collections.Counter()
for struct, dia, ts, d, mid, gr in df[['구조', '자재DIA', '소선강도', '완선경', '중간선', '강종']].itertuples(index=False):
    g = re.search(r'(62|67|72|77|82|87)A?$', str(gr).strip())
    coat = 'G' if 'G.' in str(struct) else 'U'
    if not g or not (1 <= mid <= 20) or mid <= d or (coat == 'G' and g[1] == '72'):
        continue
    cnt[(f'{coat}|{int(ts)}|{float(dia):g}', round(float(d), 2), float(mid), g[1])] += 1
out = collections.defaultdict(list)
for (key, d, mid, g), n in sorted(cnt.items()):
    out[key].append([d, mid, g, n])
json.dump(out, open('multilayer_mid.json', 'w', encoding='utf-8'), separators=(',', ':'))
print('조건', len(out), '실적', sum(cnt.values()))
