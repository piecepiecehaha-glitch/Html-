/**
 * ระบบหลังบ้านของ "สมุดงานตัดเย็บ" บน Google Sheets
 *
 * วิธีใช้: Google Sheets → ส่วนขยาย → Apps Script → วางโค้ดนี้ทั้งหมด
 * แล้วเปลี่ยน PIN ด้านล่างเป็นรหัสร้านของคุณเอง (ตัวเลขหรือตัวอักษร 6 ตัวขึ้นไป)
 */
const PIN = 'เปลี่ยนเป็นรหัสร้าน';

const SHEET_NAME = 'งาน';
const COLS = ['id', 'name', 'phone', 'waist', 'hip', 'length', 'hem', 'note', 'price', 'date', 'time', 'status', 'created', 'updated'];
const HEADERS = ['รหัสงาน', 'ชื่อลูกค้า', 'เบอร์โทร', 'เอว', 'สะโพก', 'ยาว', 'ปลายขา', 'รายละเอียด', 'ราคา', 'วันนัดรับ', 'เวลานัดรับ', 'สถานะ', 'สร้างเมื่อ', 'แก้ไขล่าสุด'];
const STATUS_TH = { wait: 'รอตัด', sew: 'กำลังเย็บ', done: 'เสร็จแล้ว รอรับ', got: 'รับแล้ว' };
const STATUS_CODE = Object.keys(STATUS_TH).reduce(function (m, k) { m[STATUS_TH[k]] = k; return m; }, {});

/** เปิด URL ของเว็บแอปในเบราว์เซอร์เพื่อเช็กว่าระบบทำงาน */
function doGet() {
  return ContentService.createTextOutput('ระบบสมุดงานตัดเย็บทำงานแล้ว ✔');
}

/** แอปส่งงานที่เพิ่ม/แก้ (upserts) และงานที่ลบ (deletes) มา แล้วได้รายการงานทั้งหมดกลับไป */
function doPost(e) {
  var body;
  try {
    body = JSON.parse(e.postData.contents);
  } catch (err) {
    return out({ ok: false, error: 'bad_request' });
  }
  if (PIN === 'เปลี่ยนเป็นรหัสร้าน' || String(body.pin) !== PIN) {
    return out({ ok: false, error: 'pin' });
  }

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try {
    var sh = getSheet();
    var rows = readRows(sh);
    var byId = {};
    rows.forEach(function (r) { byId[r.order.id] = r; });

    var upserts = Array.isArray(body.upserts) ? body.upserts.slice(0, 2000) : [];
    var newRows = [];
    upserts.forEach(function (o) {
      if (!o || typeof o.id !== 'string' || !o.id) return;
      var existing = byId[o.id];
      if (existing) {
        // เก็บฉบับที่แก้ล่าสุด
        if (String(o.updated || '') >= String(existing.order.updated || '')) {
          sh.getRange(existing.row, 1, 1, COLS.length).setValues([toRow(o)]);
          existing.order = o;
        }
      } else {
        newRows.push(toRow(o));
        byId[o.id] = { row: -1, order: o };
      }
    });
    if (newRows.length) {
      sh.getRange(sh.getLastRow() + 1, 1, newRows.length, COLS.length).setValues(newRows);
    }

    var deletes = Array.isArray(body.deletes) ? body.deletes : [];
    if (deletes.length) {
      var rowsToDelete = readRows(sh)
        .filter(function (r) { return deletes.indexOf(r.order.id) >= 0; })
        .map(function (r) { return r.row; })
        .sort(function (a, b) { return b - a; });
      rowsToDelete.forEach(function (row) { sh.deleteRow(row); });
    }

    return out({ ok: true, orders: readRows(sh).map(function (r) { return r.order; }) });
  } finally {
    lock.releaseLock();
  }
}

function getSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET_NAME) || ss.insertSheet(SHEET_NAME);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS]).setFontWeight('bold').setBackground('#dcebff');
    sh.setFrozenRows(1);
    // เก็บทุกช่องเป็นข้อความ เบอร์โทรจะได้ไม่หาย 0 ข้างหน้า
    sh.getRange(1, 1, sh.getMaxRows(), COLS.length).setNumberFormat('@');
  }
  return sh;
}

function readRows(sh) {
  var last = sh.getLastRow();
  if (last < 2) return [];
  var values = sh.getRange(2, 1, last - 1, COLS.length).getDisplayValues();
  var list = [];
  values.forEach(function (v, i) {
    if (!v[0]) return;
    list.push({ row: i + 2, order: fromRow(v) });
  });
  return list;
}

function toRow(o) {
  return COLS.map(function (k) {
    var v = o[k] == null ? '' : String(o[k]).slice(0, 500);
    if (k === 'status') v = STATUS_TH[v] || v;
    // กันข้อความที่ขึ้นต้นเหมือนสูตร
    if (/^[=+@]/.test(v)) v = "'" + v;
    return v;
  });
}

function fromRow(v) {
  var o = {};
  COLS.forEach(function (k, i) { o[k] = v[i]; });
  o.status = STATUS_CODE[o.status] || o.status || 'wait';
  return o;
}

function out(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
