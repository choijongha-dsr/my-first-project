# -*- coding: utf-8 -*-
"""연선공정표 최신 시트에서 WC번호 → {no, bobin, seq} 매핑 추출"""
import sys, io, json, os
sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

GONGJONG_PATH = r'\\10.10.12.61\공정 공유폴더\공정폴더\2026공정표.xlsx'

def parse():
    import openpyxl
    wb = openpyxl.load_workbook(GONGJONG_PATH, data_only=True, read_only=True)
    ws = wb[wb.sheetnames[-1]]
    rows = list(ws.iter_rows(min_row=1, values_only=True))

    # 보빈 섹션 헤더 행 인덱스
    bobin_row_idx = set()
    for i, row in enumerate(rows):
        if row[0] and row[1] is None and ('"' in str(row[0]) or 'x' in str(row[0]).lower()):
            bobin_row_idx.add(i)

    result = {}   # WC번호 → {no, bobin, seq}
    current_bobin = None
    seq = 0       # 보빈 섹션 내 순서

    for i, row in enumerate(rows[3:], start=3):
        if i in bobin_row_idx:
            current_bobin = str(row[0]).replace('\n', ' ').strip() if row[0] else ''
            seq = 0
            continue

        no_val  = row[1]
        wc_val  = row[16]  # 작업번호 열

        if no_val is not None and str(no_val).strip():
            seq += 1

        if wc_val and str(wc_val).startswith('WC'):
            wc_str = str(wc_val).strip()
            no_str = str(no_val).strip() if no_val else ''
            no_num = int(no_str) if no_str.isdigit() else 9999
            if wc_str not in result:
                result[wc_str] = {'no': no_num, 'bobin': current_bobin, 'seq': seq}

    wb.close()
    return result

try:
    data = parse()
    print(json.dumps(data, ensure_ascii=False))
except Exception as e:
    print(json.dumps({'__error__': str(e)}))
