# Приёмка на стенде — учётки, роли, данные (шаг 0, 10.12.2026)

Стенд https://fkftest.okmot.kg/. Пароль всех учёток — `Priemka-2026`; Имя = роль листа, Фамилия «Приёмка».
Учётки заведены под пункты №1–6 каждого листа (короткий прогон); роли, нужные только в №7+, — к шагу 2.
Скрипты: `scripts/inspect/priemka-s0a-*.mjs` (кредитная цепочка), `priemka-s0b-*.mjs` (администрирование, документы,
отчёты), `priemka-s0c-*.mjs` (данные стенда). План — `notes/2026-12-10-plan-priemki-na-stende.md`.

## Кредитная цепочка (агент А)

Базовый набор **B** = `ui-minimal` + `priemka-read-refs` (чтение всего) + `asubk.modules.4` (меню).

| Лист | Роль листа | Логин | Роли стенда | Проверка входа и экрана |
|--|--|--|--|--|
| Заявка, Комиссия, Заёмщик, Кредит, Кураторство | Кредитный специалист | `pr-kredit` | `loan-application-specialist`, `asubk.loan-applications.5`, `asubk.modules.14`, `curatorship-reader` + B | ✅ заявки, кредиты, заёмщики; форма заявки — справочники без отказа |
| Заявка | Сотрудник головного филиала | `pr-golfil` | B + `loan-application-head-office` | ✅ |
| Заявка | Сотрудник отдела рисков | `pr-riski` | B + `loan-application-department` | ✅ |
| Заявка | Сотрудник кредитного отдела | `pr-kredotd` | B + `loan-application-department` | ✅ |
| Заявка | Сотрудник отдела залога | `pr-otdzalog` | B + `loan-application-department` | вход ✅, экран не открыт |
| Комиссия | Член комиссии | `pr-chlen1`, `pr-chlen2` | B + `loan-application-commission` | ✅ / не открыт |
| Комиссия | Председатель комиссии | `pr-predsed` | B + `loan-application-commission` | не открыт |
| Кредит, Платежи, Реструктуризация, Взыскание, Классификация | Куратор (кредитов А/Б/В/С) | `pr-kurator` | B + `restructuring-curator`, `debt-collection-operator`, `curatorship-worker`, `loan-collateral-viewer` | ✅ |
| Платежи | Бухгалтер | `pr-buh` | только B — модульной роли нет | ✅ |
| Залог | Куратор залога | `pr-kurzalog` | B + `loan-collateral-specialist` | ✅ форма — 10 справочников без отказа |
| Залог | Комитет | `pr-komitet` | B + `loan-collateral-committee` | ✅ |
| Реструктуризация | Заключант СРМиК | `pr-srmik` | B + `restructuring-conclusion-srmik` | вход ✅ |
| Реструктуризация | Заключант ДПО | `pr-dpozakl` | B + `restructuring-conclusion-dpo` | ✅ |
| Реструктуризация, Взыскание, Имущество | Секретарь комитета | `pr-sekr` | B + `restructuring-committee-secretary`, `fund-asset-secretary` | частично |
| Взыскание | Сотрудник ДПО | `pr-dpo` | B + `debt-collection-operator` | ✅ |
| Взыскание | Сотрудник ОПК | `pr-opk` | B + `debt-collection-operator` | ✅ |
| Классификация | Кредитный инспектор | `pr-inspektor` | B + `classification-officer` | частично |
| Кураторство | Администратор кураторства | `pr-kuradm` | B + `curatorship-admin` | частично — кнопок правки не видно |
| Кураторство | Заведующий отдела А | `pr-zava` | B + `curatorship-head` | вход ✅ |
| Имущество | Специалист по имуществу | `pr-imush` | B + `fund-asset-specialist` | ✅ форма — 8 справочников без отказа |
| Имущество | Заведующий Сектором по работе с активами | `pr-zavsra` | B + `fund-asset-head` | ✅ |

Ранее (лист «Госрешение»): `pr-admin`, `pr-glavnyy`.

## Администрирование, документы, отчёты (агент Б)

К каждой — `ui-minimal` + `priemka-read-refs`; меню-роль не даётся — переходы по прямым ссылкам (таблица маршрутов ниже).

| Лист | Логин | Роли стенда | Проверка |
|--|--|--|--|
| Оргструктура, Сотрудники | `pr-kadrovik` | `org-structure-hr` | частично: оргструктура ✅ («Роль: кадровик (правка разрешена)»); «Создать» в `/employees`, `/positions`, `/departments` неактивна |
| Сотрудники | `pr-sotr-z` | `loan-application-viewer`, `org-structure-viewer` | ✅; привязан к «Сотрудник #10», «Отдел развития регионов» |
| Документооборот | `pr-registrator` | `docflow-clerk`, `incoming-document-clerk`, `outgoing-doc-admin` | ✅ |
| Документооборот | `pr-ruk-a`, `pr-ruk-b` | `docflow-internal-employee`, `incom-doc-reader`, `outgoing-doc-reader` | ✅, отдела нет |
| Документооборот | `pr-isp-a1`, `pr-isp-a2`, `pr-sotr-v` | `docflow-internal-employee` + `incom-doc-reader` / `outgoing-doc-admin` | ✅, отдела нет |
| Архив | `pr-arhivarius` | `docflow-archivist`, `archivist` | частично: очередь и справочники — исключение «Нужен действующий сотрудник» |
| Архив | `pr-arh-a`, `pr-arh-b`, `pr-arh-v` | `archive-reader`, `docflow-internal-employee` | ❌ `/archive-folders` перекидывает на `/internal-documents` |
| Задания | `pr-zav-r` | `tasks-user`, `curatorship-head` | ✅, отдела нет |
| Задания | `pr-r-a`, `pr-r-b`, `pr-r-v` | `tasks-user` | ✅, отдела нет |
| Задания | `pr-kur-p` | `tasks-user`, `curatorship-worker`, `debt-collection-viewer` | ✅, куратором кредита П не назначен |
| Отчётность | `pr-otch-vse` | `fo-portfolio-reports`, `report-run`, `flowui-filter` | ✅ каталог ФО |
| Отчётность | `pr-otch-sbor` | `report-run`, `flowui-filter`, `fo-applications-personal` | частично: видит только ФО-55 |
| Отчётность | `pr-otch-a`, `pr-otch-b` | `fo-applications-department`, `report-run` | частично: отдела нет |
| Дашборд | `pr-dash-ruk`, `pr-dash-kur-a` | `dashboard-all-viewer` / `dashboard-workspace`, `curatorship-worker`, `dashboard-loan-state-report-reader` | ❌ «Нет доступных ролевых раскладок для этого пользователя.» |
| Анализ | `pr-an-kur` | `analysis-curator` | ✅ |
| Анализ | `pr-an-otdel` | `analysis-methodologist`, `loan-application-department` | ✅ |
| Пользователи и роли, Журнал, Справочники, Ведомство | `pr-admin` | + `vedomstvo-admin`, `loan-program-admin` | частично: пользователи, роли, аудит, журнал ✅; «Отрасли» — «Создать» неактивна; `/vedomstvo` — пустая страница |

Маршруты: оргструктура `/org-structure-mgmt`, сотрудники `/employee-info`, `/employees`, должности и отделы
`/positions`, `/departments`; пользователи `/users`, роли `/sec/resource-role-models`, назначения
`/sec/role-assignment/<логин>`; журнал `/classification/journal`, аудит `/admin-audit-logs`; отрасли
`/loan-program-industries`; ведомство `/vedomstvo`; документы `/incoming-documents`, `/outgoing-documents`,
`/internal-documents` (+ `/new`); архив `/archive-folders` (`?section=queue|borrowers|references|mine|movement|notices`);
задания `/tasks`, `/task-rules`; отчёты `/fo-reports`, `/report/run`; дашборд `/dashboard`; анализ
`/analysis-methodologies`, `/analysis-report-lines`, `/analysis-schedule`, `/reporting-periods`.

**Связь учётки с сотрудником** в обычных формах не задаётся (в карточке пользователя и сотрудника поле только для
чтения). Путь — «Инспектор сущностей» `/datatl/entity-inspector` → User → «Сотрудник» «...» → галочка → «Выбрать» → OK.
Подразделение и должность берутся из назначения в «Оргструктуре».

**Отделов для листов нет:** из 113 сотрудников подразделение есть у пяти («Административный блок» — трое, все с
учётками; «Отдел развития регионов» — один); у 36 подразделений «Нет штатного расписания», в том числе ДАК и ДРР;
остальные сотрудники — заглушки «[Требует заполнения] …» без подразделения. Решение 10.12: в коротком прогоне пункты
с отделами А/Б/В/Р — «не проверено: нет отделов»; до полного прогона отделы заводятся модулем «Оргструктура» (штатные
единицы + назначения), если его короткий прогон пройдёт.

## Пробелы ролей, найденные в шаге 0

- Нет модульных ролей для «Кредита» и «Платежей» (для кредита — только перенесённая `asubk.modules.14` «Заемщик»,
  для платежей — только `payment-chief-accountant`).
- `asubk.modules.4` не даёт меню «Заемщики» — только `asubk.modules.14`.
- Роли модулей документооборота, оргструктуры и др. не дают меню (как у госрешения).
- `org-structure-hr` («кадровик»): в «Сотрудниках», «Должностях», «Отделах» «Создать» неактивна.
- Дашборд: роли дашборда без ролевых раскладок — «Нет доступных ролевых раскладок для этого пользователя.»
- Архив: без привязки к сотруднику — необработанное исключение «Нужен действующий сотрудник»; `archive-reader` не открывает архив.
- «Отрасли кредитных программ»: записи нет ни в одной найденной роли; `/vedomstvo` под `vedomstvo-admin` — пустая страница.

## Данные стенда (агент В, только чтение)

- 38 кредитов, все в сомах, у большинства куратор «не назначен»; у всех 20 заёмщиков куратор «Не назначен».
- **Статистика не подключена:** `/statistics-registry` — «Новый сбор и чтение типизированных строк ещё не подключены»,
  «Реестр не готов: ошибок — 1»; журнал прогонов и периоды пусты. Отсюда пусты отчёты ФО, плитки дашборда, анализ.
- Пусты: `/classification/periods`, закрытые платёжные периоды, `/treasury-registry-entries`, `/loan-judgements`.
- Нет: долларового кредита, решения суда, действующего поручителя (один, срок истёк), заёмщика без кредитов.
- Под короткий прогон на существующих данных: Залог — Альянс Гидро 49/50; Реструктуризация — Акынов 40/41/52;
  Взыскание — Акынов 40/41; Имущество — Мараимов, кредит 39; Классификация Н 59/57, С 38/49, В 60/55/52/86;
  Платежи А — 38/49. Отчётность №1/3/4/5, Дашборд №1, Анализ №1–5 — частично, без статистики.
- В «Заемщики» строка «Государственное предприятие "И…" ИНН 01211202110139» — «Ошибка данных» во всех колонках.
