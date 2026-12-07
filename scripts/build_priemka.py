"""Собирает список проверок для окончательной приёмки модулей.

Источник один: docs/priemka/priemka.json. Руками правится только он, Excel пересобирается этим скриптом.

    python3 scripts/build_priemka.py                          # пути по умолчанию
    python3 scripts/build_priemka.py <priemka.json> <out.xlsx>

Что собирается (по умолчанию docs/priemka/Приёмка.xlsx):
- лист «Сводка»: как отмечать и таблица по модулям — пунктов, «Да», «Нет», не отмечено (формулами
  по листам модулей), «Проверил», «Дата»; название модуля — ссылка на его лист;
- по листу на модуль: колонки №, Что сделать, Что должно получиться, Да/Нет (выпадающий список),
  Замечание; над таблицей — «Проверил» (C3) и «Дата проверки» (C4), их же показывает сводка; строки групп («Запреты», разделы листа «Администрирование») над своими пунктами;
  номера сквозные по листу; печать альбомом в одну страницу по ширине.

Поля "source" и "decision" листа — внутренние (откуда пункты и каким решением принят лист),
в файл не выводятся.

Проверки (не сошлось — ничего не пишется):
- у листа есть имя (до 31 знака, без []:*?/\\), имена не повторяются;
- у каждого пункта заполнены "do" и "expect"; в листе хотя бы один пункт;
- в выводимом тексте нет внутренних кодов (P15-R3, ПРМ-, ADR-, ТЗ 20 и т. п.).
"""
import json
import re
import sys
from pathlib import Path

from openpyxl import Workbook
from openpyxl.formatting.rule import CellIsRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'docs/priemka/priemka.json'
OUT = ROOT / 'docs/priemka/Приёмка.xlsx'

INTERNAL = re.compile(r'\b(P\d+-R\d+|ПРМ-\d+|ADR-\d+|ТЗ \d+|P\d+-\d+)\b')

BLUE = '006AF5'
INK = '192434'
HEAD_FILL = PatternFill('solid', fgColor='E4E8EE')
GROUP_FILL = PatternFill('solid', fgColor='F5F7FA')
YES_FILL = PatternFill('solid', fgColor='DDF2E4')
NO_FILL = PatternFill('solid', fgColor='FCE6E6')
THIN = Side(style='thin', color='C9D0DA')
BOX = Border(left=THIN, right=THIN, top=THIN, bottom=THIN)
WRAP = Alignment(wrap_text=True, vertical='top')
CENTER = Alignment(horizontal='center', vertical='top', wrap_text=True)

COLS = [('№', 5), ('Что сделать', 52), ('Что должно получиться', 56), ('Да / Нет', 10), ('Замечание', 40)]
FIRST_ROW = 6  # строка заголовка таблицы на листе модуля


def check(data):
    errors = []
    names = set()
    for s in data.get('sheets', []):
        name = s.get('sheet', '')
        if not name or len(name) > 31 or re.search(r'[\[\]:*?/\\]', name):
            errors.append(f'плохое имя листа: {name!r}')
        if name in names:
            errors.append(f'лист повторяется: {name}')
        names.add(name)
        n = 0
        for g in s.get('groups', []):
            texts = [g.get('title') or '']
            for it in g.get('items', []):
                n += 1
                if not it.get('do') or not it.get('expect'):
                    errors.append(f'{name}, пункт {n}: пустое «что сделать» или «что должно получиться»')
                texts += [it.get('do', ''), it.get('expect', '')]
            for t in texts:
                m = INTERNAL.search(t)
                if m:
                    errors.append(f'{name}: внутренний код «{m.group(0)}» в тексте: {t}')
        if n == 0:
            errors.append(f'{name}: нет пунктов')
    if not data.get('sheets'):
        errors.append('нет листов')
    return errors


def module_sheet(wb, s):
    ws = wb.create_sheet(s['sheet'])
    ws['A1'] = s['sheet']
    ws['A1'].font = Font(size=14, bold=True, color=INK)
    ws['A2'] = 'Список проверок для окончательной приёмки'
    ws['A2'].font = Font(italic=True, color='5A6573')
    ws['B3'] = 'Проверил (ФИО, должность):'
    ws['B4'] = 'Дата проверки:'
    for c in ('B3', 'B4'):
        ws[c].font = Font(bold=True, color=INK)
        ws[c].alignment = Alignment(horizontal='right')
    for c in ('C3', 'C4'):
        ws[c].border = Border(bottom=THIN)
    ws['A5'] = '← к сводке'
    ws['A5'].hyperlink = "#'Сводка'!A1"
    ws['A5'].font = Font(color=BLUE, underline='single')

    for i, (title, width) in enumerate(COLS, start=1):
        cell = ws.cell(FIRST_ROW, i, title)
        cell.font = Font(bold=True, color=INK)
        cell.fill = HEAD_FILL
        cell.border = BOX
        cell.alignment = CENTER
        ws.column_dimensions[cell.column_letter].width = width

    row, n = FIRST_ROW + 1, 0
    for g in s['groups']:
        if g.get('title'):
            title = g['title']
            if title == 'Запреты':
                title = 'Запреты — система не должна этого позволять'
            ws.cell(row, 1, title).font = Font(bold=True, color=INK)
            for c in range(1, 6):
                ws.cell(row, c).fill = GROUP_FILL
                ws.cell(row, c).border = BOX
            ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=5)
            row += 1
        for it in g['items']:
            n += 1
            vals = [n, it['do'], it['expect'], None, None]
            for c, v in enumerate(vals, start=1):
                cell = ws.cell(row, c, v)
                cell.border = BOX
                cell.alignment = CENTER if c in (1, 4) else WRAP
            row += 1
    last = row - 1

    rng = f'D{FIRST_ROW + 1}:D{last}'
    dv = DataValidation(type='list', formula1='"Да,Нет"', allow_blank=True,
                        error='Выберите «Да» или «Нет»', errorTitle='Отметка')
    ws.add_data_validation(dv)
    dv.add(rng)
    ws.conditional_formatting.add(rng, CellIsRule(operator='equal', formula=['"Да"'], fill=YES_FILL))
    ws.conditional_formatting.add(rng, CellIsRule(operator='equal', formula=['"Нет"'], fill=NO_FILL))

    ws.freeze_panes = ws.cell(FIRST_ROW + 1, 1)
    ws.print_title_rows = f'{FIRST_ROW}:{FIRST_ROW}'
    ws.page_setup.orientation = 'landscape'
    ws.page_setup.paperSize = ws.PAPERSIZE_A4
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.oddFooter.center.text = f'{s["sheet"]} — стр. &P из &N'
    return n, rng


def summary_sheet(ws, data, ranges):
    ws.title = 'Сводка'
    ws['A1'] = data['title']
    ws['A1'].font = Font(size=14, bold=True, color=INK)
    row = 3
    ws.cell(row, 1, 'Как отмечать').font = Font(bold=True, color=INK)
    for line in data['how']:
        row += 1
        ws.cell(row, 1, line).alignment = Alignment(wrap_text=False)
    row += 2
    head = ['№', 'Модуль', 'Пунктов', 'Да', 'Нет', 'Не отмечено', 'Проверил', 'Дата']
    widths = [5, 30, 10, 8, 8, 13, 30, 12]
    for i, (h, w) in enumerate(zip(head, widths), start=1):
        cell = ws.cell(row, i, h)
        cell.font = Font(bold=True, color=INK)
        cell.fill = HEAD_FILL
        cell.border = BOX
        cell.alignment = CENTER
        ws.column_dimensions[cell.column_letter].width = w
    top = row + 1
    for k, (s, (n, rng)) in enumerate(zip(data['sheets'], ranges), start=1):
        row += 1
        ref = f"'{s['sheet']}'!{rng}"
        who, when = f"'{s['sheet']}'!C3", f"'{s['sheet']}'!C4"
        vals = [k, s['sheet'], n, f'=COUNTIF({ref},"Да")', f'=COUNTIF({ref},"Нет")',
                f'=C{row}-D{row}-E{row}', f'=IF({who}="","",{who})', f'=IF({when}="","",{when})']
        for c, v in enumerate(vals, start=1):
            cell = ws.cell(row, c, v)
            cell.border = BOX
            cell.alignment = CENTER if c != 2 and c != 7 else WRAP
        link = ws.cell(row, 2)
        link.hyperlink = f"#'{s['sheet']}'!A1"
        link.font = Font(color=BLUE, underline='single')
    row += 1
    ws.cell(row, 2, 'Итого').font = Font(bold=True, color=INK)
    for c, col in ((3, 'C'), (4, 'D'), (5, 'E'), (6, 'F')):
        cell = ws.cell(row, c, f'=SUM({col}{top}:{col}{row - 1})')
        cell.font = Font(bold=True, color=INK)
        cell.alignment = CENTER
        cell.border = BOX
    ws.cell(row, 1).border = BOX
    ws.cell(row, 2).border = BOX
    ws.conditional_formatting.add(f'E{top}:E{row}', CellIsRule(operator='greaterThan', formula=['0'], fill=NO_FILL))
    ws.page_setup.orientation = 'landscape'
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True


def main(argv):
    src = Path(argv[1]) if len(argv) > 1 else SRC
    out = Path(argv[2]) if len(argv) > 2 else OUT
    data = json.loads(src.read_text(encoding='utf-8'))
    errors = check(data)
    if errors:
        print('Ошибки, файл не записан:')
        for e in errors:
            print(' -', e)
        return 1
    wb = Workbook()
    summary = wb.active
    ranges = [module_sheet(wb, s) for s in data['sheets']]
    summary_sheet(summary, data, ranges)
    wb.save(out)
    total = sum(n for n, _ in ranges)
    print(f'{out}: листов модулей {len(ranges)}, пунктов {total}')
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
