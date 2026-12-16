"""Собирает минимальный список приёмки в Excel — только то, что обязано работать.

Источник один: notes/2026-12-16-minimalnaya-priemka.md (разделы «## <модуль>», в каждом — таблица
«№ | Кто | Что делаем | Что должно получиться | Стенд»). Excel руками не правится — правится md, файл пересобирается.

    python3 scripts/build_priemka_min.py                      # пути по умолчанию
    python3 scripts/build_priemka_min.py <note.md> <out.xlsx>

Что собирается (по умолчанию docs/priemka/Приёмка-минимум.xlsx), оформление — как у полного листа
(scripts/build_priemka.py, его функции и используются):
- «Сводка»: как отмечать и таблица по листам — пунктов, «Да», «Нет», не отмечено (формулами по колонке «Да / Нет»
  каждого листа), «Проверил», «Дата»;
- лист на модуль, в порядке разделов md: над таблицей «Что проверяем» (первая фраза «Рамки»), «Подготовить» (если есть),
  «Не проверяем» (первая фраза «Не входит в минимум»); колонки №, Кто, Что сделать, Что должно получиться,
  Да / Нет, Замечание;
- «Да / Нет» и «Замечание» заполнены по колонке «Стенд»: «Да…» → «Да», «Нет…» → «Нет», остальное («Не проверено»,
  «Не дошли») → пусто; в замечание идёт текст колонки, у «Да — …» / «Нет — …» без самой отметки.

Проверки (не сошлось — ничего не пишется):
- у каждого раздела есть «Рамка» и хотя бы один пункт, в строке пять колонок, номера идут подряд с 1;
- число пунктов, «Да», «Нет», не проверено по каждому листу равно таблице «Сводка» в md;
- в выводимом тексте нет внутренних кодов (МГР-1, МОБ-1, P15-R3, ADR-…).
"""
import re
import sys
from pathlib import Path

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font

sys.path.insert(0, str(Path(__file__).resolve().parent))
import build_priemka as bp  # noqa: E402

ROOT = bp.ROOT
SRC = ROOT / 'notes/2026-12-16-minimalnaya-priemka.md'
OUT = ROOT / 'docs/priemka/Приёмка-минимум.xlsx'

COLS = [('№', 5), ('Кто', 24), ('Что сделать', 46), ('Что должно получиться', 46), (bp.YES_NO, 10),
        ('Замечание', 52)]
INTERNAL = re.compile(bp.INTERNAL.pattern + r'|\bМ[А-ЯЁ]{1,2}-\d+\b')

TITLE = 'Минимальная приёмка модулей АСУБК'
HOW = [
    'Короткий список: в каждом модуле только основной путь — то, что обязано работать. Модуль принят, когда все его '
    'пункты — «Да».',
    'Проверяйте на тестовом стенде, не в рабочей системе. В каждой строке сделайте то, что написано в «Что сделать», '
    'и сравните с «Что должно получиться».',
    'Отметки и замечания уже заполнены по проверке тестового стенда 10.12.2026 (отдельные пункты — по более ранним '
    'проверкам, дата в замечании). Пустая отметка — пункт ещё не проверяли.',
    'Пункт, который не проходит только из-за прав роли («Доступ запрещён», нет кнопки), а под учётной записью admin '
    'работает, отмечен «Да»; нехватка прав — отдельный дефект ролей.',
    'При повторной проверке замените отметку и замечание, на листе модуля впишите «Проверил» и «Дата проверки».',
]


def clean(t):
    return t.replace('**', '').replace('`', '').strip()


def first_sentence(t):
    """Первая фраза абзаца: до «. » перед заглавной буквой."""
    m = re.search(r'\.\s+(?=[А-ЯЁA-Z«])', t)
    return t[:m.start() + 1] if m else t


def para(lines, start):
    """Абзац md с строки start до пустой строки — одной строкой."""
    out = []
    for ln in lines[start:]:
        if not ln.strip():
            break
        out.append(ln.strip())
    return ' '.join(out)


def lead(text, label):
    """«**Рамка (МГР-1, …):** минимум = …» → «минимум = …» без пометки."""
    return clean(re.sub(r'^\*\*' + label + r'[^*]*\*\*\s*', '', text))


def mark(stand):
    s = clean(stand)
    if s.startswith('Нет'):
        m = 'Нет'
    elif s.startswith('Да'):
        m = 'Да'
    else:
        return None, s
    rest = re.sub(r'^' + m + r'\s+—\s+', '', s) if re.match(m + r'\s+—\s+', s) else s
    if rest == m:
        rest = ''
    return m, rest[:1].upper() + rest[1:]


def parse(path):
    """Модули: [{'sheet', 'what', 'prepare', 'skip', 'items': [(n, кто, что, ожидание, отметка, замечание)]}],
    сводка md {модуль: (пунктов, да, нет, не проверено)}, ошибки."""
    lines = Path(path).read_text(encoding='utf-8').splitlines()
    mods, summary, errors = [], {}, []
    sec = None
    for i, ln in enumerate(lines):
        if ln.startswith('## '):
            sec = ln[3:].strip()
            if sec != 'Сводка':
                mods.append({'sheet': sec, 'what': '', 'prepare': '', 'skip': '', 'items': []})
            continue
        if sec is None:
            continue
        if sec == 'Сводка':
            cells = [c.strip() for c in ln.strip().strip('|').split('|')]
            if ln.startswith('| ') and len(cells) == 5 and cells[1].isdigit():
                summary[cells[0]] = tuple(int(c) for c in cells[1:])
            continue
        m = mods[-1]
        if ln.startswith('**Рамка'):
            m['what'] = first_sentence(lead(para(lines, i), 'Рамка')).removeprefix('минимум = ')
        elif ln.startswith('**Подготовить'):
            m['prepare'] = lead(para(lines, i), 'Подготовить')
        elif ln.startswith('**Не входит в минимум'):
            m['skip'] = first_sentence(lead(para(lines, i), 'Не входит в минимум'))
        elif re.match(r'^\| \d+ \|', ln):
            cells = [c.strip() for c in ln.strip().strip('|').split('|')]
            if len(cells) != 5:
                errors.append(f'{sec}: в строке не пять колонок: {ln[:80]}')
                continue
            n = int(cells[0])
            if n != len(m['items']) + 1:
                errors.append(f'{sec}: номер {n} не по порядку')
            mk, note = mark(cells[4])
            m['items'].append((n, clean(cells[1]), clean(cells[2]), clean(cells[3]), mk, note))
    return mods, summary, errors


def check(mods, summary, errors):
    names = [m['sheet'] for m in mods]
    for m in mods:
        name = m['sheet']
        if not m['what']:
            errors.append(f'{name}: нет «Рамки»')
        if not m['items']:
            errors.append(f'{name}: нет пунктов')
        if len(name) > 31:
            errors.append(f'{name}: имя листа длиннее 31 знака')
        got = (len(m['items']), sum(it[4] == 'Да' for it in m['items']), sum(it[4] == 'Нет' for it in m['items']),
               sum(it[4] is None for it in m['items']))
        if summary.get(name) != got:
            errors.append(f'{name}: в сводке md {summary.get(name)}, в таблице {got} (пунктов, да, нет, не проверено)')
        texts = [m['what'], m['prepare'], m['skip']] + [t for it in m['items'] for t in it[1:4] + (it[5],)]
        for t in texts:
            hit = INTERNAL.search(t or '')
            if hit:
                errors.append(f'{name}: внутренний код «{hit.group(0)}» в тексте: {t}')
    for k in summary:
        if k not in names:
            errors.append(f'в сводке md есть «{k}», а раздела нет')
    return errors


def module_sheet(wb, m):
    ws = wb.create_sheet(m['sheet'])
    bp.sheet_head(ws, m['sheet'], COLS)
    ws['A2'] = 'Минимальная приёмка — только основной путь'
    ncols, width = len(COLS), sum(w for _, w in COLS)
    row = bp.FIRST_ROW
    top = [('Что проверяем: ', m['what'][:1].upper() + m['what'][1:])]
    if m['prepare']:
        top.append(('Подготовить: ', m['prepare'][:1].upper() + m['prepare'][1:]))
    if m['skip']:
        top.append(('Не проверяем: ', m['skip'][:1].upper() + m['skip'][1:]))
    for label, text in top:
        cell = ws.cell(row, 1, label + text)
        cell.alignment = Alignment(wrap_text=True, vertical='top')
        cell.font = Font(color=bp.INK, bold=label.startswith('Что'))
        ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=ncols)
        ws.row_dimensions[row].height = 15 * max(1, -(-len(label + text) * 11 // (width * 10)))
        row += 1
    head = row + 1
    bp.table_header(ws, head, COLS)
    row = head + 1
    for n, who, do, expect, mk, note in m['items']:
        for c, v in enumerate([n, who, do, expect, mk, note or None], start=1):
            cell = ws.cell(row, c, v)
            cell.border = bp.BOX
            cell.alignment = bp.CENTER if c in (1, 5) else bp.WRAP
        row += 1
    return len(m['items']), bp.finish(ws, m['sheet'], COLS, head, row - 1)


def main(argv):
    src = Path(argv[1]) if len(argv) > 1 else SRC
    out = Path(argv[2]) if len(argv) > 2 else OUT
    mods, summary, errors = parse(src)
    errors = check(mods, summary, errors)
    if errors:
        print('Ошибки, файл не записан:')
        for e in errors:
            print(' -', e)
        return 1
    wb = Workbook()
    first = wb.active
    ranges = [module_sheet(wb, m) for m in mods]
    bp.summary_sheet(first, {'title': TITLE, 'how': HOW, 'sheets': mods}, ranges)
    wb.save(out)
    marks = [it[4] for m in mods for it in m['items']]
    print(f'{out}: листов {len(mods)}, пунктов {len(marks)}; '
          f'Да {marks.count("Да")}, Нет {marks.count("Нет")}, не проверено {marks.count(None)}')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
