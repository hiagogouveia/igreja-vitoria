/* Simulador mínimo do Google Sheets/Apps Script para testar ceus-abertos-inscricoes.gs
   sem tocar na planilha real. Uso: node scripts/testes/rema-night.test.js */
const fs = require('fs'), vm = require('vm'), path = require('path');
function mkSheet(nome) {
  const g = {}, fx = {}, chk = {}, fmt = {}; let maxR = 0; const key = (r, c) => r + ',' + c;
  return { nome, g, fx, chk, fmt, getLastRow: () => maxR, getLastColumn: () => 40, getMaxRows: () => 1000, getColumnWidth: () => 100,
    appendRow(row) { maxR++; row.forEach((v, i) => g[key(maxR, i + 1)] = v); }, setFrozenRows() {}, setFrozenColumns() {}, setColumnWidth() {},
    getRange(r, c, nr = 1, nc = 1) { return {
      getValues: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => g[key(r + i, c + j)] ?? '')),
      getValue: () => g[key(r, c)] ?? '',
      getDisplayValues() { return this.getValues().map(l => l.map(String)); },
      getFormulas: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => fx[key(r + i, c + j)] ?? '')),
      getDataValidations: () => Array.from({ length: nr }, (_, i) => Array.from({ length: nc }, (_, j) => chk[key(r + i, c + j)] ? {} : null)),
      setValues(m) { m.forEach((l, i) => l.forEach((v, j) => { g[key(r + i, c + j)] = v; maxR = Math.max(maxR, r + i); })); return this; },
      setValue(v) { g[key(r, c)] = v; maxR = Math.max(maxR, r); return this; }, setFormula(f) { fx[key(r, c)] = f; return this; },
      insertCheckboxes() { for (let i = 0; i < nr; i++) for (let j = 0; j < nc; j++) { chk[key(r + i, c + j)] = true; if (g[key(r + i, c + j)] === undefined || g[key(r + i, c + j)] === '') g[key(r + i, c + j)] = false; } return this; },
      getA1Notation() { return 'A' + r; }, setFontWeight() { return this; }, setHorizontalAlignment() { return this; }, setWrap() { return this; },
      setBackground() { return this; }, setNumberFormat(f) { fmt[key(r, c)] = f; return this; }, getDisplayValue: () => '1', sort() {} }; } };
}
function carregar(agoraISO) {
  const code = fs.readFileSync(path.join(__dirname, '..', 'ceus-abertos-inscricoes.gs'), 'utf8');
  const abas = {};
  const ss = { getSpreadsheetTimeZone: () => 'America/Campo_Grande', getSheetByName: n => abas[n] || null, insertSheet: n => abas[n] = mkSheet(n), getSheets: () => Object.values(abas) };
  const fixo = agoraISO ? new Date(agoraISO).getTime() : Date.now(); const R = Date;
  class FD extends R { constructor(...a) { a.length ? super(...a) : super(fixo); } static now() { return fixo; } }
  const ctx = { Date: FD, SpreadsheetApp: { openById: () => ss, flush() {} }, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    ContentService: { createTextOutput: t => ({ t, setMimeType() { return this; } }), MimeType: { JSON: 1 } }, Utilities: { parseDate: () => new R() }, Logger: { log() {} } };
  vm.createContext(ctx); vm.runInContext(code, ctx);
  return { ctx, abas, post: p => JSON.parse(ctx.doPost({ parameter: p }).t), get: p => JSON.parse(ctx.doGet({ parameter: p || {} }).t) };
}
module.exports = { carregar };
