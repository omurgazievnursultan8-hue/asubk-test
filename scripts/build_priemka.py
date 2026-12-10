"""Собирает список проверок для окончательной приёмки модулей.

Источник листов модулей один: docs/priemka/priemka.json. Строки листов перечней берутся из самих перечней:
docs/perechen-otchetov/perechen.json и docs/perechen-plitok/plitki.json (только читаются). Руками правятся
только JSON-файлы, Excel пересобирается этим скриптом — и после правки перечней тоже.

    python3 scripts/build_priemka.py                          # пути по умолчанию
    python3 scripts/build_priemka.py <priemka.json> <out.xlsx>

Что собирается (по умолчанию docs/priemka/Приёмка.xlsx), листы — в порядке "sheets" из priemka.json:
- лист «Сводка»: как отмечать и таблица по листам — пунктов, «Да», «Нет», не отмечено (формулами
  по колонке «Да / Нет» каждого листа), «Проверил», «Дата»; название листа — ссылка на него;
- лист модуля (у листа есть "groups"): колонки №, Что сделать, Что должно получиться, Да/Нет (выпадающий
  список), Замечание; над таблицей — «Проверил» (C3) и «Дата проверки» (C4), их же показывает сводка,
  и блок «Кто нужен» из "who": сколько учётных записей, по строке на роль — что она делает на листе,
  пояснения "note" и правило «пункт без названной роли выполняет первая роль списка»;
  строки групп («Запреты») над своими пунктами; номера сквозные по листу;
- лист перечня (у листа есть "list" и "how" — инструкция над таблицей, одна на все строки):
  "list": "отчёты" — «Отчёты перечня»: строка на каждый отчёт перечня отчётов и на каждый его вид (бланки
  и требования не входят); порядок и группы — как в Перечень.xlsx (группы по "groups", внутри — порядок
  "rows", вид сразу под своим отчётом); колонки №, Отчёт, Да/Нет, Замечание; у вида — лист образца
  «Вид N», как его называет build_perechen.py;
  "list": "плитки" — «Плитки»: строка на каждую плитку, которую печатает «Перечень плиток.xlsx» (плитка на
  экране роли; плитки только каталога, catalogOnly, не входят); порядок — как на экранах: роль по списку
  "roles", внутри — место в раскладке, плитка нескольких ролей — по первой; колонки №, Роль · секция
  (все места плитки), Плитка, Да/Нет, Замечание;
  шапка «Проверил»/«Дата» и выпадающий «Да / Нет» — как у листов модулей;
- печать альбомом в одну страницу по ширине.

Поля "source" и "decision" листа — внутренние (откуда пункты и каким решением принят лист),
в файл не выводятся.

Проверки (не сошлось — ничего не пишется):
- у листа есть имя (до 31 знака, без []:*?/\\), имена не повторяются;
- лист модуля: у каждого пункта заполнены "do" и "expect"; хотя бы один пункт; есть "who" — хотя бы одна
  роль, у каждой непустые "role" и "does", роли не повторяются, "n" (учётных записей роли, по умолчанию 1)
  и "accounts" (всего, если не равно сумме "n") — целые от 1, "note" — список непустых строк;
- лист перечня: вид перечня известен, инструкция "how" — непустой список строк, "groups" нет;
  источник читается (файл есть, JSON разобран, нужные поля на месте); строк хотя бы одна;
  у отчёта перечня есть группа из "groups", вид идёт после своего отчёта; у плитки — роль из "roles";
- в выводимом тексте нет внутренних кодов (P15-R3, ПРМ-, ADR-, ТЗ 20 и т. п.).
"""
import json
import math
import re
import sys
from pathlib import Path

from openpyxl import Workbook
from openpyxl.formatting.rule import CellIsRule
from openpyxl.styles import Alignment, Border, Font, PatternFill, Side
from openpyxl.utils import get_column_letter
from openpyxl.worksheet.datavalidation import DataValidation

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'docs/priemka/priemka.json'
OUT = ROOT / 'docs/priemka/Приёмка.xlsx'
PERECHEN = ROOT / 'docs/perechen-otchetov/perechen.json'
PLITKI = ROOT / 'docs/perechen-plitok/plitki.json'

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

# Колонки листов: (заголовок, ширина); колонка «Да / Нет» — по заголовку.
YES_NO = 'Да / Нет'
MODULE_COLS = [('№', 5), ('Что сделать', 52), ('Что должно получиться', 56), (YES_NO, 10), ('Замечание', 40)]
LIST_COLS = {
    'отчёты': [('№', 9), ('Отчёт', 72), (YES_NO, 10), ('Замечание', 50)],
    'плитки': [('№', 8), ('Роль · секция', 44), ('Плитка', 44), (YES_NO, 10), ('Замечание', 40)],
}
FIRST_ROW = 6  # первая строка под шапкой: блок «Кто нужен» листа модуля, инструкция листа перечня


class SourceError(Exception):
    """Источник листа перечня не читается или не сходится."""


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
        if 'list' in s:
            if s['list'] not in LIST_COLS:
                errors.append(f'{name}: неизвестный вид перечня {s["list"]!r}')
            if 'groups' in s:
                errors.append(f'{name}: у листа перечня нет "groups" — строки берутся из перечня')
            how = s.get('how')
            if not how or not isinstance(how, list) or not all(isinstance(t, str) and t.strip() for t in how):
                errors.append(f'{name}: нет инструкции "how" над таблицей')
            for t in how or []:
                m = INTERNAL.search(t) if isinstance(t, str) else None
                if m:
                    errors.append(f'{name}: внутренний код «{m.group(0)}» в тексте: {t}')
            continue
        errors += [f'{name}: {e}' for e in check_who(s.get('who'))]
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


def is_count(v):
    return isinstance(v, int) and not isinstance(v, bool) and v >= 1


def check_who(who):
    """Ошибки блока «Кто нужен» листа модуля."""
    if not isinstance(who, dict) or not isinstance(who.get('roles'), list) or not who['roles']:
        return ['нет "who" с ролями — над таблицей не сказано, какие учётные записи нужны']
    errors, seen, texts = [], set(), []
    for r in who['roles']:
        role, does = (r.get('role'), r.get('does')) if isinstance(r, dict) else (None, None)
        if not (isinstance(role, str) and role.strip() and isinstance(does, str) and does.strip()):
            errors.append(f'роль без "role" или "does": {r!r}')
            continue
        if role in seen:
            errors.append(f'роль повторяется: {role}')
        seen.add(role)
        if 'n' in r and not is_count(r['n']):
            errors.append(f'{role}: "n" — целое от 1')
        texts += [role, does]
    if 'accounts' in who and not is_count(who['accounts']):
        errors.append('"accounts" — целое от 1')
    note = who.get('note', [])
    if not isinstance(note, list) or not all(isinstance(t, str) and t.strip() for t in note):
        errors.append('"note" — список непустых строк')
    else:
        texts += note
    for t in texts:
        m = INTERNAL.search(t)
        if m:
            errors.append(f'внутренний код «{m.group(0)}» в «Кто нужен»: {t}')
    return errors


def accounts_phrase(n):
    """2 → «2 учётные записи»."""
    if n % 10 == 1 and n % 100 != 11:
        word = 'учётная запись'
    elif n % 10 in (2, 3, 4) and n % 100 not in (12, 13, 14):
        word = 'учётные записи'
    else:
        word = 'учётных записей'
    return f'{n} {word}'


def who_lines(who):
    """Строки блока «Кто нужен»: [(текст, жирный ли)]."""
    total = who.get('accounts') or sum(r.get('n', 1) for r in who['roles'])
    lines = [(f'Кто нужен — {accounts_phrase(total)}', True)]
    for r in who['roles']:
        n = r.get('n', 1)
        many = f' ({accounts_phrase(n)})' if n > 1 else ''
        lines.append((f'• {r["role"]}{many} — {r["does"]}', False))
    lines += [(t, False) for t in who.get('note', [])]
    lines.append((f'Где роль в пункте не названа, пункт выполняет первая роль списка — {who["roles"][0]["role"]}.',
                  False))
    return lines


def read_json(path):
    try:
        return json.loads(Path(path).read_text(encoding='utf-8'))
    except (OSError, ValueError) as e:
        raise SourceError(f'{path}: не читается — {e}') from e


def report_groups(path):
    """Отчёты перечня и их виды: [(группа, [(номер, название)])] в порядке Перечень.xlsx."""
    data = read_json(path)
    try:
        groups, rows = data['groups'], data['rows']
        forms = {}
        for i, r in enumerate(rows, 1):
            rid = r['id']
            if r.get('vid'):
                if rid not in forms:
                    raise SourceError(f'{path}: строка {i} — вид «{r["vid"]}» раньше своего отчёта {rid}')
                forms[rid].append(r)
            else:
                if rid in forms:
                    raise SourceError(f'{path}: строка {i} — у {rid} вторая главная строка')
                forms[rid] = [r]
        reports = [rid for rid, rs in forms.items() if rs[0]['part'] == 'отчёт']
        for rid in reports:
            if forms[rid][0].get('group') not in groups:
                raise SourceError(f'{path}: у отчёта {rid} группа не из "groups"')
        pos = {rid: i for i, rid in enumerate(forms)}
        reports.sort(key=lambda rid: (groups.index(forms[rid][0]['group']), pos[rid]))
        out = []
        for rid in reports:
            main, vids = forms[rid][0], forms[rid][1:]
            if not out or out[-1][0] != main['group']:
                out.append((main['group'], []))
            out[-1][1].append((rid, main['name']))
            for n, v in enumerate(vids, 1):
                out[-1][1].append((rid, f'вид «{v["vid"]}» (образец — лист «Вид {n}»)'))
    except (KeyError, TypeError, AttributeError) as e:
        raise SourceError(f'{path}: нет нужного поля — {e!r}') from e
    return out


def tile_groups(path):
    """Плитки на экранах ролей: [(None, [(номер, роли и секции, название)])] в порядке экранов."""
    data = read_json(path)
    try:
        roles = [r['name'] for r in data['roles']]
        screen = [t for t in data['tiles'] if t.get('where')]
        for t in screen:
            for w in t['where']:
                if w['role'] not in roles:
                    raise SourceError(f'{path}: у {t["id"]} роль «{w["role"]}» не из "roles"')

        def place(w):
            return roles.index(w['role']), w['n']

        screen.sort(key=lambda t: min(place(w) for w in t['where']))
        rows = []
        for t in screen:
            where = '\n'.join(f'{w["role"]} · {w["section"]}' for w in sorted(t['where'], key=place))
            rows.append((t['id'], where, t['name']))
    except (KeyError, TypeError, AttributeError) as e:
        raise SourceError(f'{path}: нет нужного поля — {e!r}') from e
    return [(None, rows)]


LIST_SOURCES = {'отчёты': (report_groups, PERECHEN), 'плитки': (tile_groups, PLITKI)}


def list_rows(data):
    """Строки листов перечней по имени листа; ошибки — списком."""
    out, errors = {}, []
    for s in data['sheets']:
        if 'list' not in s:
            continue
        func, path = LIST_SOURCES[s['list']]
        try:
            groups = func(path)
        except SourceError as e:
            errors.append(f'{s["sheet"]}: {e}')
            continue
        if not any(rows for _, rows in groups):
            errors.append(f'{s["sheet"]}: в {path} нет ни одной строки')
        for _, rows in groups:
            for row in rows:
                for t in row:
                    m = INTERNAL.search(t)
                    if m:
                        errors.append(f'{s["sheet"]}: внутренний код «{m.group(0)}» в строке {row[0]}')
        out[s['sheet']] = groups
    return out, errors


def sheet_head(ws, title, cols, merge_input=False):
    """Шапка листа: название, «Проверил» (C3) и «Дата проверки» (C4), ссылка к сводке; ширина колонок."""
    ws['A1'] = title
    ws['A1'].font = Font(size=14, bold=True, color=INK)
    ws['A2'] = 'Список проверок для окончательной приёмки'
    ws['A2'].font = Font(italic=True, color='5A6573')
    ws['B3'] = 'Проверил (ФИО, должность):'
    ws['B4'] = 'Дата проверки:'
    for c in ('B3', 'B4'):
        ws[c].font = Font(bold=True, color=INK)
        ws[c].alignment = Alignment(horizontal='right')
    for r in (3, 4):
        last = 4 if merge_input else 3
        for c in range(3, last + 1):
            ws.cell(r, c).border = Border(bottom=THIN)
        if merge_input:
            ws.merge_cells(start_row=r, start_column=3, end_row=r, end_column=last)
    ws['A5'] = '← к сводке'
    ws['A5'].hyperlink = "#'Сводка'!A1"
    ws['A5'].font = Font(color=BLUE, underline='single')
    for i, (_, width) in enumerate(cols, start=1):
        ws.column_dimensions[get_column_letter(i)].width = width


def table_header(ws, row, cols):
    for i, (title, _) in enumerate(cols, start=1):
        cell = ws.cell(row, i, title)
        cell.font = Font(bold=True, color=INK)
        cell.fill = HEAD_FILL
        cell.border = BOX
        cell.alignment = CENTER


def group_row(ws, row, title, ncols):
    ws.cell(row, 1, title).font = Font(bold=True, color=INK)
    for c in range(1, ncols + 1):
        ws.cell(row, c).fill = GROUP_FILL
        ws.cell(row, c).border = BOX
    ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=ncols)


def finish(ws, title, cols, head, last, freeze=True):
    """Выпадающий «Да / Нет» с заливкой, закрепление шапки, печать; возвращает диапазон отметок.

    Лист модуля не закрепляется (freeze=False): над его таблицей блок «Кто нужен» до полутора десятков строк,
    закреплённый вместе с ним, он занял бы пол-экрана. Шапка таблицы повторяется при печати всегда.
    """
    col = get_column_letter([t for t, _ in cols].index(YES_NO) + 1)
    rng = f'{col}{head + 1}:{col}{last}'
    dv = DataValidation(type='list', formula1='"Да,Нет"', allow_blank=True,
                        error='Выберите «Да» или «Нет»', errorTitle='Отметка')
    ws.add_data_validation(dv)
    dv.add(rng)
    ws.conditional_formatting.add(rng, CellIsRule(operator='equal', formula=['"Да"'], fill=YES_FILL))
    ws.conditional_formatting.add(rng, CellIsRule(operator='equal', formula=['"Нет"'], fill=NO_FILL))

    if freeze:
        ws.freeze_panes = ws.cell(head + 1, 1)
    ws.print_title_rows = f'{head}:{head}'
    ws.page_setup.orientation = 'landscape'
    ws.page_setup.paperSize = ws.PAPERSIZE_A4
    ws.page_setup.fitToWidth = 1
    ws.page_setup.fitToHeight = 0
    ws.sheet_properties.pageSetUpPr.fitToPage = True
    ws.oddFooter.center.text = f'{title} — стр. &P из &N'
    return rng


def module_sheet(wb, s):
    ws = wb.create_sheet(s['sheet'])
    sheet_head(ws, s['sheet'], MODULE_COLS)
    ncols = len(MODULE_COLS)
    width = sum(w for _, w in MODULE_COLS)
    row = FIRST_ROW
    for text, bold in who_lines(s['who']):
        cell = ws.cell(row, 1, text)
        cell.alignment = Alignment(wrap_text=True, vertical='top')
        cell.font = Font(bold=bold, color=INK)
        ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=ncols)
        ws.row_dimensions[row].height = 15 * max(1, math.ceil(len(text) * 1.1 / width))
        row += 1
    head = row + 1
    table_header(ws, head, MODULE_COLS)

    row, n = head + 1, 0
    for g in s['groups']:
        if g.get('title'):
            title = g['title']
            if title == 'Запреты':
                title = 'Запреты — система не должна этого позволять'
            group_row(ws, row, title, ncols)
            row += 1
        for it in g['items']:
            n += 1
            vals = [n, it['do'], it['expect'], None, None]
            for c, v in enumerate(vals, start=1):
                cell = ws.cell(row, c, v)
                cell.border = BOX
                cell.alignment = CENTER if c in (1, 4) else WRAP
            row += 1
    return n, finish(ws, s['sheet'], MODULE_COLS, head, row - 1, freeze=False)


def list_sheet(wb, s, groups):
    """Лист перечня: инструкция над таблицей и строка на отчёт или плитку из перечня."""
    cols = LIST_COLS[s['list']]
    ncols = len(cols)
    ws = wb.create_sheet(s['sheet'])
    sheet_head(ws, s['sheet'], cols, merge_input=True)
    width = sum(w for _, w in cols)
    row = FIRST_ROW
    for line in s['how']:
        cell = ws.cell(row, 1, line)
        cell.alignment = Alignment(wrap_text=True, vertical='top')
        ws.merge_cells(start_row=row, start_column=1, end_row=row, end_column=ncols)
        ws.row_dimensions[row].height = 15 * max(1, math.ceil(len(line) * 1.1 / width))
        row += 1
    head = row + 1
    table_header(ws, head, cols)

    row, n = head + 1, 0
    for title, rows in groups:
        if title:
            group_row(ws, row, title, ncols)
            row += 1
        for vals in rows:
            n += 1
            for c, v in enumerate(list(vals) + [None, None], start=1):
                cell = ws.cell(row, c, v)
                cell.border = BOX
                cell.alignment = CENTER if cols[c - 1][0] in ('№', YES_NO) else WRAP
            row += 1
    return n, finish(ws, s['sheet'], cols, head, row - 1)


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
    head = ['№', 'Лист', 'Пунктов', 'Да', 'Нет', 'Не отмечено', 'Проверил', 'Дата']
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
    lists = {}
    if not errors:
        lists, errors = list_rows(data)
    if errors:
        print('Ошибки, файл не записан:')
        for e in errors:
            print(' -', e)
        return 1
    wb = Workbook()
    summary = wb.active
    ranges = [list_sheet(wb, s, lists[s['sheet']]) if 'list' in s else module_sheet(wb, s)
              for s in data['sheets']]
    summary_sheet(summary, data, ranges)
    wb.save(out)
    mods = [n for s, (n, _) in zip(data['sheets'], ranges) if 'list' not in s]
    rows = {s['sheet']: n for s, (n, _) in zip(data['sheets'], ranges) if 'list' in s}
    print(f'{out}: листов модулей {len(mods)}, пунктов {sum(mods)}; листов перечней {len(rows)}, строк в них: '
          + ', '.join(f'«{k}» — {v}' for k, v in rows.items()))
    return 0


if __name__ == '__main__':
    sys.exit(main(sys.argv))
