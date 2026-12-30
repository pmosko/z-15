# Mierzy ramki narysowane na druku i zapisuje je do src/pdf/kratki.json. Uruchamiany ręcznie po zmianie szablonu (wymaga pdfplumber).
# Pola formularza w pliku ZUS leżą obok swoich ramek, a pola dni są od nich dużo węższe.
import json
import pdfplumber

fields = json.load(open('src/pdf/pola-z15.json'))
pdf = pdfplumber.open('src/assets/z15.pdf')
out = {}
for f in fields:
    page = pdf.pages[f['page'] - 1]
    height = float(page.height)
    x0, y0, x1, y1 = f['rect']
    cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
    vertical, horizontal = [], []
    for line in page.lines + page.rects + page.curves:
        left, right, low, high = line['x0'], line['x1'], height - line['bottom'], height - line['top']
        if high - low > 6 and low < cy < high:
            vertical += [left] if right - left < 2 else [left, right]
        if right - left > 3 and left <= cx + 6 and right >= cx - 6:
            horizontal += [low] if high - low < 2 else [low, high]
    if f['maxLength'] not in (None, 2):  # rząd kratek na znaki
        left, right = min(vertical, key=lambda v: abs(v - x0)), min(vertical, key=lambda v: abs(v - x1))
    else:
        left, right = max(v for v in vertical if v < cx), min(v for v in vertical if v > cx)
    out[f['key']] = [round(v, 1) for v in (left, max(h for h in horizontal if h < cy), right, min(h for h in horizontal if h > cy))]
with open('src/pdf/kratki.json', 'w') as file:
    file.write('{\n' + ',\n'.join(f'  "{k}": {v}' for k, v in out.items()) + '\n}\n')
print('Zmierzone ramki:', len(out))
