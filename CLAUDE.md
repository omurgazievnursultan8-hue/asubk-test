# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this repo is (and is NOT)

This is a **coordination, QA, and documentation workspace** for the **ASUBK Credit
Module** — NOT the application source. The actual app is a separate codebase
(repo URL is still TBD in `references.md`).

There are **two live systems**, and most confusion comes from mixing them up:

- **New app (target, "to-be").** https://fkftest.okmot.kg/ — **Jmix-on-Vaadin** Java SPA,
  Russian-language, test env only. Login at `/login`, creds `admin` / `admin`.
- **Legacy app (predecessor, "as-is").** http://85.113.29.29:8080/ — the old FKF/ASUBK
  system it replaces. Different stack, different vendor. **No login script and no
  credentials in this repo** — the session lives in the user's real Chrome profile
  (user: Сламкулов А.О., `/user/1/details`). Surveyed to build a "было → стало" baseline
  so nothing is lost in the rewrite; the survey lives in `requirements/legacy/`
  (`00-plan.md` = nav map + phase table).

Work here = inspect the running apps, document what they do, log defects, and
write improvement proposals for the dev team. You generally do not write app code.

## Two systems, two browsers

|  | new app | legacy app |
|--|---------|-----------|
| host | `fkftest.okmot.kg` | `85.113.29.29:8080` |
| driven by | **Playwright** — `scripts/inspect/*.mjs`, profile `.auth/profile` | **MCP `claude-in-chrome`** — the user's already-logged-in Chrome |
| scripts | ~180 | **none — do not write any** |

Legacy gotcha (E2E-11): jQuery handlers in the legacy app **ignore a synthetic `.click()`**
— several buttons (e.g. «Претензия» in РАСЧЕТЫ) only fire on a real mouse click via the
`computer` tool. This is an automation artifact, not a product defect.

## The core workflow

Phase-by-phase end-to-end QA of the credit lifecycle (gov decision → loan program →
applications/commissions → borrowers → loans → … → debt collection). For each phase:

1. **Inspect** the live app with a Playwright script in `scripts/inspect/*.mjs`.
2. **Document** the feature in `requirements/features/<NN>-<name>.md`.
3. **Log defects** in `notes/qa-findings.md` (IDs `Pn-NN`).
4. **Write recommendations** as backlog tasks in `TODO.md` (IDs `Pn-Rn`).
5. Sometimes **mock up** a proposed UI as a self-contained HTML file in `mockups/`
   (ASUBK gov-blue design system) to hand to the dev team.

Track state in `STATUS.md`; `README.md` maps which file holds what.

## Conventions that aren't obvious

- **Numbering:** each phase has two independent counters — `Pn-NN` for defects
  (in `qa-findings.md`) and `Pn-Rn` for recommendations (in `TODO.md`). Phase 1
  recommendations are the legacy `R1–R7` form; later phases use `P2-R*`, `P3-R*`, …
- **`Pn` is overloaded — do not merge the counters.** In `requirements/legacy/*`,
  `P1…P13` numbers the **modules of the OLD system** (P1 Заёмщики · P2 Кредиты ·
  P3 Погашения · P4 Залог · P5 Взыскание · P8 Физлица/Организации · P11 Прочее ·
  P12 Справочники; P6/P7/P9/P10/P13 are out of scope). In `qa-findings.md` / `TODO.md`,
  `Pn-NN` / `Pn-Rn` numbers the **phases of the NEW app**. Same prefix, unrelated meaning.
- **Legacy defect IDs.** Per-phase legacy defects are prose ("Дефекты-кандидаты" at the end
  of each `requirements/legacy/NN-*.md`) and have no IDs. The only numbered ones are
  **`E2E-01…E2E-14`** in `requirements/legacy/20-e2e-cycle-plan.md`. They are **not yet
  folded into `notes/qa-findings.md`** — when porting them, keep an `E2E-` prefix so they
  never collide with the new app's `Pn-NN`.
- **Severity scale** (used in `qa-findings.md` and TODO priorities): 🔴 blocker ·
  🟠 major · 🟡 minor · 🔵 cosmetic. TODO priority chips: 🔴 Высокий / 🟡 Средний / 🟢 Низкий.
- **`TODO.md` is written in Russian and is the single source of truth.** It is
  synced one-way to a shared Google Sheet (see below) — never hand-edit the Sheet.
- **Exception since 02.08.2026 — dev task statements.** For task files written to
  `docs/tasks/FORMAT.md` (new format, JSON island), the **HTML is the source of the
  statement** — model, rules, acceptance, boundaries live only there; `TODO.md` keeps a
  registry line per task (ID, title, priority, status). IDs must match 1:1, enforced by
  `scripts/check_tasks.py`. The eight files handed over before that date are frozen
  legacy and are not converted; a module reworked in substance is reissued whole under
  the same filename.
- **Format 3 since 23.10.2026 (`FORMAT.md` §11, reports first).** The **ТЗ** (JSON island
  `tz-data`, numbered points) is the only specification; the task file is just the build
  plan — each card lists the points it closes and the checks that prove them. No reasons,
  traps, history, metaphors (шов, паспорт, провал…) or internal codes (ИО-, ПВ-, ADR-…) in
  the package; where a point came from lives in the internal `<NN>-<module>-trace.md`.
  Reissued modules continue their numbering (`P23-R54…`); old registry lines close as
  `— заменена: P23-Rn` or `— снята: <причина>`.
- **Locating an ID: run `scripts/find.py`, don't grep the tree.** `python3 scripts/find.py P15-R33`
  returns the definition line and every mention as `file:line` in ~0.5s. Read only those lines —
  `TODO.md` is 500 KB and the task HTMLs run to 4000+ lines, so opening one to find a single ID
  is the expensive mistake this script exists to prevent. `--list P15` enumerates a whole prefix.
  IDs reported as «без определения» are real dangling references, not parser misses.
- Every claim about app behavior should be backed by an in-app verification; cite
  the inspection script and date (e.g. "проверено 2026-06-19, `scripts/inspect/...`").
- When you edit `STATUS.md`, update its "Last updated" date line.

## Commands

```bash
# Inspect the live app (Playwright via playwright-core + system Chrome).
# Each script self-logs in and reuses the auth profile under .auth/profile.
node scripts/inspect/login.mjs            # template: login + screenshot a route
OK_USER=admin OK_PASS=admin node scripts/inspect/<name>.mjs   # creds overridable via env

# Annotate screenshots (box UI text + English label). Edit the script, then run.
python3 scripts/annotate.py               # reads/writes files in screenshots/

# Push TODO.md -> Google Sheet (Russian, one tab per section).
python3 scripts/sync_todos.py             # live push
python3 scripts/sync_todos.py --dry-run   # preview rows, no network

# Render a TZ (техзадание) section to a self-contained HTML page
# (gov-blue design system, sticky sidebar nav auto-built from h2/h3).
python3 scripts/build_tz_html.py requirements/tz/03-zayavka-komissiya.md [out.html]

# Rebuild the statistics fields page for developers: storage logic plus every column of
# the 11 stat_row_* tables and 18 service tables, explained field by field. Built from
# mockups/statistics/ASUBK-statistika-fizschema.md (columns) + ASUBK-statistika-polya.md
# (what/why per field). Fails and writes nothing if any column is undescribed or described
# twice. Rerun after every edit to either file; a new schema column needs a dictionary line.
python3 scripts/build_stat_fields.py      # -> mockups/statistics/statistics-fields.html

# Rebuild the list of reports for the final act (Перечень.xlsx: one sheet, Отчёты; plus a sample xlsx
# per report in obrazcy/) from its one source docs/perechen-otchetov/perechen.json. Blanks, rules,
# basis, acceptance, the control set and «вне перечня» stay in the JSON and are not written to the file.
# Fails and writes nothing on a bad row or card.
python3 scripts/build_perechen.py         # -> docs/perechen-otchetov/Перечень.xlsx + obrazcy/
python3 scripts/build_perechen.py --no-samples   # xlsx only
python3 scripts/build_perechen.py --only=ФО-01,ФО-02   # rebuild only these samples, keep the rest

# Replace one card in perechen.json as text, without reformatting the file; refuses to write if anything
# else changed. Reports are grilled one per session with the /grill-otchet skill (standard: its standart.md).
python3 scripts/put_card.py ФО-02 --dump card.json                      # current card -> file
python3 scripts/put_card.py ФО-02 card.json [--name "…"] [--note "…"]   # file -> card (+ row name/note)
python3 scripts/put_card.py "ФО-04|Вид" --shows "…" --to "…" --old "…"   # row fields of the form or its view

# Rebuild the dashboard tile list for the final act (appendix to ТЗ 24) from its one source
# docs/perechen-plitok/plitki.json. Sheet «Плитки»: role → section → tiles in four columns (№, Плитка, Что показывает,
# Откуда); sheet «Отчёты плиток»: the live ОП-NN only. Tile and report numbers are permanent, retired ones are never reused.
# Reconciles with the mockup via node (scripts/perechen_plitok_maket.mjs): tiles, names, report/queue, second number,
# traffic-light thresholds, shift base, default view kinds, params, role layouts; reads the report cards in perechen.json
# (read-only): a tile's column and slice must be in the ФО card or in its request. Also checks the totals in `expect`
# (70 tiles, 78 rows, 11 reports), a non-empty phrase, a threshold in the phrase equal to the tile's. Tiles with catalogOnly
# (ПЛ-86…91) are reconciled but not printed. Fails and writes nothing on a mismatch. Rerun after editing plitki.json,
# the mockup's tiles/layouts, or a card that tiles stand on.
python3 scripts/build_perechen_plitok.py  # -> docs/perechen-plitok/Перечень плиток.xlsx

# Rebuild the acceptance checklist for staff (one sheet per module + «Сводка» counting Да/Нет by formulas)
# from its one source docs/priemka/priemka.json. Fails and writes nothing on an empty item or an internal code
# (P15-R3, ПРМ-, ADR-…) in printed text. Decisions behind it: notes/2026-12-07-spisok-priemki.md.
python3 scripts/build_priemka.py          # -> docs/priemka/Приёмка.xlsx

# Rebuild the minimal acceptance list (25 modules, main path only, 156 items) from its one source
# notes/2026-12-16-minimalnaya-priemka.md; marks and remarks are prefilled from the note's «Стенд» column.
# Fails and writes nothing if a sheet's counts differ from the note's «Сводка» table or an internal code (МГР-1…) leaks.
python3 scripts/build_priemka_min.py      # -> docs/priemka/Приёмка-минимум.xlsx

# Validate dev task files against docs/tasks/FORMAT.md before handing them over.
python3 scripts/check_tasks.py                       # all files that carry a JSON island
python3 scripts/check_tasks.py docs/tasks/<file>.html
# Format 3 files are checked together with their ТЗ (from meta.package) and trace file.
python3 scripts/check_tasks.py --handover            # format 3 at handover: mockNote fails too

# Format 3 pages: the JSON island is the source, the rest is a shared shell
# (docs/tasks/f3/{tz,tasks}-template.html). Hand-edit only the island.
python3 scripts/f3_page.py tz requirements/tz/20-otchetnost.html --island tz.json  # build from JSON
python3 scripts/f3_page.py tz requirements/tz/20-otchetnost.html                   # re-shell, island untouched
# The task page also embeds a ТЗ snapshot (#tz-snapshot) so cards show their points' text.
# Rebuild it after every ТЗ edit — check_tasks.py fails a stale snapshot.
python3 scripts/f3_page.py tasks docs/tasks/p23-otchetnost-tasks.html

# Validate every «п. NN» citation against the Порядок redaction in force
# (№41 of 06.07.2026, docs/normativ/). Fails on points that no longer exist.
python3 scripts/check_points.py            # report + exit 1 on dead citations
python3 scripts/check_points.py --strict   # moved-but-existing points fail too
python3 scripts/check_points.py --map      # the renumbering table
python3 scripts/check_points.py --list     # points parsed out of the source

# Find where an ID lives instead of grepping the tree or reading whole files.
# 651 IDs (P2-R1, P1-12, E2E-09, ADR-0004, Г-26) across 328 .md and 48 .html.
python3 scripts/find.py P15-R33            # definition + every mention, file:line
python3 scripts/find.py "неосвоенный остаток"   # headings first, then matching files
python3 scripts/find.py --list P15         # every ID under a prefix, with titles
python3 scripts/find.py --build            # regenerate INDEX.md (derived, never hand-edit)
```

`build_tz_html.py` gotcha: the banner kick-line and the routes strip are **hardcoded to
раздел 03** — rendering any other TZ section requires editing the script first.

There is no build/test/lint — this repo holds docs, scripts, and assets only
(`npm test` is a placeholder that errors).

## Gotchas

- **`service-account.json`** (repo root) holds Google credentials for the TODO
  sync. It is git-ignored — never commit it. Sync fails without it. Setup steps
  are in `scripts/README.md`.
- **TODO auto-sync hook:** a `PostToolUse` hook (`scripts/todo_hook.py`, wired in
  the git-ignored `.claude/settings.local.json`) re-syncs the Sheet whenever
  Claude Code edits `TODO.md`. It does NOT fire for edits made in an external
  editor — run the sync manually then. After changing the hook, reopen `/hooks`.
- **`.auth/`** holds the Playwright browser profile and scratch screenshots — git-ignored.
- Inspection scripts target the live test stand; they mutate real test data
  (test records linger because of server-side delete-policy guards). Expect a full
  data reset later, so don't worry about cleaning up created records.
- The module map in `requirements/overview.md` was reconstructed from the running
  app, not from authoritative project docs — treat it as a working draft.
- **The legacy E2E run is already done — read it, don't redo it.** A full credit cycle was
  driven end to end on the legacy stand on 2026-07-12/13 (borrower → decision → loan →
  collateral → guarantor → inspection → disbursement → payments → overdue → collection
  (procedure + 4 phases) → full repayment → closure). Every created id (person-63545,
  debtor-54693, order-734, loan-60540, procedure-68252, phases 84374–84377) is in the
  «Журнал прогона» table of `requirements/legacy/20-e2e-cycle-plan.md`.
- **Six legacy architecture findings** that drive the new design (details in the same file,
  §«ИТОГ ПРОГОНА»): borrower is a thin wrapper over a subject (subject has its own separate
  id); loan terms are versioned but the **payment schedule is typed in by hand** — no
  autogeneration; collateral and guarantee share one "обеспечительный договор" pattern;
  **the outstanding balance is a batch snapshot, not realtime** — it is decoupled from
  payments (E2E-09); collection is 4 levels deep (заёмщик → процедура → фаза → событие);
  closing is manual at every level with **no zero-balance validation** (E2E-13/14 — the
  orphan 0,01 kopeck).
- `screenshots/legacy/` is referenced in the legacy docs but **does not exist** — there are
  no legacy screenshots yet.
- `README.md`, `STATUS.md`, and `requirements/README.md` are **stale**: they do not mention
  `requirements/legacy/` at all (and only partly mention `requirements/tz/`). STATUS.md's
  "Last updated" is 2026-07-12, before the legacy work landed.
