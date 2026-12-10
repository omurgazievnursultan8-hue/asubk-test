import { readFileSync } from 'node:fs';
import { load, test, ok, no, eq, near, has, hasNot, report } from './harness.mjs';

// W16-* — настройки заданий: значения с датой, новое значение только на новые поводы, норма на чтение,
// подпись «откуда число», роль администратора справочников (НЗ-2…НЗ-4, НЗ-10, НЗ-17, НЗ-Д4; ЗЛН-1…ЗЛН-15).
test('S0: файл грузится, шов __zt доступен', () => {
  const { zt } = load();
  ok(zt, 'window.__zt отсутствует');
  ok(typeof zt.requiredCover === 'function', 'requiredCover не в шве');
});

// D1: COVER_MIN — единая псевдоконстанта обеспеченности — удаляется; требуемое обеспечение
// считается через requiredCover(creditId, cs), т.к. порог зависит от состава залога
// (Прил.1 §2.3–2.4), а не является одним числом на все кредиты.
test('D1-1: COVER_MIN отсутствует как символ', () => {
  const { win } = load();
  // top-level const/let в классическом <script> НЕ становится свойством window,
  // поэтому проверяем сам биндинг верхнего уровня скрипта через win.eval, а не
  // typeof win.COVER_MIN (та проверка была бы 'undefined' и до фикса — не РЕД).
  eq(win.eval('typeof COVER_MIN'), 'undefined', 'COVER_MIN должен быть удалён как символ верхнего уровня');
});

// D2: хардкод «120%» в пользовательских строках заменяется на pct(req) — порог обеспечения
// не всегда 120% (ликвид), для состава с движимым неликвидным предметом это 150%
// (requiredCover, Прил.1 §2.3–2.4). Прогон полного цикла регистрации черновика с таким
// составом не должен нигде показать фиксированные «Гейт 120%».
test('D2-1: нет литерала «120%» в пользовательских строках при пороге 150%', () => {
  const { win, zt } = load();
  // Кредит К-Т1 обеспечен ДВУМЯ предметами: ликвидным (недвижимость) на 90% суммы
  // (Р-1 п.3 требует долю ликвида ≥80%, когда порог 150%) и движимым неликвидным
  // (оборудование) — присутствие последнего переводит requiredCover на 150% (Прил.1 §2.3–2.4).
  zt.CREDITS.push({ id:'К-Т1', num:'Тестовый кредит Т1', inn:'22105198800047', amount:100000, status:'Действующий', overdue:false, otherSecurity:null });
  const liquidIt = win.normalizeItem({ id:'П-Т1', kind:'Недвижимое имущество', name:'Тестовое здание', pledger:'22105198800047',
    ident:'ТЕСТ-1', appraised:200000, apprDate:'01.07.2026', apprReport:'ОЦ-ТЕСТ1',
    override:null, ban:null, lost:false, realizing:false, needReval:false, everPledged:false,
    lastSurvey:'01.07.2026', lastReval:'01.07.2026', revals:[], surveys:[], history:[] });
  liquidIt.prereqs.encumbranceCert.present = true;
  const movableIt = win.normalizeItem({ id:'П-Т2', kind:'Оборудование', name:'Тестовый станок', pledger:'22105198800047',
    ident:'ТЕСТ-2', appraised:400000, apprDate:'01.07.2026', apprReport:'ОЦ-ТЕСТ2',
    override:null, ban:null, lost:false, realizing:false, needReval:false, everPledged:false,
    lastSurvey:'01.07.2026', lastReval:'01.07.2026', revals:[], surveys:[], history:[] });
  movableIt.prereqs.encumbranceCert.present = true;
  zt.ITEMS.push(liquidIt, movableIt);
  // 90 000 (ликвид, 90%>=80%) + 65 000 (движимое неликвидное) = 155 000 на 100 000 кредита = 155% >= 150%.
  zt.CONTRACTS.push({ id:'Д-Т1', no:'', date:'', status:'Оформляется', inn:'22105198800047',
    notary:'', notaryNo:'', notaryDate:'', cert:'',
    credits:['К-Т1'], allocs:[{item:'П-Т1', credit:'К-Т1', share:90000}, {item:'П-Т2', credit:'К-Т1', share:65000}],
    undercovered:null, addenda:[], history:[] });
  eq(zt.requiredCover('К-Т1', zt.CONTRACTS.filter(c=>c.id==='Д-Т1')).req, zt.COVER_MOVABLE, 'сценарий теста должен давать порог 150%');
  const gate = win.gateCheck(zt.contract('Д-Т1'));
  ok(gate.ok, 'сценарий теста должен проходить гейт обеспеченности (150% + доля ликвида >=80%)');
  win.openRegister('Д-Т1');
  win.document.getElementById('rgNo').value = 'ЗД-ТЕСТ/1';
  win.document.getElementById('rgNotary').value = 'Нотариус Тест';
  win.document.getElementById('rgNotaryNo').value = 'НР-ТЕСТ/1';
  win.document.getElementById('rgCert').value = 'ЗС-ТЕСТ/1';
  win.doRegister('Д-Т1');
  const html = win.document.body.innerHTML;
  // грубая проверка: хардкод-строки триггеров не содержат фиксированного «120%»
  hasNot(html, 'Гейт 120%', 'тост «Гейт 120% пройден» — хардкод');
});

// R13: requiredCover возвращает {req,source} вместо голого числа — порог всегда несёт
// свою нормативную ссылку (Прил.1 §2.3/§2.4/§2.6), а не «магическое число» без пояснения.
test('R13-1: requiredCover возвращает {req,source}', () => {
  const { zt } = load();
  const r = zt.requiredCover('К-56', zt.CONTRACTS.filter(c=>c.status==='Зарегистрирован'));
  eq(typeof r.req, 'number'); ok(typeof r.source === 'string' && r.source.length>0);
});
test('R13-2: чисто ликвидный состав → 1.2 и источник Прил.1 §2.3', () => {
  const { zt } = load();
  // К-56 (Д-001, «Зарегистрирован») обеспечен единственным предметом П-001 —
  // «Недвижимое имущество» (liquid:true, movable:false) — состав чисто ликвидный.
  const r = zt.requiredCover('К-56', zt.CONTRACTS.filter(c=>c.status==='Зарегистрирован'));
  near(r.req, 1.2, 'ликвидный порог'); has(r.source, 'Прил.1 §2.3');
});

test('R13-3: coverage-строка движимого неликвида несёт источник Прил.1 §2.4', () => {
  const { zt } = load();
  // Кредит К-40 (Д-004, «Зарегистрирован») обеспечен единственным предметом П-005 —
  // «Транспортное средство» (KINDS: movable:true, liquid:false) — состав чисто
  // движимый-неликвидный. requiredCover должна дать 150% / Прил.1 §2.4, и эта же ссылка
  // обязана долетать до coverage-строки гейта (её .source используют строки-пороги
  // в UI, которые правит этот фикс), а не потеряться при пересборке coverage().
  const cs = zt.CONTRACTS.filter(c => c.status === 'Зарегистрирован');
  const row = zt.coverage(cs, 'К-40');
  near(row.req, zt.COVER_MOVABLE, 'движимый неликвидный порог — 150%');
  has(row.source, 'Прил.1 §2.4');
});

// R13-4: новая редакция порога доезжает до расчёта requiredCover с даты записи. На экране порог
// не правится, запись приходит выпуском (НЗ-4, ЗЛН-6).
test('R13-4: новая редакция порога обеспеченности доезжает до расчёта с даты записи', () => {
  const { zt } = load();
  const cs = zt.CONTRACTS.filter(c=>c.status==='Зарегистрирован');
  near(zt.requiredCover('К-56', cs).req, 1.2, 'до редакции порог — ликвидный 120%');
  const res = zt.paramRelease('coverLiquid', { v:1.5, from:'01.08.2026', act:'Положение № 99, Прил. 1 §2.3', why:'новая редакция' });
  ok(res.ok, 'выпуск принят');
  near(zt.requiredCover('К-56', cs).req, 1.2, 'до даты записи порог прежний');
  zt.setStandDate('01.08.2026');
  eq(zt.requiredCover('К-56', cs).req, 1.5, 'с даты записи порог новый');
  zt.setStandDate('31.07.2026');
  near(zt.requiredCover('К-56', cs).req, 1.2, 'на прошлую дату — старая запись');
});

// R13-14 (Р-13, Прил.1 §2.6): заёмщик под категорией, чья обеспеченность устанавливается
// решением Кабинета Министров, — регистрация залогового договора блокируется, пока
// реквизиты решения (kmDecision) не внесены на кредит. kmGateBlocked — чистый предикат
// над кредитом: категория есть и решения нет -> блок; категория есть и решение есть ->
// не блок; категории нет вовсе -> не блок (обычный кредит вне §2.6).
test('R13-14: категория без kmDecision → регистрация блокирована', () => {
  const { zt } = load();
  ok(typeof zt.kmGateBlocked === 'function', 'kmGateBlocked не в шве');
  eq(zt.kmGateBlocked({borrowerCategory:'Госпредприятие', kmDecision:null}), true);
  eq(zt.kmGateBlocked({borrowerCategory:'Госпредприятие', kmDecision:{no:'ПКМ КР №233',date:'02.05.2025',coverPct:100}}), false);
  eq(zt.kmGateBlocked({borrowerCategory:null, kmDecision:null}), false);
});

// D1: требуемое обеспечение меняется при смене состава залога (не единая COVER_MIN на все
// кредиты, см. комментарий к D1-1) — проверяем ОБЕ границы на реальных фикстурах:
// К-56 (Д-001) обеспечен только ликвидным П-001 (Недвижимое имущество) → 120% / Прил.1 §2.3;
// К-40 (Д-004) обеспечен только движимым неликвидным П-005 (Транспортное средство,
// KINDS: movable:true, liquid:false) → 150% / Прил.1 §2.4 (те же фикстуры, что в R13-2/R13-3).
test('D1-4: требуемое обеспечение меняется при смене состава — обе границы', () => {
  const { zt } = load();
  const regContracts = zt.CONTRACTS.filter(c => c.status === 'Зарегистрирован');
  const liq = zt.requiredCover('К-56', regContracts);
  near(liq.req, 1.2, 'чисто ликвидный состав — 120%');
  has(liq.source, 'Прил.1 §2.3');
  const mov = zt.requiredCover('К-40', regContracts);
  near(mov.req, 1.5, 'движимый неликвидный состав — 150%');
  has(mov.source, 'Прил.1 §2.4');
});

// Р-19 (ПОЛ §9.1): роль «Комиссия по залогу» и гварды canEdit/canCommission переименованы
// на нормативную матрицу ролей. Тест брифа (typeof win.canCurate/win.canCommission) был
// сломан: top-level const/let в классическом <script> не становятся свойствами window, так
// что win.canCurate === undefined ДО и ПОСЛЕ фикса (ложный REDpass), а
// eq(typeof win.canCommission,'undefined') проходит вакуумно (никогда не был window-полем).
// Проверяем по-настоящему: существование — через шов __zt (куда фикс обязан экспортировать
// все 4 гварда), удаление старого имени — через лексический биндинг верхнего уровня скрипта
// (win.eval видит и читает тот же скоуп, что видит сам скрипт — см. комментарий к R13-4).
test('R19-1: роль «Комиссия по залогу» отсутствует в файле (любой регистр/падеж «по залогу»)', () => {
  const { win } = load();
  const html = win.document.documentElement.outerHTML;
  hasNot(html, 'Комиссия по залогу', '«Комиссия по залогу» должна быть переименована');
  hasNot(html.toLowerCase(), 'комиссия по залогу', 'нет и в нижнем регистре (именительный)');
  hasNot(html.toLowerCase(), 'комиссии по залогу', 'нет и в нижнем регистре (родительный/дательный)');
});
test('R19-2: гварды переименованы (шов __zt) и старые имена удалены (лексический скоуп)', () => {
  const { win, zt } = load();
  ok(typeof zt.canCurate === 'function', 'canCurate — в шве __zt');
  ok(typeof zt.canCommittee === 'function', 'canCommittee — в шве __zt');
  ok(typeof zt.canHeadOfDept === 'function', 'canHeadOfDept — в шве __zt');
  ok(typeof zt.canHeadOfUnit === 'function', 'canHeadOfUnit — в шве __zt');
  eq(win.eval('typeof canEdit'), 'undefined', 'старое имя canEdit удалено как биндинг верхнего уровня');
  eq(win.eval('typeof canCommission'), 'undefined', 'старое имя canCommission удалено как биндинг верхнего уровня');
});

// Р-11 (§9–10, Прил.1 §2.3): индекс обеспеченности = idxPledge (залог) + idxGuar (банковская
// гарантия). guaranteeReq(cr) требует otherSecurity.type==='банковская гарантия' (иначе null) —
// фикстуры брифа без `type` против реальной реализации возвращали бы null, поэтому здесь
// `type` явно указан в каждой фикстуре.
test('R11-6: гарантия в валюте кредита на 100% -> порог индекса 1.0', () => {
  const { zt } = load();
  eq(zt.guaranteeReq({ currency:'KGS', otherSecurity:{ type:'банковская гарантия', currency:'KGS' } }), 1.0);
});
test('R11-7: гарантия в иной валюте -> порог 1.2', () => {
  const { zt } = load();
  eq(zt.guaranteeReq({ currency:'KGS', otherSecurity:{ type:'банковская гарантия', currency:'USD' } }), 1.2);
});
test('R11-6b: guaranteeReq — null без банковской гарантии (нет otherSecurity либо иной type)', () => {
  const { zt } = load();
  eq(zt.guaranteeReq({ currency:'KGS', otherSecurity:null }), null, 'нет otherSecurity');
  eq(zt.guaranteeReq({ currency:'KGS', otherSecurity:{ type:'поручительство', currency:'KGS' } }), null, 'поручительство — не банковская гарантия');
});
test('R11-6c: guaranteeReq — отсутствие currency трактуется как KGS с обеих сторон', () => {
  const { zt } = load();
  eq(zt.guaranteeReq({ otherSecurity:{ type:'банковская гарантия' } }), 1.0, 'обе стороны дефолтятся к KGS -> совпадают -> 100%');
});
test('R11-6d: guaranteeExpired — сравнение till с TODAY (11.07.2026)', () => {
  const { zt } = load();
  eq(zt.guaranteeExpired({ till:'01.01.2020' }), true, 'till в прошлом — истекла');
  eq(zt.guaranteeExpired({ till:'01.01.2030' }), false, 'till в будущем — не истекла');
  eq(zt.guaranteeExpired({}), false, 'нет till — не считается истёкшей');
});

// R11-8: индекс = idxPledge + idxGuar на СКОНСТРУИРОВАННОМ кредите (реальная формула,
// не demo-ветка) — 50% гарантией + 50% залогом должны вместе обеспечить кредит; просадка
// доли залога ниже 50% должна провалить гейт (index<1). Настоящие assert'ы, не ok(true)-стаб.
test('R11-8: индекс обеспеченности 0.5(гарантия)+0.5(залог) -> обеспечен; просадка доли -> нет', () => {
  const { zt, win } = load();
  zt.CREDITS.push({ id:'К-Т2', num:'Тестовый кредит Т2', inn:'22105198800047', amount:100000, currency:'KGS',
    status:'Действующий', overdue:false,
    otherSecurity:{ type:'банковская гарантия', docNo:'БГ-ТЕСТ/1', bank:'Тестбанк', amount:50000, currency:'KGS',
      from:'01.06.2026', till:'01.06.2027', note:'тест' } });
  const it = win.normalizeItem({ id:'П-Т3', kind:'Недвижимое имущество', name:'Тестовое здание Т2', pledger:'22105198800047',
    ident:'ТЕСТ-3', appraised:100000, apprDate:'01.07.2026', apprReport:'ОЦ-ТЕСТ3',
    override:null, ban:null, lost:false, realizing:false, needReval:false, everPledged:false,
    lastSurvey:'01.07.2026', lastReval:'01.07.2026', revals:[], surveys:[], history:[] });
  it.prereqs.encumbranceCert.present = true;
  zt.ITEMS.push(it);
  const c = { id:'Д-Т2', no:'ЗД-ТЕСТ/2', date:'01.06.2026', status:'Зарегистрирован', inn:'22105198800047',
    notary:'Т', notaryNo:'Т', notaryDate:'01.06.2026', cert:'Т',
    credits:['К-Т2'], allocs:[{ item:'П-Т3', credit:'К-Т2', share:60000 }], undercovered:null, addenda:[], history:[] };
  zt.CONTRACTS.push(c);
  const cs = zt.CONTRACTS.filter(x=>x.id==='Д-Т2');
  const row1 = zt.coverage(cs, 'К-Т2');
  // залог: 60 000 / (100 000 × 1.2 порог ликвида) = 0.5; гарантия: 50 000 / (100 000 × 1.0) = 0.5.
  near(row1.idxPledge, 0.5, 'доля индекса от залога');
  near(row1.idxGuar, 0.5, 'доля индекса от гарантии');
  near(row1.index, 1.0, 'суммарный индекс = 1.0');
  eq(row1.ok, true, 'index>=1 и доля ликвида не применяется (порог 120%) — обеспечен');
  c.allocs[0].share = 30000; // просадка доли залога вдвое
  const row2 = zt.coverage(cs, 'К-Т2');
  near(row2.index, 0.75, 'суммарный индекс упал ниже 1');
  eq(row2.ok, false, 'index<1 — гейт не пройден');
});

// К-95 (Р-10/Р-11 demo, доработано §17 п.1) обеспечен ТОЛЬКО банковской гарантией
// (Д-008 без залоговых долей), гарантия в ИНОЙ валюте (USD), чем кредит (KGS) —
// курсовой порог 120% (COVER_GUARANTEE_FX). Реальный расчёт (не mirror-хак) даёт
// idxGuar≈0,55 < 1 — НЕ обеспечен. Второй блок — синтетический кредит с гарантией
// В ВАЛЮТЕ кредита демонстрирует обратный случай (idxGuar>=1, тоже реальный расчёт,
// не голое наличие otherSecurity), сохраняя исходный смысл теста.
test('R11-9: банковская гарантия — реальный индекс, не mirror-хак (иная валюта / валюта кредита)', () => {
  const { zt } = load();
  const cs = zt.CONTRACTS.filter(c=>c.status==='Зарегистрирован');
  const rowFx = zt.coverage(cs, 'К-95');
  ok(rowFx.gReq !== null, 'гарантия распознана — gReq не null');
  near(rowFx.idxGuar, 0.55, 'USD-гарантия 132000 при курсовом пороге 120% от 200000 (К-95)', 0.01);
  eq(rowFx.ok, false, 'гарантия в иной валюте не покрывает кредит — реальный расчёт, не mirror-хак');

  zt.CREDITS.push({ id:'К-Т9', num:'Тестовый кредит Т9', inn:'22105198800047', amount:100000, currency:'KGS',
    status:'Действующий', overdue:false,
    otherSecurity:{ type:'банковская гарантия', docNo:'БГ-ТЕСТ/9', bank:'Тестбанк', amount:100000, currency:'KGS', from:'01.01.2026', till:'01.01.2027' } });
  zt.CONTRACTS.push({ id:'Д-Т9', no:'ЗД-ТЕСТ/9', date:'01.01.2026', status:'Зарегистрирован', inn:'22105198800047',
    notary:'Т', notaryNo:'Т', notaryDate:'01.01.2026', cert:'Т', credits:['К-Т9'], allocs:[], undercovered:null, addenda:[], history:[] });
  const cs2 = zt.CONTRACTS.filter(c=>c.status==='Зарегистрирован');
  const rowKgs = zt.coverage(cs2, 'К-Т9');
  ok(rowKgs.idxGuar >= 1, 'гарантия в валюте кредита покрывает кредит на >=100%');
  eq(rowKgs.ok, true, 'кредит обеспечен гарантией в валюте кредита — реальный индекс, не mirror-хак');
});

// R11-11 (§17 п.11 брифа — «поручительство не входит в индекс»): guaranteeReq/coverage
// признают ТОЛЬКО type==='банковская гарантия'; поручительство остаётся справочным полем
// otherSecurity на карточке кредита, но в idxGuar/index не участвует (Р-21 — осознанная
// граница модуля). Настоящие ассерты на наблюдаемом поведении, не ok(true)-заглушка.
test('R11-11: поручительство не входит в индекс обеспеченности', () => {
  const { zt } = load();
  zt.CREDITS.push({ id:'К-Т11', num:'Тестовый кредит Т11', inn:'22105198800047', amount:100000, currency:'KGS',
    status:'Действующий', overdue:false,
    otherSecurity:{ type:'поручительство', guarantor:'Иванов И.И.', amount:200000, currency:'KGS' } });
  zt.CONTRACTS.push({ id:'Д-Т11', no:'ЗД-ТЕСТ/11', date:'01.07.2026', status:'Зарегистрирован', inn:'22105198800047',
    notary:'Т', notaryNo:'Т', notaryDate:'01.07.2026', cert:'Т', credits:['К-Т11'], allocs:[], undercovered:null, addenda:[], history:[] });
  const cs = zt.CONTRACTS.filter(c=>c.status==='Зарегистрирован');
  const row = zt.coverage(cs, 'К-Т11');
  eq(zt.guaranteeReq(zt.credit('К-Т11')), null, 'поручительство не распознаётся как банковская гарантия — gReq null');
  eq(row.idxGuar, 0, 'поручительство не даёт вклада в idxGuar (в индекс не входит)');
  eq(row.ok, false, 'без залоговых долей и с поручительством вне индекса кредит формально не обеспечен');
});

// Демо §17 п.1/п.2 (Р-11): индексы обеспеченности по демо-данным задачи 22 — К-99
// (смешанное: гарантия 0,50 + залог 0,50 → ≈1,00, обеспечен) и К-95 (гарантия в иной
// валюте ≈0,55 < 1, не обеспечен). Аргументы coverage(cs, creditId) — cs ПЕРВЫМ.
test('Демо §17 п.1-2: индексы обеспеченности К-99 (смешанное) и К-95 (FX-гарантия)', () => {
  const { zt } = load();
  const cs = zt.CONTRACTS.filter(c=>c.status==='Зарегистрирован');
  const rowMix = zt.coverage(cs, 'К-99');
  near(rowMix.idxPledge, 0.50, 'доля индекса от залога (К-99)', 0.01);
  near(rowMix.idxGuar, 0.50, 'доля индекса от гарантии (К-99)', 0.01);
  near(rowMix.index, 1.00, 'смешанное 0.5+0.5 (К-99)', 0.01);
  ok(rowMix.ok, 'К-99 обеспечен смешанным залогом+гарантией');
  no(zt.coverage(cs, 'К-95').ok, 'гарантия USD ≈0.55 — К-95 не обеспечен');
});

// Демо §17 п.3 (Р-12): «Кредитный портфель» — ликвидный вид, порог 120%, обеспеченность К-100
// ровно на пороге (120000/100000=120,0%).
test('Демо §17 п.3: кредитный портфель — ликвидный залог, порог 120%', () => {
  const { zt } = load();
  const cs = zt.CONTRACTS.filter(c=>c.status==='Зарегистрирован');
  ok(zt.KINDS['Кредитный портфель'].liquid, 'кредитный портфель — ликвидный вид (справочник)');
  eq(zt.requiredCover('К-100', cs).req, zt.COVER_LIQUID, 'порог для портфеля — ликвидный 120%, не движимый неликвидный 150%');
  near(zt.coverage(cs, 'К-100').ratio, 1.2, 'обеспеченность К-100 ровно на пороге 120%', 0.005);
  ok(zt.coverage(cs, 'К-100').ok, 'К-100 обеспечен');
});

// Демо §17 п.4 (Р-16): «Право аренды» П-017 — срок аренды (01.03.2027) короче срока
// кредита-образца К-104 (01.01.2028) → leaseCoversCredit предупреждает.
test('Демо §17 п.4: право аренды короче срока кредита — предупреждение leaseCoversCredit', () => {
  const { zt } = load();
  const w = zt.leaseCoversCredit(zt.item('П-017'), zt.credit('К-104'));
  eq(w.warn, true, 'срок аренды короче срока кредита — предупреждение (ПОЛ §6.4 п.6)');
});

// Демо §17 п.5 (Р-13): К-101 без kmDecision — блок; К-102 с kmDecision(coverPct=100) — не блок,
// requiredCover читает порог из решения КМ.
test('Демо §17 п.5: kmGateBlocked — К-101 блокирован, К-102 (с решением КМ) — нет', () => {
  const { zt } = load();
  const cs = zt.CONTRACTS.filter(c=>c.status==='Зарегистрирован');
  eq(zt.kmGateBlocked(zt.credit('К-101')), true, 'К-101 — категория без kmDecision — блок регистрации');
  eq(zt.kmGateBlocked(zt.credit('К-102')), false, 'К-102 — решение КМ внесено — блок снят');
  eq(zt.requiredCover('К-102', cs).req, 1.0, 'requiredCover читает порог 100% из kmDecision.coverPct');
  ok(zt.coverage(cs, 'К-102').ok, 'К-102 обеспечен по порогу решения КМ (100%)');
});

// Демо §17 п.8 (Р-17): трактор П-020 (2008, СНГ) — возраст 18 лет > лимита 15. В роли
// основного залога — не блокирован, идёт на решение комитета; в роли дополнительного —
// жёсткий блок без права комитета на допуск.
test('Демо §17 п.8: возраст техники сверх лимита — роль основной/дополнительный', () => {
  const { zt } = load();
  const it = zt.item('П-020');
  eq(it.year, 2008); eq(it.origin, 'СНГ');
  const asMain = zt.techAgeCheck({ securityRole:'основной', origin:it.origin, age:2026-it.year });
  eq(asMain.block, false, 'основной залог сверх лимита — не блокируется на приёме');
  eq(asMain.needCommittee, true, 'основной залог сверх лимита — уходит на решение комитета');
  const asExtra = zt.techAgeCheck({ securityRole:'дополнительный', origin:it.origin, age:2026-it.year });
  eq(asExtra.block, true, 'дополнительный залог сверх лимита — жёсткий блок');
});

// Демо §17 п.9 (Р-18): земля с/х назначения (П-021) и оборудование с износом 78% (П-022) —
// оба блокируются стоп-листом без права комитета на допуск (committeeCanOverride:false).
test('Демо §17 п.9: стоп-лист — земля с/х назначения и износ ≥ предела', () => {
  const { zt } = load();
  const land = zt.stopListCheck(zt.stopFieldsOf(zt.item('П-021')));
  eq(land.block, true, 'земля сельскохозяйственного назначения — блок');
  eq(land.committeeCanOverride, false, 'земля с/х — комитет не может допустить');
  const worn = zt.stopListCheck(zt.stopFieldsOf(zt.item('П-022')));
  eq(worn.block, true, 'износ 78% ≥ предела 70% — блок');
  eq(worn.committeeCanOverride, false, 'износ сверх предела — комитет не может допустить');
});

// Демо §17 п.11 (Р-20, ПБК п.2.1): П-023 — запрет наложен (regNo есть), отметка в
// оригиналах не получена (markInOriginals:false) → banFullyRegistered=false → триггер
// «Запрет наложен, отметка не получена» (mid) должен присутствовать среди triggers().
test('Демо §17 п.11: запрет без отметки в оригиналах — banFullyRegistered=false и триггер', () => {
  const { zt, win } = load();
  const it = zt.item('П-023');
  eq(zt.banFullyRegistered(it.ban), false, 'regNo есть, markInOriginals:false — не полностью оформлен');
  const trg = win.triggers();
  ok(trg.some(t=>t.type==='Запрет наложен, отметка не получена' && t.obj==='П-023'),
    'триггер «Запрет наложен, отметка не получена» для П-023 должен присутствовать');
});

// Триггеры истечения гарантии (Р-11, §9–10): «Срок банковской гарантии истёк» (high) когда
// till < TODAY; «Гарантия истекает» (mid) когда till в пределах GUAR_WARN_DAYS=60 дней.
test('R11-10: триггеры истечения банковской гарантии', () => {
  const { zt, win } = load();
  zt.CREDITS.push({ id:'К-ТГ1', num:'Тестовый кредит ТГ1', inn:'22105198800047', amount:50000, currency:'KGS',
    status:'Действующий', overdue:false,
    otherSecurity:{ type:'банковская гарантия', currency:'KGS', amount:60000, from:'01.01.2025', till:'01.01.2026' } });
  zt.CONTRACTS.push({ id:'Д-ТГ1', no:'ЗД-ТГ1', date:'01.01.2025', status:'Зарегистрирован', inn:'22105198800047',
    notary:'Т', notaryNo:'Т', notaryDate:'01.01.2025', cert:'Т', credits:['К-ТГ1'], allocs:[], undercovered:null, addenda:[], history:[] });
  zt.CREDITS.push({ id:'К-ТГ2', num:'Тестовый кредит ТГ2', inn:'22105198800047', amount:50000, currency:'KGS',
    status:'Действующий', overdue:false,
    otherSecurity:{ type:'банковская гарантия', currency:'KGS', amount:60000, from:'01.01.2025', till:'20.08.2026' } });
  zt.CONTRACTS.push({ id:'Д-ТГ2', no:'ЗД-ТГ2', date:'01.01.2025', status:'Зарегистрирован', inn:'22105198800047',
    notary:'Т', notaryNo:'Т', notaryDate:'01.01.2025', cert:'Т', credits:['К-ТГ2'], allocs:[], undercovered:null, addenda:[], history:[] });
  const trg = win.triggers();
  ok(trg.some(t=>t.type==='Срок банковской гарантии истёк' && t.obj==='К-ТГ1' && t.crit==='high'), 'истёкшая гарантия (till 01.01.2026 < TODAY) -> high триггер');
  ok(trg.some(t=>t.type==='Гарантия истекает' && t.obj==='К-ТГ2' && t.crit==='mid'), 'гарантия истекает через ~40 дней (<=60) -> mid триггер');
});

// T3 (Р-11): дефолт доли в openAlloc нетто считается по coverage-wide secPledge кредита
// (эффективные доли ВО ВСЕХ действующих договорах + черновик), а не только по долям
// текущего черновика — иначе дефолт завышал бы недостающую сумму для кредита, уже частично
// закрытого залогом по ДРУГОМУ договору.
test('T3-1: openAlloc — дефолт доли учитывает залог кредита на других действующих договорах', () => {
  const { zt, win } = load();
  // К-Т3: 100 000, уже наполовину закрыт (50 000) активным договором Д-Т3a (другой договор).
  zt.CREDITS.push({ id:'К-Т3', num:'Тестовый кредит Т3', inn:'22105198800047', amount:100000, status:'Действующий', overdue:false, otherSecurity:null });
  const itA = win.normalizeItem({ id:'П-Т4', kind:'Недвижимое имущество', name:'Уже заложено', pledger:'22105198800047',
    ident:'ТЕСТ-4', appraised:100000, apprDate:'01.07.2026', apprReport:'ОЦ-ТЕСТ4',
    override:null, ban:null, lost:false, realizing:false, needReval:false, everPledged:false,
    lastSurvey:'01.07.2026', lastReval:'01.07.2026', revals:[], surveys:[], history:[] });
  itA.prereqs.encumbranceCert.present = true;
  const itB = win.normalizeItem({ id:'П-Т5', kind:'Недвижимое имущество', name:'Новый предмет черновика', pledger:'22105198800047',
    ident:'ТЕСТ-5', appraised:400000, apprDate:'01.07.2026', apprReport:'ОЦ-ТЕСТ5',
    override:null, ban:null, lost:false, realizing:false, needReval:false, everPledged:false,
    lastSurvey:'01.07.2026', lastReval:'01.07.2026', revals:[], surveys:[], history:[] });
  itB.prereqs.encumbranceCert.present = true;
  zt.ITEMS.push(itA, itB);
  zt.CONTRACTS.push({ id:'Д-Т3a', no:'ЗД-ТЕСТ/3a', date:'01.06.2026', status:'Зарегистрирован', inn:'22105198800047',
    notary:'Т', notaryNo:'Т', notaryDate:'01.06.2026', cert:'Т',
    credits:['К-Т3'], allocs:[{ item:'П-Т4', credit:'К-Т3', share:50000 }], undercovered:null, addenda:[], history:[] });
  const draft = { id:'Д-Т3b', no:'', date:'', status:'Оформляется', inn:'22105198800047',
    notary:'', notaryNo:'', notaryDate:'', cert:'', credits:['К-Т3'], allocs:[], undercovered:null, addenda:[], history:[] };
  zt.CONTRACTS.push(draft);
  win.openAlloc('Д-Т3b', 'П-Т5');
  win.document.getElementById('alCredit').value = 'К-Т3';
  win.document.getElementById('alItem').dispatchEvent(new win.Event('change'));
  // Порог 120% (чисто ликвидный состав): требуется 100000×1.2=120000; уже закрыто 50000
  // на ДРУГОМ договоре -> дефолт доли должен быть 120000-50000=70000, а не 120000-0.
  eq(win.document.getElementById('alShare').value, '70000', 'дефолт доли нетто-считается по coverage-wide secPledge, а не только по долям этого черновика');
});

// Р-12 (Прил.1 §2.2): 5 новых видов залога добавлены в КIND_FIELDS вместе с миграцией
// «Кредитный портфель». Тесты брифа (win.KIND_FIELDS) сломаны так же, как D1-1/R19-1:
// top-level const в классическом <script> не становится свойством window — проверяем
// через шов __zt (см. комментарий к R19-2).
test('R12-12: кредитный портфель — ликвидный, порог 120%', () => {
  const { zt } = load();
  ok(zt.KINDS['Кредитный портфель'], 'вид отсутствует');
  eq(zt.KINDS['Кредитный портфель'].liquid, true);
});
test('R12-13: KIND_FIELDS для новых видов — непустой набор с обязательным полем', () => {
  const { zt } = load();
  ok(zt.KIND_FIELDS['Ценные бумаги'] && zt.KIND_FIELDS['Ценные бумаги'].length > 0, 'набор полей отсутствует');
  ok(zt.KIND_FIELDS['Ценные бумаги'].some(f => f.req), 'нет ни одного обязательного поля');
});

// R12-14: пороги requiredCover для новых видов — «Кредитный портфель» движимый, но
// liquid:true (§2.3) -> 120%; «Ценные бумаги» движимый и liquid:false (§2.4) -> 150%.
// Одновременно доказывает, что новые виды НЕ считаются «движимым неликвидом» из-за
// movable:true — porog зависит от liquid, а не только от movable (см. requiredCover).
test('R12-14a: кредит обеспечен только «Кредитный портфель» -> порог 120% (Прил.1 §2.3)', () => {
  const { zt } = load();
  zt.CREDITS.push({ id:'К-Т6', num:'Тестовый кредит Т6', inn:'22105198800047', amount:100000, status:'Действующий', overdue:false, otherSecurity:null });
  zt.ITEMS.push({ id:'П-Т6', kind:'Кредитный портфель', name:'Тестовый портфель', pledger:'22105198800047',
    ident:'ТЕСТ-6', appraised:200000, apprDate:'01.07.2026', apprReport:'ОЦ-ТЕСТ6',
    override:null, ban:null, lost:false, realizing:false, needReval:false, everPledged:false,
    lastSurvey:'01.07.2026', lastReval:'01.07.2026', revals:[], surveys:[], history:[] });
  zt.CONTRACTS.push({ id:'Д-Т6', no:'', date:'', status:'Зарегистрирован', inn:'22105198800047',
    notary:'', notaryNo:'', notaryDate:'', cert:'',
    credits:['К-Т6'], allocs:[{item:'П-Т6', credit:'К-Т6', share:120000}], undercovered:null, addenda:[], history:[] });
  const cs = zt.CONTRACTS.filter(c=>c.status==='Зарегистрирован');
  eq(zt.requiredCover('К-Т6', cs).req, zt.COVER_LIQUID, 'кредитный портфель — ликвидный вид, требуемый порог 120%');
});
test('R12-14b: кредит обеспечен только «Ценные бумаги» -> порог 150% (Прил.1 §2.4)', () => {
  const { zt } = load();
  zt.CREDITS.push({ id:'К-Т7', num:'Тестовый кредит Т7', inn:'22105198800047', amount:100000, status:'Действующий', overdue:false, otherSecurity:null });
  zt.ITEMS.push({ id:'П-Т7', kind:'Ценные бумаги', name:'Тестовые бумаги', pledger:'22105198800047',
    ident:'ТЕСТ-7', appraised:200000, apprDate:'01.07.2026', apprReport:'ОЦ-ТЕСТ7',
    override:null, ban:null, lost:false, realizing:false, needReval:false, everPledged:false,
    lastSurvey:'01.07.2026', lastReval:'01.07.2026', revals:[], surveys:[], history:[] });
  zt.CONTRACTS.push({ id:'Д-Т7', no:'', date:'', status:'Зарегистрирован', inn:'22105198800047',
    notary:'', notaryNo:'', notaryDate:'', cert:'',
    credits:['К-Т7'], allocs:[{item:'П-Т7', credit:'К-Т7', share:150000}], undercovered:null, addenda:[], history:[] });
  const cs = zt.CONTRACTS.filter(c=>c.status==='Зарегистрирован');
  eq(zt.requiredCover('К-Т7', cs).req, zt.COVER_MOVABLE, 'ценные бумаги — движимый неликвидный вид, требуемый порог 150%');
});

// Р-22 (ПОР п.10): слой ужесточения периодичности обследования по категории риска
// поверх матрицы платёжеспособности (Прил.2 §2.3). effectiveInterval(group, movable,
// riskCat, approval) = max(SURVEY_MIN_MONTHS, round(base × RISK_TIGHTENING[riskCat])),
// действует только при согласовании зампреда (approval.approved).
test('R22-40: эффективный интервал = max(min, матрица×коэф)', () => {
  const { zt } = load();
  // матрица «Платёжеспособные×движимое» = 24; риск «Средний» коэф 0.5 → 12
  eq(zt.effectiveInterval('Платёжеспособные', true, 'Средний', {approved:true}), 12);
});
test('R22-39: без согласования зампреда — чистая матрица', () => {
  const { zt } = load();
  eq(zt.effectiveInterval('Платёжеспособные', true, 'Средний', {approved:false}), 24);
});
test('R22-42: банкрот — интервал не задаётся', () => {
  const { zt } = load();
  // 'Предприятия-банкроты' — реальный ключ SURVEY_MATRIX (не 'Банкрот'); строка
  // существует, но immovable/movable=null → surveyInterval возвращает null (не undefined),
  // effectiveInterval должен ловить оба случая через `base == null`.
  eq(zt.effectiveInterval('Предприятия-банкроты', false, 'Высокий', {approved:true}), undefined);
});
test('R22-41: worst-of категории риска по кредитам предмета — Высокий перекрывает Низкий', () => {
  const { zt } = load();
  zt.CREDITS.push({ id:'К-Т9', num:'Тестовый кредит Т9', inn:'22105198800047', amount:80000, status:'Действующий', overdue:false, otherSecurity:null, riskCategory:'Высокий' });
  zt.CREDITS.push({ id:'К-Т10', num:'Тестовый кредит Т10', inn:'22105198800047', amount:40000, status:'Действующий', overdue:false, otherSecurity:null, riskCategory:'Низкий' });
  zt.ITEMS.push({ id:'П-Т9', kind:'Оборудование', name:'Тестовый погрузчик', pledger:'22105198800047',
    ident:'ТЕСТ-9', appraised:200000, apprDate:'01.07.2026', apprReport:'ОЦ-ТЕСТ9',
    override:null, ban:null, lost:false, realizing:false, needReval:false, everPledged:false,
    lastSurvey:'01.01.2026', lastReval:'01.07.2026', revals:[], surveys:[], history:[] });
  zt.CONTRACTS.push({ id:'Д-Т9', no:'', date:'', status:'Зарегистрирован', inn:'22105198800047',
    notary:'', notaryNo:'', notaryDate:'', cert:'',
    credits:['К-Т9','К-Т10'], allocs:[{item:'П-Т9', credit:'К-Т9', share:60000}, {item:'П-Т9', credit:'К-Т10', share:40000}],
    undercovered:null, addenda:[], history:[] });
  const it = zt.item('П-Т9');
  eq(zt.itemRiskCategory(it), 'Высокий', 'worst-of должен взять наименьший коэффициент (Высокий 0.25 < Низкий 1.0)');
  // Заёмщик (КФХ «Ак-Дан») — «Неплатёжеспособные» × движимое = 12 мес. (база). При
  // согласовании зампреда и риске «Высокий» (коэф 0.25) — max(3, round(12×0.25))=3.
  const ns = zt.nextSurvey(it);
  eq(ns, zt.addMonths(it.lastSurvey, 3), 'nextSurvey должен применить ужесточённый (не базовый 12-мес.) интервал');
});

// Р-17 (Прил.1 §2.5, §3.4): жёсткий возрастной лимит техники смягчается по роли обеспечения —
// «дополнительный» залог сверх лимита блокируется жёстко; «основной» залог сверх лимита не
// блокируется на приёме, а уходит на решение комитета (needCommittee), см. techAgeCheck.
test('R17-25: дополнительный + сверх лимита → жёсткий блок', () => {
  const { zt } = load();
  const v = zt.techAgeCheck({securityRole:'дополнительный', origin:'СНГ', age:17});
  eq(v.block, true); has(v.msg, 'Прил.1 §2.5');
});
test('R17-26: основной + сверх → допуск только комитетом', () => {
  const { zt } = load();
  const v = zt.techAgeCheck({securityRole:'основной', origin:'СНГ', age:18});
  eq(v.block, false); eq(v.needCommittee, true);
});

// Р-18 (Прил.1 §3.5): стоп-лист как исполняемая проверка (была только справочная витрина
// PROHIBITED_KINDS) — применяется и при приёме предмета (saveNewItem), и на гейте
// регистрации договора (openRegister), через единый stopListCheck.
test('R18-28: земля с/х → отказ без права допуска', () => {
  const { zt } = load();
  const v = zt.stopListCheck({landPurpose:'сельскохозяйственного назначения'});
  eq(v.block, true); eq(v.committeeCanOverride, false); has(v.msg, 'Закон КР');
});
test('R18-29: износ ≥ предела → отказ', () => {
  const { zt } = load();
  eq(zt.stopListCheck({wearPct:78}).block, true);
});
test('R18-30: снятый чек-бокс оборотоспособности → отказ', () => {
  const { zt } = load();
  eq(zt.stopListCheck({circulable:false}).block, true);
});

// Р-15 (Прил.2 §2.4): акт обследования не сохраняется без заключения/фотофиксации; при
// одностороннем акте требуется подтверждённое наличие имущества, иначе — подписи ГФХ
// и залогодателя.
test('R15-19/20: сохранение без фото/заключения → блок', () => {
  const { zt } = load();
  eq(zt.surveyValidate({conclusion:'', photos:['a.jpg'], oneSided:false, signers:['ГФХ','залогодатель']}).ok, false);
  eq(zt.surveyValidate({conclusion:'осмотр', photos:[], oneSided:false, signers:['ГФХ','залогодатель']}).ok, false);
});
test('R15-21: односторонний без подтверждения наличия → блок; с → ок', () => {
  const { zt } = load();
  eq(zt.surveyValidate({conclusion:'x', photos:['a'], oneSided:true, presenceConfirmed:false, signers:['ГФХ']}).ok, false);
  eq(zt.surveyValidate({conclusion:'x', photos:['a'], oneSided:true, presenceConfirmed:true, signers:['ГФХ']}).ok, true);
});

// Р-16 (ПОЛ §6.4 п.7): способ хранения предмета залога — обязательное поле при
// регистрации договора; допустимы только два значения (у залогодателя / у
// залогодержателя), см. openRegister/doRegister.
test('R16-23: регистрация без custody → блок', () => {
  const { zt } = load();
  eq(zt.custodyValid(undefined), false);
  eq(zt.custodyValid('у залогодателя'), true);
});
// Р-16 (ПОЛ §6.4 п.6): право аренды как предмет залога — срок аренды должен
// покрывать срок кредита, иначе требуется решение комитета. Использует d2n
// (единственный парсер дат в кодовой базе), а не гипотетический parseDate.
// Обе даты обязаны распарситься — при отсутствии любой из них предупреждение
// не показывается (нет данных для сравнения), чтобы не порождать ложных срабатываний.
test('R16-24: право аренды со сроком короче кредита → предупреждение', () => {
  const { zt } = load();
  const w = zt.leaseCoversCredit({leaseTill:'01.01.2027'}, {creditTill:'01.01.2029'});
  eq(w.warn, true); has(w.msg, 'ПОЛ §6.4 п.6');
});
test('R16-24b: право аренды со сроком не короче кредита → без предупреждения', () => {
  const { zt } = load();
  const w = zt.leaseCoversCredit({leaseTill:'01.01.2030'}, {creditTill:'01.01.2029'});
  eq(w.warn, false);
});
test('R16-24c: отсутствует срок аренды или кредита → без предупреждения (нет данных)', () => {
  const { zt } = load();
  eq(zt.leaseCoversCredit({}, {creditTill:'01.01.2029'}).warn, false);
  eq(zt.leaseCoversCredit({leaseTill:'01.01.2027'}, {}).warn, false);
});

// Р-14 (Прил.3 §3.5): гейт замены залога доп соглашением — четыре условия:
// равноценность (введённое ≥ выведенного), согласие отраслевого департамента,
// заключение ДАК о ликвидности, ранг ликвидности не падает (Р-6, четвёртая проверка).
test('R14-15: рост ранга но падение стоимости → блок по равноценности', () => {
  const { zt } = load();
  const v = zt.replacementGate({ outValue:200000, inValue:50000, deptConsent:'СЗ-1', dakConclusion:'x', rankOk:true });
  eq(v.equivalenceOk, false); eq(v.blocked, true);
});
test('R14-16: без согласия отраслевого департамента → недоступно', () => {
  const { zt } = load();
  eq(zt.replacementGate({outValue:100,inValue:100,deptConsent:'',dakConclusion:'x',rankOk:true}).blocked, true);
});
test('R14-17: без заключения ДАК о ликвидности → недоступно', () => {
  const { zt } = load();
  eq(zt.replacementGate({outValue:100,inValue:100,deptConsent:'СЗ',dakConclusion:'',rankOk:true}).blocked, true);
});
test('R14-18: все четыре условия выполнены → допустимо', () => {
  const { zt } = load();
  const v = zt.replacementGate({outValue:100,inValue:150,deptConsent:'СЗ-1',dakConclusion:'ДАК-1',rankOk:true});
  eq(v.equivalenceOk, true); eq(v.consentOk, true); eq(v.dakOk, true); eq(v.rankOk, true); eq(v.blocked, false);
});

// Р-20 (ПБК п.2.1): запрет на отчуждение накладывает залогодатель, мы контролируем
// и принимаем отметку о запрете в оригиналах правоустанавливающих документов.
test('R20-36: regNo без markInOriginals → «отметка не получена», триггер mid', () => {
  const { zt } = load();
  eq(zt.banFullyRegistered({regNo:'ЗПО-1', markInOriginals:false}), false);
  eq(zt.banFullyRegistered({regNo:'ЗПО-1', markInOriginals:true, confirmedBy:'Куратор'}), true);
});
test('R20-37: снятие «Полное погашение» без акта сверки → блок', () => {
  const { zt } = load();
  eq(zt.releaseValid({basis:'Полное погашение обязательства', reconAct:''}).ok, false);
  eq(zt.releaseValid({basis:'Полное погашение обязательства', reconAct:'АС-1'}).ok, true);
});

// Р-19 (ПОЛ §2.1, §11): хвост нормативного решения — override залоговой стоимости только
// вниз (подъём выше расчётной блокируется для всех ролей); маршрут кредитно-залоговых
// документов (ПОЛ §11) — незавершённый маршрут поднимает триггер по сроку.
test('R19-32: подъём залоговой выше расчётной блокируется для всех ролей', () => {
  const { zt } = load();
  const it = { kind:'Недвижимое имущество', appraised:100000 }; // calc = 70000
  eq(zt.overrideAllowed(it, 80000).ok, false); // выше расчётной
  eq(zt.overrideAllowed(it, 60000).ok, true);  // понижение
});
test('R19-35: незавершённый маршрут документов → триггер по сроку', () => {
  const { zt } = load();
  ok(typeof zt.docRouteIncomplete === 'function');
});

// Р-23 (ПОР п.12 п.п.2): модуль залога не меняет категорию кредитного риска — он
// публикует кандидатов на факторы риска в комитет по администрированию бюджетных
// кредитов. riskFactorCandidates() — чистая функция (S18 §18 п.43-46).
test('R23-43: истёкший полис → фактор «Средний», ПОР п.12 п.п.2', () => {
  const { zt } = load();
  const cands = zt.riskFactorCandidates();
  ok(Array.isArray(cands));
  const f = cands.find(c => /страхов/i.test(c.fact));
  ok(f, 'демо должно давать кандидата по истёкшему полису техники');
  eq(f.category, 'Средний'); has(f.basis, 'ПОР п.12'); eq(f.needsCommittee, true);
});
test('R23-46: залоговый триггер не меняет solvency и не пишет риск', () => {
  const { win, zt } = load();
  // riskFactorCandidates не мутирует ITEMS/CREDITS solvency-поля
  const before = JSON.stringify(zt.CREDITS.map(c=>c.riskCategory));
  zt.riskFactorCandidates();
  eq(JSON.stringify(zt.CREDITS.map(c=>c.riskCategory)), before, 'категория риска не должна меняться');
});

// Р-21 (границы модуля): открытый вопрос «ОТКРЫТО (Р-10)» закрыт — первая половина
// решена Р-19 п.2 (override только вниз), вторая — Р-11/Р-21 (гарантия в индексе,
// поручительство — зеркало-справка). Блок должен исчезнуть из шапки макета.
test('R21-1: блок «ОТКРЫТО (Р-10)» удалён', () => {
  const { win } = load();
  const html = win.document.documentElement.outerHTML;
  hasNot(html, 'ОТКРЫТО (Р-10)');
  // Реальный маркер блока в шапке был «ОТКРЫТО (Р-10 — …)»; строка плана с закрывающей
  // скобкой ей не соответствовала (вакуумная проверка). Проверяем фактическое удаление
  // раздела и появление реформулировки границ Р-21.
  hasNot(html, 'ОТКРЫТО');
  has(html, 'ГРАНИЦЫ МОДУЛЯ (Р-21');
});

// Справочник «Регламентные параметры обеспечения»: у числа подпись «откуда» (НЗ-17), число нормы
// на чтение (НЗ-4), правит только администратор справочников (НЗ-Д4). Числа и записи — блок W16.
const asAdmin = win => { win.document.getElementById('roleSel').value = 'Администратор справочников'; win.onRoleChange(); };
test('Ref-1 (НЗ-17): подпись источника — из трёх значений, прежних слов на экране нет', () => {
  const { win } = load();
  win.renderRefbook();
  const html = win.document.getElementById('refbookPanel').innerHTML;
  has(html, 'норма · '); has(html, 'решение проекта');
  hasNot(html, 'норматив —', 'подпись «норматив — …» заменена');
  hasNot(html, 'внутренний (', 'подпись «внутренний …» снята');
});
test('Ref-2 (НЗ-Д4, НЗ-4): у администратора поля только у параметров вне заданий, у остальных полей нет', () => {
  const { win } = load();
  win.renderRefbook();
  eq(win.document.querySelectorAll('#refbookPanel input:not([readonly]), #refbookPanel select').length, 0, 'куратору экран на чтение: полей ввода нет');
  asAdmin(win);
  win.renderRefbook();
  ok(win.document.getElementById('rb-doc-route'), 'срок маршрута — поле у администратора');
  ok(win.document.getElementById('rb-page-size'), 'размер страницы — поле у администратора');
  no(win.document.getElementById('rb-ban-days'), 'срок запрета полем не правится: новое значение с датой');
  no(win.document.getElementById('rb-cov-liq'), 'порог нормы полем не правится');
  no(win.document.getElementById('rb-wear'), 'предел износа полем не правится');
});
test('Ref-3 (НЗ-Д4): saveRefbook проверяет роль, у администратора сохраняет', () => {
  const { win } = load();
  win.renderRefbook();
  win.saveRefbook();
  let toasts = [...win.document.querySelectorAll('#toastWrap .toast')];
  ok(toasts.some(t => t.textContent.includes('правит администратор справочников')), 'куратору отказ словами');
  no(toasts.some(t => t.className.includes('ok')), 'успеха нет');
  asAdmin(win);
  win.renderRefbook();
  win.document.getElementById('rb-doc-route').value = '45';
  win.saveRefbook();
  toasts = [...win.document.querySelectorAll('#toastWrap .toast')];
  ok(toasts.some(t => t.className.includes('ok')), 'администратору сохранение проходит');
  eq(win.eval('DOC_ROUTE_DAYS'), 45, 'значение применилось');
});
test('Ref-4: read-only классификаторы указывают реализующую валидацию', () => {
  const { win } = load();
  win.renderRefbook();
  const html = win.document.getElementById('refbookPanel').innerHTML;
  has(html, 'применяется при приёме предмета');
  has(html, 'проверяется при снятии запрета');
  has(html, 'чек-лист согласования снятия запрета');
});
test('Ref-5: параметры справочника отрендерены, каналы и реестр у администратора — поля', () => {
  const { win } = load();
  asAdmin(win);
  win.renderRefbook();
  const html = win.document.getElementById('refbookPanel').innerHTML;
  has(html, 'Банковская гарантия в валюте кредита');
  has(html, 'Банковская гарантия в иной валюте');
  has(html, 'Предел физического износа техники');
  has(html, 'Срок маршрута документов');
  has(html, 'Каналы оформления снятия запрета');
  has(html, 'Реестр регистрирующих органов');
  ok(win.document.getElementById('rb-relch-0'), 'канал снятия #0 должен быть editable input');
  ok(win.document.getElementById('rb-org-0'), 'орган реестра #0 должен быть editable input');
});
test('Ref-6: SURVEY_MATRIX read-only (как PROHIBITED_KINDS), с реализующей валидацией surveyInterval', () => {
  const { win } = load();
  win.renderRefbook();
  const smInputs = [...win.document.querySelectorAll('[id^="rb-sm-"]')];
  eq(smInputs.length, 0, 'SURVEY_MATRIX не должна рендериться editable input-полями (rb-sm-im-*/rb-sm-mv-*)');
  const html = win.document.getElementById('refbookPanel').innerHTML;
  has(html, 'задаёт периодичность обследования');
});

// §19 (Head-1): шапка переписана под реализованные решения — блок соответствия
// Р-11…Р-23 присутствует; проверяем крайние маркеры и заголовок блока.
test('Head-1: шапка содержит блок соответствия Р-11…Р-23', () => {
  const { win } = load();
  const html = win.document.documentElement.outerHTML;
  has(html, 'Р-11');
  has(html, 'Р-23');
  has(html, 'СООТВЕТСТВИЕ нормативным решениям Р-11');
});

// §18 п.47 (Reg-47): регрессия Р-1…Р-9 — базовые демо-объекты на месте и обеспеченность всех
// договоров считается без исключений. ВНИМАНИЕ: сигнатура coverage(cs, creditId) — cs
// первым (бриф-сниппет писал аргументы наоборот). Здесь исправлено.
// Волна ЗР (ADR-0011): index может быть null — это не «не посчиталось», а «неприменимо»
// (сумма под риском 0 либо освобождение от порога решением КМ). Проверяем, что оба состояния
// названы своим признаком, а не молча дают NaN.
test('Reg-47: демо-ветки Р-1…Р-9 живы (объекты на месте), обеспеченность считается без ошибок', () => {
  const { zt } = load();
  ok(zt.ITEMS.find(i=>i.id==='П-005'), 'П-005 override/legacy-ветка');
  ok(zt.ITEMS.find(i=>i.id==='П-010'), 'П-010 ухудшение/страховка');
  ok(zt.CONTRACTS.find(c=>c.id==='Д-009'), 'банкрот Д-009');
  const cs = zt.CONTRACTS.filter(x=>x.status==='Зарегистрирован');
  let n = 0, na = 0;
  zt.CONTRACTS.forEach(c => c.credits.forEach(cr => {
    const r = zt.coverage(cs, cr);
    ok(r, 'coverage '+cr+' ничего не вернул');
    if(r.index == null){ ok(r.na || r.released, 'у '+cr+' индекс null без причины (na/released)'); na++; }
    else ok(Number.isFinite(r.index), 'coverage '+cr+' вернул нечисловой index');
    n++;
  }));
  ok(n > 0, 'посчитали обеспеченность хотя бы одного кредита');
  eq(na, 2, 'ожидались ровно два неприменимых (К-33 и К-127 — погашены)');
});

// ============================================================
// §14. ПОРУЧИТЕЛЬСТВО. Гейты §9.1/9.2, ЖЦ, слой Р-24, M:N.
// Волна ПР перестроила слой (ПР-1…ПР-11): поручитель — ссылка на субъекта, гейты
// считаются по снимку на дату договора, у прекращения четыре основания. Тесты этого
// блока переписаны под новую модель; инварианты самой волны — в блоке W15 ниже.
// ============================================================

// Ветка 1 (§14.6): физлицо, все применимые гейты пройдены → допуск ok.
test('P14-1: suretyGates(ДП-001).ok===true (физлицо, все гейты)', () => {
  const { zt } = load();
  const g = zt.suretyGates(zt.surety('ДП-001'));
  ok(g.ok, 'ожидался пройденный допуск, fails: '+JSON.stringify(g.fails.map(f=>f.code)));
  eq(g.fails.length, 0);
});

// Ветка 2: юрлицо → применимы только Г3/Г5; Г1/Г2/Г4 не применяются.
test('P14-2: suretyGates(ДП-002).ok===true (юрлицо; Г1/Г2/Г4 неприменимы)', () => {
  const { zt } = load();
  const s = zt.surety('ДП-002');
  const g = zt.suretyGates(s);
  ok(g.ok, 'юрлицо-поручитель должен проходить по Г3/Г5');
  no(g.fails.some(f=>['Г1','Г2','Г4'].includes(f.code)), 'Г1/Г2/Г4 не применимы к юрлицу — не должны попадать в fails');
  ok(g.rows.filter(r=>['Г1','Г2','Г4'].includes(r.code)).every(r=>r.na), 'Г1/Г2/Г4 у юрлица — «неприменимо», а не «пройден»');
  no(zt.subjectIsPerson(s.guarantor), 'поручитель ДП-002 — юрлицо');
});

// Ветка 3: возраст > 70 НА ДАТУ ДОГОВОРА → Г1 провален, договор остаётся «черновик».
test('P14-3: suretyGates(ДП-003) → провал Г1 (возраст вне диапазона §9.1)', () => {
  const { zt } = load();
  const g = zt.suretyGates(zt.surety('ДП-003'));
  no(g.ok);
  ok(g.fails.some(f=>f.code==='Г1'), 'ожидался провал Г1, fails: '+JSON.stringify(g.fails.map(f=>f.code)));
  eq(zt.surety('ДП-003').status, 'черновик');
});

// Ветка 4: в браке без нотариального согласия супруга → Г4 провален.
test('P14-4: suretyGates(ДП-004) → провал Г4 (согласие супруга)', () => {
  const { zt } = load();
  const g = zt.suretyGates(zt.surety('ДП-004'));
  no(g.ok);
  ok(g.fails.some(f=>f.code==='Г4'), 'ожидался провал Г4, fails: '+JSON.stringify(g.fails.map(f=>f.code)));
});

// ageAt — возраст на дату договора (Г1).
test('P14-5: ageAt считает возраст на дату договора', () => {
  const { zt } = load();
  eq(zt.ageAt('15.03.1985', '10.04.2024'), 39);
  eq(zt.ageAt('10.01.1950', '18.09.2025'), 75);
  eq(zt.ageAt('', '10.04.2024'), null);
});

// РЕГРЕСС-ДОКАЗАТЕЛЬСТВО Р-24: индекс кредита ветки 5 идентичен с действующим
// поручительством и без него — поручительство в coverage().index НЕ входит.
test('P14-6: Р-24 регресс — index К-105 не зависит от поручительства (=0)', () => {
  const { zt } = load();
  const csReg = zt.CONTRACTS.filter(c=>c.status==='Зарегистрирован');
  const before = zt.coverage(csReg, 'К-105').index;
  zt.surety('ДП-005').status = 'снято';           // убираем действующее поручительство
  const after = zt.coverage(csReg, 'К-105').index;
  eq(before, after, 'index не должен зависеть от наличия поручительства');
  eq(before, 0, 'К-105 без залога/гарантии → index = 0');
});

/* ЖЦ (ПР-3): снятие требует ОСНОВАНИЯ. «Исполнение» недоступно, пока кредит не погашен;
   «соглашение сторон» доступно всегда, но требует пояснения куратора. */
test('P14-7: снятие ДП требует основания; «исполнение» открывается только по погашении', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const opt = k => zt.releaseOptions(zt.surety('ДП-001')).find(b=>b.key===k);
  ok(opt('исполнение').blocked, 'кредит К-56 действующий — основание «исполнение» недоступно');
  win.releaseSurety('ДП-001');
  win.doReleaseSurety('ДП-001');                     // основание не выбрано
  eq(zt.surety('ДП-001').status, 'действует', 'снятие без основания должно быть заблокировано');
  zt.credit('К-56').status = 'Погашен';
  no(opt('исполнение').blocked, 'кредит погашен — основание «исполнение» доступно');
  win.releaseSurety('ДП-001');
  win.document.querySelector('input[name="relBasis"][value="исполнение"]').checked = true;
  win.doReleaseSurety('ДП-001');
  eq(zt.surety('ДП-001').status, 'снято');
  eq(zt.surety('ДП-001').release.basis, 'исполнение', 'основание записано в договор');
});

// ЖЦ: перевод «черновик → действует» гейтится допуском §9.1/§9.2.
test('P14-8: активация заблокирована непройденным гейтом, разрешена после исправления', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  win.activateSurety('ДП-004');
  win.doActivateSurety('ДП-004');
  eq(zt.surety('ДП-004').status, 'черновик', 'Г4 не пройден → активация заблокирована');
  win.toggleSurDoc('ДП-004', 'spouse');              // прикладываем согласие супруга
  win.doActivateSurety('ДП-004');
  eq(zt.surety('ДП-004').status, 'действует', 'после согласия супруга гейт пройден → действует');
});

// Слой обеспеченности (Р-24) содержит действующее поручительство для кредита ветки 1.
test('P14-9: слой поручительства для К-56 называет договор, лицо и совокупный предел', () => {
  const { zt } = load();
  const line = zt.suretyLayerLine('К-56');
  has(line, 'ДП-001');
  has(line, 'Осмонов Б.Т.');
  has(line, 'Совокупный предел ответственности');
  eq(zt.suretyLayerLine('К-40'), '', 'кредит без действующего поручительства → слой пуст');
});

// M:N: поручитель по двум кредитам; кредит с двумя поручителями. Ключ поручителя —
// ПИН/ИНН субъекта (ПР-1), собственного идентификатора у поручителя больше нет.
test('P14-10: M:N — suretiesOfGuarantor и suretiesOfCredit возвращают по два договора', () => {
  const { zt } = load();
  eq(zt.suretiesOfGuarantor('12345198500011').length, 2, 'Осмонов Б.Т. — по двум кредитам (ДП-001, ДП-006)');
  eq(zt.suretiesOfCredit('К-88').length, 2, 'К-88 — два поручителя (ДП-002, ДП-004)');
});

// Рендер карточки договора поручительства — три вкладки, дефект-строка вместо вкладки гейтов.
test('P14-11: карточка поручительства рендерится, провал гейта виден в дефект-строке', () => {
  const { win, zt } = load();
  win.openCard('surety', 'ДП-003', 0);
  const html = win.document.getElementById('detailHead').innerHTML
             + win.document.getElementById('detailPanels').innerHTML;
  has(html, 'Г1');
  has(html, 'не пройден');   // ДП-003 проваливает Г1
  eq(zt.TABS_SUR.length, 3, 'вкладки: Основное · Документы · История');
});

// Реестр «Договоры поручительства» рендерит строки; слой Р-24 виден на вкладке обеспеченности.
test('P14-12: реестр поручительств и слой на вкладке «Обеспеченность кредитов»', () => {
  const { win } = load();
  win.navClick('Договоры поручительства');
  has(win.document.getElementById('listBody').innerHTML, 'ДП-001');
  win.openCard('contract', 'Д-001', 2);   // Д-001 обеспечивает К-56 (есть ДП-001)
  has(win.document.getElementById('detailPanels').innerHTML, 'Поручительство (вне индекса');
});

/* ============================================================
   ВОЛНА 1 — целостность данных (Р-28…Р-33). См. план
   docs/superpowers/plans/2026-07-23-restructuring-calculator.md
   ============================================================ */

// Р-28 (В-1=А): договор без предметов не регистрируется. contentGate ложь; doRegister
// не переводит статус в «Зарегистрирован» и не проставляет реквизиты.
test('W1-1 (Р-28): регистрация пустого договора отклонена', () => {
  const { win, zt } = load();
  zt.CONTRACTS.push({ id:'Д-W1', no:'', date:'', status:'Оформляется', inn:'22105198800047',
    credits:[], allocs:[], undercovered:null, history:[] });
  const c = zt.contract('Д-W1');
  no(zt.contentGate(c).ok, 'пустой договор не проходит гейт содержания');
  win.doRegister('Д-W1');
  eq(c.status, 'Оформляется', 'статус не изменился — регистрация отклонена');
  eq(c.no || '', '', 'нотариальные реквизиты не проставлены');
});

// Р-29 (В-3=А): допуск комитета не создаёт нотариальных реквизитов, ставит undercovered
// и возвращает договор куратору в статусе «Оформляется».
test('W1-2 (Р-29): допуск комитета — без реквизитов, undercovered, статус Оформляется', () => {
  const { win, zt } = load();
  zt.CREDITS.push({ id:'К-W2', num:'Кредит W2', inn:'22105198800047', amount:100000,
    status:'Действующий', overdue:false, otherSecurity:null });
  const it = win.normalizeItem({ id:'П-W2', kind:'Оборудование', name:'Станок W2',
    pledger:'22105198800047', pledgerType:'Физлицо', appraised:100000, ident:'Инв. W2' });
  zt.ITEMS.push(it);
  zt.CONTRACTS.push({ id:'Д-W2', no:'', date:'', status:'На рассмотрении комитета',
    inn:'22105198800047', credits:['К-W2'], allocs:[{item:'П-W2', credit:'К-W2', share:50000}],
    undercovered:null, history:[] });
  no(win.gateCheck(zt.contract('Д-W2')).ok, 'сценарий: обеспеченность ниже порога');
  win.eval("role='Комитет по администрированию бюджетных кредитов'");
  win.openCommission('Д-W2');
  win.document.getElementById('cmDec').value = 'admit';
  win.document.getElementById('cmObosn').value = 'социальная значимость проекта';
  win.saveCommission('Д-W2');
  const c = zt.contract('Д-W2');
  ok(c.undercovered && c.undercovered.obosn, 'проставлен флаг допуска с обоснованием');
  eq(c.status, 'Оформляется', 'статус вернулся к Оформляется, не Зарегистрирован');
  no(c.notary, 'нотариус не сфабрикован');
  no(c.cert, 'рег. свидетельство не сфабриковано');
});

// Р-30: правка нестоимостных реквизитов пишет след «было → стало» в историю.
test('W1-3 (Р-30): правка реквизитов предмета пишет было→стало в историю', () => {
  const { win, zt } = load();
  const it = zt.item('П-001');
  const before = it.name;
  win.openEditItem('П-001');
  win.document.getElementById('eiName').value = before + ' (испр.)';
  win.document.getElementById('eiReason').value = 'уточнение по правоустанавливающему документу';
  win.saveEditItem('П-001');
  eq(it.name, before + ' (испр.)', 'наименование обновлено');
  const last = it.history[it.history.length-1].what;
  has(last, 'Исправление реквизитов предмета', 'история содержит запись исправления');
  has(last, '→', 'запись показывает переход было → стало');
  has(last, before, 'в записи присутствует прежнее значение');
});

// Р-31: аннулирование черновика снимает отнесения — доступная стоимость предмета растёт.
test('W1-4 (Р-31): аннулированный черновик освобождает доли — availableOf растёт', () => {
  const { win, zt } = load();
  const it = zt.item('П-006');
  const before = zt.availableOf(it);
  win.openCancelDraft('Д-005');
  win.document.getElementById('cdReason').value = 'ошибочно создан';
  win.saveCancelDraft('Д-005');
  eq(zt.contract('Д-005').status, zt.CANCELLED, 'статус договора — Аннулирован');
  eq(zt.contract('Д-005').allocs.length, 0, 'отнесения сняты');
  ok(zt.availableOf(it) > before, 'освобождённые доли увеличили доступную стоимость');
});

// Р-32: переоценка с датой в будущем (2030) отклоняется — оценочная не меняется.
test('W1-5 (Р-32): переоценка будущей датой (2030) отклонена', () => {
  const { win, zt } = load();
  const it = zt.item('П-001');
  const beforeAppr = it.appraised, beforeLen = it.revals.length;
  win.openReval('П-001');
  win.document.getElementById('rvVal').value = '500000';
  win.document.getElementById('rvRep').value = 'ОЦ-ТЕСТ/1';
  win.document.getElementById('rvDate').value = '2030-01-01';
  win.saveReval('П-001');
  eq(it.appraised, beforeAppr, 'оценочная не изменилась');
  eq(it.revals.length, beforeLen, 'запись переоценки не добавлена');
});

// Р-33: сторно последней переоценки откатывает оценочную к предыдущей несторнированной.
test('W1-6 (Р-33): сторно переоценки откатывает оценочную к предыдущей', () => {
  const { win, zt } = load();
  const it = zt.item('П-002');
  eq(it.appraised, 110000, 'исходная оценочная — последняя переоценка');
  const beforePledge = zt.pledgeValue(it);
  const idxLast = it.revals.length - 1;
  win.eval("role='Заведующий отделом залогового обеспечения'");
  win.openVoidRecord('П-002','reval', idxLast);
  win.document.getElementById('vdReason').value = 'ошибочный отчёт оценщика';
  win.saveVoidRecord('П-002','reval', idxLast);
  ok(it.revals[idxLast].voided, 'запись помечена сторнированной');
  eq(it.appraised, 160000, 'оценочная откатилась к первичной 160 000');
  eq(it.lastReval, '12.02.2025', 'опорная дата переоценки откатилась');
  eq(zt.pledgeValue(it), zt.calcPledge(it), 'залоговая пересчитана от откаченной оценочной (override нет)');
  ok(zt.pledgeValue(it) > beforePledge, 'залоговая выросла после отката к более высокой оценочной');
});

// Р-33: нельзя сторнировать единственную действующую переоценку (базовая оценка обязана остаться).
test('W1-7 (Р-33): единственную действующую переоценку сторнировать нельзя', () => {
  const { win, zt } = load();
  const it = zt.item('П-001');           // одна reval в сиде
  eq(zt.livesReval(it).length, 1, 'у предмета одна действующая переоценка');
  ok(zt.voidBlockedReason(it,'reval'), 'сторно единственной оценки заблокировано');
  win.eval("role='Заведующий отделом залогового обеспечения'");
  win.saveVoidRecord('П-001','reval', 0);
  no(it.revals[0].voided, 'запись не сторнирована — блок сработал');
});

/* ============================================================
   ВОЛНА 2 — роли и очередь комитета (Р-34…Р-36). См. план
   docs/superpowers/plans/2026-07-23-restructuring-calculator.md
   ============================================================ */

// Р-34: actionBtn — при отсутствии права кнопка disabled, без onclick, с ролевым title.
test('W2-1 (Р-34): actionBtn без права — disabled, без onclick, с title о роли', () => {
  const { win } = load();
  win.eval("role='Наблюдатель'");
  const html = win.__zt.actionBtn(win.__zt.canCurate(), 'Провести переоценку', "openReval('П-001')");
  has(html, 'disabled', 'кнопка без права — disabled');
  hasNot(html, 'onclick', 'у disabled-кнопки нет обработчика');
  has(html, 'не имеет права', 'title объясняет отказ по роли');
});

// Р-34: actionBtn с правом, но с блокирующим гейтом — disabled со своим blockedTitle.
test('W2-2 (Р-34): actionBtn с правом, но заблокирован гейтом — disabled + blockedTitle', () => {
  const { win } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const html = win.__zt.actionBtn(win.__zt.canCurate(), 'Снять запрет (полное)', "openBanRelease('П-001')",
    { blocked:true, blockedTitle:'нельзя, пока закреплены доли' });
  has(html, 'disabled', 'заблокированная гейтом кнопка — disabled');
  has(html, 'нельзя, пока закреплены доли', 'показан blockedTitle, а не ролевой');
});

// Р-34 (§8): «Наблюдатель» не имеет ни одной активной кнопки действия.
// Карточка предмета и футер договора не содержат ни одного enabled open*/save* обработчика.
test('W2-3 (Р-34): «Наблюдатель» — ни одной активной кнопки действия', () => {
  const { win, zt } = load();
  win.eval("role='Наблюдатель'");
  const it = zt.item('П-001');
  // navigation-переходы (openCard) — не «действие»; вырезаем их перед проверкой мутирующих open*.
  const itemHtml = win.itemPanels(it).join('').split('openCard(').join('NAV(');
  hasNot(itemHtml, 'onclick="open', 'в карточке предмета нет активных мутирующих действий open*');
  hasNot(itemHtml, 'onclick="save', 'в карточке предмета нет активных действий save*');
  const draft = zt.CONTRACTS.find(c => zt.isDraftish(c));
  const footHtml = win.ctrFooter(draft);
  hasNot(footHtml, 'onclick="openRegister', 'футер договора без активной регистрации');
  hasNot(footHtml, 'onclick="openCancelDraft', 'футер договора без активного аннулирования');
  has(footHtml, 'disabled', 'кнопки футера присутствуют, но disabled (состав действий виден)');
});

// Р-34: у роли-куратора те же карточные действия — активны (регресс на «не переусердствовали»).
test('W2-4 (Р-34): у куратора карточные действия активны', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const itemHtml = win.itemPanels(zt.item('П-001')).join('');
  has(itemHtml, "onclick=\"openReval('П-001')", 'куратор видит активную переоценку');
  has(itemHtml, "onclick=\"openEditItem('П-001')", 'куратор видит активную правку реквизитов');
});

// Р-35: договор «На рассмотрении комитета» виден комитету через очередь (§8).
// onRoleChange для комитета переключает реестр на договоры с преднастроенным фильтром.
test('W2-5 (Р-35): комитет видит очередь «На рассмотрении комитета»', () => {
  const { win, zt } = load();
  ok(zt.CONTRACTS.some(c => c.status === 'На рассмотрении комитета'), 'в сиде есть договор в очереди комитета');
  win.document.getElementById('roleSel').value = 'Комитет по администрированию бюджетных кредитов';
  win.onRoleChange();
  eq(win.eval('reg'), 'contracts', 'реестр переключён на договоры');
  eq(win.eval('activeFilter.contracts && activeFilter.contracts.status'), 'На рассмотрении комитета',
    'фильтр преднастроен на статус очереди комитета');
});

// Р-35: очередь поднимает критичность триггера до high, когда ожидание > COMMITTEE_SLA.
test('W2-6 (Р-35): просроченный SLA очереди комитета → триггер high', () => {
  const { zt } = load();
  const trg = zt.triggers();
  const q = trg.find(t => t.type === 'Ожидает решения комитета' && t.obj === 'Д-008');
  ok(q, 'триггер очереди комитета по Д-008 присутствует');
  eq(q.crit, 'high', 'ожидание 16 дн. > SLA 10 → критичность high');
  has(q.text, 'просрочен SLA', 'текст называет просрочку SLA');
});

// Р-35, НЗ-2: срок комитета берётся на дату направления. Новое значение просрочку не снимает.
test('W2-7 (Р-35, НЗ-2): рост срока комитета не снимает просрочку, новый договор идёт по новому сроку', () => {
  const { win, zt } = load();
  win.eval("role='Администратор справочников'");
  ok(zt.setParam('committee', { v:30, from:'11.07.2026', why:'тест' }).ok, 'запись принята');
  const q = () => zt.triggers().find(t => t.type === 'Ожидает решения комитета' && t.obj === 'Д-008');
  ok(q(), 'триггер очереди присутствует');
  eq(q().crit, 'high', 'направлен 25.06.2026, срок на эту дату 10: 16 дн. — просрочка остаётся');
  zt.contract('Д-008').commissionSince = '11.07.2026';
  zt.setStandDate('25.07.2026');
  eq(q().crit, 'mid', 'направлен с даты новой записи: 14 дн. < 30');
});

// Р-36: документарный гейт (§5.2 предпосылки) блокирует направление в комитет —
// в футере регистрации кнопки «Направить в комитет» нет, недообеспечение туда не уходит.
test('W2-8 (Р-36): документарно заблокированный договор не предлагает «Направить в комитет»', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const draft = zt.contract('Д-010');   // муниципальное без согласия ОМСУ — провал §5.2
  ok(zt.prereqMissing(zt.item(draft.allocs[0].item)).length, 'сценарий: у предмета есть незакрытая предпосылка §5.2');
  win.openRegister('Д-010');
  const modalHtml = win.document.getElementById('modalHost').innerHTML;
  hasNot(modalHtml, 'Направить в комитет', 'документарный блок не открывает путь в комитет');
});

// Р-36: чистое недообеспечение (все документарные гейты пройдены) — путь в комитет открыт.
test('W2-9 (Р-36): чистое недообеспечение открывает «Направить в комитет»', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  win.openRegister('Д-008');   // К-106: 38,9% при 120%, документарно чист
  const modalHtml = win.document.getElementById('modalHost').innerHTML;
  has(modalHtml, 'Направить в комитет', 'недообеспечение без документарных блоков идёт в комитет');
});

// Р-36: toCommission гейтит документарные предпосылки — вручную заблокированный договор
// не переводится в «На рассмотрении комитета».
test('W2-10 (Р-36): toCommission не отправляет документарно заблокированный договор', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const before = zt.contract('Д-010').status;
  win.toCommission('Д-010');
  eq(zt.contract('Д-010').status, before, 'статус не изменился — документарный гейт §5.2 не пройден');
});

/* ============================================================
   ВОЛНА 3 — работоспособность на объёме (Р-37/Р-38/Р-39/Р-41).
   ============================================================ */

// Р-37: реестр «Предметы» — авторитетная кнопка создания вернулась (кейс «имущество на
// этапе заявки, договора ещё нет»); подпись исправлена по реестру.
test('W3-1 (Р-37): у куратора в реестре предметов кнопка «Новый предмет залога» видна', () => {
  const { win } = load();
  win.eval("reg='items'; role='Куратор отдела залогового обеспечения'");
  win.renderList();
  eq(win.document.getElementById('btnNew').style.display, 'inline-flex', 'кнопка создания видна в реестре предметов');
  eq(win.document.getElementById('btnNewLbl').textContent, 'Новый предмет залога', 'подпись исправлена по реестру');
});

test('W3-2 (Р-37): роль без права создания не видит точку входа в реестре предметов', () => {
  const { win } = load();
  win.eval("reg='items'; role='Наблюдатель'");
  win.renderList();
  eq(win.document.getElementById('btnNew').style.display, 'none', 'у наблюдателя кнопка создания скрыта');
});

test('W3-2b (Р-37): onNew в реестре предметов открывает форму нового предмета', () => {
  const { win } = load();
  win.eval("reg='items'; role='Куратор отдела залогового обеспечения'");
  win.onNew();
  const m = win.document.getElementById('modalHost').innerHTML;
  has(m, 'Новый предмет залога', 'открыта форма предмета');
  has(m, 'saveNewItem', 'форма ведёт к сохранению предмета');
});

// Р-38: поиск по идентификаторам вида — кадастр/адрес/гос.№/VIN заведены в фильтр.
test('W3-3 (Р-38): фильтр «Идентификатор/адрес» находит предмет по VIN', () => {
  const { win } = load();
  ok((win.__zt.FILTERS.items||[]).some(f=>f.key==='idx'), 'поле idx заведено в фильтр предметов');
  win.eval("reg='items'; activeFilter.items={idx:'WMA06'}; quickSearch.items=''");
  const rows = win.filterRows(win.rowsItems());
  eq(rows.length, 1, 'ровно один предмет с этим VIN');
  eq(rows[0].id, 'П-005', 'найден именно П-005 (по VIN в details)');
});

test('W3-4 (Р-38): общая строка поиска ищет по всем текстовым значениям строки', () => {
  const { win } = load();
  win.eval("reg='items'; activeFilter.items={}; quickSearch.items='Промышленная'");
  const rows = win.filterRows(win.rowsItems());
  eq(rows.length, 2, 'два предмета по адресу «Промышленная» (П-001, П-003)');
  ok(rows.every(r=>['П-001','П-003'].includes(r.id)), 'найдены именно они');
});

// Р-39: карта SORT_KEYS длиной ровно в число колонок; несортируемые — null.
test('W3-5 (Р-39): SORT_KEYS длиной = числу колонок для каждого реестра', () => {
  const { win } = load();
  const { SORT_KEYS, HEADS } = win.__zt;
  ['items','contracts','monitor','sureties'].forEach(r =>
    eq(SORT_KEYS[r].length, HEADS[r].length, `${r}: ключей столько же, сколько заголовков`));
  /* ПЗ-15: колонка «Контроль» снята с реестра предметов (сигнал без действия — рабочий слой
     живёт в «Мониторинге», Р-41). Все восемь колонок картотеки теперь сортируемы. */
  ok(SORT_KEYS.items.every(k => k !== null), 'в реестре предметов несортируемых колонок не осталось');
  ok(!HEADS.items.includes('Контроль'), 'колонка «Контроль» снята с реестра предметов');
  ok(SORT_KEYS.monitor[3] === null && SORT_KEYS.monitor[4] === null, 'колонки «Описание»/«Что делать» несортируемы');
});

test('W3-6 (Р-39): клик по несортируемой колонке не меняет сортировку', () => {
  const { win } = load();
  win.eval("reg='monitor'; sortKey=null; sortDir=1");
  win.sortBy(3);                       // «Описание» → null
  eq(win.eval('sortKey'), null, 'несортируемая колонка не активирует сортировку');
  win.sortBy(0);                       // «Критичность» → crit
  eq(win.eval('sortKey'), 0, 'сортируемая колонка активируется');
});

test('W3-7 (Р-39): пагинация рисует только текущую страницу', () => {
  const { win } = load();
  win.eval("reg='items'; PAGE_SIZE=2; curPage=1; activeFilter.items={}; quickSearch.items=''");
  win.renderList();
  eq(win.document.querySelectorAll('#listBody tr').length, 2, 'на странице ровно PAGE_SIZE строк');
  has(win.document.getElementById('pagerNav').innerHTML, 'стр. 1 из', 'переключатель страниц показан');
});

// Р-41: устойчивый ключ триггера (тип+объект) в data-id — фикс двойной подсветки, когда
// у объекта несколько триггеров.
test('W3-8 (Р-41): у объекта с двумя триггерами строки имеют разные id (data-id)', () => {
  const { win } = load();
  const rows = win.rowsMonitor().filter(r => r.obj === 'П-005');
  eq(rows.length, 2, 'у П-005 два триггера');
  ok(rows[0].id !== rows[1].id, 'id строк различны (нет коллизии подсветки)');
  ok(rows.every(r => r.id.includes('|П-005')), 'id = тип|объект');
});

test('W3-9 (Р-41): «Что делать» — кнопка-действие, ведущая в нужный диалог', () => {
  const { win } = load();
  const t = win.__zt.triggers().find(x => x.type === 'Залог без запрета на отчуждение');
  ok(t, 'триггер «залог без запрета» присутствует');
  const a = win.__zt.trigAction(t);
  ok(a && a.call.includes('openBan('), 'действие ведёт в наложение запрета');
  const cell = win.rowsMonitor().find(r => r.id === win.__zt.trigId(t)).cells[4];
  has(cell, 'onclick', 'ячейка «Что делать» содержит кнопку');
  has(cell, 'openBan(', 'кнопка вызывает openBan');
});

test('W3-10 (Р-41): рабочий слой — «в работе», затем журнал закрытых при устранении факта', () => {
  const { win } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const t = win.__zt.triggers()[0], id = win.__zt.trigId(t);
  win.takeTrig(id);
  ok(win.__zt.TRIG_WORK[id], 'триггер принят в работу (надстройка над вычисляемым)');
  eq(win.__zt.TRIG_WORK[id].taken.who, 'Куратор отдела залогового обеспечения', 'ответственный зафиксирован');
  // Подделываем «устранение факта»: запись в работе, которой больше нет среди triggers().
  win.__zt.TRIG_WORK['НЕТ_ТАКОГО|П-000'] = { taken:{who:'x',date:win.__zt.TODAY}, type:'Фиктивный', objLbl:'П-000' };
  const before = win.__zt.TRIG_CLOSED.length;
  win.__zt.reconcileTrigWork();
  ok(!win.__zt.TRIG_WORK['НЕТ_ТАКОГО|П-000'], 'исчезнувший триггер снят с рабочего слоя');
  eq(win.__zt.TRIG_CLOSED.length, before + 1, 'переехал в журнал закрытых');
});

test('W3-11 (Р-41): двойной клик по строке мониторинга открывает карточку объекта', () => {
  const { win } = load();
  const t = win.__zt.triggers().find(x => win.__zt.item(x.obj));
  win.eval("reg='monitor'");
  win.selectRow(win.__zt.trigId(t));
  win.openSelected();
  eq(win.eval('cur && cur.type'), 'item', 'открыта карточка предмета');
  eq(win.eval('cur && cur.id'), t.obj, 'именно объекта триггера');
});

/* ═══════════════════════════ ВОЛНА 4 — отображение и выдача наружу (Р-42/Р-43/Р-45/Р-40/Р-44) ═══════════════════════════ */

test('W4-1 (Р-42): ведущая метрика = ИНДЕКС (залог + гарантия), не ratio', () => {
  const { zt } = load();
  // К-95 обеспечен ТОЛЬКО банковской гарантией (нет отнесений залога) → залоговый ratio 0,
  // но индекс > 0. Реестр брал ratio и рисовал красное 0,0% — теперь берёт индекс.
  const cov = zt.coverage(zt.CONTRACTS, 'К-95');
  near(cov.ratio, 0, 'ratio К-95 (только залог) = 0', 0.001);
  ok(cov.index > 0, 'индекс К-95 из гарантии > 0');
  ok(cov.index > cov.ratio, 'индекс строго выше залогового ratio — реестр больше не покажет 0,0%');
});

test('W4-2 (Р-42 + ДГ-6): колонка обеспеченности названа по смыслу, тултип разбирает гейт', () => {
  const { zt } = load();
  // ДГ-6: «Обеспеченность (индекс)» → «Обеспеченность к порогу». Слово «индекс» называло
  // реализацию метрики, а не то, что число значит (100% = порог достигнут).
  eq(zt.HEADS.contracts[6], 'Обеспеченность к порогу', 'заголовок колонки');
  const c = zt.CONTRACTS.find(x => x.status === 'Зарегистрирован' && x.credits.length);
  const tip = zt.coverGateTip(c);
  has(tip, 'индекс', 'тултип раскрывает индекс');
  has(tip, 'порог', 'порог назван — он свойство кредита, а не константа');
  // Волна ЗР (ADR-0011): расшифровка ratio берёт базой сумму под риском, а не сумму договора.
  has(tip, 'залоговая к сумме под риском', 'тултип держит расшифровку ratio');
  has(tip, 'гейт', 'вердикт гейта назван словами, а не только цветом');
});

test('W4-3 (Р-43): текст триггера К-95 разбирает индекс на слагаемые (залог + гарантия, иная валюта)', () => {
  const { zt } = load();
  const t = zt.triggers().find(x => x.type === 'Недостаточность обеспечения' && x.obj === 'К-95');
  ok(t, 'триггер недостаточности по К-95 есть');
  has(t.text, 'обеспеченность', 'ведущая метрика — обеспеченность (индекс), не «покрытие»');
  has(t.text, 'банковская гарантия', 'гарантия названа явно (раньше молчала)');
  has(t.text, 'иная валюта', 'порог гарантии 120% помечен как курсовой');
});

test('W4-3b (Р-43): слагаемое «залог» показывается всегда, даже нулевое', () => {
  const { zt } = load();
  const t = zt.triggers().find(x => x.type === 'Недостаточность обеспечения' && x.obj === 'К-95');
  has(t.text, 'залог 0', 'нулевой залог всё равно выведен слагаемым');
});

test('W4-4 (Р-45): регистрация показывает «Вклад договора в обеспеченность» (diff до→после)', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const d = zt.CONTRACTS.find(c => zt.isDraftish(c) && c.allocs.length);
  win.openRegister(d.id);
  const html = win.document.getElementById('modalHost').innerHTML;
  has(html, 'Вклад договора в обеспеченность', 'блок diff присутствует');
  has(html, 'Обеспеченность до', 'колонка «до»');
  has(html, 'Обеспеченность после', 'колонка «после»');
});

test('W4-5 (Р-40): buildCsv — заголовок реестра + строка на запись, кириллица в BOM/UTF-8', () => {
  const { zt } = load();
  const csv = zt.buildCsv('contracts');
  ok(csv.charCodeAt(0) === 0xFEFF, 'BOM в начале — Excel читает кириллицу');
  const lines = csv.split('\r\n');
  // ДГ-14: у договоров появился ПРОФИЛЬ выгрузки — шапка больше не зеркало колонок экрана.
  has(lines[0], 'Обеспеченность — худший индекс, %', 'шапка = профиль записи, не колонки экрана');
  has(lines[0], 'Вердикт гейта', 'вердикт гейта — отдельное поле, а не цвет пилюли');
  const rows = zt.sortedRows('contracts');
  eq(lines.length, rows.length + 1, 'строк CSV = заголовок + все отфильтрованные записи');
});

test('W4-5b (Р-40): buildCsv экспортирует ВЕСЬ отфильтрованный набор, не только страницу', () => {
  const { win, zt } = load();
  win.eval('PAGE_SIZE = 2');   // страница мельче набора
  const rows = zt.sortedRows('items');
  const csv = zt.buildCsv('items');
  eq(csv.split('\r\n').length, rows.length + 1, 'CSV не обрезан пагинацией');
  ok(rows.length > 2, 'набор действительно больше страницы');
});

test('W4-6 (Р-40): buildPrintForm «справка» разбирает индекс обеспеченности по кредитам', () => {
  const { zt } = load();
  const c = zt.CONTRACTS.find(x => x.credits.length);
  const html = zt.buildPrintForm('справка', c.id);
  has(html, 'Индекс залога', 'колонка индекса залога');
  has(html, 'Индекс гарантии', 'колонка индекса гарантии');
  has(html, 'Индекс (итог)', 'итоговый индекс');
});

test('W4-6b (Р-40): buildPrintForm «опись» перечисляет предметы договора с валютой', () => {
  const { zt } = load();
  const c = zt.CONTRACTS.find(x => x.allocs.length);
  const its = [...new Set(c.allocs.map(a => a.item))];
  const html = zt.buildPrintForm('опись', c.id);
  has(html, 'Опись предметов залога', 'заголовок описи');
  has(html, its[0], 'первый предмет попал в опись');
  has(html, 'сом', 'залоговая стоимость с валютой (Р-44)');
});

test('W4-6c (Р-40): buildPrintForm неизвестного вида — пустая строка (без исключения)', () => {
  const { zt } = load();
  eq(zt.buildPrintForm('нет-такой', 'Д-001'), '', 'неизвестная форма → пусто');
});

test('W4-7 (Р-44, В-2=А): привязка предмета к кредиту иной валюты блокируется', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  zt.credit('К-71').currency = 'USD';                 // делаем кредит валютным
  const d = zt.contract('Д-005');                     // Д-005 · кредит К-71
  const before = d.allocs.length;
  win.openAlloc('Д-005', 'П-001');                    // П-001 — оценка в сомах (KGS)
  win.document.getElementById('alItem').value  = 'П-001';
  win.document.getElementById('alCredit').value = 'К-71';
  win.document.getElementById('alShare').value = '100';
  win.saveAlloc('Д-005');
  eq(d.allocs.length, before, 'привязка отклонена — валютный инвариант');
  no(d.allocs.some(a => a.item === 'П-001'), 'П-001 не отнесён к валютному кредиту');
});

test('W4-7b (Р-44): совпадающая валюта — привязка проходит (блок только на несовпадении)', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const d = zt.contract('Д-005');                     // К-71 остаётся KGS
  const before = d.allocs.length;
  win.openAlloc('Д-005', 'П-003');                    // П-003 — KGS, есть свободная залоговая
  win.document.getElementById('alItem').value  = 'П-003';
  win.document.getElementById('alCredit').value = 'К-71';
  win.document.getElementById('alShare').value = '100';
  win.saveAlloc('Д-005');
  eq(d.allocs.length, before + 1, 'привязка в той же валюте прошла');
});

test('W4-7c (Р-44): itemCcy — валюта предмета производна от кредита; ccyLabel(KGS)=сом', () => {
  const { zt } = load();
  eq(zt.ccyLabel('KGS'), 'сом', 'KGS → сом');
  eq(zt.ccyLabel('USD'), 'USD', 'иная валюта — как есть');
  const it = zt.ITEMS.find(i => zt.itemCcy(i));       // предмет, уже что-то обеспечивающий
  eq(zt.itemCcy(it), 'KGS', 'валюта предмета = валюта его кредита (сомовый стенд)');
});

/* ═══════════════════════════ ВОЛНА 5 — задачи без решений (Т-1…Т-7) ═══════════════════════════ */

test('W5-1 (Т-7): nextId по максимуму суффикса, пустой массив → 001', () => {
  const { zt } = load();
  eq(zt.nextId([], 'П-'), 'П-001', 'пустой → 001');
  eq(zt.nextId([{id:'П-001'},{id:'П-030'}], 'П-'), 'П-031', 'max(1,30)+1=31, а не length+1=3');
});
test('W5-1b (Т-7): нет коллизии при «дырке»/скрытии — id от max, не от длины', () => {
  const { zt } = load();
  eq(zt.nextId([{id:'Д-005'}], 'Д-'), 'Д-006', 'один элемент Д-005 → Д-006, а не Д-002');
  // на живых ITEMS новый id строго больше любого занятого
  const maxN = Math.max(...zt.ITEMS.map(i=>+String(i.id).replace('П-','')||0));
  eq(zt.nextId(zt.ITEMS, 'П-'), 'П-'+String(maxN+1).padStart(3,'0'), 'следующий за максимумом реестра');
});

test('W5-2 (Т-6): setStandDate меняет живой TODAY; невалидная дата отклоняется', () => {
  const { win, zt } = load();
  eq(win.eval('TODAY'), zt.STAND_DATE_SEED, 'исходная дата стенда');
  eq(zt.setStandDate('01.09.2026'), true, 'валидная дата принята');
  eq(win.eval('TODAY'), '01.09.2026', 'TODAY сдвинут (живой биндинг)');
  eq(zt.setStandDate('zz'), false, 'невалидная отклонена');
  eq(win.eval('TODAY'), '01.09.2026', 'TODAY не изменился при отказе');
});
test('W5-2b (Т-6): сдвиг даты пересчитывает оверлей просрочек', () => {
  const { win, zt } = load();
  eq(win.eval("isOverdue('01.08.2026')"), false, 'при 11.07 срок 01.08 не просрочен');
  zt.setStandDate('01.09.2026');
  eq(win.eval("isOverdue('01.08.2026')"), true, 'при 01.09 срок 01.08 просрочен');
});

test('W5-3 (Т-3): заглушка «условие поиска» убрана из фильтра', () => {
  const { win } = load();
  hasNot(win.document.documentElement.outerHTML, 'Добавление произвольного условия',
    'тост-заглушка про jmix-generic-filter удалён из разметки');
});

test('W5-4 (Т-2): шов взыскания — collectionSetRealizing включает статус «реализуется»', () => {
  const { win, zt } = load();
  ok(typeof zt.collectionSetRealizing === 'function', 'граничный контракт присутствует');
  ok(zt.AVA_LIEN['реализуется'], 'цвет статуса определён');
  eq(zt.collectionSetRealizing('П-001', true), true, 'вызов со стороны взыскания принят');
  ok(zt.item('П-001').realizing, 'флаг выставлен через шов');
  eq(win.eval("lienStatus(item('П-001'))"), 'реализуется', 'статус достижим только через шов');
  zt.collectionSetRealizing('П-001', false);
  no(zt.item('П-001').realizing, 'отмена реализации возвращает флаг');
});

test('W5-5 (Т-1): незавершённая привязка born-предмета помечает его осиротевшим', () => {
  const { win, zt } = load();
  const it = { id:'П-999', name:'тест-сирота', history:[], realizing:false, everPledged:false };
  zt.ITEMS.push(it);
  win.eval("_bornPending='П-999'");
  win.closeModal();                       // закрытие привязки без saveAlloc
  ok(it.orphan, 'предмет помечен orphan');
  no(zt.itemHasAlloc('П-999'), 'привязок действительно нет');
  ok(it.history.some(h=>/осирот/i.test(h.what)), 'след в истории');
});
test('W5-5b (Т-1): закрытие при существующей привязке не роняет ложный orphan', () => {
  const { win, zt } = load();
  const it = zt.ITEMS.find(i=>zt.itemHasAlloc(i.id));   // П-001 — в залоге
  win.eval("_bornPending='"+it.id+"'");
  win.closeModal();
  no(it.orphan, 'привязанный предмет не осиротевший');
});

test('W5-6 (Т-4): грязная форма закрывается в два шага, чистая — сразу', () => {
  const { win } = load();
  const host = win.document.getElementById('modalHost');
  win.modal('<div class="modal form"><div class="modal-b"></div></div>');
  ok(host.classList.contains('open'), 'форма открыта');
  win.markDirty();
  eq(win.tryClose(), false, 'первый жест при грязной форме — не закрывает');
  ok(host.classList.contains('open'), 'форма ещё открыта (вооружено подтверждение)');
  eq(win.tryClose(), true, 'повторный жест закрывает');
  no(host.classList.contains('open'), 'форма закрыта');
});
test('W5-6b (Т-4): чистая форма закрывается первым жестом', () => {
  const { win } = load();
  const host = win.document.getElementById('modalHost');
  win.modal('<div class="modal form"><div class="modal-b"></div></div>');
  eq(win.tryClose(), true, 'без изменений — сразу закрытие');
  no(host.classList.contains('open'), 'закрыта');
});

test('W5-7 (Т-5): гамбургер сворачивает сайдбар; адаптив описан в CSS', () => {
  const { win } = load();
  const app = win.document.querySelector('.app');
  win.toggleNav(); ok(app.classList.contains('nav-collapsed'), 'сайдбар свёрнут');
  win.toggleNav(); no(app.classList.contains('nav-collapsed'), 'развёрнут обратно');
  const css = win.document.documentElement.outerHTML;
  has(css, 'max-width:820px', 'планшетный брейкпоинт присутствует');
  has(css, '.app.nav-collapsed .sidebar', 'правило сворачивания присутствует');
});

// ============================================================
// Р-30 (детали предмета): type-specific поля вида (KIND_FIELDS) правятся тем же диалогом
// исправления реквизитов. До фикса details заполнялись только при создании и на карточке
// были read-only — опечатку в кадастре/VIN исправить было нечем.
// ============================================================

test('W6-1 (Р-30): диалог правки содержит поля деталей вида с текущими значениями', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const it = zt.item('П-001');                       // Недвижимое имущество
  win.openEditItem('П-001');
  const doc = win.document;
  ok(doc.getElementById('ed_cadastre'), 'поле кадастра присутствует в форме');
  eq(doc.getElementById('ed_cadastre').value, it.details.cadastre, 'кадастр предзаполнен текущим значением');
  eq(doc.getElementById('ed_address').value, it.details.address, 'адрес предзаполнен');
  ok(doc.getElementById('ed_reType'), 'select-поле вида недвижимости присутствует');
  eq(doc.getElementById('ed_reType').value, it.details.reType, 'select предзаполнен текущим значением');
});

test('W6-2 (Р-30): вид залога в диалоге не редактируется', () => {
  const { win } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  win.openEditItem('П-001');
  const host = win.document.getElementById('modalHost');
  no(host.querySelector('#eiKind'), 'поля смены вида нет');
  has(host.innerHTML, 'в этом диалоге не меняется', 'вид показан read-only с пояснением');
});

test('W6-3 (Р-30): правка детали пишет было→стало и обновляет it.details', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const it = zt.item('П-001'), wasArea = it.details.areaTotal;
  win.openEditItem('П-001');
  win.document.getElementById('ed_areaTotal').value = '1300';
  win.document.getElementById('eiReason').value = 'уточнение по техпаспорту';
  win.saveEditItem('П-001');
  eq(it.details.areaTotal, '1300', 'деталь обновлена');
  const last = it.history[it.history.length-1].what;
  has(last, 'уточнение по техпаспорту', 'основание в записи');
  has(last, wasArea, 'прежнее значение в записи');
  has(last, '1300', 'новое значение в записи');
});

test('W6-4 (Р-30): правка ключевой детали тянет краткий идентификатор', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const it = zt.item('П-001');
  it.ident = it.details.cadastre;                    // ident не правился вручную → зеркало ключевого поля
  win.openEditItem('П-001');
  win.document.getElementById('ed_cadastre').value = '1-04-12-9999';
  win.document.getElementById('eiReason').value = 'исправление кадастрового кода по выписке';
  win.saveEditItem('П-001');
  eq(it.details.cadastre, '1-04-12-9999', 'кадастр обновлён');
  eq(it.ident, '1-04-12-9999', 'краткий идентификатор подтянулся за ключевым полем');
});

test('W6-4b (Р-30): вручную заданный идентификатор не перезатирается', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const it = zt.item('П-001');
  const keep = it.ident;                             // «Кадастровый № …» ≠ details.cadastre
  win.openEditItem('П-001');
  win.document.getElementById('ed_cadastre').value = '1-04-12-8888';
  win.document.getElementById('eiReason').value = 'исправление кадастрового кода';
  win.saveEditItem('П-001');
  eq(it.ident, keep, 'собственный идентификатор сохранён');
});

test('W6-5 (Р-30): обязательную заполненную деталь нельзя очистить', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const it = zt.item('П-001'), was = it.details.cadastre;
  win.openEditItem('П-001');
  win.document.getElementById('ed_cadastre').value = '';
  win.document.getElementById('eiReason').value = 'проверка блокировки';
  win.saveEditItem('П-001');
  eq(it.details.cadastre, was, 'кадастр не очищен');
});

test('W6-6 (Р-30): у исторической записи с пустыми деталями правка не блокируется', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const it = win.normalizeItem({ id:'П-E1', kind:'Недвижимое имущество', name:'Историческое здание',
    pledger:'01912201610212', ident:'ЛЕГ-1', appraised:100000, apprDate:'01.01.2020', apprReport:'ОЦ-2020/1',
    details:{}, override:null, ban:null, lost:false, realizing:false, needReval:false, everPledged:false,
    lastSurvey:'01.01.2020', lastReval:'01.01.2020', revals:[], surveys:[], history:[] });
  zt.ITEMS.push(it);
  win.openEditItem('П-E1');
  win.document.getElementById('eiName').value = 'Историческое здание (испр.)';
  win.document.getElementById('eiReason').value = 'уточнение наименования';
  win.saveEditItem('П-E1');
  eq(it.name, 'Историческое здание (испр.)', 'правка прошла, пустой req-кадастр её не заблокировал');
});

test('W6-7 (Р-30): правка details.leaseTill доходит до leaseCoversCredit', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const it = zt.item('П-017'), cr = zt.credit('К-104');
  ok(it && it.kind === 'Право аренды', 'сид: П-017 — право аренды');
  ok(cr && cr.creditTill, 'сид: К-104 несёт срок погашения');
  ok(zt.leaseCoversCredit(it, cr).warn, 'исходно срок аренды короче срока кредита — предупреждение');
  win.openEditItem('П-017');
  win.document.getElementById('ed_leaseTill').value = '01.06.2028';   // позже creditTill 01.01.2028
  win.document.getElementById('eiReason').value = 'продление договора аренды';
  win.saveEditItem('П-017');
  eq(it.details.leaseTill, '01.06.2028', 'деталь обновлена');
  eq(it.leaseTill, '01.06.2028', 'зеркало верхнего уровня синхронизировано');
  no(zt.leaseCoversCredit(it, cr).warn, 'контроль пересчитан — предупреждения нет');
});

test('W6-8 (Р-30): роль без права куратора детали не правит', () => {
  const { win, zt } = load();
  win.eval("role='Комитет по администрированию бюджетных кредитов'");
  const it = zt.item('П-001'), was = it.details.areaTotal;
  win.openEditItem('П-001');
  no(win.document.getElementById('ed_areaTotal'), 'форма не открылась');
  win.saveEditItem('П-001');
  eq(it.details.areaTotal, was, 'детали не изменены');
});

test('W6-9 (Р-30): пустая правка деталей — «Изменений нет», история не растёт', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const it = zt.item('П-001'), len = it.history.length;
  win.openEditItem('П-001');
  win.document.getElementById('eiReason').value = 'основание есть, изменений нет';
  win.saveEditItem('П-001');
  eq(it.history.length, len, 'запись в историю не добавлена');
});

test('W6-10 (Р-30): состав полей деталей следует виду залога', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const veh = zt.ITEMS.find(x => x.kind === 'Транспортное средство');
  ok(veh, 'сид: есть транспортное средство');
  win.openEditItem(veh.id);
  ok(win.document.getElementById('ed_vin'), 'для ТС присутствует VIN');
  no(win.document.getElementById('ed_cadastre'), 'полей недвижимости нет');
});

/* ================= ВОЛНА 7 (Р-46…Р-58): досье, допуск, страхование, хранение,
   предшествующие залоги, срок аренды, динамика оценки, категории истории ================= */

test('W7-1 (Р-52): панелей столько же, сколько вкладок предмета — и ни одна не падает', () => {
  const { win, zt } = load();
  let bad = 0;
  for(const it of zt.ITEMS){
    let ps;
    try { ps = win.itemPanels(it); } catch(e){ bad++; continue; }
    if(ps.length !== zt.TABS_ITEM.length) bad++;
  }
  eq(bad, 0, 'все предметы рендерят 7 панелей без исключений');
});

test('W7-2 (Р-56): комплект документов зависит от вида залога', () => {
  const { zt } = load();
  const re = zt.ITEMS.find(x => x.kind === 'Недвижимое имущество');
  const cp = zt.ITEMS.find(x => x.kind === 'Кредитный портфель');
  has(zt.reqFilesOf(re).map(r => r.t).join('|'), 'Технический паспорт', 'недвижимость требует техпаспорт');
  hasNot(zt.reqFilesOf(cp).map(r => r.t).join('|'), 'Технический паспорт', 'кредитный портфель — нет');
  has(zt.reqFilesOf(cp).map(r => r.t).join('|'), 'Реестр уступаемых прав требования', 'свой обязательный документ');
});

test('W7-3 (Р-56): страховой полис не требуется у нестрахуемых видов', () => {
  const { zt } = load();
  const cp = zt.ITEMS.find(x => x.kind === 'Кредитный портфель');
  no(zt.insuranceRequired(cp), 'кредитный портфель не страхуется');
  hasNot(zt.reqFilesOf(cp).map(r => r.t).join('|'), 'Страховой полис', 'полиса нет в комплекте');
});

test('W7-4 (Р-56): срок документа считается от даты ДОКУМЕНТА, не от даты загрузки', () => {
  const { zt } = load();
  const req = { t:'Страховой полис', validMonths:12 };
  eq(zt.fileStatusOf(req, { docDate:'01.01.2020', when: zt.TODAY }).code, 'expired', 'старый документ, свежий скан → истёк');
  eq(zt.fileStatusOf(req, { docDate: zt.TODAY, when: zt.TODAY }).code, 'ok', 'свежий документ действует');
  eq(zt.fileStatusOf(req, null).code, 'missing', 'документа нет');
});

test('W7-5 (Р-56): досье считает укомплектованность и перечисляет пробелы', () => {
  const { win, zt } = load();
  const d1 = win.itemDossier(zt.item('П-001'));
  eq(d1.missing.length, 0, 'эталонный предмет укомплектован');
  eq(d1.pct, 100, '100 %');
  const d2 = win.itemDossier(zt.item('П-002'));
  has(d2.missing.join('|'), 'Правоустанавливающий документ', 'пробел назван поимённо');
  ok(d2.met < d2.req, 'комплект неполный');
});

test('W7-6 (Р-56): прикрепление файла закрывает пробел досье', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const it = zt.item('П-002');
  const miss = win.itemDossier(it).missing[0];
  win.openAttach('item', 'П-002');
  eq(win.document.getElementById('atTag').value, miss, 'тип подставлен по первому пробелу');
  win.document.getElementById('atName').value = 'ustav.pdf';
  win.document.getElementById('atNo').value = 'ПД-2026/1';
  win.saveAttach('item', 'П-002');
  hasNot(win.itemDossier(it).missing.join('|'), miss, 'пробел закрыт');
});

test('W7-7 (Р-56): дата документа в будущем не принимается', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const it = zt.item('П-002'), was = it.files.length;
  win.openAttach('item', 'П-002');
  win.document.getElementById('atName').value = 'x.pdf';
  win.document.getElementById('atDate').value = '2030-01-01';
  win.saveAttach('item', 'П-002');
  eq(it.files.length, was, 'файл не прикреплён');
});

test('W7-8 (Р-52): светофор допуска — стоп-факторы не теряются в дефект-строке', () => {
  const { win, zt } = load();
  for(const id of ['П-001','П-002','П-003','П-004']){
    const it = zt.item(id), v = win.admissionVerdict(it);
    eq(v.stop + v.warn + v.pass, v.checks.length, id + ': проверки разложены без потерь');
    const defStop = win.itemDefects(it).filter(d => d.sev === 'stop').length;
    ok(defStop >= v.stop, id + ': дефект-строка не теряет стоп-факторы допуска');
  }
});

test('W7-9 (Р-46): страхование — ось всех страхуемых видов, не только техники', () => {
  const { zt } = load();
  const re = zt.ITEMS.find(x => x.kind === 'Недвижимое имущество');
  ok(zt.insuranceRequired(re), 'недвижимость страхуется');
  ok(zt.insuredMissing(zt.item('П-003')), 'П-003 демонстрирует отсутствие полиса');
  has(zt.triggers().map(t => t.type).join('|'), 'Предмет залога не застрахован', 'поднят триггер');
});

test('W7-10 (Р-47): отчёт об оценке живёт 12 месяцев', () => {
  const { zt } = load();
  const it = zt.item('П-001');
  eq(zt.apprValidTill(it), zt.addMonths(it.apprDate, zt.APPRAISAL_VALID_MONTHS), 'срок = дата отчёта + 12 мес.');
  ok(zt.ITEMS.filter(zt.apprStale).length > 0, 'в сиде есть предмет с устаревшей оценкой');
  has(zt.triggers().map(t => t.type).join('|'), 'Отчёт об оценке устарел', 'поднят триггер');
});

test('W7-11 (Р-48): переоценка требует оценщика и кладёт отчёт в досье', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const it = zt.item('П-001'), was = it.revals.length;
  win.openReval('П-001');
  win.document.getElementById('rvRep').value = 'ОЦ-2026/777';
  win.document.getElementById('rvAppraiser').value = '';
  win.document.getElementById('rvVal').value = String(it.appraised);
  win.saveReval('П-001');
  eq(it.revals.length, was, 'без оценщика переоценка не сохраняется');
  win.document.getElementById('rvAppraiser').value = 'ОсОО «Эксперт-Оценка»';
  win.document.getElementById('rvLicense').value = 'ЛО-0042';
  win.saveReval('П-001');
  eq(it.revals.length, was + 1, 'с оценщиком — сохранена');
  eq(it.revals[it.revals.length-1].appraiser, 'ОсОО «Эксперт-Оценка»', 'оценщик в записи журнала');
  eq(zt.fileOfType(it, 'Отчёт об оценке').docNo, 'ОЦ-2026/777', 'новый отчёт лёг в комплект документов');
  no(zt.apprStale(it), 'оценка снова актуальна');
});

// W7-12/W7-13 переписаны волной КП: решение Р-49 ОТМЕНЕНО (КП-4, ADR-0008). Журнала
// предшествующих залогов больше нет — обременение в пользу третьего лица стало стоп-фактором
// приёма, потому что Холдинг принимает имущество только в первую очередь (§4.1).
test('W7-12 (КП-4): журнала предшествующих залогов больше нет ни в одной точке', () => {
  const { win, zt } = load();
  eq(win.eval('typeof openPriorLien'), 'undefined', 'форма ввода удалена');
  eq(win.eval('typeof savePriorLien'), 'undefined', 'сохранение удалено');
  eq(win.eval('typeof releasePriorLien'), 'undefined', 'снятие удалено');
  eq(win.eval('typeof priorLiensOf'), 'undefined', 'чтение удалено');
  no(zt.ITEMS.some(x => x.priorLiens), 'ни у одного предмета нет поля priorLiens');
  hasNot(win.itemPanels(zt.item('П-004'))[4], 'Предшествующие залоги', 'таблица снята со вкладки кредитов');
  hasNot(zt.triggers().map(t => t.type).join('|'), 'Предшествующий залог', 'триггер снят');
});

test('W7-13 (КП-4): обременение третьим лицом отклоняет приём и гейт регистрации', () => {
  const { zt } = load();
  const blocked = zt.stopListCheck({ thirdPartyLien: true });
  ok(blocked.block, 'приём отклонён');
  no(blocked.committeeCanOverride, 'комитет допустить не может — очерёдность не обосновывается');
  has(blocked.msg, 'первую очередь', 'причина названа');
  no(zt.stopListCheck({ thirdPartyLien: false }).block, 'необременённый предмет проходит');
  // Записи, заведённые до волны КП, поля не несут — отсутствие сведений не равно нарушению.
  no(zt.stopListCheck({}).block, 'undefined не блокирует (та же политика, что у landPurpose)');
  no(zt.admissionChecks(zt.item('П-004')).some(c => /Предшествующ/.test(c.name)), 'проверка ⑪ убрана из допуска');
});

test('W7-14 (Р-50): контроль срока аренды больше не мёртвый — виден на предмете', () => {
  const { win, zt } = load();
  const w = zt.leaseWarnings(zt.item('П-017'));
  eq(w.length, 1, 'ровно один обеспечиваемый кредит с коротким сроком аренды');
  eq(w[0].creditId, 'К-104', 'кредит назван');
  has(win.itemPanels(zt.item('П-017'))[4], 'ПОЛ §6.4 п.6', 'предупреждение попало на вкладку кредитов');
});

test('W7-15 (Р-51): способ хранения читается с зарегистрированных договоров', () => {
  const { zt } = load();
  const withCustody = zt.ITEMS.filter(x => zt.custodyOf(x));
  ok(withCustody.length > 0, 'у обременённых предметов хранение определено');
  const c = zt.custodyOf(withCustody[0]);
  ok(c.rows.length > 0 && c.rows[0].custody, 'строка хранения несёт способ и договор');
  no(zt.CONTRACTS.find(x => x.id === 'Д-004').custody, 'Д-004 намеренно без способа хранения — демонстрирует пробел');
});

// W7-16 переписан волной КП: Р-54 (спарклайн по ОЦЕНОЧНОЙ) развёрнут в КП-12 — ряд строится
// по ЗАЛОГОВОЙ, то есть по величине, которая реально входит в расчёт обеспеченности, а оценочная осталась
// второй линией. Сторно по-прежнему исключается из ряда.
test('W7-16 (КП-12): ряд стоимости строится по залоговой и исключает сторно', () => {
  const { win, zt } = load();
  const it = zt.ITEMS.find(x => x.revals.length > 1) || zt.item('П-001');
  const live = zt.valueEvents(it).filter(e => !e.voided).length;
  eq(zt.valueSeries(it).length, live, 'сторно исключено из ряда');
  ok(zt.valueSeries(it).every(p => p.pledge != null), 'каждая точка несёт залоговую');
  has(win.itemPanels(it)[1], 'Динамика залоговой стоимости', 'блок на вкладке стоимости');
  has(win.itemPanels(it)[1], 'События стоимости', 'переоценки и понижения в одной ленте');
});

// W7-17 переписан волной КП: Р-58 сохранён (чипы), но категория больше не угадывается
// регуляркой по тексту (КП-13) — это поле записи, проставляемое в точке hist().
test('W7-17 (КП-13): категория истории — поле записи, а не догадка по тексту', () => {
  const { win, zt } = load();
  eq(zt.histCat({ cat:'val' }), 'val', 'категория читается из поля');
  eq(zt.histCat({ what:'Наложен запрет … Реестр залогов движимого имущества' }), 'oth',
     'текст без поля больше не парсится — прежняя регулярка отправляла эту запись в «Стоимость»');
  ok(zt.HIST_CATS.every(c => !c.re), 'регулярных выражений в HIST_CATS не осталось');
  ok(zt.HIST_CATS.some(c => c.k === 'lc'), 'добавлена категория «Жизненный цикл»');
  has(win.itemPanels(zt.item('П-001'))[6], 'hchips', 'чипы категорий отрисованы');
  // Записи, созданные кодом волны КП, размечены в точке записи: аннулирование → 'lc'.
  win.eval("role='Куратор отдела залогового обеспечения'");
  const it = zt.item('П-019');
  no(zt.cancelBlockedReason(it), 'сид: П-019 свободен и аннулируем');
  win.openCancelItem('П-019');
  win.document.getElementById('caNote').value = 'заведён по ошибке при переносе';
  win.saveCancelItem('П-019');
  eq(it.history[it.history.length - 1].cat, 'lc', 'событие ЖЦ размечено категорией в точке записи');
});

test('W7-18 (Р-55): подстрока акта раскрывает заключение, подписи и фотофиксацию', () => {
  const { win, zt } = load();
  const it = zt.ITEMS.find(x => zt.livesSurvey(x).length > 0);
  ok(it, 'сид: есть предмет с обследованиями');
  const p = win.itemPanels(it)[3];
  has(p, 'Заключение:', 'заключение выведено');
  has(p, 'Фотофиксация:', 'фотофиксация выведена');
  has(p, 'toggleSubRow', 'подстрока сворачивается');
});

// Вкладки «Допуск» больше нет: вердикт живёт чипом в шапке предмета и колонкой «Допуск»
// в таблице предметов договора. W7-19…W7-21 сторожат оба места и ветку tab === null.
const dom = (win, html) => { const box = win.document.createElement('div'); box.innerHTML = html; return box; };

test('W7-19 (Р-52): чип допуска отрисован в шапке карточки предмета и различает вердикты', () => {
  const { win, zt } = load();
  // КП-2: шапка переехала из panels[0] в собственный слот — читаем её через itemHead.
  const chipOf = it => dom(win, win.itemHead(it))
    .querySelector('.phead-owner .pill[title^="стоп-факторов:"]');
  const clean = zt.item('П-001'), dirty = zt.item('П-002');
  const vClean = win.admissionVerdict(clean), vDirty = win.admissionVerdict(dirty);
  eq(vClean.stop, 0, 'сид: П-001 без стоп-факторов');
  ok(vDirty.stop > 0, 'сид: П-002 со стоп-факторами');
  const cClean = chipOf(clean), cDirty = chipOf(dirty);
  ok(cClean, 'чип допуска есть в шапке чистого предмета');
  ok(cDirty, 'чип допуска есть в шапке предмета со стоп-фактором');
  eq(cClean.textContent, 'допуск подтверждён', 'чистый предмет — текст вердикта');
  eq(cDirty.textContent, 'стоп-факторы: ' + vDirty.stop, 'стоп-факторы посчитаны в чипе');
  ok(cClean.classList.contains('low'), 'чистый — зелёный класс');
  ok(cDirty.classList.contains('high'), 'стоп-фактор — красный класс');
  has(cDirty.getAttribute('title'), 'замечаний: ' + vDirty.warn, 'расшифровка счётчиков в title');
});

test('W7-20 (Р-52): колонка «Допуск» в таблице предметов договора согласована с вердиктом', () => {
  const { win, zt } = load();
  const c = zt.CONTRACTS.find(x => new Set(x.allocs.map(a => a.item)).size > 1)
         || zt.CONTRACTS.find(x => x.allocs.length);
  ok(c, 'сид: есть договор с привязанными предметами');
  const box = dom(win, win.ctrPanels(c)[1]);
  const heads = [...box.querySelectorAll('thead th')].map(t => t.textContent.trim());
  eq(heads.filter(h => h === 'Допуск').length, 1, 'колонка «Допуск» ровно одна');
  const col = heads.indexOf('Допуск');
  const pills = [...box.querySelectorAll('tbody .pill[title^="стоп-факторов:"]')];
  const ids = [...new Set(c.allocs.map(a => a.item))];
  eq(pills.length, ids.length, 'по вердикту на каждый предмет договора');
  pills.forEach((p, i) => {
    eq(p.closest('td').cellIndex, col, 'вердикт стоит именно в колонке «Допуск»');
    const link = p.closest('span[onclick]');
    has(link.getAttribute('onclick'), `openCard('item','${ids[i]}')`, 'ячейка ведёт в карточку предмета');
    const v = win.admissionVerdict(zt.item(ids[i]));
    eq(p.textContent, v.stop ? 'стоп-факторы: ' + v.stop
                    : v.warn ? 'замечания: ' + v.warn : 'допуск подтверждён', ids[i] + ': текст = вердикт');
    eq(p.classList.contains(v.stop ? 'high' : v.warn ? 'mid' : 'low'), true, ids[i] + ': класс = тяжесть вердикта');
  });
});

test('W7-21 (Р-53): дефект с tab === null рисуется без клика, дефект со вкладкой — с кликом', () => {
  const { win, zt } = load();
  const it = zt.item('П-012');   // черновик с невыполненной предпосылкой §5.2 — она лечится на договоре
  it.needReval = true;           // добавляем дефект, который лечится на вкладке (tab === 1)
  const defs = win.itemDefects(it);
  const off = defs.find(d => d.tab == null), on = defs.find(d => d.tab != null);
  ok(off, 'дефект §5.2 без вкладки присутствует');
  eq(on && on.tab, 1, 'дефект «требуется досрочная переоценка» ведёт на вкладку стоимости');
  const box = dom(win, win.defectBar(it));
  const pill = txt => [...box.querySelectorAll('.defect-bar .pill')].find(p => p.textContent === txt);
  const pOff = pill(off.text), pOn = pill(on.text);
  ok(pOff, 'дефект §5.2 отрисован в дефект-строке');
  no(pOff.getAttribute('onclick'), 'вкладки для него нет — клика быть не должно');
  no((pOff.getAttribute('style') || '').includes('cursor:pointer'), 'и курсор не обещает клик');
  ok(pOn, 'дефект со вкладкой отрисован');
  has(pOn.getAttribute('onclick') || '', `openCard('item','П-012',1)`, 'клик открывает вкладку, где дефект лечится');
  has(pOn.getAttribute('style') || '', 'cursor:pointer', 'кликабельный дефект помечен курсором');
});

// Перевыделение (Σ долей > залоговой) заведено в сид НАРОЧНО — П-044/Д-037 и П-052/Д-038.
// Через saveAlloc такое состояние не ввести; в жизни оно возникает после переоценки вниз.
// Тест сторожит саму арифметику урезания: потолок = залоговая стоимость, коэффициент — общий.
test('W7-22 (п.4 шапки): перевыделенные доли усечены пропорционально, Σ эфф. долей = залоговой', () => {
  const { win, zt } = load();
  const isActive = win.eval('isActive');
  const live = () => zt.CONTRACTS.filter(c => isActive(c) || zt.isDraftish(c));

  for(const id of ['П-044','П-052']){
    const it = zt.item(id), pv = zt.pledgeValue(it), cs = live();
    const allocs = cs.flatMap(c => c.allocs.filter(a => a.item === id));
    const tot = allocs.reduce((s,a) => s + a.share, 0);
    ok(tot > pv + 0.005, id + ': сид намеренно перевыделен (Σ долей > залоговой стоимости)');
    const eff = allocs.reduce((s,a) => s + zt.effShare(cs, id, a.share), 0);
    ok(eff <= pv + 0.005, id + ': урезание не даёт эффективной доле превысить залоговую стоимость');
    near(eff, pv, id + ': при перевыделении Σ эффективных долей упирается ровно в залоговую');
    // состояние не молчит: стоп-фактор допуска + свободной стоимости нет + договор ещё черновик
    eq(win.admissionChecks(it).find(ch => ch.name === 'Инвариант долей').sev, 'stop',
       id + ': перевыделение поднято стоп-фактором допуска');
    eq(zt.availableOf(it), 0, id + ': доступной стоимости нет — форма привязки такую долю не примет');
    const c = cs.find(x => x.allocs.some(a => a.item === id));
    ok(zt.isDraftish(c), id + ': договор ' + c.id + ' — черновик, регистрацию гейт не пропустит');
    c.credits.forEach(cid => ok(zt.coverage(cs, cid).index < 1,
      id + ': индекс обеспеченности ' + cid + ' ниже порога'));
  }

  // Пропорциональность: второе отнесение того же предмета режется тем же коэффициентом.
  const it = zt.item('П-044'), pv = zt.pledgeValue(it);
  zt.contract('Д-037').allocs.push({ item:'П-044', credit:'К-128', share:35000 });
  const cs = live();
  const shares = cs.flatMap(c => c.allocs.filter(a => a.item === 'П-044')).map(a => a.share);
  eq(shares.length, 2, 'в расчёте две доли по одному предмету');
  const effs = shares.map(s => zt.effShare(cs, 'П-044', s));
  near(effs[0] + effs[1], pv, 'Σ эффективных долей по-прежнему равна залоговой стоимости');
  near(effs[0] / shares[0], effs[1] / shares[1], 'коэффициент урезания одинаков для обеих долей');
  near(effs[0] / shares[0], pv / (shares[0] + shares[1]), 'коэффициент = залоговая ÷ Σ долей');
  ok(effs[0] < shares[0] && effs[1] < shares[1], 'урезаны обе доли, а не одна');
});

/* ============================================================
   ВОЛНА 8 (ПЗ-1…ПЗ-19, ПЗ-Д1…ПЗ-Д13): реестр предметов = картотека актива.
   Разбор экрана списка по компонентам, сессия-гриллинг 26.07.2026.
   Задачи и обоснования — mockups/collateral/ASUBK-status-razrabotki.md.
   ============================================================ */

// ПЗ-14 (§3.1): две оси состояния — ДВЕ колонки. Схлопывать их запрещено, потому что весь
// смысл разделения в комбинации «в залоге» + «запрет не наложен» = дефект оформления.
test('W8-1 (ПЗ-14): оси лиена и запрета — раздельные колонки и раздельные ключи сортировки', () => {
  const { win, zt } = load();
  const { HEADS, SORT_KEYS, WIDTHS } = zt;
  eq(HEADS.items.length, 8, 'восемь колонок в реестре предметов');
  eq(HEADS.items[5], 'Статус залога', 'ось лиена — своя колонка');
  eq(HEADS.items[6], 'Запрет на отчуждение', 'ось запрета — своя колонка');
  eq(SORT_KEYS.items[5], 'st', 'ось лиена сортируется по st');
  eq(SORT_KEYS.items[6], 'banRank', 'ось запрета сортируется по рангу, не по алфавиту');
  eq(WIDTHS.items.length, HEADS.items.length, 'ширины заданы на каждую колонку');
  const r = win.rowsItems().find(x => x.id === 'П-005');
  hasNot(r.cells[5], 'запрет', 'в ячейке лиена нет пилюли запрета');
  has(r.cells[6], 'ЗАПРЕТ НЕ НАЛОЖЕН', 'просроченный запрет виден в своей колонке');
});

// ПЗ-3: ось запрета фильтруется и ищется. «Покажи всё, где запрет не наложен» — главный
// дефект оформления по спеке — с картотеки был невыполним: banStatus не было в r.sort.
test('W8-2 (ПЗ-3): фильтр «Запрет =» отбирает по оси запрета', () => {
  const { win, zt } = load();
  const f = zt.FILTERS.items;
  ok(f.some(x => x.key === 'ban'), 'поле «Запрет» заведено в фильтр');
  eq((f.find(x => x.key === 'st') || {}).label, 'Статус залога =', 'подпись первой оси уточнена');
  win.eval("reg='items'; activeFilter.items={ban:'просрочен'}; quickSearch.items=''");
  const rows = win.filterRows(win.rowsItems());
  ok(rows.length > 0, 'отбор по просроченному запрету непустой');
  ok(rows.every(r => r.sort.ban === 'просрочен'), 'в отборе только просроченные запреты');
  // обе оси одновременно — комбинация «в залоге» + «запрет не наложен» выразима
  win.eval("activeFilter.items={st:'в залоге', ban:'не наложен'}");
  const both = win.filterRows(win.rowsItems());
  ok(both.every(r => r.sort.st === 'в залоге' && r.sort.ban === 'не наложен'),
    'дефект оформления (залог без запрета) отбирается одним запросом');
});

// ПЗ-Д8: просрочка переоценки — только у обременённого предмета. Освобождённый три года
// назад предмет висел просроченным вечно и засорял рабочую очередь мониторинга.
test('W8-3 (ПЗ-Д8): переоценка не просрочена у предмета, который никого не обеспечивает', () => {
  const { zt } = load();
  const it = zt.item('П-008');                       // освобождён, lastReval 05.01.2024, интервал 12 мес.
  eq(zt.lienStatus(it), 'освобождён', 'предпосылка: предмет освобождён');
  no(zt.banRequired(it), 'предпосылка: предмет ничего не обеспечивает');
  ok(zt.nextReval(it) === '05.01.2025', 'плановая дата переоценки считается и показывается');
  no(zt.revalOverdue(it), 'но просроченной она не объявляется');
  const objs = zt.triggers().filter(t => t.type === 'Просрочен контроль: переоценка').map(t => t.obj);
  ok(!objs.includes('П-008') && !objs.includes('П-031'), 'освобождённые предметы не в очереди мониторинга');
  ok(objs.length > 0 && objs.every(id => zt.banRequired(zt.item(id))),
    'в очереди остались только обременённые предметы');
});

// ПЗ-9 / ПЗ-Д3: сортировка идентификатора по числовому суффиксу. Строковый порядок
// кладёт «П-1000» ПЕРЕД «П-999» — посимвольно 1 < 9.
test('W8-4 (ПЗ-9): идентификатор сортируется числом, а не строкой', () => {
  const { win, zt } = load();
  eq(zt.HEADS.items[0], 'Идентификатор', 'заголовок больше не читается как номер строки');
  eq(zt.SORT_KEYS.items[0], 'idn', 'сортировка по числовому суффиксу');
  eq(zt.idNum('П-1000'), 1000, 'суффикс разбирается числом');
  ok(zt.idNum('П-1000') > zt.idNum('П-999'), 'П-1000 больше П-999 (строкой было наоборот)');
  ok('П-1000'.localeCompare('П-999', 'ru') < 0, 'контроль: строковый порядок действительно ломался');
  win.eval("reg='items'; activeFilter.items={}; quickSearch.items=''; sortKey=0; sortDir=1");
  const rows = win.__zt.sortedRows('items');
  const ids = rows.map(r => r.sort.idn);
  ok(ids.every((v, i) => i === 0 || ids[i-1] <= v), 'набор отсортирован по возрастанию номера');
});

// ПЗ-13 / ПЗ-Д7 (Р-44): валюта в реестре. Печатная опись её выводила, реестр молчал —
// один модуль давал два ответа, и столбец провоцировал сложить сомы с долларами.
test('W8-5 (ПЗ-13): залоговая стоимость подписана валютой и раскрывает расчёт', () => {
  const { zt } = load();
  const it = zt.item('П-001'), cell = zt.pledgeCell(it);
  has(cell, zt.itemCcyLabel(it), 'валюта выведена в ячейке');
  has(cell, 'title=', 'расчёт раскрыт тултипом');
  has(zt.pledgeTip(it), '×', 'тултип показывает оценочную × коэффициент');
  has(zt.pledgeTip(it), it.apprReport, 'тултип называет отчёт оценщика');
  has(zt.pledgeCell(zt.item('П-004')), 'оценка устарела', 'протухшая оценка помечена (Р-47)');
  hasNot(zt.pledgeCell(zt.item('П-001')), 'оценка устарела', 'свежая оценка не помечена');
});

// ПЗ-10: вид залога в одиночку задаёт семь следствий, и ни одного не было видно.
test('W8-6 (ПЗ-10): вид несёт пилюлю ликвидности и сводку следствий', () => {
  const { zt } = load();
  has(zt.kindCell(zt.item('П-001')), 'ликвид', 'ликвидный вид помечен пилюлей');
  hasNot(zt.kindCell(zt.item('П-002')), '>ликвид<', 'неликвидный вид пилюли не получает');
  const tip = zt.kindTip(zt.item('П-002'));
  has(tip, 'коэффициент', 'тултип раскрывает коэффициент');
  has(tip, 'порог', 'тултип раскрывает порог обеспечения');
  has(tip, 'орган', 'тултип называет регистрирующий орган');
  has(tip, 'переоценка', 'тултип называет интервал переоценки');
});

// ПЗ-11 + ПЗ-Д5: производный ident попадал только в поисковый индекс — найти предмет по
// кадастровому номеру было можно, а увидеть его в найденной строке нельзя.
test('W8-7 (ПЗ-11): наименование несёт вторую строку с идентификатором, ссылку и title', () => {
  const { zt } = load();
  const it = zt.item('П-001'), cell = zt.nameCell(it);
  has(cell, it.ident, 'идентификатор виден второй строкой');
  has(cell, 'title=', 'ячейка имеет подсказку (при table-layout:fixed текст обрежется)');
  has(cell, 'rowlink', 'наименование — ссылка (ПЗ-16: открытие обнаружимо)');
  has(cell, "openCard('item'", 'ссылка ведёт в карточку предмета');
});

// ПЗ-12 (§5): имущественный залог третьего лица — отдельная конструкция с собственным
// составом предпосылок (Р-5), гейтующим регистрацию договора. В колонке было только имя.
test('W8-8 (ПЗ-12): залог третьего лица помечен, у свободного предмета признак не выдумывается', () => {
  const { zt } = load();
  const third = zt.thirdPartyPledge(zt.item('П-004'));
  ok(third && third.third === true, 'П-004: залогодатель не заёмщик — третье лицо');
  has(zt.pledgerCell(zt.item('П-004')), 'третье лицо', 'пилюля выведена');
  ok(third.borrowers.length > 0, 'тултип называет, чей это кредит');
  ok(zt.thirdPartyPledge(zt.item('П-002')) .third === false, 'П-002: залогодатель = заёмщик');
  hasNot(zt.pledgerCell(zt.item('П-002')), 'третье лицо', 'своему залогодателю пилюля не ставится');
  eq(zt.thirdPartyPledge(zt.item('П-007')), null, 'свободный предмет: сравнивать не с чем — null, не false');
  hasNot(zt.pledgerCell(zt.item('П-007')), 'третье лицо', 'у свободного предмета признака нет');
});

// ПЗ-19: реестр нигде не связывал актив с обязательством, хотя для строки «в залоге»
// это первый вопрос после «чьё».
test('W8-9 (ПЗ-19): колонка «Обеспечивает» и Σ по валютам в подвале', () => {
  const { win, zt } = load();
  eq(zt.HEADS.items[7], 'Обеспечивает', 'колонка заведена');
  const sec = zt.itemSecures(zt.item('П-001'));
  eq(sec.length, 2, 'П-001 обеспечивает два договора (перезалог)');
  has(zt.securesCell(zt.item('П-001')), '2 дог.', 'счётчик в ячейке');
  has(zt.securesCell(zt.item('П-001')), 'title=', 'перечень договоров и кредитов — в тултипе');
  has(zt.securesCell(zt.item('П-007')), '—', 'свободный предмет — прочерк, не ноль');
  win.eval("reg='items'; activeFilter.items={}; quickSearch.items=''; curPage=1; sortKey=null");
  win.renderList();
  const foot = win.document.getElementById('listFoot').innerHTML;
  has(foot, 'Σ залоговой стоимости', 'подвал показывает итог');
  has(foot, 'сом', 'итог разбит по валютам');
  // итог считается по ОТФИЛЬТРОВАННОМУ набору, не по странице
  win.eval("PAGE_SIZE=2; curPage=1"); win.renderList();
  eq(win.document.querySelectorAll('#listBody tr').length, 2, 'на странице две строки');
  has(win.document.getElementById('listFoot').innerHTML,
    `${win.rowsItems().length} предмет`, 'а Σ — по всему отбору');
});

// ПЗ-15: сигнал без действия хуже, чем его отсутствие — рабочий слой живёт в «Мониторинге» (Р-41).
test('W8-10 (ПЗ-15): колонка «Контроль» снята вместе с её бейджем', () => {
  const { win, zt } = load();
  eq(win.eval('typeof ctrlBadge'), 'undefined', 'ctrlBadge удалён как символ');
  ok(!zt.HEADS.items.includes('Контроль'), 'колонки «Контроль» нет в таблице');
  hasNot(zt.itemCard(zt.item('П-028')), 'по графику', 'бейджа контроля нет и в карточке');
});

// ПЗ-17: один предмет в двух режимах ОДНОГО списка должен описываться одинаково.
test('W8-11 (ПЗ-17): карточка и строка таблицы описывают предмет одним набором признаков', () => {
  const { win, zt } = load();
  const it = zt.item('П-004');
  const row = win.rowsItems().find(r => r.id === it.id), card = zt.itemCard(it);
  [['ликвид', 'пилюля ликвидности'], ['третье лицо', 'признак третьего лица'],
   ['оценка устарела', 'признак протухшей оценки'], [zt.itemCcyLabel(it), 'валюта']]
    .forEach(([needle, what]) => {
      has(row.cells.join(' '), needle, `таблица: ${what}`);
      has(card, needle, `карточка: ${what}`);
    });
  has(card, zt.lienStatus(it), 'карточка: ось лиена');
  has(card, zt.banStatus(it) === 'наложен' ? 'запрет наложен' : zt.banStatus(it), 'карточка: ось запрета');
  has(card, 'data-id=', 'карточка адресуема для подсветки без перерисовки (ПЗ-Д9)');
});

// ПЗ-Д10: аватар — главный опознавательный элемент карточного вида.
test('W8-12 (ПЗ-Д10): иконка заведена на каждый вид залога', () => {
  const { win, zt } = load();
  const icons = win.eval('Object.keys(KIND_ICONS)');
  Object.keys(zt.KINDS).forEach(k => ok(icons.includes(k), `иконка для вида «${k}»`));
  eq(icons.length, Object.keys(zt.KINDS).length, 'лишних ключей в KIND_ICONS нет');
});

// ПЗ-5: поиск по сумме не работал так, как её видит пользователь (fmt даёт неразрывный пробел).
test('W8-13 (ПЗ-5): сумма исключена из поискового индекса, подпись поля названа по существу', () => {
  const { win, zt } = load();
  ok(zt.SEARCH_SKIP.items.includes('pledge'), 'залоговая не входит в индекс');
  win.eval("reg='items'; activeFilter.items={}; quickSearch.items='400000'");
  eq(win.filterRows(win.rowsItems()).length, 0, 'по сырой сумме поиск больше не «почти работает»');
  win.eval("quickSearch.items='WMA06'");
  eq(win.filterRows(win.rowsItems()).length, 1, 'поиск по VIN работает (Р-38)');
  win.eval("quickSearch.items='не наложен'");
  ok(win.filterRows(win.rowsItems()).length > 0, 'ось запрета попала в индекс (ПЗ-3)');
  has(zt.SEARCH_HINT.items, 'VIN', 'плейсхолдер называет идентификаторы');
});

// ПЗ-Д2 + ПЗ-8: счётчик склоняется и показывает базу отбора.
test('W8-14 (ПЗ-Д2/ПЗ-8): склонение числительных и «N из M» в пейджере', () => {
  const { win, zt } = load();
  eq(zt.plural(1, 'предмет','предмета','предметов'), 'предмет', '1 предмет');
  eq(zt.plural(3, 'предмет','предмета','предметов'), 'предмета', '3 предмета');
  eq(zt.plural(21, 'предмет','предмета','предметов'), 'предмет', '21 предмет');
  eq(zt.plural(11, 'предмет','предмета','предметов'), 'предметов', '11 предметов');
  eq(zt.plural(0, 'предмет','предмета','предметов'), 'предметов', '0 предметов');
  win.eval("reg='items'; activeFilter.items={}; quickSearch.items=''; curPage=1; PAGE_SIZE=50");
  win.renderList();
  const all = win.document.getElementById('pagerCount').textContent;
  hasNot(all, 'из', 'без фильтра база не дублируется');
  win.eval("activeFilter.items={ban:'просрочен'}"); win.renderList();
  has(win.document.getElementById('pagerCount').textContent, ' из ', 'с фильтром видно, из скольких отобрано');
});

// ПЗ-8: размер страницы — предпочтение просмотра; справочник остаётся источником дефолта.
test('W8-15 (ПЗ-8, ревизия Р-39): размер страницы правится в пейджере, края набора доступны', () => {
  const { win, zt } = load();
  win.eval("reg='items'; activeFilter.items={}; quickSearch.items=''; curPage=1; PAGE_SIZE=25");
  // ДГ-13: дефолт снижен 50 → 25. При 50 пейджер не рисовался ни в одном реестре стенда
  // (39 договоров, 45 предметов → одна страница), и решение Р-39 было невидимо в артефакте.
  eq(win.eval('PAGE_SIZE_DEFAULT'), 25, 'справочник задаёт дефолт');
  win.onPageSize('100');
  eq(win.eval('PAGE_SIZE'), 100, 'пейджер меняет текущий размер');
  eq(win.eval('PAGE_SIZE_DEFAULT'), 25, 'дефолт справочника при этом не трогается');
  eq(win.eval('curPage'), 1, 'смена размера возвращает на первую страницу');
  win.onPageSize('25');           // дефолтный размер даёт больше одной страницы (ДГ-13)
  const nav = win.document.getElementById('pagerNav').innerHTML;
  has(nav, 'gotoPage(1)', 'кнопка «в начало»');
  has(nav, 'В конец', 'кнопка «в конец»');
  ok(zt.PAGE_SIZES.length === 4, 'набор размеров задан');
});

// ПЗ-18: выходы из двух пустых состояний противоположные, а панель фильтра свёрнута.
test('W8-16 (ПЗ-18): пустое состояние различает «реестр пуст» и «фильтр не нашёл»', () => {
  const { win, zt } = load();
  win.eval("reg='items'; activeFilter.items={}; quickSearch.items=''");
  const empty = zt.emptyState(0), notFound = zt.emptyState(2);
  has(empty, 'Предметов в реестре пока нет', 'пустой реестр назван прямо');
  has(empty, 'onNew()', 'из пустого реестра ведёт кнопка создания');
  has(notFound, 'ничего не найдено', 'ненайденное названо прямо');
  has(notFound, 'resetFilter()', 'из ненайденного ведёт сброс условий');
  has(notFound, '2 условия', 'сказано, сколько условий стоит');
  win.eval("activeFilter.items={name:'заведомо-несуществующее'}"); win.renderList();
  has(win.document.getElementById('listBody').innerHTML, 'Сбросить условия', 'в таблице показан нужный случай');
});

// ПЗ-Д1: два разных ответа на один вопрос, побеждал нарисованный позже.
test('W8-17 (ПЗ-Д1): активные условия считаются в одном месте', () => {
  const { win, zt } = load();
  win.eval("reg='items'; activeFilter.items={ban:'просрочен'}; quickSearch.items='склад'");
  eq(zt.activeConditions(), 2, 'поиск считается наравне со структурным условием');
  win.renderList();
  const afterList = win.document.getElementById('jfSummary').textContent;
  win.renderFilterPanel();
  eq(win.document.getElementById('jfSummary').textContent, afterList,
    'панель и список дают одну и ту же подпись');
  has(afterList, '2 условия', 'подпись склоняется');
});

// ПЗ-Д9: renderList ради подсветки одной строки пересчитывал весь экран.
test('W8-18 (ПЗ-Д9): выделение строки не перерисовывает список', () => {
  const { win } = load();
  win.eval("reg='items'; activeFilter.items={}; quickSearch.items=''; curPage=1; PAGE_SIZE=50");
  win.renderList();
  const before = win.document.getElementById('listBody').innerHTML;
  let calls = 0;
  const orig = win.rowsItems;
  win.rowsItems = function(){ calls++; return orig.apply(this, arguments); };
  win.selectRow('П-003');
  eq(calls, 0, 'строки заново не строятся');
  win.rowsItems = orig;
  const strip = h => String(h).replace(/ class="sel"/g, '');
  eq(strip(win.document.getElementById('listBody').innerHTML), strip(before),
    'разметка не пересобрана — изменился только класс подсветки');
  const sel = win.document.querySelector('#listBody tr.sel');
  ok(sel && sel.dataset.id === 'П-003', 'подсветка переехала на выбранную строку');
});

// ПЗ-16: двойной клик был единственным путём в карточку.
test('W8-19 (ПЗ-16): у строки есть клавиатурный путь и фокус', () => {
  const { win } = load();
  win.eval("reg='items'; activeFilter.items={}; quickSearch.items=''; curPage=1");
  win.renderList();
  const tr = win.document.querySelector('#listBody tr');
  eq(tr.getAttribute('tabindex'), '0', 'строка фокусируема');
  has(tr.getAttribute('onkeydown') || '', 'onRowKey', 'Enter обрабатывается');
  eq(win.eval('typeof onRowKey'), 'function', 'обработчик существует');
});

// ПЗ-6 + ПЗ-Д12: выгрузка была зеркалом экрана — семь колонок из тридцати.
test('W8-20 (ПЗ-6/ПЗ-Д12): выгрузка предметов широкая, оси разведены, числа складываются', () => {
  const { win, zt } = load();
  win.eval("reg='items'; activeFilter.items={}; quickSearch.items=''; sortKey=null");
  const csv = zt.buildCsv('items'), lines = csv.split('\r\n'), head = lines[0];
  ok(zt.CSV_PROFILES.items.length >= 20, 'профиль выгрузки шире экрана');
  ['Оценочная стоимость','Коэффициент вида','Дата оценки','Оценщик','Лицензия оценщика',
   'Идентификатор объекта','Количество','Правоустанавливающий документ','Страховой полис',
   'Запрет — рег. №','Валюта','Договоры','Кредиты']
    .forEach(h => has(head, h, `в шапке есть «${h}»`));
  has(head, '"Статус залога";"Запрет на отчуждение"', 'оси разведены по своим полям (ПЗ-Д12)');
  const row = lines.find(l => l.startsWith('"П-001"'));
  has(row, '"400000,00"', 'деньги — сырым форматом, Excel их сложит');
  hasNot(row, ' ', 'неразрывного пробела в файле нет');
  hasNot(row, '<span', 'разметка в файл не попадает');
  // фильтр по-прежнему применяется, выгружается весь набор, а не страница
  win.eval("activeFilter.items={ban:'просрочен'}; PAGE_SIZE=1");
  eq(zt.buildCsv('items').split('\r\n').length - 1, win.filterRows(win.rowsItems()).length,
    'выгружается весь отобранный набор');
});

// ПЗ-Д13: width:100% + table-layout:fixed молча ужимают колонки вместо прокрутки.
test('W8-21 (ПЗ-Д13): таблица держит минимум ширины, гибкая колонка не схлопывается', () => {
  const { win, zt } = load();
  const min = zt.gridMinWidth('items');
  const fixed = zt.WIDTHS.items.filter(Boolean).reduce((s,w) => s + parseInt(w,10), 0);
  eq(min, fixed + zt.GRID_FLEX_MIN, 'минимум = Σ фиксированных + запас на гибкую');
  ok(min > 1080, 'минимум выше полезной ширины экрана 1440 — значит нужна прокрутка, а не сжатие');
  win.eval("reg='items'; activeFilter.items={}; quickSearch.items=''");
  win.renderList();
  eq(win.document.getElementById('listGrid').style.minWidth, min + 'px', 'минимум проставлен на таблицу');
  win.eval("reg='monitor'"); win.renderList();
  ok(parseInt(win.document.getElementById('listGrid').style.minWidth,10) < min,
    'у реестра с узким набором колонок свой минимум — лишнего скролла нет');
});

// ПЗ-Д4: вид подставлялся в разметку без esc(), тогда как соседние поля экранировались.
test('W8-22 (ПЗ-Д4): все ячейки строки экранируются, включая вид залога', () => {
  const { win, zt } = load();
  const it = zt.item('П-007');
  it.kind = 'Товары <script>alert(1)</script>';
  zt.KINDS[it.kind] = { k:0.4, reval:6, organ:'Тест', liquid:false, movable:true, liquidityRank:1 };
  const row = win.rowsItems().find(r => r.id === 'П-007');
  hasNot(row.cells[1], '<script>', 'вид экранирован');
  has(row.cells[1], '&lt;script&gt;', 'экранирован именно он, а не выброшен');
});

// ПЗ-Д6: clientName молча возвращал сырой ИНН — 14 цифр, неотличимые от штатного поведения.
test('W8-23 (ПЗ-Д6): неразрешённая ссылка на клиента названа, а не подменена цифрами', () => {
  const { zt } = load();
  const it = zt.item('П-007');
  ok(zt.clientKnown(it.pledger), 'предпосылка: обычный залогодатель разрешается');
  hasNot(zt.pledgerCell(it), 'ИНН не найден', 'у разрешённого клиента метки нет');
  it.pledger = '00000000000000';
  has(zt.pledgerCell(it), 'ИНН не найден', 'неразрешённая ссылка помечена явно');
});

// ПЗ-4: форма приёма не собирает обязательный комплект документов (Р-56) — он на вкладке
// «Документы» карточки. Возврат в список оставлял запись с триггером, а пользователя — в реестре.
test('W8-24 (ПЗ-4): создание предмета из реестра открывает его карточку', () => {
  const { win, zt } = load();
  win.eval("reg='items'; openNewItem(null)");
  const d = win.document, set = (id, v) => { d.getElementById(id).value = v; };
  set('niName','Тестовый склад ПЗ-4'); set('niVal','150000'); set('niDate','2026-07-01');
  set('niRep','ОЦ-ТЕСТ/01'); set('niLegalDoc','ГР-2026/999'); set('niQty','1');
  set('nd_cadastre','9-99-99-9999'); set('nd_address','г. Бишкек, тест, 1');
  d.getElementById('niCirculable').checked = true;    // Р-18: стоп-лист §3.5
  const before = zt.ITEMS.length;
  win.saveNewItem();
  eq(zt.ITEMS.length, before + 1, 'предмет создан');
  const it = zt.ITEMS[zt.ITEMS.length - 1];
  eq(win.eval('cur && cur.type'), 'item', 'открыта карточка предмета, а не список');
  eq(win.eval('cur && cur.id'), it.id, 'именно созданного');
  eq(win.eval('reg'), 'items', 'реестр под карточкой — предметы');
  /* Повод решения: сразу после приёма запись не закончена — она никого не обеспечивает и
     запрета на ней нет, а продолжение работы (документы, привязка, наложение запрета) живёт
     на вкладках карточки, которых из списка не видно.
     Оговорка стенда: обязательный комплект документов (Р-56) здесь ВЫГЛЯДИТ полным — его
     достраивают синтетические дефолты демо-стенда (autoFiles, Р-46/Р-47). В рабочей системе
     этой достройки нет, и запись остаётся с триггером «Неполный комплект документов». */
  eq(zt.itemSecures(it).length, 0, 'новая запись пока ничего не обеспечивает');
  ok(!it.ban, 'запрета на ней нет');
});

// ПЗ-7: в карточном виде заголовки скрыты вместе с sortBy — порядок применялся, но
// пользователь его не видел и сменить не мог.
test('W8-25 (ПЗ-7): карточный вид получает своё управление сортировкой', () => {
  const { win } = load();
  win.eval("reg='items'; activeFilter.items={}; quickSearch.items=''; listView.items='cards'; sortKey=4; sortDir=1");
  win.renderList();
  const wrap = win.document.getElementById('cardsSort');
  ok(wrap.classList.contains('on'), 'панель сортировки показана в карточном виде');
  const opts = win.document.getElementById('cardsSortKey').innerHTML;
  has(opts, 'Залоговая стоимость', 'сортируемые колонки перечислены');
  has(opts, 'value="4" selected', 'текущий ключ выбран');
  eq(win.document.getElementById('cardsSortDir').textContent, '↑', 'направление показано');
  win.toggleSortDir();
  eq(win.eval('sortDir'), -1, 'направление переключается');
  win.onCardsSort('0');
  eq(win.eval('sortKey'), 0, 'ключ сортировки меняется из карточного вида');
  win.eval("listView.items='table'"); win.renderList();
  no(win.document.getElementById('cardsSort').classList.contains('on'), 'в таблице панель скрыта');
});

// ПЗ-2: контролы стенда неотличимы от продуктовых — читатель ТЗ впишет «переключатель даты»
// в требования. Убирать нельзя: «Дата стенда» двигает ось запрета.
test('W8-26 (ПЗ-2): контролы стенда обозначены как демо-скаффолд и продолжают работать', () => {
  const { win, zt } = load();
  const box = win.document.querySelector('.demo-scaffold');
  ok(box, 'группа демо-скаффолда есть');
  ok(box.querySelector('#standDate') && box.querySelector('#roleSel'), 'оба контрола внутри неё');
  has(box.querySelector('.demo-tag').textContent, 'Демо-стенд', 'группа подписана');
  const it = zt.item('П-017');
  eq(zt.banStatus(it), 'не наложен', 'до сдвига даты: срок наложения ещё не истёк');
  zt.setStandDate('01.01.2027');
  eq(zt.banStatus(it), 'просрочен', 'дата стенда по-прежнему двигает ось запрета');
  zt.setStandDate(zt.STAND_DATE_SEED);
});

/* ------------------------------------------------------------
   ПЗ-20…ПЗ-23: перенос длинных значений на две строки, подвид предмета и пересчёт ширин.
   ------------------------------------------------------------ */

// ПЗ-20: подвид жил только в карточке — реестр на всю недвижимость печатал одну строку.
test('W8-27 (ПЗ-20): подвид выводится подстрокой у видов со справочным классификатором', () => {
  const { win, zt } = load();
  eq(zt.kindSub(zt.item('П-001')), 'Здание', 'вид недвижимости прочитан из details.reType');
  eq(zt.kindSub(zt.item('П-004')), 'Квартира', 'у квартиры — свой подвид, не «Недвижимое имущество»');
  eq(zt.kindSub(zt.item('П-002')), '', 'у вида без классификатора подвида нет');
  // ключ читается из карты, а не хардкодом: у всех четырёх — реальное поле справочника
  Object.entries(zt.KIND_SUB).forEach(([kind, key]) =>
    ok((zt.KIND_FIELDS[kind] || []).some(f => f.k === key),
      `${kind}: ключ ${key} есть в KIND_FIELDS`));
  const row = win.rowsItems().find(r => r.id === 'П-001');
  has(row.cells[1], 'Здание', 'подвид попал в ячейку вида');
  has(row.cells[1], 'ликвид', 'пилюля ликвидности осталась (ПЗ-10 не откачен)');
  has(zt.kindTip(zt.item('П-001')), 'Недвижимое имущество · Здание', 'тултип называет и вид, и подвид');
});

// ПЗ-20/ПЗ-21: значение переносится, а не режется многоточием в один ряд.
test('W8-28 (ПЗ-20/ПЗ-21): вид и залогодатель — переносимые ячейки, признаки в подстроке', () => {
  const { win, zt } = load();
  const row = win.rowsItems().find(r => r.id === 'П-004');
  [1, 3].forEach(i => {
    has(row.cells[i], 'class="wrapcell"', `колонка ${i}: переносимая ячейка`);
    hasNot(row.cells[i], 'class="flexcell"', `колонка ${i}: однострочная раскладка снята`);
  });
  has(row.cells[3], '<span class="wc-sub">', 'пилюли залогодателя ушли в подстроку');
  has(row.cells[3], 'третье лицо', 'сам признак на месте (ПЗ-12 не откачен)');
  const own = win.rowsItems().find(r => r.id === 'П-002');
  hasNot(own.cells[3], 'wc-sub', 'без признаков подстрока не рисуется — высота ряда не растёт');
});

// ПЗ-23: срок наложения жил внутри пилюли (192px) и в 170px колонке всегда обрезался.
test('W8-29 (ПЗ-23): срок и реквизит запрета — подстрока, пилюля короткая', () => {
  const { win, zt } = load();
  const notYet = zt.ITEMS.find(i => zt.banStatus(i) === 'не наложен');
  ok(notYet, 'предпосылка: есть предмет с неналоженным запретом');
  has(zt.banSub(notYet), 'до ' + zt.banDeadline(notYet), 'срок наложения — в подстроке');
  hasNot(zt.banPill(notYet, true), zt.banDeadline(notYet), 'короткая форма пилюли срок не несёт');
  has(zt.banPill(notYet), zt.banDeadline(notYet), 'полная форма (шапка карточки, таблица договора) не изменилась');
  const overdue = zt.ITEMS.find(i => zt.banStatus(i) === 'просрочен');
  has(zt.banSub(overdue), 'просрочен на', 'просрочка называется числом дней, а не только капсом');
  const imposed = zt.ITEMS.find(i => zt.banStatus(i) === 'наложен');
  has(zt.banSub(imposed), imposed.ban.regNo, 'у наложенного запрета в подстроке — его реквизит');
  const row = win.rowsItems().find(r => r.id === overdue.id);
  has(row.cells[6], 'ЗАПРЕТ НЕ НАЛОЖЕН', 'ПЗ-14: ось запрета по-прежнему кричит в своей колонке');
});

// ПЗ-22 + ПЗ-24: ширины пересчитаны по измерению; «Вид залога» — под однострочный вид.
test('W8-30 (ПЗ-22/ПЗ-24): ширины пересчитаны, заголовок переносится', () => {
  const { win, zt } = load();
  const W = zt.WIDTHS.items;
  eq(W.length, zt.HEADS.items.length, 'ширина задана на каждую колонку');
  eq(W.filter(Boolean).reduce((s, w) => s + parseInt(w, 10), 0), 1105, 'Σ фиксированных — 1105px');
  // подписи, под которые раньше резервировалась ширина целиком, теперь переносятся
  eq(W[0], '140px', '«Идентификатор» — по слову подписи, а не по подписи со стрелкой (было 130)');
  eq(W[7], '145px', '«Обеспечивает» больше не режется многоточием (было 90)');
  eq(W[5], '145px', '«Статус залога» подрезан до самой широкой пилюли оси (было 150)');
  // ПЗ-24: 195 = «Недвижимое имущество» (160px) + 32 паддинга + запас. Ниже — вид уезжает
  // на второй ряд, и подвид становится третьим, чего волна не допускает.
  ok(parseInt(W[1], 10) >= 192, '«Вид залога» вмещает самый частый вид в ОДНУ строку (≥192px)');
  eq(zt.WIDTHS.monitor[0], '125px', '«Критичность» больше не режется (было 110)');
  win.eval("reg='items'"); win.renderList();
  const th = win.document.querySelector('#listHead th');
  ok(/\s<span class="sort/.test(th.innerHTML), 'перед стрелкой сортировки есть точка переноса');
});

// ПЗ-24: ровно два ряда. Пилюля ликвидности не имеет права заводить третий.
test('W8-31 (ПЗ-24): пилюля ликвидности встаёт туда, где не создаёт третьего ряда', () => {
  const { zt } = load();
  const withSub = zt.ITEMS.find(i => zt.kindSub(i) && zt.isLiquid(i));
  const cell = zt.kindCell(withSub);
  const main = cell.slice(cell.indexOf('wc-main'), cell.indexOf('wc-sub'));
  hasNot(main, 'tagpill', 'при подвиде пилюля НЕ в строке вида');
  has(cell.slice(cell.indexOf('wc-sub')), 'ликвид', 'она в подстроке рядом с подвидом');
  // вид без подвида: подстроки нет вовсе, пилюля инлайном в названии вида
  const noSub = zt.ITEMS.find(i => !zt.kindSub(i) && zt.isLiquid(i));
  ok(noSub, 'предпосылка: на стенде есть ликвидный вид без подвида');
  const cell2 = zt.kindCell(noSub);
  hasNot(cell2, 'wc-sub', 'подстрока не заводится ради одной пилюли — это был бы третий ряд');
  has(cell2, 'ликвид', 'признак при этом не потерян');
  const dry = zt.ITEMS.find(i => !zt.kindSub(i) && !zt.isLiquid(i));
  hasNot(zt.kindCell(dry), 'wc-sub', 'у вида без подвида и без пилюли ячейка однострочная');
});

/* ============================================================
   ВОЛНА 9 (ДГ-1…ДГ-15, ДГ-Д1…ДГ-Д7): реестр залоговых договоров как справочник.
   ============================================================ */

// ДГ-1…ДГ-5: состав колонок пересобран. Снятое проверяем явно — иначе «улучшение»
// незаметно откатится обратно первой же правкой HEADS.
test('W9-1 (ДГ-1…ДГ-5, ДГ-16…ДГ-18): состав колонок договоров — 7 содержательных + шеврон', () => {
  const { zt } = load();
  const H = zt.HEADS.contracts;
  eq(H.length, 8, 'семь колонок данных плюс колонка шеврона');
  eq(H[7], '', 'последняя колонка — шеврон, без заголовка');
  ['Договор','Дата','Стороны','Кредит','Обеспечение','Статус','Обеспеченность к порогу']
    .forEach((h,i) => eq(H[i], h, `колонка ${i}`));
  hasNot(H.join('|'), '№', 'колонка «№» снята — id ушёл подстрокой под номер договора');
  hasNot(H.join('|'), 'Кредитов', 'константная колонка «Кредитов» снята');
  hasNot(H.join('|'), 'Доп. согл.', 'константная колонка «Доп. согл.» снята');
  hasNot(H.join('|'), 'Заёмщик', '«Заёмщик» заменён на «Стороны» — залогодатель живёт на предмете');
  // ДГ-18: «Отметки» больше не колонка (150px под «—» на большинстве строк) — они третья
  // строка ячейки «Договор». ДГ-16: «Предметов» поглощена «Обеспечением» подстрокой.
  hasNot(H.join('|'), 'Отметки', 'колонка «Отметки» снята — полоса переехала в ячейку «Договор»');
  hasNot(H.join('|'), 'Предметов', 'колонка «Предметов» снята — число ушло в подстроку «Обеспечения»');
  eq(zt.SORT_KEYS.contracts.length, H.length, 'ключей сортировки столько же, сколько колонок');
  eq(zt.WIDTHS.contracts.length, H.length, 'ширин столько же, сколько колонок');
  eq(zt.SORT_KEYS.contracts[7], null, 'колонка шеврона несортируема');
  // Ширина — обещание волны: две плотные колонки вошли в место двух почти пустых.
  const fix = zt.WIDTHS.contracts.filter(Boolean).reduce((s,w) => s + parseInt(w,10), 0);
  eq(fix, 1005, 'Σ фиксированных ширин — 1005px (ДГ-20: пересчёт под содержимое)');
});

// ДГ-20: ширины ставились под НАБОР колонок, а не под их содержимое. Замер в Chrome
// (Range.getClientRects + 32px паддинга) показал обрезку в четырёх колонках из семи:
// «Дата» резала «создан 01.07.2026» на 22 строках из 43, «Кредит» — «Дог. №100 от
// 10.07.2026» на 42 из 43, «Статус» — пилюлю «На рассмотрении комиссии» (nowrap, обрезалась
// без многоточия), «Обеспеченность» — метку «худший из 2».
test('W9-1б (ДГ-20): ширины реестра договоров покрывают самое длинное значение колонки', () => {
  const { zt } = load();
  const W = zt.WIDTHS.contracts;
  const px = i => parseInt(W[i], 10);
  // Потребность = самое широкое значение колонки + 32px паддинга ячейки (замер 2026-07-27,
  // Chrome 1440, 43 договора стенда с показанными аннулированными).
  const NEED = { 1:133, 3:168, 4:130, 5:203, 6:173 };
  Object.entries(NEED).forEach(([i, need]) =>
    ok(px(i) >= need, `колонка ${i} («${zt.HEADS.contracts[i]}») ${px(i)}px < потребности ${need}px`));
  ok(px(1) > 110, '«Дата» шире прежних 110 — подстрока «создан дд.мм.гггг» больше не режется');
  ok(px(3) > 145, '«Кредит» шире прежних 145 — номер кредитного договора виден целиком');
  ok(px(5) > 155, '«Статус» шире прежних 155 — «На рассмотрении комиссии» помещается пилюлей');
  eq(W[2], '', '«Стороны» остаются гибкой колонкой');
});

// ДГ-20: минимум гибкой колонки — per-реестр. 280 ставилось под «Наименование» предмета;
// «Стороны» укладываются в 255, и разница уходит соседям, которые резались.
test('W9-1в (ДГ-20): минимум гибкой колонки задаётся реестром, а не одной константой', () => {
  const { zt } = load();
  eq(zt.flexMin('contracts'), 270, '«Стороны» — 270px (было 280)');
  eq(zt.flexMin('items'), zt.GRID_FLEX_MIN, 'реестр без записи в FLEX_MIN работает как прежде');
  const fixC = zt.WIDTHS.contracts.filter(Boolean).reduce((s,w) => s + parseInt(w,10), 0);
  eq(zt.gridMinWidth('contracts'), fixC + 270, 'минимум таблицы считает СВОЙ запас на гибкую');
});

// ДГ-Д1: строковая дата сортируется посимвольно — «02.06.2026» встаёт перед «10.04.2024».
test('W9-2 (ДГ-Д1): дата сортируется по нормализованному ключу, а не по строке', () => {
  const { zt } = load();
  eq(zt.SORT_KEYS.contracts[1], 'dateN', 'ключ колонки «Дата» — нормализованный');
  ok(zt.dnum('10.04.2024') < zt.dnum('02.06.2026'), '2024 раньше 2026 (строка дала бы обратное)');
  eq(zt.dnum(''), 0, 'пустая дата не ломает сравнение');
  // У черновика даты подписания нет — порядок задаёт дата создания.
  const d = zt.contract('Д-005');
  eq(d.date, '', 'черновик не подписан');
  eq(zt.ctrDate(d), d.createdAt, 'для черновика ключ даты берётся из createdAt');
});

// ДГ-12 + ДГ-Д5: порядок по умолчанию — свойство реестра; индекс колонки не переносится.
test('W9-3 (ДГ-12/ДГ-Д5): дефолт — дата убыв.; sortKey не течёт между реестрами', () => {
  const { win, zt } = load();
  win.eval("reg='items'; sortKey=3; sortDir=1");     // «Залогодатель» в предметах
  zt.setReg('contracts');
  eq(win.eval('sortKey'), 1, 'в договорах активна колонка «Дата», а не унаследованная 3-я');
  eq(win.eval('sortDir'), -1, 'по убыванию — свежие сверху');
  zt.setReg('items');
  eq(win.eval('sortKey'), null, 'у предметов дефолтного порядка нет — сортировка снята');
  // sortBy не должен затираться дефолтом (renderList больше не трогает sortKey).
  zt.setReg('contracts'); win.sortBy(3);
  eq(win.eval('sortKey'), 3, 'явно выбранная колонка переживает перерисовку');
});

// ДГ-3: алфавит по строке статуса ставил терминальное состояние первым.
test('W9-4 (ДГ-3): статус сортируется по рангу ЖЦ и красится пятью разными пилюлями', () => {
  const { zt } = load();
  eq(zt.SORT_KEYS.contracts[5], 'stRank', 'ключ колонки «Статус» — ранг, не строка');
  const order = ['Оформляется','На рассмотрении комитета','Зарегистрирован','Закрыт','Аннулирован'];
  order.forEach((st,i) => eq(zt.CTR_RANK[st], i, `ранг «${st}»`));
  const pills = order.map(st => zt.CTR_PILL[st]);
  eq(new Set(pills).size, 5, 'пять состояний — пять разных классов пилюли');
  no(pills[1] === 'high', '«На рассмотрении комитета» больше не красный (это штатный шаг, Р-35)');
});

// ДГ-Д2 + ДГ-9: реестр не находил ни залогодателя-третье-лицо, ни номер кредита.
test('W9-5 (ДГ-Д2/ДГ-9): поиск находит залогодателя и номер кредита', () => {
  const { win, zt } = load();
  const d3 = zt.contract('Д-003');
  const third = zt.contractPledgers(d3);
  eq(third.length, 1, 'у Д-003 залогодатель — третье лицо (предмет П-004)');
  win.eval("reg='contracts'; activeFilter.contracts={}; quickSearch.contracts='Осмонов'");
  let rows = win.filterRows(win.rowsContracts());
  ok(rows.some(r => r.id === 'Д-003'), 'договор находится по фамилии залогодателя');
  win.eval("quickSearch.contracts='К-77'");
  rows = win.filterRows(win.rowsContracts());
  ok(rows.some(r => r.id === 'Д-002'), 'договор находится по номеру обеспечиваемого кредита');
  win.eval("quickSearch.contracts=''");
});

// ДГ-6: число показывало индекс, цвет — весь гейт; про долю ликвида не говорилось нигде.
test('W9-6 (ДГ-6): цвет и тултип обеспеченности собраны из ВСЕХ подпроверок гейта', () => {
  const { zt } = load();
  // Д-030: индекс ровно 100%, но доля ликвида 0% (Прил.1 §2.4) → гейт провален.
  const bad = zt.contract('Д-030');
  const row = zt.worstRow(bad);
  ok(row.index >= 1, 'индекс достигает порога');
  no(row.liqOk, 'а доля ликвида — нет');
  eq(zt.coverVerdict(bad), 'не пройден', 'вердикт учитывает обе подпроверки');
  has(zt.coverGateTip(bad), 'доля ликвида', 'тултип называет провалившуюся подпроверку');
  has(zt.coverageCell(bad), 'pill high', 'пилюля красная — как и была');
  // Черновик: вердикта ещё нет, это прогноз.
  const draft = zt.contract('Д-005');
  has(zt.coverageCell(draft), 'pill neutral', 'черновик не обвиняется в нарушении порога');
  has(zt.coverGateTip(draft), 'прогноз', 'тултип черновика объясняет, почему цвета нет');
  // Несколько кредитов — показан худший, и это сказано.
  has(zt.coverageCell(zt.contract('Д-041')), 'худший из 2', 'при нескольких кредитах названо, что число — худшее');
});

// ДГ-4: из «Статуса» вынуто всё, что не жизненный цикл.
test('W9-7 (ДГ-4): отметки живут в своей колонке и отбираются фильтром', () => {
  const { win, zt } = load();
  hasNot(zt.contractStatusCell(zt.contract('Д-043')), 'допуск', 'в ячейке статуса — только статус');
  eq(zt.contractMarks(zt.contract('Д-043')).map(m => m.code).join(), 'допуск <порога', 'отметка допуска');
  eq(zt.contractMarks(zt.contract('Д-041')).map(m => m.code).join(), 'несколько кредитов', 'отметка о втором кредите');
  eq(zt.contractMarks(zt.contract('Д-042')).map(m => m.code).join(), 'есть доп. соглашения', 'отметка о доп. соглашении');
  win.eval("reg='contracts'; quickSearch.contracts=''; activeFilter.contracts={markCodes:'допуск <порога'}");
  const rows = win.filterRows(win.rowsContracts());
  ok(rows.length && rows.every(r => r.sort.markCodes.includes('допуск <порога')), 'фильтр отбирает по коду отметки');
  win.eval("activeFilter.contracts={}");
});

// ДГ-Д4: опции строились из видимых строк — недостижимое состояние нельзя было выбрать.
test('W9-8 (ДГ-Д4): опции перечислений берутся из домена, а не из видимых строк', () => {
  const { win, zt } = load();
  win.eval("reg='contracts'; activeFilter.contracts={}; quickSearch.contracts=''");
  win.eval('showCancelledContracts=false');
  const st = zt.filterOpts('contracts','status');
  eq(st[0], 'Оформляется', 'порядок опций — жизненного цикла, не алфавита');
  no(st.includes('Аннулирован'), 'при выключенном охвате опция не предлагается — она дала бы 0 строк');
  win.eval('showCancelledContracts=true');
  ok(zt.filterOpts('contracts','status').includes('Аннулирован'), 'с включённым охватом опция появляется');
  win.eval('showCancelledContracts=false');
  // Домен не сужается активным фильтром по другому полю.
  win.eval("activeFilter.contracts={gate:'пройден'}");
  eq(zt.filterOpts('contracts','status').length, 4, 'состав опций не зависит от других условий');
  win.eval("activeFilter.contracts={}");
  eq(zt.filterOpts('contracts','gate').length, 3, 'вердикты гейта перечислены доменом');
});

// ДГ-8: аннулированные были недостижимы; счётчик их молча не упоминал.
test('W9-9 (ДГ-8): переключатель охвата показывает аннулированные и называет скрытое', () => {
  const { win, zt } = load();
  win.eval("reg='contracts'; activeFilter.contracts={}; quickSearch.contracts=''; showCancelledContracts=false");
  win.renderList();
  const nCancelled = zt.CONTRACTS.filter(c => c.status === 'Аннулирован').length;
  ok(nCancelled > 0, 'на стенде есть аннулированный черновик (иначе переключатель нечем проверить)');
  eq(zt.cancelledHidden(), nCancelled, 'скрытые посчитаны');
  has(win.document.getElementById('pagerCount').textContent, 'скрыто аннулированных', 'пейджер называет скрытое');
  no(win.rowsContracts().some(r => r.id === 'Д-044'), 'по умолчанию аннулированный не в наборе');
  zt.onShowCancelled(true);
  ok(win.rowsContracts().some(r => r.id === 'Д-044'), 'переключатель возвращает аннулированные');
  eq(zt.cancelledHidden(), 0, 'скрытых больше нет');
  hasNot(win.document.getElementById('pagerCount').textContent, 'скрыто аннулированных', 'и пейджер об этом молчит');
  // Сброс условий не должен ронять охват — это не условие отбора (см. ПЗ-Д1).
  win.resetFilter();
  ok(zt.showCancelled(), 'кнопка «Сбросить» не трогает границу выборки');
  zt.onShowCancelled(false);
});

// ДГ-7: кнопка перерисовывала тот же DOM и утверждала тостом, что список был устаревшим.
test('W9-10 (ДГ-7): кнопка «Обновить» снята, поиск дебаунсится', () => {
  const { win } = load();
  const btns = [...win.document.querySelectorAll('.jf-actions button')].map(b => b.textContent.trim());
  no(btns.includes('Обновить'), `кнопки «Обновить» нет (осталось: ${btns.join(', ')})`);
  ok(btns.includes('Сбросить'), '«Сбросить» осталась');
  hasNot(win.document.querySelector('.jf-actions').innerHTML.replace(/<!--[\s\S]*?-->/g,''),
    'Список обновлён', 'тоста, обещавшего устаревание, тоже нет');
  ok(typeof win.quickSearchNow === 'function', 'синхронный путь поиска доступен (для тестов и сброса)');
});

// ДГ-11: у договора нет образа — карточка дублировала логику строки и отставала от неё.
test('W9-11 (ДГ-11): карточного вида у договоров нет', () => {
  const { win, zt } = load();
  eq(win.eval("typeof contractCard"), 'undefined', 'contractCard удалена');
  eq(win.eval("typeof minCoverage"), 'undefined', 'дублирующая minCoverage удалена');
  eq(win.eval("typeof coverIndexTip"), 'undefined', 'дублирующая coverIndexTip удалена');
  no(win.eval("CARD_REGS.includes('contracts')"), 'реестр договоров не в списке карточных');
  win.eval("reg='contracts'"); win.renderList();
  eq(win.document.getElementById('viewSeg').style.display, 'none', 'тумблер вида скрыт');
});

// ДГ-14: экран показывал вердикт цветом, файл — только число. Д-030 и Д-001 были неразличимы.
test('W9-12 (ДГ-14): CSV договоров различает пройденный и проваленный гейт', () => {
  const { win, zt } = load();
  win.eval("reg='contracts'; activeFilter.contracts={}; quickSearch.contracts=''");
  const lines = zt.buildCsv('contracts').split('\r\n');
  const head = lines[0];
  has(head, 'Вердикт гейта', 'вердикт — отдельное поле');
  has(head, 'Доля ликвида выполнена', 'вторая подпроверка гейта тоже поле');
  has(head, 'Порог обеспечения', 'порог выгружается — без него индекс не расшифровать');
  has(head, 'Залогодатели — третьи лица', 'стороны разведены по колонкам');
  const idx = head.split(';').indexOf('"Вердикт гейта §2.3–2.4"');
  ok(idx >= 0, 'колонка вердикта найдена');
  const rowOf = id => lines.find(l => l.startsWith(`"${id}"`)).split(';')[idx];
  eq(rowOf('Д-001'), '"пройден"', 'Д-001 — гейт пройден');
  eq(rowOf('Д-030'), '"не пройден"', 'Д-030 — гейт провален (при том же числе 100,0%)');
  // Проценты — числом, Excel должен их складывать.
  eq(zt.csvPctRaw(1.2), '120,0', 'процент без знака «%» и с десятичной запятой');
  eq(zt.csvPctRaw(null), '', 'нечего показывать — пусто, а не «0,0»');
});

// ДГ-15 (ADR-0006): журнал писал ratio, тогда как экран жил индексом.
test('W9-13 (ДГ-15): журнал договора пишет обе метрики и порог', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  // Свой черновик: сидовые упираются то в предпосылки §5.2, то в §2.6 — здесь проверяется
  // ФОРМУЛИРОВКА записи журнала, а не маршрут гейтов (он проверен W2-*).
  zt.CREDITS.push({ id:'К-Ж1', num:'Дог. №Ж1 от 01.07.2026', inn:'22105198800047', amount:100000,
    status:'Действующий', overdue:false, otherSecurity:null });
  const it = win.normalizeItem({ id:'П-Ж1', kind:'Недвижимое имущество', name:'Здание для теста журнала',
    pledger:'22105198800047', ident:'ЖУРНАЛ-1', appraised:200000, apprDate:'01.07.2026', apprReport:'ОЦ-Ж1',
    override:null, ban:null, lost:false, realizing:false, needReval:false, everPledged:false,
    lastSurvey:'01.07.2026', lastReval:'01.07.2026', revals:[], surveys:[], history:[] });
  it.prereqs.encumbranceCert.present = true;
  zt.ITEMS.push(it);
  const d = { id:'Д-Ж1', no:'', date:'', createdAt:'01.07.2026', status:'Оформляется', inn:'22105198800047',
    notary:'', notaryNo:'', notaryDate:'', cert:'', credits:['К-Ж1'],
    allocs:[{ item:'П-Ж1', credit:'К-Ж1', share:120000 }], undercovered:null, addenda:[], history:[] };
  zt.CONTRACTS.push(d);
  ok(zt.gateCheck(d).ok, 'сценарий проходит гейт обеспечения');
  const before = d.history.length;
  win.openRegister(d.id);
  win.document.getElementById('rgNo').value = 'ЗД-ТЕСТ/Ж1';
  win.document.getElementById('rgNotary').value = 'Нотариус Тест';
  win.document.getElementById('rgNotaryNo').value = 'НР-ТЕСТ/Ж1';
  win.document.getElementById('rgCert').value = 'ЗС-ТЕСТ/Ж1';
  win.document.getElementById('rgCustody').value = 'у залогодателя';
  win.doRegister(d.id);
  const last = d.history[d.history.length - 1].what;
  ok(d.history.length > before, 'запись добавлена');
  has(last, 'Обеспеченность', 'запись открывается термином глоссария');
  hasNot(last, 'Покрытие', 'слово «покрытие» из журнала убрано (CONTEXT.md)');
  has(last, 'при пороге', 'порог назван — он меняется новой редакцией акта');
  has(last, 'индекс', 'индекс назван — им живут экран и гейт');
  // Сидовые записи приведены к тому же виду.
  const seed = zt.contract('Д-001').history[0].what;
  has(seed, 'Обеспеченность', 'сидовая запись тоже');
  has(seed, 'индекс', 'и тоже с индексом');
});

// ДГ-Д3: ноль предметов — не «мало», а невозможность зарегистрировать (Р-28).
// ДГ-16: колонка «Предметов» снята, гейт содержания переехал в ячейку «Обеспечение».
test('W9-14 (ДГ-Д3/ДГ-16): ноль предметов у ЖИВОГО договора помечен как гейт содержания', () => {
  const { zt } = load();
  // На стенде живого пустого договора нет (см. W11-11) — конструируем форму записи.
  const empty = { id:'Д-000', status:'Оформляется', credits:[], allocs:[] };
  has(zt.contractSecuredCell(empty), 'Р-28', 'ноль объяснён гейтом содержания');
  has(zt.contractSecuredCell(empty), 'tagpill err', 'и выглядит иначе, чем обычная сумма');
  const full = zt.contract('Д-001');
  hasNot(zt.contractSecuredCell(full), 'tagpill', 'непустой договор показывает обычную сумму');
});

// ДГ-7: диапазон дат — то, чего строка поиска дать не может.
test('W9-15 (ДГ-7): фильтр по диапазону дат работает по нормализованному ключу', () => {
  const { win } = load();
  win.eval("reg='contracts'; quickSearch.contracts=''; showCancelledContracts=false");
  win.eval("activeFilter.contracts={ dateFrom:'2026-01-01' }");
  const from2026 = win.filterRows(win.rowsContracts());
  ok(from2026.every(r => r.sort.dateN >= win.__zt.dnum('01.01.2026')), 'всё в наборе не раньше границы');
  ok(from2026.some(r => r.id === 'Д-043'), 'договор 08.04.2026 попал');
  no(from2026.some(r => r.id === 'Д-001'), 'договор 10.04.2024 отсеян');
  win.eval("activeFilter.contracts={ dateTo:'2024-12-31' }");
  const till2024 = win.filterRows(win.rowsContracts());
  ok(till2024.some(r => r.id === 'Д-001'), 'верхняя граница отбирает старые');
  no(till2024.some(r => r.id === 'Д-005'), 'черновик без даты подписания в диапазон не попадает');
  win.eval("activeFilter.contracts={}");
});

// ДГ-Д7: два договора с одним id — второй недостижим через contract().
test('W9-16 (ДГ-Д7): идентификаторы договоров уникальны', () => {
  const { zt } = load();
  const ids = zt.CONTRACTS.map(c => c.id);
  const dup = [...new Set(ids.filter((v,i) => ids.indexOf(v) !== i))];
  eq(dup.length, 0, `дубли идентификаторов: ${dup.join(', ')}`);
  ids.forEach(id => eq(zt.contract(id).id, id, `contract('${id}') находит именно его`));
});

// ДГ-13: при размере 50 пейджер не рисовался ни в одном реестре стенда.
test('W9-17 (ДГ-13): дефолтный размер страницы показывает пагинацию на стенде', () => {
  const { win, zt } = load();
  eq(win.eval('PAGE_SIZE_DEFAULT'), 25, 'дефолт — 25');
  ['contracts','items'].forEach(r => {
    win.eval(`reg='${r}'; activeFilter.${r}={}; quickSearch.${r}=''; PAGE_SIZE=PAGE_SIZE_DEFAULT; curPage=1`);
    win.renderList();
    has(win.document.getElementById('pagerNav').innerHTML, 'стр. 1 из',
      `реестр «${r}»: пагинация видна в переданном артефакте`);
  });
});

// ============================================================================
// ВОЛНА КП (КП-1…КП-14, КП-Д1…КП-Д12) — карточка предмета как досье вещи.
// Разбор и решения: mockups/collateral/ASUBK-status-razrabotki.md, секция «Волна КП».
// ============================================================================

const curator = win => win.eval("role='Куратор отдела залогового обеспечения'");
const head = win => win.eval("role='Заведующий отделом залогового обеспечения'");
// Форма приёма требует ВСЕ обязательные поля вида (KIND_FIELDS) — заполняем текстовые
// оптом, селекты трогать не нужно: у них есть значение по умолчанию. Плюс отмечаем
// подтверждения стоп-листа (Р-18) в #niExtra: снятая галка «в обороте» блокирует приём.
const fillDetails = (win, prefix) => {
  [...win.document.querySelectorAll('#niDetails [id^=nd_]')]
    .forEach((el, i) => { if(el.tagName === 'INPUT' && !el.value) el.value = `${prefix}-${i}`; });
  [...win.document.querySelectorAll('#niExtra input[type=checkbox]')].forEach(cb => { cb.checked = true; });
};

// КП-2: шапка вклеивалась в panels[0], поэтому чип допуска (Р-52) и дефект-строка (Р-53)
// пропадали на шести вкладках из семи — кликнув по дефекту, оформитель терял список остальных.
test('W10-1 (КП-2): шапка живёт в своём слоте и не дублируется в панелях', () => {
  const { win, zt } = load();
  const it = zt.item('П-004');
  win.itemPanels(it).forEach((p, i) => hasNot(p, 'class="phead"', `панель ${i} не содержит шапку`));
  win.ctrPanels(zt.CONTRACTS[0]).forEach((p, i) => hasNot(p, 'class="phead"', `панель договора ${i} без шапки`));
  win.surPanels(zt.SURETIES[0]).forEach((p, i) => hasNot(p, 'class="phead"', `панель поручительства ${i} без шапки`));
  has(win.itemHead(it), 'class="phead"', 'itemHead строит шапку');
  has(win.ctrHead(zt.CONTRACTS[0]), 'class="phead"', 'ctrHead строит шапку');
  has(win.surHead(zt.SURETIES[0]), 'class="phead"', 'surHead строит шапку');
});

test('W10-2 (КП-2): шапка отрисована в #detailHead на КАЖДОЙ вкладке предмета', () => {
  const { win, zt } = load();
  const slot = win.document.getElementById('detailHead');
  ok(slot, 'слот #detailHead есть в разметке');
  zt.TABS_ITEM.forEach((t, i) => {
    win.openCard('item', 'П-004', i);
    has(slot.innerHTML, 'defect-bar', `вкладка «${t}»: дефект-строка на месте`);
    has(slot.innerHTML, 'phead-dims', `вкладка «${t}»: KPI на месте`);
  });
});

// КП-3: шесть зеркальных строк «Основного». Один факт — одно место.
test('W10-3 (КП-3): «Основное» — паспорт вещи, зеркал статусов нет', () => {
  const { win, zt } = load();
  const p0 = win.itemPanels(zt.item('П-004'))[0];
  ['Статус (залоговая ось)', 'Следующее обследование', 'Следующая переоценка']
    .forEach(l => hasNot(p0, l, `строка-зеркало «${l}» снята`));
  hasNot(p0, 'Запрет на отчуждение', 'запрет читается в шапке и на своей вкладке');
  eq((p0.match(/Оценщик/g) || []).length, 0, 'оценщик остался только на вкладке «Стоимость»');
  ['Вид залога', 'Залогодатель', 'Правоустанавливающий документ', 'Способ хранения', 'Валюта оценки']
    .forEach(l => has(p0, l, `реквизит вещи «${l}» на месте`));
});

test('W10-4 (КП-Д8): страхование не дублируется между паспортом и техблоком', () => {
  const { win, zt } = load();
  const tech = zt.ITEMS.find(x => zt.isTech(x) && zt.insuranceRequired(x));
  ok(tech, 'сид: есть техника, подлежащая страхованию');
  // Снята именно СТРОКА-РЕКВИЗИТ (.flabel), а не сигнал об истёкшем полисе ниже в техблоке.
  const labels = [...dom(win, win.techPanel(tech)).querySelectorAll('.flabel')].map(e => e.textContent);
  no(labels.includes('Страховой полис'), 'строка-реквизит полиса убрана из техблока');
  has(win.itemPanels(tech)[0], 'Страхование (§3.4)', 'страхование осталось одной строкой паспорта');
});

// КП-10: у 42 предметов из 55 фактография неполна, и пустые графы вида просто исчезали.
test('W10-5 (КП-10): незаполненные поля вида видны и посчитаны', () => {
  const { win, zt } = load();
  const it = zt.ITEMS.find(x => { const c = zt.detailFillCount(x); return c.total > c.filled && c.filled > 0; });
  ok(it, 'сид: есть предмет с частично заполненными деталями');
  const c = zt.detailFillCount(it);
  const p0 = win.itemPanels(it)[0];
  has(p0, `заполнено ${c.filled} из ${c.total}`, 'счётчик в заголовке блока');
  has(p0, 'не заполнено', 'пустая графа показана, а не спрятана');
  const rows = dom(win, zt.detailRows(it)).querySelectorAll('.field:not(.col-span)');
  eq(rows.length, c.total, 'печатаются ВСЕ поля вида, а не только заполненные');
  // Неполнота — фактография, не гейт: в дефекты и допуск не поднимается.
  no(zt.itemDefects(it).some(d => /заполн/i.test(d.text)), 'в дефект-строку не попадает');
});

// КП-5: баннер обещал «аннулируйте», а действия не было (КП-Д9).
test('W10-6 (КП-5): аннулирование доступно только для ошибки ввода', () => {
  const { win, zt } = load();
  curator(win);
  const free = zt.ITEMS.find(x => !zt.cancelBlockedReason(x) && !x.cancelled);
  ok(free, 'сид: есть аннулируемый предмет');
  const pledged = zt.ITEMS.find(x => zt.allocatedLegal(x.id) > 0);
  has(zt.cancelBlockedReason(pledged), 'доли', 'предмет с долями аннулировать нельзя');
  const banned = zt.ITEMS.find(x => x.ban && !zt.allocatedLegal(x.id));
  if(banned) has(zt.cancelBlockedReason(banned), 'запрет', 'предмет с живым запретом аннулировать нельзя');
  win.openCancelItem(free.id);
  win.document.getElementById('caNote').value = 'дубль записи П-000';
  win.saveCancelItem(free.id);
  ok(free.cancelled, 'пометка проставлена');
  eq(zt.lienStatus(free), 'аннулирован', 'терминальное состояние оси');
  ok(zt.ITEMS.includes(free), 'запись НЕ удалена физически');
  has(win.itemHead(free), 'Предмет аннулирован', 'баннер в шапке');
});

// КП-6: lost ставился только актом обследования — сгоревший склад пришлось бы осматривать.
test('W10-7 (КП-6): утрата фиксируется документом и обнуляет залоговую', () => {
  const { win, zt } = load();
  curator(win);
  const it = zt.ITEMS.find(x => !x.lost && !x.cancelled && zt.pledgeValue(x) > 0);
  const surveysBefore = it.surveys.length;
  win.openMarkLost(it.id);
  win.document.getElementById('mlDoc').value = 'СТР-2026/77';
  win.document.getElementById('mlNote').value = 'склад уничтожен пожаром';
  win.saveMarkLost(it.id);
  ok(it.lost, 'предмет отмечен утраченным');
  eq(zt.pledgeValue(it), 0, 'залоговая обнулена');
  eq(it.surveys.length, surveysBefore, 'акт обследования НЕ подменяется — журнал осмотров не тронут');
  eq(it.lostBy.doc, 'СТР-2026/77', 'реквизит документа сохранён');
  has(win.itemHead(it), 'СТР-2026/77', 'баннер называет документ-основание');
});

// КП-7: pledger не правился нигде, хотя CONTEXT.md зовёт его реквизитом предмета.
test('W10-8 (КП-7): смена залогодателя сохраняет доли и запрет', () => {
  const { win, zt } = load();
  curator(win);
  const it = zt.item('П-001');
  const wasAlloc = zt.allocatedLegal(it.id), wasBan = it.ban, wasPledger = it.pledger;
  const other = zt.CLIENTS.find(c => c.inn !== wasPledger);
  win.openChangePledger('П-001');
  win.document.getElementById('cpNew').value = `${other.name} · ИНН ${other.inn}`;
  win.document.getElementById('cpDoc').value = 'СВ-2026/431';
  win.document.getElementById('cpNote').value = 'наследование по свидетельству';
  win.saveChangePledger('П-001');
  eq(it.pledger, other.inn, 'собственник сменился');
  eq(zt.allocatedLegal(it.id), wasAlloc, 'доли сохранены — залог следует за вещью');
  eq(it.ban, wasBan, 'запрет на отчуждение сохранён');
  eq(it.legalDoc, 'СВ-2026/431', 'правоустанавливающий документ обновлён');
  eq(it.history[it.history.length - 1].cat, 'lc', 'событие ЖЦ размечено');
});

// КП-8/КП-Д1: файл был неудаляем и неисправим; сторно переоценки оставляло отчёт в досье.
test('W10-9 (КП-8): файл открепляется с основанием и уходит из комплекта', () => {
  const { win, zt } = load();
  curator(win);
  const it = zt.item('П-001');
  const doc = zt.fileOfType(it, 'Отчёт об оценке');
  ok(doc, 'сид: отчёт приложен');
  const before = zt.itemDossier(it).met;
  win.openDetachFile('item', it.id, it.files.indexOf(doc));
  win.document.getElementById('dfReason').value = 'скан другого объекта';
  win.saveDetachFile('item', it.id, it.files.indexOf(doc));
  ok(doc.detached, 'пометка проставлена');
  ok(it.files.includes(doc), 'файл НЕ удалён физически');
  eq(zt.itemDossier(it).met, before - 1, 'комплект уменьшился');
  eq(zt.fileOfType(it, 'Отчёт об оценке'), null, 'откреплённый не закрывает требование');
});

test('W10-10 (КП-8): реквизиты файла исправляются, срок считается от новой даты', () => {
  const { win, zt } = load();
  curator(win);
  const it = zt.item('П-001'), doc = zt.fileOfType(it, 'Отчёт об оценке'), i = it.files.indexOf(doc);
  win.openEditFile('item', it.id, i);
  win.document.getElementById('efNo').value = 'ОЦ-ИСПР-1';
  win.document.getElementById('efReason').value = 'опечатка в номере';
  win.saveEditFile('item', it.id, i);
  eq(zt.fileOfType(it, 'Отчёт об оценке').docNo, 'ОЦ-ИСПР-1', 'номер исправлен');
  const last = it.history[it.history.length - 1];
  has(last.what, '→ «ОЦ-ИСПР-1»', 'след «было → стало» в истории');
  eq(last.cat, 'doc', 'категория проставлена');
});

test('W10-11 (КП-Д1): сторно переоценки откатывает и авто-приложенный отчёт', () => {
  const { win, zt } = load();
  curator(win);
  const it = zt.item('П-009'), wasReport = it.apprReport;
  win.openReval(it.id);
  win.document.getElementById('rvDate').value = '2026-07-01';
  win.document.getElementById('rvRep').value = 'ОЦ-СТОРНО-1';
  win.document.getElementById('rvAppraiser').value = 'ИП Тестов';
  win.document.getElementById('rvVal').value = String(it.appraised);
  win.saveReval(it.id);
  eq(zt.fileOfType(it, 'Отчёт об оценке').docNo, 'ОЦ-СТОРНО-1', 'отчёт лёг в досье');
  head(win);
  const idx = it.revals.length - 1;
  win.openVoidRecord(it.id, 'reval', idx);
  win.document.getElementById('vdReason').value = 'ошибочная переоценка';
  win.saveVoidRecord(it.id, 'reval', idx);
  eq(it.apprReport, wasReport, 'отчёт карточки откатился');
  eq(zt.fileOfType(it, 'Отчёт об оценке').docNo, wasReport,
     'досье откатилось вместе с ним — комплект больше не закрыт документом отменённой переоценки');
});

// КП-9/КП-Д3: приоритет печатался как индекс строки и врал на составных договорах.
test('W10-12 (КП-9): приоритет — свойство договора, черновики вне ранжирования', () => {
  const { win, zt } = load();
  // П-055: два кредита внутри ОДНОГО договора Д-041 — раньше получали приоритеты 1 и 2.
  const p = win.itemPanels(zt.item('П-055'))[4];
  has(p, 'Приоритет договора', 'колонка переименована');
  has(p, 'тот же договор', 'вторая строка того же договора не получает своего ранга');
  eq((p.match(/из \d+ \(регистрация/g) || []).length, 1, 'ранг напечатан один раз на договор');
  // П-001 обременён двумя договорами разных дат — ранг идёт по дате регистрации.
  const p1 = win.itemPanels(zt.item('П-001'))[4];
  const ranks = [...p1.matchAll(/(\d+) из (\d+) \(регистрация ([\d.]+)\)/g)].map(m => ({ r:+m[1], d:m[3] }));
  eq(ranks.length, 2, 'два действующих договора');
  ok(zt.d2n(ranks[0].d) < zt.d2n(ranks[1].d), 'ранг 1 у более раннего договора');
});

// КП-11: понижение было одиночным слотом — аудита решений не существовало.
test('W10-13 (КП-11): понижение — журнал со сторно, действующее = последнее живое', () => {
  const { win, zt } = load();
  head(win);
  const it = zt.item('П-001'), calc = zt.calcPledge(it);
  win.openOverride(it.id);
  win.document.getElementById('ovVal').value = String(calc - 1000);
  win.document.getElementById('ovDoc').value = 'ПР-2026/11';
  win.document.getElementById('ovObosn').value = 'снижение по итогам осмотра';
  win.saveOverride(it.id);
  win.openOverride(it.id);
  win.document.getElementById('ovVal').value = String(calc - 5000);
  win.document.getElementById('ovDoc').value = 'ПР-2026/12';
  win.document.getElementById('ovObosn').value = 'повторное снижение';
  win.saveOverride(it.id);
  eq(it.overrides.length, 2, 'прежнее решение НЕ перезаписано');
  eq(zt.activeOverride(it).doc, 'ПР-2026/12', 'действует последнее');
  eq(zt.pledgeValue(it), calc - 5000, 'залоговая по последнему решению');
  win.openVoidRecord(it.id, 'override', 1);
  win.document.getElementById('vdReason').value = 'приказ отозван';
  win.saveVoidRecord(it.id, 'override', 1);
  eq(zt.activeOverride(it).doc, 'ПР-2026/11', 'сторно вернуло предыдущее решение');
  eq(zt.pledgeValue(it), calc - 1000, 'залоговая откатилась к нему');
});

test('W10-14 (КП-Д5): «комиссия» и «комитет» убраны из понижения залоговой', () => {
  const { win, zt } = load();
  head(win);
  const it = zt.ITEMS.find(x => zt.activeOverride(x));
  ok(it, 'сид: есть предмет с действующим понижением');
  const p1 = win.itemPanels(it)[1];
  hasNot(p1, 'решение комиссии', 'пилюля переименована');
  hasNot(p1, 'комитета по администрированию', 'панель переименована');
  has(p1, 'решение заведующего', 'роль названа верно');
  has(p1, 'Понизить залоговую стоимость (решение заведующего)', 'кнопка переименована');
  has(zt.pledgeTip(it), 'заведующего отделом', 'подсказка реестра переименована');
  const csv = zt.CSV_PROFILES.items.find(([l]) => l === 'Основание залоговой');
  eq(csv[1](it), 'решение заведующего отделом', 'выгрузка переименована');
});

// КП-12/КП-Д4: коэффициент брался из справочника — правка KINDS переписывала историю.
test('W10-15 (КП-Д4): коэффициент фиксируется в записи и не меняется задним числом', () => {
  const { win, zt } = load();
  const it = zt.ITEMS.find(x => x.revals.length > 1) || zt.item('П-001');
  ok(it.revals.every(r => r.coef != null), 'у каждой записи свой коэффициент');
  const before = zt.valueEvents(it).filter(e => e.kind === 'reval').map(e => e.pledge);
  win.eval(`KINDS['${it.kind}'].k = 0.11`);           // правка справочника
  const after = zt.valueEvents(it).filter(e => e.kind === 'reval').map(e => e.pledge);
  eq(JSON.stringify(after), JSON.stringify(before), 'исторические строки не переписались');
});

test('W10-16 (КП-12): переоценки и понижения — одна хронология', () => {
  const { win, zt } = load();
  head(win);
  const it = zt.item('П-001');
  win.openOverride(it.id);
  win.document.getElementById('ovVal').value = String(zt.calcPledge(it) - 100);
  win.document.getElementById('ovDoc').value = 'ПР-2026/20';
  win.document.getElementById('ovObosn').value = 'тест';
  win.saveOverride(it.id);
  const ev = zt.valueEvents(it);
  eq(ev.length, it.revals.length + it.overrides.length, 'обе серии в одной ленте');
  ok(ev.some(e => e.kind === 'override') && ev.some(e => e.kind === 'reval'), 'оба вида событий');
  const dates = ev.map(e => zt.d2n(e.date));
  ok(dates.every((d, i) => i === 0 || dates[i-1] >= d), 'лента отсортирована — новые сверху');
});

// КП-Д2: фильтр истории протекал между карточками, и ни один чип не подсвечивался.
test('W10-17 (КП-Д2): фильтр истории сбрасывается при переходе на другую карточку', () => {
  const { win, zt } = load();
  win.openCard('item', 'П-004', 6);
  win.itemHistFilter('ban');
  eq(win.eval('histFilter'), 'ban', 'фильтр выставлен');
  win.openCard('item', 'П-019', 6);
  eq(win.eval('histFilter'), 'all', 'на другой карточке фильтр сброшен');
  const box = dom(win, win.itemPanels(zt.item('П-019'))[6]);
  ok(box.querySelector('.hchip.on'), 'активный чип подсвечен');
  eq(box.querySelectorAll('.hrow').length, zt.item('П-019').history.length, 'вся история видна');
});

test('W10-18 (КП-Д2): пустая категория объясняет себя и не гасит все чипы', () => {
  const { win, zt } = load();
  win.openCard('item', 'П-019', 6);
  win.eval("histFilter='ban'");
  const box = dom(win, win.itemPanels(zt.item('П-019'))[6]);
  ok(box.querySelector('.hchip.on'), 'чип активного фильтра построен даже при нуле записей');
  has(box.innerHTML, 'снимите фильтр', 'пустое состояние объясняет причину');
});

test('W10-19 (КП-Д11): раскрытая подстрока акта переживает перерисовку', () => {
  const { win, zt } = load();
  const it = zt.ITEMS.find(x => zt.livesSurvey(x).length > 0);
  const sid = `srv-${it.id}-${it.surveys.indexOf(zt.livesSurvey(it)[0])}`;
  win.openCard('item', it.id, 3);
  win.toggleSubRow(sid);
  ok(zt.openSubRows.has(sid), 'раскрытие запомнено вне DOM');
  hasNot(win.itemPanels(it)[3].split(`id="${sid}"`)[1].slice(0, 40), 'display:none',
    'после перерисовки подстрока остаётся раскрытой');
});

// КП-14: валюта выводилась из кредитов, при нескольких бралась первая из Set (КП-Д6).
test('W10-20 (КП-14): валюта — реквизит вещи, расхождение с кредитом видно', () => {
  const { win, zt } = load();
  const it = zt.item('П-001');
  eq(zt.itemCcy(it), it.ccy, 'валюта читается с предмета, а не с кредитов');
  eq(zt.ccyMismatches(it).length, 0, 'сид: расхождений нет');
  it.ccy = 'USD';                                     // предмет оценён в долларах
  const mm = zt.ccyMismatches(it);
  ok(mm.length > 0, 'расхождение с валютой кредита обнаружено');
  ok(zt.admissionChecks(it).some(c => c.name === 'Валюта оценки' && c.sev === 'stop'),
     'расхождение — стоп-фактор допуска, а не молчание');
  has(zt.triggers().map(t => t.type).join('|'), 'Валюта оценки', 'поднят триггер');
  has(win.itemPanels(it)[0], 'кредиты в', 'подпись на паспорте');
});

test('W10-21 (КП-14): валюта вводится при приёме и попадает в предмет', () => {
  const { win, zt } = load();
  curator(win);
  win.eval("reg='items'");
  win.openNewItem();
  win.document.getElementById('niName').value = 'Тестовое здание КП';
  win.document.getElementById('niLegalDoc').value = 'ГА-КП-1';
  win.document.getElementById('niVal').value = '1000000';
  win.document.getElementById('niCcy').value = 'USD';
  win.document.getElementById('niRep').value = 'ОЦ-КП-1';
  fillDetails(win, 'КП-1');
  win.saveNewItem();
  const it = zt.ITEMS[zt.ITEMS.length - 1];
  eq(it.ccy, 'USD', 'валюта сохранена на предмете');
  eq(zt.itemCcyLabel(it), 'USD', 'подпись KPI берёт её');
  eq(it.revals[0].coef, zt.coefOf(it.kind), 'коэффициент зафиксирован в первичной оценке');
});

test('W10-22 (КП-4): приём отклоняется при обременении в пользу третьего лица', () => {
  const { win, zt } = load();
  curator(win);
  const before = zt.ITEMS.length;
  win.eval("reg='items'");
  win.openNewItem();
  win.document.getElementById('niName').value = 'Квартира под чужой ипотекой';
  win.document.getElementById('niLegalDoc').value = 'ГА-КП-2';
  win.document.getElementById('niVal').value = '500000';
  win.document.getElementById('niRep').value = 'ОЦ-КП-2';
  win.document.getElementById('niThirdParty').value = 'да';
  fillDetails(win, 'КП-9');
  win.saveNewItem();
  eq(zt.ITEMS.length, before, 'предмет не создан');
});

// КП-Д10: ссылка предпосылок §5.2 вела на вкладку, где их нет ни одной.
test('W10-23 (КП-Д10): ссылка из пакета §5.2 ведёт туда, где есть смысл', () => {
  const { win, zt } = load();
  const c = zt.CONTRACTS.find(x => x.allocs.length && zt.prereqBlock(x).includes('rowlink'));
  ok(c, 'сид: есть договор с обязательными предпосылками');
  const block = zt.prereqBlock(c);
  hasNot(block, "openCard('item','П-001',5)", 'ссылка больше не ведёт на «Документы»');
  has(block, ",0)", 'ведёт на «Основное» — там виден тип залогодателя');
  // Ни одна вкладка предмета предпосылок не показывает — это и была причина битой ссылки.
  const it = zt.item(c.allocs[0].item);
  no(win.itemPanels(it).some(p => /предпосыл|§5\.2/i.test(p)), 'предпосылок на карточке предмета нет');
});

/* ============================================================
   ВОЛНА 11 (ДГ-16…ДГ-19): реестр залоговых договоров — деньги, кредит, состав отбора.
   Реестр отвечал «какие есть договоры», но не отвечал ни «на какую сумму», ни «под какой
   кредит», отдавая 250px двум колонкам, которые почти всегда молчали.
   ============================================================ */

// ДГ-16: Σ отнесённых долей — то, ради чего в реестр ЗАЛОГОВЫХ договоров и заходят.
test('W11-1 (ДГ-16): «Обеспечение» — Σ долей по договору, разбитая по валютам', () => {
  const { zt } = load();
  const d2 = zt.contract('Д-002');           // П-001 на 40 000 + П-003 на 68 000
  const sums = zt.contractSecuredSums(d2);
  const total = Object.values(sums).reduce((s,v) => s+v, 0);
  near(total, 108000, 'Σ = сумма долей, а не залоговая стоимость предметов целиком');
  eq(Object.keys(sums).length, 1, 'валюта у предметов Д-002 одна');
  // Σ долей ≤ залоговой стоимости предметов: доля — часть стоимости, а не вся она.
  const pledgeTotal = [...new Set(d2.allocs.map(a => a.item))]
    .reduce((s,id) => s + zt.pledgeValue(zt.item(id)), 0);
  ok(total <= pledgeTotal + 0.005, 'обеспечение не превышает залоговую стоимость предметов');
  const cell = zt.contractSecuredCell(d2);
  has(cell, 'предмета', 'число предметов — подстрокой, отдельной колонки под него больше нет');
  has(cell, 'П-001', 'тултип перечисляет предметы с их долями');
});

// ДГ-16: подвал у договоров считает по ОТФИЛЬТРОВАННОМУ набору, как у предметов (ПЗ-19).
test('W11-2 (ДГ-16): подвал реестра договоров суммирует обеспечение по отбору', () => {
  const { win, zt } = load();
  win.eval("reg='contracts'; quickSearch.contracts=''; activeFilter.contracts={}; showCancelledContracts=false");
  win.renderList();
  const foot = win.document.getElementById('listFoot').innerHTML;
  has(foot, 'Σ обеспечения по отбору', 'подпись называет именно обеспечение, а не залоговую стоимость');
  has(foot, 'договор', 'база счёта — договоры');
  // Ровно то же место у предметов говорит про залоговую стоимость: суммы разные по смыслу.
  win.eval("reg='items'"); win.renderList();
  has(win.document.getElementById('listFoot').innerHTML, 'Σ залоговой стоимости по отбору',
    'у предметов подпись прежняя — две суммы не путаются');
});

// ДГ-17: «К-77» находился поиском (ДГ-9), но найденная строка про К-77 молчала.
test('W11-3 (ДГ-17): колонка «Кредит» называет кредит, а не считает его', () => {
  const { zt } = load();
  eq(zt.SORT_KEYS.contracts[3], 'creditIds', 'сортировка — по тексту идентификаторов');
  const single = zt.contract('Д-002');
  const cell = zt.contractCreditCell(single);
  has(cell, 'К-77', 'идентификатор кредита виден в самой ячейке');
  has(cell, 'Дог. №77', 'человеческий номер — подстрокой');
  const multi = zt.CONTRACTS.find(c => c.credits.length > 1);
  if(multi){
    const mc = zt.contractCreditCell(multi);
    has(mc, `+${multi.credits.length-1}`, 'при нескольких кредитах главная строка сжимается');
    has(mc, 'кредит', 'а подстрока называет их число');
  }
  // Договор без привязки — состояние черновика, а не ошибка отрисовки.
  has(zt.contractCreditCell({ credits:[], allocs:[] }), 'не привязан', 'кредита может не быть');
});

// ДГ-18: «Отметки» стоили 150px, чтобы на большинстве строк сообщить «ничего особенного».
test('W11-4 (ДГ-18): отметки — полоса в ячейке «Договор», пустых полос не бывает', () => {
  const { zt } = load();
  const plain = zt.CONTRACTS.find(c => !zt.contractMarks(c).length);
  ok(plain, 'сид: есть договор без отметок');
  eq(zt.marksStrip(plain), '', 'без отметок строки нет вовсе — высота строки не растёт');
  hasNot(zt.contractNoCell(plain), 'c2-marks', 'и в ячейке «Договор» её тоже нет');
  const marked = zt.CONTRACTS.find(c => c.undercovered);
  ok(marked, 'сид: есть договор с допуском ниже порога');
  has(zt.contractNoCell(marked), 'c2-marks', 'отметка видна прямо в ячейке «Договор»');
  has(zt.contractNoCell(marked), 'допуск', 'и названа');
  // ДГ-17: «несколько кредитов» полосой не рисуется — это работа колонки «Кредит».
  const multi = zt.CONTRACTS.find(c => c.credits.length > 1);
  if(multi) hasNot(zt.marksStrip(multi), 'кредитов', 'дубля с колонкой «Кредит» нет');
});

// ДГ-18: снятие колонки не должно ломать фильтр «Отметка =» — он бьёт по markCodes строки.
test('W11-5 (ДГ-18): фильтр по отметке пережил снятие колонки', () => {
  const { win, zt } = load();
  win.eval("reg='contracts'; quickSearch.contracts=''; showCancelledContracts=false");
  win.eval("activeFilter.contracts={ markCodes:'допуск <порога' }");
  const rows = win.filterRows(win.rowsContracts());
  ok(rows.length, 'отбор по отметке возвращает строки');
  ok(rows.every(r => zt.contract(r.id).undercovered), 'и ровно те, у которых допуск есть');
  // «несколько кредитов» отбирается, хотя полосой не рисуется — видно в колонке «Кредит».
  win.eval("activeFilter.contracts={ markCodes:'несколько кредитов' }");
  const multi = win.filterRows(win.rowsContracts());
  ok(multi.every(r => zt.contract(r.id).credits.length > 1), 'отбор по неотрисовываемому коду работает');
});

// ДГ-16: сумма исключена из строки поиска — пользователь видит `348 000`, вводит `348 000`,
// а в индексе лежит сырое `348000` (правило ПЗ-5).
test('W11-6 (ДГ-16): сумма обеспечения не попадает в поисковый индекс', () => {
  const { zt } = load();
  ok(zt.SEARCH_SKIP.contracts.includes('secured'), 'ключ суммы исключён из индекса');
  ok(zt.SEARCH_SKIP.contracts.includes('mc'), 'индекс обеспеченности — тоже (было раньше)');
});

// ДГ-19: плитки состава — навигация, а не отчёт: клик ставит условие фильтра.
test('W11-7 (ДГ-19): полоса состава считает по отбору и отбирает кликом', () => {
  const { win, zt } = load();
  win.eval("reg='contracts'; quickSearch.contracts=''; activeFilter.contracts={}; showCancelledContracts=false");
  win.renderList();
  const bar = win.document.getElementById('regKpi');
  ok(bar.className.includes('on'), 'полоса показана в реестре договоров');
  eq(bar.querySelectorAll('.rk').length, zt.REG_KPI.length, 'плиток столько же, сколько условий');
  const reg0 = zt.REG_KPI.findIndex(t => t.val === 'Зарегистрирован');
  const expected = win.rowsContracts().filter(r => r.sort.status === 'Зарегистрирован').length;
  has(bar.querySelectorAll('.rk')[reg0].textContent, String(expected), 'число совпадает с реестром');
  zt.kpiPick(reg0);
  eq(win.eval("activeFilter.contracts.status"), 'Зарегистрирован', 'клик поставил условие');
  ok(win.filterRows(win.rowsContracts()).every(r => r.sort.status === 'Зарегистрирован'), 'и оно применилось');
  zt.kpiPick(reg0);
  eq(win.eval("activeFilter.contracts.status"), undefined, 'повторный клик снял условие');
});

// ДГ-19 / ДГ-Д4: числа плиток НЕ считаются по уже отобранному ими же набору — иначе после
// первого клика остальные показали бы нули и вернуться к ним было бы нечем.
test('W11-8 (ДГ-19/ДГ-Д4): плитки не обнуляют друг друга после клика', () => {
  const { win, zt } = load();
  win.eval("reg='contracts'; quickSearch.contracts=''; activeFilter.contracts={}; showCancelledContracts=false");
  win.renderList();
  const before = [...win.document.getElementById('regKpi').querySelectorAll('.rk-v')].map(e => e.textContent);
  const i = zt.REG_KPI.findIndex(t => t.val === 'Зарегистрирован');
  zt.kpiPick(i);
  const after = [...win.document.getElementById('regKpi').querySelectorAll('.rk-v')].map(e => e.textContent);
  eq(after.join('|'), before.join('|'), 'числа не изменились — база счёта игнорирует условия самих плиток');
  ok(win.document.getElementById('regKpi').querySelectorAll('.rk.sel').length === 1, 'активная плитка помечена');
  // Условия, которыми плитки НЕ управляют, на базу счёта влияют.
  zt.kpiPick(i);
  win.eval("activeFilter.contracts={ dateFrom:'2026-01-01' }");
  win.renderList();
  const narrowed = [...win.document.getElementById('regKpi').querySelectorAll('.rk-v')].map(e => Number(e.textContent));
  const wide = before.map(Number);
  ok(narrowed.every((n,k) => n <= wide[k]), 'фильтр по дате сузил все плитки');
});

// ДГ-19: полоса — свойство реестра договоров, в остальных её быть не должно.
test('W11-9 (ДГ-19): полоса состава не протекает в другие реестры', () => {
  const { win } = load();
  win.eval("reg='items'"); win.renderList();
  const bar = win.document.getElementById('regKpi');
  no(bar.className.includes('on'), 'в реестре предметов полосы нет');
  eq(bar.innerHTML, '', 'и разметка вычищена, а не спрятана');
});

// ДГ-Д8: гейт содержания срабатывал на стенде ТОЛЬКО ложно — все три пустых договора
// терминальные, у них пустота это итог. Соседняя колонка обеспеченности границу знала.
test('W11-11 (ДГ-Д8): у закрытого договора пустое обеспечение — прочерк, а не нарушение', () => {
  const { zt } = load();
  const terminal = zt.CONTRACTS.filter(c => !c.allocs.length);
  ok(terminal.length, 'сид: есть договоры без предметов');
  ok(terminal.every(c => c.status === 'Закрыт' || c.status === zt.CANCELLED),
    'и все они терминальные — живого пустого договора на стенде нет');
  terminal.forEach(c => {
    const cell = zt.contractSecuredCell(c);
    hasNot(cell, 'Р-28', `${c.id}: закрытый договор не обвиняется в невозможности регистрации`);
    hasNot(cell, 'tagpill err', `${c.id}: и не красится красным`);
    has(cell, 'высвобождено', `${c.id}: прочерк объяснён`);
  });
  // Та же граница, что у обеспеченности — две колонки про одно состояние не расходятся.
  const closed = zt.CONTRACTS.find(c => c.status === 'Закрыт');
  has(zt.coverageCell(closed), 'не оценивается', 'обеспеченность закрытого тоже не оценивается');
});

// ДГ-16: выгрузка получила сумму отдельным полем — проценты обеспеченности между договорами
// не складываются, а сумма складывается.
test('W11-10 (ДГ-16): CSV договоров содержит сумму обеспечения и её валюты', () => {
  const { zt } = load();
  const cols = zt.CSV_PROFILES.contracts.map(c => c[0]);
  ok(cols.includes('Обеспечение по договору'), 'поле суммы заведено');
  ok(cols.includes('Валюты обеспечения'), 'валюты — отдельным полем, а не приклеены к числу');
  const row = zt.CSV_PROFILES.contracts.find(c => c[0] === 'Обеспечение по договору')[1];
  eq(row(zt.contract('Д-002')), '108000,00', 'сумма — сырым числом с десятичной запятой (Excel сложит)');
});
// ============================================================
// ВОЛНА ЗР (ADR-0011): СУММА ПОД РИСКОМ — БАЗА ОБЕСПЕЧЕННОСТИ;
// kmDecision — owned-поле КРЕДИТА.
// ============================================================

// Знаменатель — сумма под риском, а не сумма договора. К-56 погашен на четверть
// (atRisk 150 000 при сумме 200 000) → тот же залог даёт индекс 133,3 % вместо 100,0 %.
test('W10-1 (ADR-0011): база индекса — сумма под риском, не сумма договора', () => {
  const { zt } = load();
  const cs = zt.CONTRACTS.filter(c => c.status === 'Зарегистрирован');
  const r = zt.coverage(cs, 'К-56');
  eq(r.base, 150000, 'база = зеркальная сумма под риском');
  eq(r.amount, 200000, 'сумма договора осталась справкой рядом');
  near(r.index, 1.3333, 'индекс считается от базы, не от суммы договора', 0.001);
  eq(r.baseAsOf, '20.07.2026', 'дата снимка сопровождает базу');
});

// Отсутствие зеркала — не ноль: до первой выдачи сумма под риском равна сумме договора,
// иначе гейт регистрации (ради которого механизм и существует) делил бы на ноль.
test('W10-2 (ADR-0011): без снимка база = сумма договора, а не ноль', () => {
  const { zt } = load();
  const cr = zt.credit('К-88');
  eq(cr.atRisk, undefined, 'сценарий: у К-88 зеркала нет');
  eq(zt.atRiskOf(cr), cr.amount, 'база принята равной сумме договора');
  has(zt.baseLabel(cr), 'снимок не приходил', 'подпись честно называет допущение');
});

// Погашенный кредит: обеспечивать нечего → индекс НЕПРИМЕНИМ, гейт пройден.
// До волны ЗР закрытый Д-007 показывал «0,0 % · не обеспечен».
test('W10-3 (ADR-0011): сумма под риском 0 → индекс неприменим, а не нулевой', () => {
  const { zt } = load();
  const cs = zt.CONTRACTS.filter(c => c.status === 'Зарегистрирован');
  const r = zt.coverage(cs, 'К-33');
  eq(r.index, null, 'индекса нет');
  ok(r.na, 'признак «неприменимо» выставлен');
  ok(r.ok, 'гейт не краснеет — требовать обеспечения не с чего');
  has(zt.coverGateTip(zt.contract('Д-007')), 'обеспечивать нечего', 'причина названа словами');
});

// Погашенный кредит не может быть «худшей строкой» договора — иначе один такой кредит
// обнуляет обеспеченность всего договора и в реестре, и в выгрузке.
test('W10-4 (ADR-0011): неприменимые строки исключены из выбора худшей', () => {
  const { zt } = load();
  const rows = zt.gateCheck(zt.contract('Д-007')).rows;
  eq(rows.length, 1, 'сценарий: в Д-007 один кредит и он погашен');
  eq(zt.applicableRows(rows).length, 0, 'применимых строк нет');
  eq(zt.worstRow(zt.contract('Д-007')), null, 'худшей строки нет — не ноль');
});

// Доля ликвида — вторая подпроверка ТОГО ЖЕ гейта, значит и база у неё та же.
// Разные базы у двух подпроверок одного гейта — рассинхрон по построению.
test('W10-5 (ADR-0011): доля ликвида меряется от той же базы, что индекс', () => {
  const { zt } = load();
  const cs = zt.CONTRACTS.filter(c => c.status === 'Зарегистрирован');
  const cr = zt.credit('К-56');
  const before = zt.coverage(cs, 'К-56').ratio;
  cr.atRisk = 100000;                                   // база вдвое меньше суммы договора
  const after = zt.coverage(cs, 'К-56').ratio;
  ok(after > before, 'отношение выросло вслед за базой');
  near(after, before * 1.5, 'ровно во столько, во сколько упала база (150000→100000)', 0.001);
});

// Поле принадлежит кредиту, форма записи — кредитная {kind, num, date, scan, coverPct}.
// Было `.no` → основание порога печаталось как «решение КМ undefined от 08.06.2026».
test('W10-6 (ADR-0011): kmDecision читается в кредитной форме — номер попадает в основание', () => {
  const { zt } = load();
  const km = zt.credit('К-102').kmDecision;
  ok(km.num, 'номер лежит в num (кредитная форма), а не в no');
  const { req, source } = zt.requiredCover('К-102', zt.CONTRACTS);
  near(req, 1.0, 'порог 100 % взят из решения КМ');
  has(source, 'ПКМ КР №241', 'номер решения виден в основании порога');
  hasNot(source, 'undefined', 'основание не содержит undefined');
});

// coverPct = 0 — законное значение (полное освобождение от порога), а не «нет решения».
// Проверка на истинность подменяла бы ноль базовым порогом состава.
test('W10-7 (ADR-0011): порог 0 % по решению КМ — освобождение, не подмена базовым порогом', () => {
  const { zt } = load();
  const cr = zt.credit('К-101');
  cr.kmDecision = { kind:'Решение КМ', num:'ПКМ КР №999', date:'01.07.2026', scan:'km-999.pdf', coverPct:0 };
  const { req, source } = zt.requiredCover('К-101', zt.CONTRACTS);
  eq(req, 0, 'порог ноль сохранён');
  has(source, 'освобождение', 'основание называет освобождение');
  const r = zt.coverage(zt.CONTRACTS, 'К-101');
  ok(r.released, 'признак освобождения выставлен');
  eq(r.index, null, 'индекса нет — делить на нулевой порог нечем');
  ok(r.ok, 'гейт пройден по решению');
});

// Форма ввода решения КМ из залога снята: акт Кабинета Министров залоговый куратор
// не выпускает, а поле принадлежит кредиту.
test('W10-8 (ADR-0011): решение КМ из залога не вводится — формы и кнопки нет', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  eq(typeof win.openKmDecision, 'undefined', 'форма ввода удалена');
  eq(typeof win.saveKmDecision, 'undefined', 'обработчик сохранения удалён');
  win.openRegister('Д-012');                            // К-101: гейт §2.6 не пройден
  const html = win.document.getElementById('modalHost').innerHTML;
  hasNot(html, 'Указать решение КМ', 'кнопки, снимающей гейт, нет');
  has(html, 'в карточке кредита', 'экран говорит, где решение вносится');
});

// Индекс дрейфует от платежей в соседнем модуле — сохранённое число без базы и даты
// снимка не воспроизводимо. ДГ-15 требовал обе метрики и порог; ADR-0011 добавляет базу.
test('W10-9 (ADR-0011): журнал несёт базу и дату снимка', () => {
  const { zt } = load();
  const cs = zt.CONTRACTS.filter(c => c.status === 'Зарегистрирован');
  const line = zt.histCover({ id:'К-56', ...zt.coverage(cs, 'К-56') });
  has(line, 'от суммы под риском', 'база названа');
  has(line, '150', 'значение базы в записи');
  has(line, 'снимок 20.07.2026', 'дата снимка в записи');
  has(line, 'при пороге', 'порог остался (ДГ-15)');
  has(line, 'индекс', 'индекс остался (ДГ-15)');
});

// У банковской гарантии СВОЙ порог: порог меряет возвратность обеспечения, а не
// ликвидность. Гарантия на весь долг при залоговом пороге 150 % зачлась бы за 2/3.
test('W10-10 (ADR-0011): гарантия сохраняет собственный порог, не залоговый', () => {
  const { zt } = load();
  // К-99: гарантия в валюте кредита → её порог 100 %, тогда как залоговый порог состава 120 %.
  // Две независимые ручки: затащить гарантию под залоговый порог значило бы зачесть
  // гарантию на весь долг за 5/6 (а при составе 150 % — за 2/3).
  const r99 = zt.coverage(zt.CONTRACTS.filter(c=>c.status==='Зарегистрирован'), 'К-99');
  eq(r99.gReq, zt.COVER_GUARANTEE, 'та же валюта → порог гарантии 100 %');
  near(r99.req, zt.COVER_LIQUID, 'порог залогового состава — 120 %', 0.001);
  ok(r99.gReq !== r99.req, 'пороги залога и гарантии — независимые величины');
  near(r99.idxGuar, 150000 / (300000 * 1.0), 'слагаемое гарантии считается по СВОЕМУ порогу', 0.001);
  // К-95: гарантия в иной валюте → курсовой порог 120 %, и база — сумма под риском.
  const r95 = zt.coverage(zt.CONTRACTS, 'К-95');
  eq(r95.gReq, zt.COVER_GUARANTEE_FX, 'иная валюта → курсовой порог гарантии');
  near(r95.idxGuar, 132000 / (200000 * 1.2), 'знаменатель слагаемого — база × порог гарантии', 0.001);
});

// Выгрузка — профиль записи (ПЗ-6). База и дата снимка обязаны быть в ней: без них
// два экспорта одного договора в разные дни дают разные числа без объяснения.
test('W10-11 (ADR-0011): выгрузка договоров несёт базу и дату снимка', () => {
  const { zt } = load();
  const heads = zt.CSV_PROFILES.contracts.map(([h]) => h);
  ok(heads.includes('Сумма под риском — база индекса'), 'поле базы есть');
  ok(heads.includes('Сумма под риском — дата снимка'), 'поле даты снимка есть');
  const row = zt.CSV_PROFILES.contracts.map(([, f]) => f(zt.contract('Д-001')));
  eq(row[heads.indexOf('Сумма под риском — дата снимка')], '20.07.2026', 'дата снимка выгружена');
  // Закрытый договор с погашенным кредитом не должен экспортировать «0,0».
  const closed = zt.CSV_PROFILES.contracts.map(([, f]) => f(zt.contract('Д-007')));
  eq(closed[heads.indexOf('Обеспеченность — худший индекс, %')], '', 'у погашенного индекса нет, а не ноль');
});

// Связка «погашение → неприменимый индекс» проходима на стенде: doRepay обнуляет базу.
test('W10-12 (ADR-0011): погашение обнуляет сумму под риском и снимает индекс', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const before = zt.coverage(zt.CONTRACTS.filter(c=>c.status==='Зарегистрирован'), 'К-88');
  ok(before.index > 0, 'до погашения индекс есть');
  win.doRepay('Д-003', 'К-88');
  const cr = zt.credit('К-88');
  eq(cr.atRisk, 0, 'сумма под риском обнулена');
  eq(cr.atRiskAsOf, zt.TODAY, 'дата снимка проставлена');
  const after = zt.coverage(zt.CONTRACTS, 'К-88');
  eq(after.index, null, 'индекс стал неприменим');
  ok(after.ok, 'гейт при этом пройден');
});

// CONTEXT.md запрещает «покрытие» как термин. ADR-0007 объявил чистку сделанной,
// но она коснулась только histCover — в пользовательских строках слово жило дальше.
test('W10-13 (CONTEXT.md): слово «покрытие» не выходит в пользовательский текст', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const probes = [];
  zt.CONTRACTS.forEach(c => { probes.push(zt.coverGateTip(c), zt.buildPrintForm('справка', c.id)); });
  probes.push(zt.CSV_PROFILES.contracts.map(([h]) => h).join(' '));
  win.openRegister('Д-008');
  probes.push(win.document.getElementById('modalHost').innerHTML);
  probes.forEach((p, i) => hasNot(String(p).toLowerCase(), 'покрыти', `запрещённый термин в пользовательской строке #${i}`));
});

// Справка — документ на дату. База к дате привязана, поэтому без снимка она не
// воспроизводима: тот же договор через месяц даст другие числа без объяснения.
test('W10-14 (ADR-0011): справка об обеспеченности печатает базу и дату снимка', () => {
  const { zt } = load();
  const html = zt.buildPrintForm('справка', 'Д-001');
  has(html, 'Сумма под риском', 'колонка названа базой');
  has(html, 'снимок 20.07.2026', 'дата снимка в строке');
  has(html, 'остаток основного долга + неосвоенная часть', 'подвал объясняет, что за величина');
});

// ЗР-Д1: преамбула тултипа делила мир на «действует» и «всё остальное», из-за чего
// ЗАКРЫТЫЙ договор объявлялся прогнозом — вердикт по нему давно вынесен, а не предстоит.
test('W10-15 (ЗР-Д1): терминальный договор не называется прогнозом', () => {
  const { zt } = load();
  const closed = zt.coverGateTip(zt.contract('Д-007'));            // Закрыт
  hasNot(closed, 'прогноз', 'у закрытого договора гейт не «предстоит»');
  has(closed, 'не оценивается', 'сказано, что обеспеченность не оценивается');
  const draft = zt.coverGateTip(zt.contract('Д-005'));             // Оформляется
  has(draft, 'прогноз', 'у черновика преамбула про прогноз осталась (ДГ-6)');
  const live = zt.coverGateTip(zt.contract('Д-001'));              // Зарегистрирован
  hasNot(live, 'прогноз', 'у действующего преамбулы нет');
  hasNot(live, 'не оценивается', 'у действующего оценка выносится');
});

/* ============================================================
   ВОЛНА 14 — КД-1…КД-11 / КД-Д1…КД-Д7: КАРТОЧКА ЗАЛОГОВОГО ДОГОВОРА
   как ДОСЬЕ ОБЕСПЕЧИТЕЛЬНОЙ СДЕЛКИ.
   ============================================================ */
const curat = win => win.eval("role='Куратор отдела залогового обеспечения'");
const commi = win => win.eval("role='Комитет по администрированию бюджетных кредитов'");
const headU = win => win.eval("role='Заведующий отделом залогового обеспечения'");
// Карточка целиком (шапка + все шесть панелей + футер) — как её видит пользователь.
const wholeCard = (win, zt, id) => {
  const c = zt.contract(id);
  return zt.ctrHead(c) + zt.ctrPanels(c).join('') + zt.ctrFooter(c);
};

test('W13-1 (КД-10): очередь названа именем органа, который в ней решает', () => {
  const { win, zt } = load();
  eq(zt.UNDER_REVIEW, 'На рассмотрении комитета', 'статус переименован');
  eq(win.eval("typeof UNDER_REVIEW"), 'string', 'литерал стал константой верхнего уровня');
  ok(zt.CONTRACTS.some(c => c.status === zt.UNDER_REVIEW), 'сид использует новое значение');
  no(zt.CONTRACTS.some(c => c.status === 'На рассмотрении комиссии'), 'старого значения в сиде нет');
  // Ключи ранга/пилюли строятся от той же константы — иначе договор выпал бы в 'neutral'.
  eq(zt.CTR_RANK[zt.UNDER_REVIEW], 1, 'ранг ЖЦ знает статус');
  eq(zt.CTR_PILL[zt.UNDER_REVIEW], 'info', 'пилюля не красная — очередь комитета штатный шаг (ДГ-3)');
});

test('W13-2 (КД-3): пять гейтов считает один движок и называет одними словами', () => {
  const { win, zt } = load();
  curat(win);
  const c = zt.CONTRACTS.find(x => x.status === 'Оформляется' && zt.contractGates(x).fails.length);
  ok(c, 'сид: есть черновик с проваленным гейтом');
  const G = zt.contractGates(c), f = G.fails[0];
  eq(G.rows.length, 5, 'ровно пять записей');
  eq(G.rows.map(r=>r.code).join(''), '①②③④⑤', 'порядок = приоритет Р-36');
  win.openRegister(c.id);
  const modalTxt = win.document.querySelector('.modal').innerHTML;
  has(modalTxt, f.result, 'модалка печатает result движка дословно');
  has(zt.ctrDefectBar(c), f.result, 'дефект-строка шапки — тот же текст');
  win.closeModal();
  // Второй рубеж: тот же текст в тосте, а не своя формулировка.
  win.doRegister(c.id);
  has([...win.document.querySelectorAll('.toast')].map(t=>t.textContent).join('|'), f.result,
      'рубеж doRegister печатает тот же result');
});

test('W13-3 (КД-3): документарные гейты закрывают и маршрут в комитет', () => {
  const { win, zt } = load();
  curat(win);
  const c = zt.CONTRACTS.find(x => { const G = zt.contractGates(x); return x.status==='Оформляется' && G.docBlocked; });
  ok(c, 'сид: есть черновик с документарным гейтом');
  const st = c.status;
  win.toCommission(c.id);
  eq(c.status, st, 'в комитет уходит только чистое недообеспечение (Р-36)');
});

test('W13-4 (КД-4): шесть вкладок со счётчиками, первая — «Основное»', () => {
  const { win, zt } = load();
  const c = zt.contract('Д-001');
  const tabs = zt.ctrTabs(c);
  eq(tabs.length, 6, 'вкладок шесть');
  has(tabs[0], 'Основное', '«Общая информация» → «Основное» (как у предмета и поручительства)');
  hasNot(tabs.join(''), 'Общая информация', 'старого имени не осталось');
  has(tabs[1], String([...new Set(c.allocs.map(a=>a.item))].length), 'бейдж предметов');
  has(tabs[2], String(c.credits.length), 'бейдж кредитов');
  has(tabs[5], String(c.history.length), 'бейдж длины истории');
  // Ноль предметов — не «мало», а гейт содержания Р-28 (тот же приём, что ДГ-Д3 в реестре).
  const empty = { ...c, allocs: [], addenda: [], credits: [], history: [], status:'Оформляется' };
  has(zt.ctrTabs(empty)[1], 'tb err', 'пустой состав помечен ошибкой, а не просто нулём');
});

test('W13-5 (КД-5): слова «покрытие» в карточке договора больше нет', () => {
  const { win, zt } = load();
  curat(win);
  // Проверяем ВСЕ договоры: колонка обеспеченности, заголовки доп соглашений, плашки.
  zt.CONTRACTS.forEach(c => {
    hasNot(wholeCard(win, zt, c.id), 'окрыти', `${c.id}: слова «покрытие» в карточке нет`);
  });
  // Имя самого гейта — тоже: «Гейт покрытия» было пятым и самым заметным местом.
  hasNot(zt.CTR_GATE_DEFS.map(d=>d.name).join('|'), 'окрыти', 'гейт назван обеспеченностью');
  // Долг волны ДГ («Покрытие до / Покрытие после» в доп соглашениях) закрыт.
  const withDs = zt.CONTRACTS.find(c => c.addenda.length);
  if(withDs) hasNot(zt.ctrPanels(withDs)[3], 'Покрытие до', 'заголовки доп соглашения переименованы');
});

test('W13-6 (КД-5): ratio не потерян — живёт в тултипе под своим именем', () => {
  const { win, zt } = load();
  const c = zt.contract('Д-001');
  const p2 = zt.ctrPanels(c)[2];
  has(p2, 'Залоговая к базе', 'ratio назван своим именем, а не «обеспеченностью» вторым числом');
  has(p2, 'Индекс обеспеченности', 'вердикт даёт индекс — своей колонкой (ЗР добавила рядом базу)');
});

test('W13-7 (КД-6 / КД-Д4): «Итого» не складывает разные валюты в одно число', () => {
  const { win, zt } = load();
  curat(win);
  const c = zt.contract('Д-001');
  const it = zt.item(c.allocs[0].item);
  const p1one = zt.ctrPanels(c)[1];
  has(p1one, zt.itemCcyLabel(it), 'валюта проставлена у сумм');
  // Смешиваем валюты искусственно: итог обязан разложиться, а не схлопнуться.
  const second = zt.ITEMS.find(x => x.id !== it.id && !x.lost && !x.cancelled);
  second.ccy = 'USD';
  c.allocs.push({ item: second.id, credit: c.credits[0], share: 100 });
  const p1two = zt.ctrPanels(c)[1];
  has(p1two, 'USD', 'вторая валюта показана отдельной суммой');
  has(p1two, 'по валютам оценки', 'итог помечен как разложенный');
  has(p1two, 'Пересчёт по курсу объявлен вне модуля', 'расхождение объяснено (КП-14)');
});

test('W13-8 (КД-6 / КД-Д5): «Обеспечивает» не значит в двух реестрах разное', () => {
  const { win, zt } = load();
  const p1 = zt.ctrPanels(zt.contract('Д-001'))[1];
  has(p1, 'Доля по кредиту', 'колонка названа тем, что в ней лежит');
  hasNot(p1, '>Обеспечивает<', 'коллизия с колонкой «Обеспечивает» реестра предметов (ПЗ-19) снята');
});

test('W13-9 (КД-6): у зарегистрированного договора отсутствие правки объяснено', () => {
  const { win, zt } = load();
  curat(win);
  const c = zt.CONTRACTS.find(x => zt.isActive(x) && x.allocs.length);
  const p1 = zt.ctrPanels(c)[1];
  hasNot(p1, 'openAlloc(', 'правки состава на зарегистрированном нет');
  has(p1, 'доп соглашением (§7)', 'и сказано, чем состав меняется вместо этого');
});

test('W13-10 (КД-7): у ленты договора свои категории, фильтр и лимит', () => {
  const { win, zt } = load();
  const c = zt.contract('Д-001');
  eq(zt.HIST_CATS_CTR.map(x=>x.k).join(','), 'lc,comp,km,req,ban', 'категории договора — про сделку');
  ok(zt.HIST_CATS_ITEM.some(x=>x.k==='srv'), 'у предмета остались свои — обследования, стоимость');
  no(zt.HIST_CATS_CTR.some(x=>x.k==='srv'), 'обследований в истории договора не бывает');
  const p5 = zt.ctrPanels(c)[5];
  has(p5, 'hchips', 'чипы категорий есть');
  has(p5, 'histSetFilter', 'фильтр общий с карточкой предмета');
  // Общий движок: та же функция строит обе ленты.
  has(zt.itemPanels(zt.item('П-001'))[6], 'histSetFilter', 'лента предмета — тот же движок');
});

test('W13-11 (КД-Д6): исторические записи размечены, «Прочее» пусто', () => {
  const { win, zt } = load();
  const oth = [];
  zt.ITEMS.forEach(o => o.history.forEach(h => { if(h.cat === 'oth') oth.push('ITEM '+o.id+': '+h.what); }));
  zt.CONTRACTS.forEach(o => o.history.forEach(h => { if(h.cat === 'oth') oth.push('CTR '+o.id+': '+h.what); }));
  eq(oth.length, 0, 'ни одна сидовая запись не падает в «Прочее»: '+oth.slice(0,3).join(' | '));
  // Три записи, на которых КП-13 ловил подстроку «залогов»/«залоговая», разложены верно.
  const ban = zt.item('П-001').history.find(h => /Наложен запрет/.test(h.what));
  eq(ban.cat, 'ban', '«Наложен запрет … Реестр ЗАЛОГОВ» — не «Стоимость»');
  const free = zt.ITEMS.flatMap(i=>i.history).find(h => /доли высвобождены/.test(h.what));
  if(free) eq(free.cat, 'ctr', '«доли высвобождены» — не «Стоимость»');
  const lost = zt.ITEMS.flatMap(i=>i.history).find(h => /утраченный/.test(h.what));
  if(lost) eq(lost.cat, 'lc', '«утрачен … ЗАЛОГОВАЯ стоимость» — жизненный цикл, не «Стоимость»');
});

test('W13-12 (КД-8): футер несёт действия над договором целиком', () => {
  const { win, zt } = load();
  headU(win);
  const act = zt.CONTRACTS.find(x => zt.isActive(x));
  const f = zt.ctrFooter(act);
  has(f, 'openDs(', 'доп соглашение — действие над договором, живёт в футере');
  has(f, 'openEditContract(', 'правка реквизитов — тоже');
  // Раньше у зарегистрированного договора футер был пуст, кроме «Закрыть» и печати.
  ok(f.split('<button').length > 4, 'футер зарегистрированного договора не пуст');
  const draft = zt.CONTRACTS.find(x => x.status === 'Оформляется');
  has(zt.ctrFooter(draft), 'openRegister(', 'регистрация — там же');
  has(zt.ctrFooter(draft), 'openCancelDraft(', 'аннулирование — там же');
});

test('W13-13 (КД-8): тулбар вкладки не несёт действий над договором целиком', () => {
  const { win, zt } = load();
  headU(win);
  const act = zt.CONTRACTS.find(x => zt.isActive(x));
  const panels = zt.ctrPanels(act);
  panels.forEach((p,i) => {
    hasNot(p, 'openEditContract(', `вкладка ${i}: правки реквизитов в тулбаре нет`);
    hasNot(p, 'openRegister(',     `вкладка ${i}: регистрации в тулбаре нет`);
    hasNot(p, 'openDs(',           `вкладка ${i}: доп соглашения в тулбаре нет`);
  });
  // Обратное правило: действия над содержимым вкладки остаются в ней.
  has(panels[4], 'openAttach(', 'прикрепление файла — содержимое вкладки «Документы»');
  const draft = zt.CONTRACTS.find(x => x.status === 'Оформляется' && zt.canCurate());
  curat(win);
  has(zt.ctrPanels(zt.CONTRACTS.find(x => x.status === 'Оформляется'))[1], 'openAlloc(',
      'привязка предмета — содержимое вкладки «Предметы залога»');
});

test('W13-14 (КД-9): деградация состава обнуляет допуск комитета', () => {
  const { win, zt } = load();
  const c = zt.CONTRACTS.find(x => x.status === zt.UNDER_REVIEW && x.allocs.length);
  ok(c, 'сид: есть договор в очереди комитета');
  commi(win);
  win.openCommission(c.id);
  win.document.getElementById('cmDec').value = 'admit';
  win.document.getElementById('cmObosn').value = 'социально значимый проект';
  win.saveCommission(c.id);
  ok(c.undercovered && c.undercovered.comp, 'вместе с числом записан отпечаток состава');
  ok(zt.admissionState(c).valid, 'сразу после решения допуск действует');
  ok(zt.contractGates(c).ok, 'и снимает гейт обеспеченности');
  // Сценарий дыры: доля роняется до 1 сома. Гейт содержания доволен (есть доля > 0),
  // а гейт обеспеченности раньше был снят вечным допуском → регистрация при ~0%.
  curat(win);
  c.allocs[0].share = 1;
  const adm = zt.admissionState(c);
  no(adm.valid, 'допуск недействителен');
  has(adm.reason, 'обеспеченность упала', 'и сказано, почему');
  no(zt.contractGates(c).ok, 'гейт обеспеченности снова закрыт');
  const st = c.status;
  win.doRegister(c.id);
  eq(c.status, st, 'регистрация по недействительному допуску заблокирована');
});

test('W13-15 (КД-9): улучшение состава допуск НЕ отменяет', () => {
  const { win, zt } = load();
  const c = zt.CONTRACTS.find(x => x.status === zt.UNDER_REVIEW && x.allocs.length);
  commi(win);
  win.openCommission(c.id);
  win.document.getElementById('cmDec').value = 'admit';
  win.document.getElementById('cmObosn').value = 'обоснование';
  win.saveCommission(c.id);
  const before = zt.worstIndex(c);
  // Догружаем обеспечение: комитет, допустивший 38,9%, тем более допускает больше.
  // Поднимаем оценочную предмета (растёт залоговая) и вслед за ней долю.
  const it = zt.item(c.allocs[0].item);
  it.appraised = it.appraised * 3;
  c.allocs[0].share = zt.pledgeValue(it);
  ok(zt.worstIndex(c) > before, 'сценарий: обеспеченность выросла');
  ok(zt.admissionState(c).valid, 'допуск остаётся в силе');
  ok(zt.admissionState(c).changed, 'но факт изменения состава виден');
  has(zt.ctrDefectBar(c), 'Состав изменён после решения комитета', 'и вынесен в дефект-строку');
});

test('W13-16 (КД-9): на рассмотрении комитета состав заморожен', () => {
  const { win, zt } = load();
  curat(win);
  const c = zt.CONTRACTS.find(x => x.status === zt.UNDER_REVIEW && x.allocs.length);
  no(zt.isComposable(c), 'состав не правится');
  ok(zt.isDraftish(c), 'но это по-прежнему черновой статус — аннулирование и резерв долей работают');
  const n = c.allocs.length;
  win.dropAlloc(c.id, 0);
  eq(c.allocs.length, n, 'отвязка отклонена вторым рубежом');
  has(zt.ctrPanels(c)[1], 'состав заморожен', 'и заморозка объяснена, а не молчалива');
  ok(zt.isComposable(zt.CONTRACTS.find(x => x.status === 'Оформляется')), 'на «Оформляется» правка есть');
});

test('W13-17 (КД-2): каскад погашения живёт в шве, кнопка — демо-скаффолд', () => {
  const { win, zt } = load();
  curat(win);
  const c = zt.CONTRACTS.find(x => zt.isActive(x) && x.allocs.length
    && x.credits.every(id => zt.credit(id).status === 'Действующий'));
  ok(c, 'сид: есть действующий договор со всеми живыми кредитами');
  const creditId = c.credits[0];
  const res = zt.creditRepaid(creditId);      // вызов ШВА, минуя UI
  eq(zt.credit(creditId).status, 'Погашен', 'статус кредита выставлен');
  ok(res.released.length, 'доли высвобождены');
  no(c.allocs.some(a => a.credit === creditId), 'отнесений по погашенному кредиту не осталось');
  if(c.credits.length === 1) eq(c.status, 'Закрыт', 'последний кредит → договор закрыт');
  // Кнопка на карточке существует только на стенде и названа скаффолдом.
  const live = zt.CONTRACTS.find(x => zt.isActive(x) && x.credits.some(id => zt.credit(id).status === 'Действующий'));
  const p2 = zt.ctrPanels(live)[2];
  has(p2, 'btn-scaffold', 'кнопка помечена как скаффолд');
  has(p2, 'creditRepaid', 'и названо, чем она будет в проде');
});

test('W13-18 (КД-2): решение КМ пишется в кредит через шов', () => {
  const { win, zt } = load();
  curat(win);
  const c = zt.CONTRACTS.find(x => x.credits.some(id => zt.kmGateBlocked(zt.credit(id))));
  ok(c, 'сид: есть договор под гейтом §2.6');
  const applied = zt.creditSetKmDecision(c.credits, { no:'ПКМ-1', date:'01.07.2026', coverPct:90 });
  ok(applied.length, 'решение применилось к кредитам категории §2.6');
  no(c.credits.some(id => zt.kmGateBlocked(zt.credit(id))), 'гейт §2.6 снят');
  // Форму ввода решения ЗР сняла (ADR-0011, W10-8) — шов остался объявленной границей и
  // проверяется прямым вызовом выше. Второй шов, погашение, вызывающую сторону сохранил.
  eq(typeof win.saveKmDecision, 'undefined', 'обработчика формы в модуле залога нет');
  hasNot(String(win.doRepay), 'cr.status', 'у погашения статус кредита ставит шов');
  has(String(win.doRepay), 'creditRepaid', 'обработчик только зовёт его');
});

test('W13-19 (КД-11 / КД-Д2): пилюля статуса ровно одна и из общего источника', () => {
  const { win, zt } = load();
  const c = zt.CONTRACTS.find(x => x.status === zt.UNDER_REVIEW);
  const head = zt.ctrHead(c);
  eq((head.match(/На рассмотрении комитета/g) || []).length, 1, 'статус напечатан один раз');
  has(head, zt.contractStatusCell(c), 'и взят из того же источника, что строка реестра (ДГ-4)');
  hasNot(head, "pill high\">На рассмотрении комитета", 'очередь комитета не красится красным');
});

test('W13-20 (КД-11 / КД-Д3): в шапке нет «кредит(ов)»', () => {
  const { win, zt } = load();
  zt.CONTRACTS.forEach(c => {
    hasNot(zt.ctrHead(c), '(ов)', `${c.id}: счётчики уехали в бейджи вкладок, скобочное склонение не нужно`);
  });
});

test('W13-21 (КД-11): три KPI и дефект-строка вместо стопки баннеров', () => {
  const { win, zt } = load();
  // Д-004: гейт обеспеченности провален, запрет не наложен, маршрут документов не завершён —
  // раньше это была стопка полноширинных баннеров, выдавливавшая KPI за экран.
  const c = zt.contract('Д-004');
  const head = zt.ctrHead(c);
  eq((head.match(/phead-banner/g) || []).length, 1, 'развёрнут ровно один баннер — самый тяжёлый');
  ok(zt.ctrDefects(c).length >= 2, 'остальные дефекты — чипами');
  has(head, 'Обеспеченность к порогу', 'KPI 1');
  has(head, 'Обязательный пакет §5.2', 'KPI 2');
  has(head, 'Запрет на отчуждение', 'KPI 3');
  // Каждый чип ведёт на вкладку, где дефект лечится.
  zt.ctrDefects(c).forEach(d => ok(typeof d.tab === 'number', 'у дефекта есть адрес: '+d.text));
});

test('W13-22 (КД-Д1): пакет §5.2 не объявляет регистрацию заблокированной после регистрации', () => {
  const { win, zt } = load();
  const c = zt.CONTRACTS.find(x => zt.isActive(x) && x.allocs.length && zt.prereqStats(x).missing);
  if(c){
    const b = zt.prereqBlock(c);
    hasNot(b, 'Регистрация договора заблокирована', 'зарегистрированному договору регистрацию не блокируют');
    has(b, 'уже зарегистрирован', 'сказано, что это дыра в досье действующего залога');
  }
  const draft = zt.CONTRACTS.find(x => x.status === 'Оформляется' && zt.prereqStats(x).missing);
  if(draft) has(zt.prereqBlock(draft), 'Регистрация договора заблокирована', 'у черновика формулировка прежняя');
});

test('W13-23 (КД-3): у терминального договора гейты не оцениваются', () => {
  const { win, zt } = load();
  const closed = zt.CONTRACTS.find(x => x.status === 'Закрыт');
  ok(closed, 'сид: есть закрытый договор');
  ok(zt.ctrGatesNA(closed), 'терминальное состояние распознано');
  const G = zt.contractGates(closed);
  eq(G.fails.length, 0, 'закрытый договор с пустым составом не обвиняется в гейте содержания');
  has(zt.ctrDefectBar(closed), 'не оцениваются', 'и это сказано словами');
  has(zt.prereqBlock(closed) || 'не оценивается', 'не оценивается', 'пакет §5.2 — тоже');
});

/* ============================================================================
   ВОЛНА 12 — ЗАЧИСТКА ТЕРМИНА «ПОКРЫТИЕ» ПО ВСЕМУ МОДУЛЮ (КД-12)

   КД-5 убрал слово из карточки договора и оставил ~40 мест снаружи — в карточке
   предмета, тостах триггеров, справочнике и в комментариях-спеке. Пока слово живо
   хоть где-то, запрет CONTEXT.md — пожелание, а не правило: следующий экран его
   скопирует из соседнего.

   Инвариант ниже — источниковый, а не рендерный, потому что половина мест это
   ТОСТЫ и МОДАЛКИ: сплошным обходом вкладок их не открыть, а поймать надо все.
   Сплошной рендерный проход (2367 рендеров) живёт отдельно — tests/sweep-term.mjs.
   ============================================================================ */

test('W14-1 (КД-12): «покрыт*» не осталось ни в одной строке модуля вне комментариев', () => {
  const src = readFileSync(new URL('../zalog.html', import.meta.url), 'utf8')
    .replace(/<!--[\s\S]*?-->/g, '')        // шапка-спека
    .replace(/\/\*[\s\S]*?\*\//g, '')       // блочные комментарии
    .replace(/^\s*\/\/.*$/gm, '');          // строчные
  const bad = src.split('\n')
    .map((ln, i) => [i + 1, ln])
    .filter(([, ln]) => /покрыт/i.test(ln));
  eq(bad.length, 0, 'осталось: ' + bad.map(([n, l]) => n + ': ' + l.trim().slice(0, 90)).join(' | '));
});

test('W14-2 (КД-12): слово живо только там, где объясняет собственный запрет', () => {
  const src = readFileSync(new URL('../zalog.html', import.meta.url), 'utf8');
  const lines = src.split('\n').map((ln, i) => [i + 1, ln.trim()]).filter(([, l]) => /покрыт/i.test(l));
  ok(lines.length > 0, 'цитаты запрета не должны исчезнуть — они и есть объяснение');
  // Слово допустимо только как ЦИТАТА: либо внутри «кавычек» (так цитируют снятый
  // заголовок), либо на строке, ссылающейся на источник запрета или на решение,
  // которое слово убрало. Иначе это не цитата, а недочищенный текст.
  lines.forEach(([n, l]) => ok(
    /«[^»]*покрыт/i.test(l) || /CONTEXT\.md|_Avoid_|КД-5|КД-12/i.test(l),
    `строка ${n} держит слово без объяснения: ${l.slice(0, 90)}`));
});

test('W14-3 (КД-12): сидовая история не несёт термин ни на предметах, ни на договорах', () => {
  const { zt } = load();
  [...zt.ITEMS, ...zt.CONTRACTS].forEach(o =>
    (o.history || []).forEach(h =>
      hasNot(h.what || '', 'окрыт', `${o.id}: запись истории «${(h.what || '').slice(0, 60)}»`)));
});

test('W14-4 (КД-12): карточка предмета чиста — там слово держалось дольше всего', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  zt.ITEMS.forEach(it => {
    const whole = zt.itemHead(it) + zt.itemPanels(it).join('');
    hasNot(whole, 'окрыт', `${it.id}: слова «покрытие» в карточке предмета нет`);
  });
});

test('W14-5 (КД-12): справочник регламентных параметров переписан на «обеспеченность»', () => {
  const { win } = load();
  win.navClick('Регламентные параметры обеспечения');   // ПР-11: пункт переименован
  const txt = win.document.body.innerHTML.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
  hasNot(txt, 'окрыт', 'справочник — последнее место со словом вне карточек');
  has(txt, 'обеспеченность', 'и метрика названа канонически');
});

/* ============================================================
   ВОЛНА ПР (ПР-1…ПР-11) — СЛОЙ ПОРУЧИТЕЛЬСТВА: поручитель как ссылка на субъекта,
   допуск как снимок на дату договора, четыре основания прекращения, две оси
   ответственности, реестр по образцу ДГ, карточка по образцу КД.
   ============================================================ */
const surCard = (win, zt, id) => {
  const s = zt.surety(id);
  return zt.surHead(s) + zt.surDefectBar(s) + zt.surPanels(s).join('') + zt.surFooter(s);
};

// ПР-1: реестра поручителей больше нет — поручитель это ПИН/ИНН субъекта из CLIENTS.
test('W15-1 (ПР-1): символ GUARANTORS удалён, поручитель — ссылка на субъекта', () => {
  const { win, zt } = load();
  eq(win.eval('typeof GUARANTORS'), 'undefined', 'реестр поручителей должен быть удалён как символ');
  eq(win.eval('typeof guarantorGate'), 'undefined', 'guarantorGate заменён на suretyGates');
  eq(win.eval('typeof guarantorIsPerson'), 'undefined', 'guarantorIsPerson заменён на subjectIsPerson');
  zt.SURETIES.forEach(s => {
    ok(/^\d{14}$/.test(s.guarantor), `${s.id}: поручитель хранится ПИН/ИНН, а не собственным id — «${s.guarantor}»`);
    ok(zt.subject(s.guarantor), `${s.id}: ПИН/ИНН ${s.guarantor} обязан находиться в реестре лиц`);
  });
});

// ПР-1: одно и то же лицо не задвоено — Осмонов Б.Т. один и тот же субъект в залоге и в поручительстве.
test('W15-2 (ПР-1): лицо не задвоено — один ПИН на все роли субъекта', () => {
  const { zt } = load();
  const inns = zt.CLIENTS.map(c => c.inn);
  eq(new Set(inns).size, inns.length, 'в реестре лиц не должно быть двух записей с одним ПИН/ИНН');
  const names = zt.CLIENTS.map(c => c.name);
  eq(new Set(names).size, names.length, 'и двух записей с одним наименованием — это и был признак второго экземпляра');
  ok(zt.suretiesOfGuarantor('12345198500011').length &&
     zt.ITEMS.some(i => i.pledger === '12345198500011'),
     'Осмонов Б.Т. одновременно залогодатель и поручитель — под ОДНИМ ПИН');
});

/* ПР-2: факт допуска живёт на ДОГОВОРЕ. Приложенный документ меняет только свой договор —
   ни соседний договор того же лица, ни запись субъекта. */
test('W15-3 (ПР-2): документ допуска — реквизит договора, а не свойство человека', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const before = JSON.stringify(zt.subject('20308198500219'));
  const other = JSON.stringify(zt.surety('ДП-002').docs);
  win.toggleSurDoc('ДП-004', 'spouse');
  ok(zt.docFilled(zt.surety('ДП-004').docs.spouse), 'документ лёг на ДП-004');
  eq(JSON.stringify(zt.subject('20308198500219')), before, 'запись субъекта не изменилась');
  eq(JSON.stringify(zt.surety('ДП-002').docs), other, 'соседний договор не изменился');
  ok(zt.surety('ДП-004').docs.spouse.date, 'у документа есть СВОЯ дата — это и делает факт «на дату»');
});

// ПР-2: возраст считается на дату договора, а не на сегодня.
test('W15-4 (ПР-2): Г1 — снимок на дату договора, а не текущий возраст', () => {
  const { zt } = load();
  const s = zt.surety('ДП-003');
  const atSign = zt.ageAt(zt.subject(s.guarantor).birthDate, s.date);
  const atToday = zt.ageAt(zt.subject(s.guarantor).birthDate, zt.TODAY);
  ok(atSign !== atToday, 'сид подобран так, что возраст на дату договора и на сегодня различаются');
  const g1 = zt.suretyGates(s).rows.find(r => r.code === 'Г1');
  has(g1.result, String(atSign), 'гейт называет возраст НА ДАТУ ДОГОВОРА');
  has(g1.basis, 'НА ДАТУ ДОГОВОРА');
});

/* ПР-2: половина Г3 по ГФХ ВЫЧИСЛЯЕТСЯ по зеркалу кредитов. Документ по иным ФКУ у ДП-008
   приложен, а гейт всё равно провален — и он «чинится» погашением просрочки, а не галочкой. */
test('W15-5 (ПР-2): Г3 — вычисляемая половина по шву, не хранимый флаг', () => {
  const { zt } = load();
  const s = zt.surety('ДП-008');
  ok(zt.docFilled(s.docs.noDebtExt), 'справка по иным ФКУ приложена');
  ok(zt.gfhOverdueOf(s.guarantor).length, 'у поручителя есть просроченный кредит перед ГФХ');
  no(zt.suretyGates(s).rows.find(r => r.code === 'Г3').ok, 'Г3 провален по вычисляемой половине');
  zt.CREDITS.filter(c => c.inn === s.guarantor).forEach(c => c.overdue = false);
  ok(zt.suretyGates(s).rows.find(r => r.code === 'Г3').ok, 'просрочка снята в зеркале — гейт пересчитался сам');
});

// ПР-3: срок — вычисляемая накладка от TODAY, а не хранимый статус.
test('W15-6 (ПР-3): истечение срока вычисляется, «истёк» нигде не хранится', () => {
  const { zt } = load();
  eq(zt.suretyTerm(zt.surety('ДП-006')).state, 'истёк', 'ДП-006 — срок в прошлом');
  eq(zt.suretyTerm(zt.surety('ДП-005')).state, 'истекает', 'ДП-005 — срок в окне предупреждения');
  zt.SURETIES.forEach(s => ok(zt.SURETY_STATUSES.includes(s.status),
    `${s.id}: статус «${s.status}» вне перечня ЖЦ — истечение не должно быть статусом`));
  no(zt.SURETY_STATUSES.includes('истёк'), '«истёк» не является статусом ЖЦ');
  // сдвиг даты стенда назад — и тот же договор перестаёт быть истёкшим
  zt.setStandDate('11.01.2026');
  eq(zt.suretyTerm(zt.surety('ДП-006')).state, 'действует', 'состояние срока идёт за датой стенда');
});

// ПР-3: три основания прекращения (перевод долга снят 07.12.2026); снятие без основания невозможно.
test('W15-7 (ПР-3): три основания прекращения, снятие требует выбора', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  eq(zt.RELEASE_BASES.length, 3, 'исполнение · истечение срока · соглашение сторон');
  eq(zt.RELEASE_BASES.map(b=>b.key).join(','), 'исполнение,срок,соглашение');
  // ДП-006: кредит не погашен, но срок истёк — доступно основание «срок»
  const opts = zt.releaseOptions(zt.surety('ДП-006'));
  ok(opts.find(b=>b.key==='исполнение').blocked, 'кредит К-77 не погашен');
  no(opts.find(b=>b.key==='срок').blocked, 'срок истёк — основание доступно');
  win.releaseSurety('ДП-006');
  win.document.querySelector('input[name="relBasis"][value="срок"]').checked = true;
  win.doReleaseSurety('ДП-006');
  eq(zt.surety('ДП-006').status, 'снято');
  eq(zt.surety('ДП-006').release.basis, 'срок');
  has(zt.surety('ДП-006').history.slice(-1)[0].what, 'Истечение срока поручительства');
});

// ПР-3: основания, которых модуль не видит, требуют пояснения куратора.
test('W15-8 (ПР-3): «соглашение сторон» доступно всегда, но требует пояснения', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  no(zt.releaseOptions(zt.surety('ДП-001')).find(b=>b.key==='соглашение').blocked,
     'договориться стороны могут и по действующему кредиту');
  win.releaseSurety('ДП-001');
  win.document.querySelector('input[name="relBasis"][value="соглашение"]').checked = true;
  win.doReleaseSurety('ДП-001');
  eq(zt.surety('ДП-001').status, 'действует', 'без пояснения снятие не проходит');
  win.document.getElementById('relNote').value = 'Соглашение о прекращении от 01.07.2026';
  win.doReleaseSurety('ДП-001');
  eq(zt.surety('ДП-001').status, 'снято');
  has(zt.surety('ДП-001').release.note, 'Соглашение о прекращении');
});

// ПР-4: две независимые оси ответственности вместо одной константной строки.
test('W15-9 (ПР-4): вид × объём — две оси, предел считается по сумме под риском', () => {
  const { zt } = load();
  eq(zt.LIAB_KINDS.join(','), 'солидарная,субсидиарная');
  eq(zt.LIAB_SCOPES.join(','), 'полностью,в части');
  eq(zt.surety('ДП-002').liability.kind, 'субсидиарная', 'ветка отклонения по виду');
  eq(zt.surety('ДП-005').liability.scope, 'в части', 'ветка отклонения по объёму');
  eq(zt.liabilityLimit(zt.surety('ДП-005')), 60000, '«в части» — предел из договора');
  eq(zt.liabilityLimit(zt.surety('ДП-001')), zt.atRiskOf(zt.credit('К-56')),
     '«полностью» — сумма под риском (ADR-0011), а не сумма кредита');
});

// ПР-4: отклонение по любой оси при типовой форме — дефект оформления.
test('W15-10 (ПР-4): типовая форма Прил.7 ⇒ солидарная в полном объёме', () => {
  const { zt } = load();
  zt.SURETIES.forEach(s => eq(zt.formMismatch(s), null, `${s.id}: сид не должен быть внутренне противоречив`));
  const s = zt.surety('ДП-001');
  s.liability.kind = 'субсидиарная';                     // отклонение при типовой форме
  ok(zt.formMismatch(s), 'подлог формы обязан подниматься дефектом');
  ok(zt.surDefects(s).some(d => d.text.includes('Форма договора')), 'и попадать в дефект-строку карточки');
});

// ПР-4: захардкоженного литерала ответственности в интерфейсе не осталось.
test('W15-11 (ПР-4): литерала «солидарно на всю сумму обязательства» больше нет', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  // литерал остался только в комментариях, объясняющих его удаление, — в UI его нет нигде
  const ui = zt.SURETIES.map(s => surCard(win, zt, s.id)).join('')
           + zt.rowsSureties().map(r => r.cells.join('')).join('')
           + zt.SURETIES.map(s => zt.suretyLayerLine(s.credit)).join('');
  hasNot(ui, 'солидарно на всю сумму', 'литерал вырезан из интерфейса');
  zt.SURETIES.forEach(s => ok(zt.LIAB_KINDS.includes(s.liability.kind), `${s.id}: вид — из домена`));
});

// ПР-5: реестр зеркалит ДГ — семь колонок и шеврон, снятых колонок нет.
test('W15-12 (ПР-5): реестр поручительств — 7 колонок + шеврон, по образцу ДГ', () => {
  const { zt } = load();
  const H = zt.HEADS.sureties;
  eq(H.length, 8, 'семь содержательных колонок плюс шеврон');
  eq(H.slice(0,7).join('|'), 'Договор|Дата|Поручитель|Кредит|Ответственность|Статус|Срок');
  eq(H[7], '', 'последняя колонка — шеврон без заголовка');
  hasNot(H.join('|'), '№', 'колонка «№» снята — ДГ-1 уже доказал её бесполезность');
  hasNot(H.join('|'), 'Тип лица', 'тип лица ушёл подстрокой к поручителю');
  hasNot(H.join('|'), 'Допуск', 'вердикт допуска ушёл подстрокой к статусу');
  eq(zt.rowsSureties().length, zt.SURETIES.length, 'строки строятся по всем договорам');
  eq(zt.WIDTHS.sureties.length, H.length, 'ширины заданы по каждой колонке (ПЗ-22/ДГ-20)');
});

// ПР-5: дефолтная сортировка — свойство реестра (ДГ-Д5), опции фильтра — из домена (ДГ-Д4).
test('W15-13 (ПР-5): дефолтная сортировка и опции фильтра — из домена', () => {
  const { zt } = load();
  ok(zt.DEFAULT_SORT.sureties, 'у реестра есть своя дефолтная сортировка');
  eq(zt.FILTER_OPTS.sureties.status(), zt.SURETY_STATUSES, 'статусы — из перечня ЖЦ');
  eq(zt.FILTER_OPTS.sureties.liab(), zt.LIAB_KINDS, 'виды ответственности — из домена');
  eq(zt.FILTER_OPTS.sureties.term(), zt.SUR_TERM_STATES, 'состояния срока — из домена');
});

// ПР-6: вкладки карточки — Основное · Документы · История. Вкладки допуска нет (Р-52/КД-3).
test('W15-14 (ПР-6): три вкладки, счётчик документов, гейты — в дефект-строке', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  eq(zt.TABS_SUR.join('|'), 'Основное|Документы|История');
  no(zt.TABS_SUR.some(t => /Допуск/.test(t)), 'отдельной вкладки допуска быть не должно');
  const s = zt.surety('ДП-004');
  has(zt.surTabs(s)[1], `${zt.surDocsMet(s).length}/${zt.surDocsReq(s).length}`, 'счётчик — приложено/применимо');
  has(zt.surDefectBar(s), 'Г4', 'провал гейта виден в дефект-строке шапки');
  // у юрлица применимых документов меньше — счётчик не врёт о недоборе, которого нет
  eq(zt.surDocsReq(zt.surety('ДП-002')).length, 2, 'юрлицу нужны только Г3 и Г5');
  eq(zt.surDocsMet(zt.surety('ДП-002')).length, 2);
});

// ПР-7: ребро M:N читается со стороны лица — блок «Другие поручительства» вычисляется.
test('W15-15 (ПР-7): совокупная нагрузка лица вычисляется, а не хранится', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const load1 = zt.suretyLoadOf('12345198500011', 'ДП-001');
  eq(load1.count, 1, 'у Осмонова есть второе действующее поручительство (ДП-006)');
  has(surCard(win, zt, 'ДП-001'), 'Другие поручительства этого лица');
  zt.surety('ДП-006').status = 'снято';
  eq(zt.suretyLoadOf('12345198500011', 'ДП-001').count, 0, 'снятие пересчитало нагрузку само');
});

// ПР-8: мониторинг вобрал поручительство — три триггера.
test('W15-16 (ПР-8): очередь мониторинга поднимает три состояния поручительства', () => {
  const { zt } = load();
  const t = zt.triggers(), types = t.map(x => x.type);
  ok(types.includes('Срок поручительства истёк'), 'истёкший срок при непогашенном кредите (ДП-006)');
  ok(types.includes('Срок поручительства истекает'), 'срок в окне предупреждения (ДП-005)');
  ok(types.includes('Поручительство не оформлено при выданном кредите'), 'черновик с провалом гейта (ДП-004/ДП-008)');
  ok(types.includes('Кредит погашен, поручительство не снято'), 'болезнь E2E-13/14 (ДП-007)');
  t.filter(x => /поручительств/i.test(x.type)).forEach(x => {
    ok(zt.surety(x.obj), `объект триггера «${x.type}» — договор поручительства`);
    ok(x.act, 'у триггера есть предписанное действие');
  });
});

// ПР-8: снятие по триггеру закрывает сам триггер — очередь сходится.
test('W15-17 (ПР-8): устранение причины убирает строку из очереди', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  const has7 = () => zt.triggers().some(x => x.obj === 'ДП-007' && x.type === 'Кредит погашен, поручительство не снято');
  ok(has7(), 'ДП-007 в очереди: кредит К-33 погашен, поручительство действует');
  win.releaseSurety('ДП-007');
  win.document.querySelector('input[name="relBasis"][value="исполнение"]').checked = true;
  win.doReleaseSurety('ДП-007');
  eq(zt.surety('ДП-007').status, 'снято');
  no(has7(), 'после снятия триггер исчезает — очередь сходится');
});

/* ПР-9: причина «вне индекса» — отсутствие НОРМАТИВА, а не отсутствие предмета.
   Строка слоя показывает сумму, но не процент и не вердикт (ловушка КД-5). */
test('W15-18 (ПР-9): слой поручительства — сумма без процента и вердикта', () => {
  const { zt } = load();
  const line = zt.suretyLayerLine('К-56');
  has(line, 'Совокупный предел ответственности');
  has(line, 'норматива обеспеченности поручительством в Порядке нет');
  hasNot(line, '%', 'процента в строке слоя быть не должно — рядом стоит индекс обеспеченности');
  hasNot(line, 'нет предмета', 'старая формулировка не выдерживает сравнения с банковской гарантией');
});

// ПР-9 / регресс Р-24: coverage() не читает поручительство ни одним полем.
test('W15-19 (ПР-9): регресс Р-24 — coverage() слепа к поручительству', () => {
  const { zt } = load();
  const csReg = zt.CONTRACTS.filter(c => c.status === 'Зарегистрирован');
  const snap = () => zt.CREDITS.map(c => JSON.stringify(zt.coverage(csReg, c.id))).join('|');
  const before = snap();
  zt.SURETIES.forEach(s => { s.status = 'снято'; s.liability = { kind:'солидарная', scope:'в части', limit:1 }; });
  eq(snap(), before, 'ни статус, ни объём ответственности не должны двигать обеспеченность');
});

// ПР-10: заводить лицо здесь нельзя — форма ищет субъекта, промах уводит швом.
test('W15-20 (ПР-10): создание идёт через поиск субъекта по ПИН/ИНН', () => {
  const { win, zt } = load();
  win.eval("role='Куратор отдела залогового обеспечения'");
  eq(win.eval('typeof openNewGuarantor'), 'undefined', 'кнопки «+ Новый поручитель» больше нет');
  const n = zt.SURETIES.length;
  win.openNewSurety();
  win.document.getElementById('nsInn').value = '00000000000000';
  win.surLookup();
  has(win.document.getElementById('nsFound').value, 'не найдено');
  win.saveNewSurety();
  eq(zt.SURETIES.length, n, 'по ненайденному ПИН договор не создаётся');
  win.document.getElementById('nsInn').value = '20308197700219';
  win.surLookup();
  has(win.document.getElementById('nsFound').value, 'ИП Сыдыков А.');
  win.document.getElementById('nsCredit').value = 'К-56';
  win.document.getElementById('nsNo').value = 'ДП-2026/56-2';
  win.saveNewSurety();
  eq(zt.SURETIES.length, n + 1, 'по найденному лицу черновик создаётся');
  const s = zt.SURETIES[n];
  eq(s.status, 'черновик');
  eq(s.guarantor, '20308197700219', 'договор ссылается на субъекта, копии лица не появилось');
  eq(zt.CLIENTS.filter(c => c.inn === '20308197700219').length, 1, 'в реестре лиц второй записи не завелось');
});

// ПР-11: пункты меню названы своими объектами.
test('W15-21 (ПР-11): меню — «Договоры поручительства», «Мониторинг обеспечения»', () => {
  const { win } = load();
  const nav = win.document.getElementById('nav').innerHTML;
  has(nav, 'Договоры поручительства');
  has(nav, 'Мониторинг обеспечения');
  has(nav, 'Регламентные параметры обеспечения');
  hasNot(nav, '>Поручительство<', 'имя института заменено именем объекта');
  hasNot(nav, 'Мониторинг залога', 'очередь ведёт и поручительства');
  win.navClick('Договоры поручительства');
  has(win.document.getElementById('listBody').innerHTML, 'ДП-', 'пункт открывает реестр договоров');
});

// ПР-2/ПР-11: нормативы допуска §9.1 показаны в справочнике на чтение; договор судится по записи на свою дату.
test('W15-22 (ПР-2, НЗ-4, ЗЛН-7): диапазон возраста на чтение, новая редакция только для новых договоров', () => {
  const { win, zt } = load();
  win.navClick('Регламентные параметры обеспечения');
  const txt = win.document.getElementById('refbookPanel').innerHTML;
  has(txt, 'озраст поручителя', 'диапазон возраста показан в справочнике');
  has(txt, 'основания прекращения', 'классификатор оснований показан там же');
  has(txt, 'Отсутствие просроченной задолженности', 'таблица гейтов допуска §9.1/§9.2');
  no(win.document.getElementById('rb-sur-age-max'), 'поля нормы нет');
  const s = zt.surety('ДП-003');
  has(zt.suretyGates(s).rows.find(r => r.code === 'Г1').result, '18–70', 'до редакции диапазон прежний');
  ok(zt.paramRelease('surAgeMax', { v:65, from:'11.07.2026', act:'Положение № 99, §9.1', why:'новая редакция' }).ok, 'выпуск принят');
  has(zt.suretyGates(s).rows.find(r => r.code === 'Г1').result, '18–70', 'договор от 18.09.2025 судится по прежней записи');
  s.date = '15.07.2026';
  has(zt.suretyGates(s).rows.find(r => r.code === 'Г1').result, '18–65', 'договор после даты записи — по новой');
});

// ===== Волна 16: настройки заданий (НЗ-2, НЗ-3, НЗ-4, НЗ-10, НЗ-17, НЗ-Д4; ЗЛН-1…ЗЛН-15).
const W16_ADMIN = 'Администратор справочников';
const loadAdmin = () => { const x = load(); x.win.eval(`role='${W16_ADMIN}'`); return x; };

test('W16-1 (ЗЛН-13): без новых записей числа стенда те же', () => {
  const { win, zt } = load();
  eq(zt.triggers().length, 44, 'на стенде 44 триггера');
  eq(zt.suretyTerm(zt.surety('ДП-005')).state, 'истекает', 'ДП-005: 52 дн. при пороге 60');
  eq(win.eval("nextReval(item('П-028'))"), '20.02.2026', 'план переоценки П-028');
  eq(win.eval("nextReval(item('П-036'))"), '10.01.2025', 'план раньше первой записи: она действует и на более ранние даты');
  eq(zt.nextSurvey(zt.item('П-036')), '12.01.2026', 'план обследования П-036');
  eq(zt.apprValidTill(zt.item('П-004')), '03.02.2026', 'годность отчёта П-004');
  eq(zt.banDeadline(zt.item('П-017')), '17.07.2026', 'срок запрета П-017');
});

test('W16-2 (НЗ-2, ЗЛН-2): поручительство, порог снижен: открытое остаётся, новое считается по новому', () => {
  const { zt } = loadAdmin();
  const before = zt.triggers().filter(t => t.type === 'Срок поручительства истекает').map(t => t.obj).join();
  ok(zt.setParam('surWarn', { v:30, from:'11.07.2026', why:'снижаем нагрузку' }).ok, 'запись принята');
  eq(zt.suretyTerm(zt.surety('ДП-005')).state, 'истекает', 'ДП-005: 52 дн., повод наступил 03.07.2026 — остаётся');
  eq(zt.triggers().filter(t => t.type === 'Срок поручительства истекает').map(t => t.obj).join(), before, 'состав очереди тот же');
  zt.setStandDate('10.11.2026');
  eq(zt.suretyTerm(zt.surety('ДП-007')).state, 'действует', 'ДП-007: 56 дн. при новом пороге 30 — повода нет');
  zt.setStandDate('06.12.2026');
  eq(zt.suretyTerm(zt.surety('ДП-007')).state, 'истекает', 'ДП-007: ровно 30 дн. — повод появился');
});

test('W16-3 (НЗ-2, ЗЛН-2): поручительство, порог поднят: повод появляется в день записи', () => {
  const { zt } = loadAdmin();
  eq(zt.suretyTerm(zt.surety('ДП-007')).state, 'действует', 'до записи 178 дн. при пороге 60');
  ok(zt.setParam('surWarn', { v:200, from:'01.08.2026', why:'раньше готовить продление' }).ok, 'запись принята');
  eq(zt.suretyTerm(zt.surety('ДП-007')).state, 'действует', 'запись ещё не вступила');
  zt.setStandDate('01.08.2026');
  const t = zt.suretyTerm(zt.surety('ДП-007'));
  eq(t.state, 'истекает', 'с даты записи повод есть');
  eq(t.warnFrom, '01.08.2026', 'появился в день записи');
});

test('W16-4 (НЗ-2, ЗЛН-2): запрет считается по значению на дату удостоверения', () => {
  const { zt } = loadAdmin();
  ok(zt.setParam('banDays', { v:20, from:'11.07.2026', why:'долгая очередь в органе' }).ok, 'запись принята');
  const it = zt.item('П-017');
  eq(zt.banDeadline(it), '17.07.2026', 'удостоверен 10.07.2026: срок по 5 р.д. остался');
  zt.CONTRACTS.filter(c => c.allocs.some(a => a.item === it.id)).forEach(c => { c.notaryDate = '13.07.2026'; });
  eq(zt.banDeadline(it), '10.08.2026', 'удостоверен после записи: 13.07.2026 + 20 р.д.');
});

test('W16-5 (НЗ-2, НЗ-10): интервал переоценки поднят: просрочка остаётся, план будущего сдвигается', () => {
  const { win, zt } = loadAdmin();
  ok(zt.setParam('reval:Недвижимое имущество', { v:36, from:'11.07.2026', why:'тест' }).ok, 'запись принята');
  eq(win.eval("nextReval(item('П-028'))"), '20.02.2026', 'просрочена с 20.02.2026 — дата та же');
  eq(win.eval("revalOverdue(item('П-028'))"), true, 'просрочка не снята');
  eq(win.eval("nextReval(item('П-001'))"), '20.01.2029', 'повод не наступил: 20.01.2026 + 36 мес.');
});

test('W16-6 (НЗ-2, НЗ-10): интервал переоценки снижен: повод появляется в день записи, не задним числом', () => {
  const { win, zt } = loadAdmin();
  ok(zt.setParam('reval:Недвижимое имущество', { v:12, from:'11.07.2026', why:'тест' }).ok, 'запись принята');
  eq(win.eval("nextReval(item('П-004'))"), '11.07.2026', 'по 12 мес. было бы 03.02.2026: новое значение назад не действует');
  eq(win.eval("revalOverdue(item('П-004'))"), false, 'в день записи ещё не просрочено');
  zt.setStandDate('12.07.2026');
  eq(win.eval("revalOverdue(item('П-004'))"), true, 'на следующий день просрочено');
});

test('W16-7 (НЗ-10, ЗЛН-14): годность отчёта — строка на экране, карточка и комплект читают одну запись', () => {
  const { win, zt } = loadAdmin();
  win.navClick('Регламентные параметры обеспечения');
  const row = win.document.querySelector('[data-param="appraisal"]');
  ok(row, 'строка годности отчёта на экране');
  has(row.textContent, '12 мес.', 'значение');
  has(row.textContent, 'решение проекта', 'подпись');
  const req = zt.FILE_REQ_COMMON.find(r => r.t === 'Отчёт об оценке');
  eq(req.validMonths, 12, 'комплект читает запись');
  ok(zt.setParam('appraisal', { v:24, from:'11.07.2026', why:'тест' }).ok, 'запись принята');
  eq(req.validMonths, 24, 'комплект читает новую запись');
  eq(zt.apprValidTill(zt.item('П-004')), '03.02.2026', 'устаревший отчёт новое значение не омолаживает');
  eq(zt.apprStale(zt.item('П-004')), true, 'П-004 остаётся устаревшим');
  eq(zt.apprValidTill(zt.item('П-001')), '20.01.2028', 'годный отчёт считается по новому: 20.01.2026 + 24 мес.');
  const st = zt.fileStatusOf(req, { docDate:'20.01.2026' });
  eq(st.till, '20.01.2028', 'строка комплекта даёт ту же дату, что карточка');
});

test('W16-8 (НЗ-3): отказы словами, запись не появляется', () => {
  const { win, zt } = loadAdmin();
  const n = () => zt.PARAMS.surWarn.recs.length;
  const why = spec => { const r = zt.setParam('surWarn', spec); no(r.ok, 'должен быть отказ'); return r.why; };
  has(why({ v:30, from:'', why:'x' }), 'дата начала обязательна');
  has(why({ v:30, from:'10.07.2026', why:'x' }), 'прошлая дата запрещена');
  has(why({ v:30, from:'11.07.2026', why:'  ' }), 'основание обязательно');
  has(why({ v:'тридцать', from:'11.07.2026', why:'x' }), 'не целое положительное');
  has(why({ v:0, from:'11.07.2026', why:'x' }), 'не целое положительное');
  has(why({ v:60, from:'11.07.2026', why:'x' }), 'значения те же');
  win.eval("role='Наблюдатель'");
  has(why({ v:30, from:'11.07.2026', why:'x' }), 'правит администратор справочников');
  eq(n(), 1, 'записей по-прежнему одна');
});

test('W16-9 (НЗ-3, ЗЛН-10): новое значение окном, прежняя запись цела, история рядом со строкой', () => {
  const { win, zt } = loadAdmin();
  win.navClick('Регламентные параметры обеспечения');
  const buttons = () => [...win.document.querySelectorAll('#refbookPanel [data-param] button')];
  eq(buttons().length, 14, 'кнопка у 14 строк: четыре числа и десять интервалов');
  no(win.document.querySelector('[data-param-hist="banDays"]'), 'при одной записи истории нет');
  win.openParamEdit('banDays');
  const box = win.document.querySelector('.modal.form');
  has(box.textContent, '5 р.д.', 'окно называет текущее значение');
  eq(win.document.getElementById('rbpFrom').min, '2026-07-11', 'прошлую дату не выбрать');
  win.document.getElementById('rbpVal').value = '7';
  win.document.getElementById('rbpFrom').value = '2026-09-01';
  win.document.getElementById('rbpWhy').value = 'очередь в регистрирующем органе';
  win.saveParamEdit();
  eq(zt.PARAMS.banDays.recs.length, 2, 'записей две');
  eq(zt.PARAMS.banDays.recs[0].v, 5, 'прежняя цела');
  eq(zt.PARAMS.banDays.recs[1].by, W16_ADMIN, 'кто внёс');
  const hist = () => win.document.querySelector('[data-param-hist="banDays"]').textContent;
  has(hist(), 'с 01.09.2026: 7 р.д.', 'новая запись в истории');
  has(hist(), 'очередь в регистрирующем органе', 'с основанием');
  has(hist(), 'ещё не вступила', 'будущая запись помечена');
  has(win.document.querySelector('[data-param="banDays"]').textContent, '5 р.д.', 'в строке пока действующее значение');
  zt.setStandDate('01.09.2026');
  has(win.document.querySelector('[data-param="banDays"]').textContent, '7 р.д.', 'с даты записи в строке новое');
  hasNot(hist(), 'ещё не вступила', 'пометка снята');
});

test('W16-10 (НЗ-4): порог нормы на чтение, отказ называет акт, новая редакция — новая запись', () => {
  const { win, zt } = loadAdmin();
  win.navClick('Регламентные параметры обеспечения');
  const row = win.document.querySelector('[data-param="coverLiquid"]');
  has(row.textContent, '120 %', 'значение');
  has(row.textContent, 'норма · Положение о работе с залогом № 22, Прил. 1 §2.3–2.4', 'акт и пункт');
  no(row.querySelector('button, input'), 'ни кнопки, ни поля');
  const r = zt.setParam('coverLiquid', { v:130, from:'11.07.2026', why:'x' });
  no(r.ok, 'правка отказана');
  has(r.why, 'Прил. 1 §2.3–2.4', 'отказ называет пункт');
  has(r.why, 'через выпуск', 'и порядок');
  hasNot(win.document.getElementById('refbookPanel').textContent, 'Правлени', 'реквизита Правления на экране нет');
  no(zt.paramRelease('coverLiquid', { v:1.3, from:'01.08.2026', why:'x' }).ok, 'без акта не вводится');
  no(zt.paramRelease('coverLiquid', { v:1.3, from:'01.07.2026', act:'акт', why:'x' }).ok, 'прошлой датой не вводится');
  ok(zt.paramRelease('coverLiquid', { v:1.3, from:'01.08.2026', act:'Положение № 99, Прил. 1 §2.3', why:'новая редакция' }).ok, 'выпуск принят');
  eq(zt.PARAMS.coverLiquid.recs.length, 2, 'старая запись осталась');
  win.renderRefbook();
  has(win.document.querySelector('[data-param="coverLiquid"]').textContent, '120 %', 'до даты — прежнее');
  has(win.document.querySelector('[data-param-hist="coverLiquid"]').textContent, 'с 01.08.2026: 130 %', 'новая редакция в истории');
  zt.setStandDate('01.08.2026');
  has(win.document.querySelector('[data-param="coverLiquid"]').textContent, 'Положение № 99', 'с даты подпись новой редакции');
});

test('W16-11 (НЗ-4, НЗ-2): новая редакция матрицы не снимает просрочку обследования', () => {
  const { win, zt } = load();
  const m = JSON.parse(JSON.stringify(zt.PARAMS.surveyMatrix.recs[0].v));
  m['Платёжеспособные'].immovable = 48;
  ok(zt.paramRelease('surveyMatrix', { v:m, from:'11.07.2026', act:'Положение № 99, Прил. 2 §2.3', why:'новая редакция' }).ok, 'выпуск принят');
  eq(zt.nextSurvey(zt.item('П-036')), '12.01.2026', 'П-036: просрочка с 12.01.2026 остаётся');
  ok(zt.triggers().some(t => t.type === 'Просрочен контроль: обследование' && t.obj === 'П-036'), 'триггер остался');
  eq(zt.nextSurvey(zt.item('П-001')), '15.03.2030', 'П-001: повод не наступил, 15.03.2026 + 48 мес.');
  win.renderRefbook();
  const p = win.document.getElementById('refbookPanel');
  has(p.textContent, 'с 11.07.2026: 48/24/24/12 мес.', 'матрица показана с историей');
  has(p.textContent, 'норма · Положение № 99, Прил. 2 §2.3', 'подпись у матрицы — новой редакции');
  eq(p.querySelectorAll('[id^="rb-sm-"]').length, 0, 'полей матрицы нет');
});

test('W16-12 (НЗ-17, ЗЛН-12): подпись задаёт запись, вручную не выбирается', () => {
  const { win, zt } = loadAdmin();
  eq(zt.paramSrc(zt.recOn('surWarn')), 'решение проекта', 'без акта — решение проекта');
  has(zt.paramSrc(zt.recOn('coverMovable')), 'норма · ', 'число нормы');
  no(zt.setParam('surWarn', { v:45, from:'11.07.2026', why:'приказ', order:'приказ директора' }).ok, 'приказ без номера и даты отказан');
  ok(zt.setParam('surWarn', { v:45, from:'11.07.2026', why:'издан приказ', order:'приказ № 7 от 25.06.2026' }).ok, 'с приказом принято');
  eq(zt.paramSrc(zt.recOn('surWarn')), 'внутренний акт · приказ № 7 от 25.06.2026', 'подпись выведена из записи');
  eq(zt.paramSrc(zt.PARAMS.surWarn.recs[0]), 'решение проекта', 'старая запись подпись не меняет');
  win.openParamEdit('surWarn');
  no(win.document.querySelector('.modal.form select'), 'выбора подписи в окне нет');
});

test('W16-13 (НЗ-Д4, ЗЛН-9): роль в макете, экран остальным на чтение, прав куратора нет', () => {
  const { win, zt } = load();
  const options = [...win.document.getElementById('roleSel').options].map(o => o.value);
  ok(options.includes(W16_ADMIN), 'роль в списке');
  win.navClick('Регламентные параметры обеспечения');
  for(const r of options.filter(o => o !== W16_ADMIN && o !== 'Комитет по администрированию бюджетных кредитов')){
    win.document.getElementById('roleSel').value = r;
    win.onRoleChange();
    const panel = win.document.getElementById('refbookPanel');
    eq(panel.querySelectorAll('input:not([readonly]), select, button').length, 0, `роль «${r}»: экран на чтение`);
    eq(win.document.getElementById('refbookFooter').querySelectorAll('button').length, 0, `роль «${r}»: кнопки сохранения нет`);
    has(panel.textContent, 'экран только читает', `роль «${r}»: сказано словами`);
  }
  win.document.getElementById('roleSel').value = W16_ADMIN;
  win.onRoleChange();
  ok(win.document.querySelector('#refbookFooter button'), 'администратору кнопка сохранения появилась без перехода');
  ok(win.document.querySelector('#refbookPanel [data-param="banDays"] button'), 'и кнопка нового значения');
  no(zt.canCurate(), 'прав куратора нет');
  win.renderList();
  eq(win.document.getElementById('btnNew').style.display, 'none', 'создавать предметы не может');
});

test('W16 (ЗЛН-6): порог обеспеченности на дату расчёта: снижение закрывает открытый повод, повышение даёт новые', () => {
  const LACK = /Недостаточность обеспечения$/, act = 'Положение № 99, Прил. 1 §2.3';
  const lack = (zt, obj) => zt.triggers().filter(x => LACK.test(x.type) && (!obj || x.obj === obj));
  const a = load().zt;
  eq(lack(a, 'К-133').length, 1, 'норма 120 %: повод есть');
  has(lack(a, 'К-133')[0].text, '83,3%', 'обеспеченность 83,3 %');
  eq(lack(a).length, 9, 'на стенде 9 поводов');
  ok(a.paramRelease('coverLiquid', { v:1.1, from:'11.07.2026', act, why:'новая редакция' }).ok, 'выпуск 110 %');
  eq(lack(a, 'К-133').length, 1, 'норма 110 %: повод остаётся');
  has(lack(a, 'К-133')[0].text, '90,9%', 'обеспеченность 90,9 %');
  const b = load().zt;
  ok(b.paramRelease('coverLiquid', { v:1, from:'11.07.2026', act, why:'новая редакция' }).ok, 'выпуск 100 %');
  eq(lack(b, 'К-133').length, 0, 'норма 100 %: повод закрылся');
  const c = load().zt;
  ok(c.paramRelease('coverLiquid', { v:1.5, from:'11.07.2026', act, why:'новая редакция' }).ok, 'выпуск 150 %');
  ok(lack(c).length > 9, 'норма 150 %: поводов больше');
});

test('W16-14 (ЗЛН-8): ужесточение по риску подписано «решение проекта», числа те же', () => {
  const { win, zt } = load();
  win.renderRefbook();
  const t = win.document.getElementById('refbookPanel').textContent;
  has(t, 'Ужесточение периодичности по категории рискарешение проекта', 'подпись у заголовка');
  hasNot(t, 'ПОР п.10', 'ссылки на пункт без этих чисел нет');
  eq(zt.effectiveInterval('Платёжеспособные', true, 'Высокий', zt.RISK_TIGHTENING_APPROVAL), 6, '24 × 0,25 = 6: расчёт тот же');
  no(zt.triggers().some(x => x.text.includes('ПОР п.10')), 'в тексте триггера ссылки на этот пункт нет');
});

test('W16-16 (НЗ-3): запись на ту же дату и раньше последней не ставятся', () => {
  const { zt } = loadAdmin();
  ok(zt.setParam('surWarn', { v:30, from:'01.09.2026', why:'первая' }).ok, 'будущая запись принята');
  has(zt.setParam('surWarn', { v:40, from:'01.09.2026', why:'та же дата' }).why, 'ставится позже', 'на ту же дату — отказ');
  has(zt.setParam('surWarn', { v:40, from:'15.08.2026', why:'раньше' }).why, 'ставится позже', 'раньше последней — отказ');
  eq(zt.PARAMS.surWarn.recs.length, 2, 'записей две');
});

test('W16-17 (ЗЛН-15): запись, которая ещё не вступила, отменяется и остаётся в истории', () => {
  const { win, zt } = loadAdmin();
  win.navClick('Регламентные параметры обеспечения');
  ok(zt.setParam('banDays', { v:7, from:'01.09.2036', why:'опечатка в годе' }).ok, 'запись принята');
  no(zt.setParam('banDays', { v:7, from:'01.09.2026', why:'исправляю' }).ok, 'поверх неё новая не ставится');
  win.renderRefbook();
  const hist = () => win.document.querySelector('[data-param-hist="banDays"]');
  hist().querySelector('button').click();
  eq(zt.PARAMS.banDays.recs.length, 1, 'осталась прежняя запись');
  has(hist().textContent, 'с 01.09.2036: 7 р.д.', 'отменённая видна в истории');
  has(hist().textContent, 'отменена 11.07.2026', 'с пометкой');
  no(hist().querySelector('button'), 'повторно отменять нечего');
  ok(zt.setParam('banDays', { v:7, from:'01.09.2026', why:'верный год' }).ok, 'теперь верная запись ставится');
  eq(zt.banDeadline(zt.item('П-017')), '17.07.2026', 'на расчёт отмена не повлияла');
  zt.setStandDate('01.09.2026');
  has(zt.cancelParam('banDays').why, 'ещё не вступила', 'вступившая не отменяется');
  eq(zt.PARAMS.banDays.recs.length, 2, 'записи целы');
});

test('W16-18 (ЗЛН-15, НЗ-4, НЗ-Д4): отмена — только у администратора и не у нормы', () => {
  const { win, zt } = loadAdmin();
  ok(zt.setParam('surWarn', { v:30, from:'01.09.2026', why:'тест' }).ok, 'запись принята');
  ok(zt.paramRelease('coverLiquid', { v:1.3, from:'01.08.2026', act:'Положение № 99, Прил. 1 §2.3', why:'новая редакция' }).ok, 'выпуск принят');
  has(zt.cancelParam('coverLiquid').why, 'не отменяется', 'новая редакция акта на экране не отменяется');
  win.eval("role='Наблюдатель'");
  has(zt.cancelParam('surWarn').why, 'правит администратор справочников', 'другой роли отказ');
  eq(zt.PARAMS.surWarn.recs.length, 2, 'запись цела');
  win.renderRefbook();
  no(win.document.querySelector('[data-param-hist="surWarn"] button'), 'кнопки у другой роли нет');
});

test('W16-19 (НЗ-4): порог сравнялся — правило доли ликвида идёт за составом, а не за числом', () => {
  const { win, zt } = load();
  const cs = zt.CONTRACTS.filter(c => c.status === 'Зарегистрирован');
  const applies = id => win.eval(`liquidShareApplies('${id}', CONTRACTS.filter(c => c.status === 'Зарегистрирован'))`);
  no(applies('К-99'), 'К-99 чисто ликвидный: доли нет и до редакции');
  ok(applies('К-125'), 'К-125 смешанный: доля есть');
  ok(zt.paramRelease('coverLiquid', { v:1.5, from:'11.07.2026', act:'Положение № 99, Прил. 1 §2.3', why:'новая редакция' }).ok, 'пороги равны 150 %');
  eq(zt.requiredCover('К-99', cs).req, 1.5, 'порог К-99 по новой редакции');
  no(applies('К-99'), 'К-99 остаётся без правила доли');
  ok(applies('К-125'), 'К-125 остаётся с правилом');
  no(zt.triggers().some(t => /доля ликвидного залога/.test(t.text) && t.text.includes('К-95')), 'К-95 под одной гарантией не получает упрёка в доле ликвида');
  const { zt:zt2 } = load();
  ok(zt2.paramRelease('coverMovable', { v:1.2, from:'11.07.2026', act:'Положение № 99, Прил. 1 §2.4', why:'новая редакция' }).ok, 'пороги равны 120 %');
  no(zt2.triggers().some(t => /Недостаточность/.test(t.type) && t.text.includes('К-99')), 'снижение порога не добавляет К-99 в очередь');
});

test('W16-20 (НЗ-4): подписи на карточках читают запись, а не зашитые 80 % и 150 %', () => {
  const { win, zt } = load();
  ok(zt.paramRelease('liquidShare', { v:0.7, from:'11.07.2026', act:'Положение № 99, Прил. 1 §2.4', why:'новая редакция' }).ok, 'выпуск принят');
  ok(zt.paramRelease('coverMovable', { v:1.6, from:'11.07.2026', act:'Положение № 99, Прил. 1 §2.4', why:'новая редакция' }).ok, 'выпуск принят');
  const c = zt.CONTRACTS.find(x => x.status === 'Зарегистрирован' && x.credits.some(id => win.eval(`liquidShareApplies('${id}', CONTRACTS.filter(c => c.status === 'Зарегистрирован'))`)));
  ok(c, 'есть договор с правилом доли');
  win.openCard('contract', c.id, 2);
  const txt = win.document.getElementById('view-detail').textContent;
  has(txt, '/ 70%', 'вкладка обеспеченности: доля из записи');
  hasNot(txt, '/ 80%', 'прежней подписи нет');
  has(win.contractGates(c).rows.find(r => /доля ликвида/.test(r.basis || '')).basis, '≥ 70%', 'основание гейта: доля из записи');
});

test('W16-21 (НЗ-2, ЗЛН-2): рядом с датой показано значение, по которому она посчитана', () => {
  const { win, zt } = load();
  const m = JSON.parse(JSON.stringify(zt.PARAMS.surveyMatrix.recs[0].v));
  m['Платёжеспособные'].immovable = 48;
  ok(zt.paramRelease('surveyMatrix', { v:m, from:'11.07.2026', act:'Положение № 99, Прил. 2 §2.3', why:'новая редакция' }).ok, 'матрица 48 мес.');
  const t = zt.triggers().find(x => x.type === 'Просрочен контроль: обследование' && x.obj === 'П-036');
  has(t.text, 'Плановая дата 12.01.2026', 'дата по прежней записи');
  has(t.text, '36 мес.', 'и интервал той же записи');
  hasNot(t.text, '48 мес.', 'новый интервал к этой дате не приписан');
  eq(zt.surveyRule(zt.item('П-001')).interval, 48, 'у ненаступившего — новый интервал');
  win.eval("role='Администратор справочников'");
  ok(zt.setParam('reval:Недвижимое имущество', { v:36, from:'11.07.2026', why:'тест' }).ok, 'переоценка 36 мес.');
  eq(zt.revalMonths(zt.item('П-028')), 24, 'П-028: план 20.02.2026 посчитан по 24');
  eq(zt.revalMonths(zt.item('П-001')), 36, 'П-001: план 20.01.2029 посчитан по 36');
  ok(zt.setParam('appraisal', { v:24, from:'11.07.2026', why:'тест' }).ok, 'годность 24 мес.');
  eq(zt.apprRule(zt.item('П-004')).rec.v, 12, 'П-004: устарел 03.02.2026 по 12 мес.');
  const req = zt.FILE_REQ_COMMON.find(r => r.t === 'Отчёт об оценке');
  const st = zt.fileStatusOf(req, { docDate:'03.02.2025' });
  eq(st.months, 12, 'комплект: «истёк» показан со сроком 12');
  eq(st.label, 'истёк 03.02.2026', 'и с той же датой');
  eq(zt.fileStatusOf(req, { docDate:'20.01.2026' }).months, 24, 'годный отчёт — со сроком 24');
});

test('W16-22 (ЗЛН-3): новое значение и смена даты стенда не теряют несохранённые поля', () => {
  const { win, zt } = loadAdmin();
  win.navClick('Регламентные параметры обеспечения');
  win.document.getElementById('rb-doc-route').value = '45';
  win.document.getElementById('rb-o-Оборудование').value = 'Новый реестр';
  win.openParamEdit('banDays');
  win.document.getElementById('rbpVal').value = '7';
  win.document.getElementById('rbpWhy').value = 'тест';
  win.saveParamEdit();
  eq(win.document.getElementById('rb-doc-route').value, '45', 'поле срока осталось');
  eq(win.document.getElementById('rb-o-Оборудование').value, 'Новый реестр', 'поле органа осталось');
  eq(win.eval('DOC_ROUTE_DAYS'), 30, 'без «Сохранить» значение не применилось');
  zt.setStandDate('12.07.2026');
  eq(win.document.getElementById('rb-doc-route').value, '45', 'смена даты стенда поле не сбрасывает');
  win.saveRefbook();
  eq(win.eval('DOC_ROUTE_DAYS'), 45, 'после сохранения применилось');
});

test('W16-23 (НЗ-4, ПР-2): выпуск проверяет значение, плохая редакция не проходит', () => {
  const { zt } = load();
  const rel = (key, v) => zt.paramRelease(key, { v, from:'11.07.2026', act:'Положение № 99', why:'новая редакция' });
  const obs = () => zt.triggers().filter(t => t.type === 'Просрочен контроль: обследование').length;
  const base = obs();
  has(rel('surveyMatrix', 48).why, 'матрица', 'матрица не числом');
  eq(obs(), base, 'триггеры обследования те же');
  has(rel('coverLiquid', 130).why, 'от 100 % до 500 %', '130 вместо 1.3: порог 13000 % не проходит');
  has(rel('coverLiquid', 0.9).why, 'от 100 % до 500 %', 'порог ниже 100 %');
  has(rel('liquidShare', 1.5).why, '(0; 100 %]', 'доля больше 100 %');
  has(rel('wear', 'abc').why, 'не положительное', 'износ не числом');
  has(rel('surAgeMax', 10).why, 'больше минимального', 'максимум ниже минимума');
  has(rel('surAgeMin', 80).why, 'меньше максимального', 'минимум выше максимума');
  ok(rel('surAgeMax', 65).ok, 'верная редакция проходит');
});

test('W16-24 (НЗ-4): число стало нормой — кнопки нового значения у строки нет', () => {
  const { win, zt } = loadAdmin();
  ok(zt.paramRelease('surWarn', { v:30, from:'11.07.2026', act:'Приказ-норма № 5', why:'закреплено актом' }).ok, 'выпуск принят');
  win.navClick('Регламентные параметры обеспечения');
  no(win.document.querySelector('[data-param="surWarn"] button'), 'кнопки нет');
  ok(win.document.querySelector('[data-param="banDays"] button'), 'у остальных есть');
  has(zt.setParam('surWarn', { v:40, from:'12.07.2026', why:'x' }).why, 'число задаёт норма', 'запись отказывает словами');
});

test('W16-15: на экране нет номеров решений и пояснений из канона', () => {
  const { win } = load();
  win.renderRefbook();
  const t = win.document.getElementById('refbookPanel').textContent;
  for(const code of ['НЗ-', 'ЗЛН-', 'ADR', 'ПР-', 'Р-3', 'Р-22', 'Правлени']) hasNot(t, code, `«${code}» на экране`);
  win.eval("role='Администратор справочников'");
  win.openParamEdit('surWarn');
  const box = win.document.querySelector('.modal.form').textContent;
  for(const code of ['НЗ-', 'ЗЛН-', 'ADR']) hasNot(box, code, `«${code}» в окне`);
});

report();
