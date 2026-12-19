/**
 * Приём данных с сайта диагностики.
 * Лист «Результати»: каждый пройденный тест (анонимно, без контактов).
 * Лист «Заявки»: заявки на аудит + сообщение в Telegram.
 * Связь между ними — колонка result_id.
 * Как подключить — см. README.md, раздел «Заявки».
 * В «Свойствах скрипта» нужны BOT_TOKEN и CHAT_ID.
 */
const SHEET_NAME = 'Заявки', RESULTS_SHEET = 'Результати';
const RCOLS = ['ts','result_id','total','index','level','priority','z1','z2','z3','z4','z5','answers',
  'utm_source','utm_medium','utm_campaign','utm_content','utm_term','first_visit','page'];
const COLS = ['ts','result_id','name','instagram','contact','email','niche','clients','check','goal',
  'total','index','level','priority','z1','z2','z3','z4','z5','answers',
  'utm_source','utm_medium','utm_campaign','utm_content','utm_term','first_visit','page'];
const ZONES = ['Бізнес-модель','Стратегія та управління','Контент','Упаковка','Просування'];

function doPost(e) {
  const d = JSON.parse(e.postData.contents);
  const clean = v => { v = String(v == null ? '' : v).slice(0, 2000); return /^[=+\-@]/.test(v) ? "'" + v : v; };

  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const write = (name, cols) => {
    const sh = ss.getSheetByName(name) || ss.insertSheet(name);
    if (sh.getLastRow() === 0) { sh.appendRow(cols); sh.setFrozenRows(1); }
    sh.appendRow(cols.map(c => clean(d[c])));
  };
  if (d.type === 'result') {
    write(RESULTS_SHEET, RCOLS);
    return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
  }
  write(SHEET_NAME, COLS);

  const props = PropertiesService.getScriptProperties();
  const token = props.getProperty('BOT_TOKEN'), chat = props.getProperty('CHAT_ID');
  if (token && chat) {
    const text = [
      'Нова заявка на аудит',
      '',
      'Ім\'я: ' + d.name,
      'Instagram: ' + d.instagram,
      'Зв\'язок: ' + d.contact,
      d.email ? 'Email: ' + d.email : '',
      'Ніша: ' + d.niche,
      'Нових клієнтів на місяць: ' + d.clients,
      'Середній чек: ' + d.check,
      d.goal ? 'Запит: ' + d.goal : '',
      '',
      'Індекс: ' + d.index + ' (' + d.total + '/20) — ' + d.level,
      'Пріоритетна зона: ' + d.priority,
      ZONES.map((z, i) => z + ': ' + d['z' + (i + 1)]).join('\n'),
      d.utm_source ? 'Джерело: ' + [d.utm_source, d.utm_medium, d.utm_campaign].filter(String).join(' / ') : ''
    ].filter(x => x !== '').join('\n');
    UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
      method: 'post', contentType: 'application/json', muteHttpExceptions: true,
      payload: JSON.stringify({ chat_id: chat, text: text.slice(0, 4000) })
    });
  }
  return ContentService.createTextOutput(JSON.stringify({ ok: true })).setMimeType(ContentService.MimeType.JSON);
}
