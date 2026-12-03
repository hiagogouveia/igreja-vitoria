/**
 * Inscrições · Igreja Vitória
 * Recebe formulários do site e grava na planilha, uma aba por finalidade.
 * O site escolhe a aba pelo parâmetro "destino":
 *
 *   deep ............ aba "Deep" (inscrição do curso; hoje fechada, ver DEEP_FECHADO)
 *   deep-interesse .. aba "Deep · Interessados" (lista de espera da próxima turma)
 *   tlc ............. aba "TLC" (Treinamento de Líderes de CAV)
 *   testemunho ...... aba "Testemunhos"
 *   rema-night ..... aba "Rema Night" (noite de quem serve nos times)
 *
 * Destino ausente ou desconhecido é recusado (erro "destino-invalido"), para
 * nunca gravar na aba errada. As abas são criadas sozinhas no primeiro envio.
 *
 * TLC
 *   O formulário de /tlc grava na aba "TLC": nome, telefone, e-mail, endereço,
 *   data de nascimento, sexo e se a pessoa quer ser anfitriã (abrir uma CAV na
 *   casa dela). A coluna Idade (H) é uma fórmula sobre a data de nascimento (G).
 *   Inscrição repetida (mesmo telefone ou mesmo e-mail) não grava de novo.
 *   As inscrições fecham sozinhas em TLC_ENCERRA_EM (27/11/2026).
 *   CHAMADA: a aba "TLC · Presença" tem os inscritos em ordem alfabética, uma
 *   caixinha por aula (12), o total de presenças e a frequência de cada um.
 *   Cada nova inscrição entra nela sozinha. Para criar a aba ou puxar quem
 *   falta, rode criarPresencaTlc pelo editor.
 *
 * REMA NIGHT
 *   Inscrição com nome, telefone e time(s). Cada pessoa recebe um comprovante
 *   (RN-001...) para enviar no WhatsApp da igreja; a coluna "Confirmou no
 *   WhatsApp" é marcada pela equipe. Repetida = mesmo telefone E mesmo nome
 *   (casal com um celular só consegue se inscrever).
 *   PAGAMENTO: ingresso de R$ 35 por Pix; colunas Valor (J), Pago (K, caixinha)
 *   e Obs. (L) no fim da aba. A presença mostra o "Pago" e o total de pagos.
 *   Fecha sozinha em REMA_NIGHT_ENCERRA_EM (04/12/2026, 22h). PRESENÇA: a aba
 *   "Rema Night · Presença" recebe cada inscrito na hora; para criar ou puxar
 *   quem falta, rode criarPresencaRemaNight pelo editor.
 *
 * INTERESSADOS NO DEEP
 *   Com as inscrições encerradas, o site do Deep recolhe quem quer ser
 *   avisado da próxima turma. Sem valor e sem pagamento: é só uma lista de espera.
 *
 * TESTEMUNHOS
 *   O formulário de testemunho do site da conferência. Não tem trava de
 *   repetição: a mesma pessoa pode mandar mais de um.
 *
 * PRESENÇA DO DEEP
 *   A aba "Deep · Presença" tem os inscritos do Deep em ordem alfabética e uma
 *   caixinha por aula (6 segundas a partir de 21/09). Cada nova inscrição no
 *   Deep entra nela sozinha. Para criar a aba ou puxar nomes que faltam, rode
 *   criarPresencaDeep pelo editor.
 *
 * COMO ATUALIZAR (precisa ser feito a cada mudança neste arquivo)
 *   1. Cole este conteúdo no Código.gs e salve
 *   2. Implantar → Gerenciar implantações → editar (lápis)
 *      → Versão: "Nova versão" → Implantar
 *   Só salvar NÃO atualiza a URL pública.
 */

var PLANILHA_ID = '1as5jde5YMTVBaKYD2SRrIEpQQwGSa0F3azPXC5K7KuA';

/** Fuso de Campo Grande/MS (UTC-4 o ano todo — o Brasil não tem mais horário
 *  de verão). Sem isso o Google grava no fuso padrão do projeto (UTC-7) e o
 *  horário da inscrição sai 3h atrasado. */
var FUSO = 'America/Campo_Grande';

var COLUNAS_DEEP = [
  'Data/Hora', 'Nome', 'Telefone', 'Telefone (só dígitos)', 'E-mail',
  'Endereço', 'Data de nascimento', 'Origem'
];

var COL_TELEFONE_DIGITOS = 4; // 1-indexado, igual em todas as abas

/* Inscrições do Deep encerradas. Para reabrir, volte para false (e troque
   DEEP_ABERTO no /deep/script.js do site). */
var DEEP_FECHADO = true;

var ABA_INTERESSE_DEEP = 'Deep · Interessados';
var COLUNAS_INTERESSE_DEEP = [
  'Data/Hora', 'Nome', 'Telefone', 'Telefone (só dígitos)', 'E-mail',
  'Endereço', 'Data de nascimento', 'Origem'
];

/* Inscrições do TLC (Treinamento de Líderes de CAV), destino=tlc.
   Telefone (só dígitos) fica na coluna 4, como nas outras abas: é por ela que
   jaInscrito() barra a mesma pessoa duas vezes. */
var ABA_TLC = 'TLC';
var COLUNAS_TLC = [
  'Data/Hora', 'Nome', 'Telefone', 'Telefone (só dígitos)', 'E-mail',
  'Endereço', 'Data de nascimento', 'Idade', 'Sexo', 'Quer ser anfitrião?', 'Origem'
];
var COL_NASC_TLC = 7;  // G: data de nascimento (data de verdade)
var COL_IDADE_TLC = 8; // H: idade, calculada pela planilha a partir da coluna G

/* Fim das inscrições do TLC: a partir deste instante o servidor recusa novas
   inscrições (erro "tlc-encerrado"), sem precisar publicar nada no dia.
   27/11/2026 às 00h, horário de Campo Grande (UTC-4). Para mudar o prazo,
   troque a data aqui e em TLC.encerraEm (public/tlc/script.js) e
   tlcEncerraEm (src/lib/site-data.ts). */
var TLC_ENCERRA_EM = '2026-11-27T00:00:00-04:00';
function tlcAberto() { return new Date().getTime() < new Date(TLC_ENCERRA_EM).getTime(); }

/* Chamada do TLC: 12 aulas, começando em 19/11/2026. Só a primeira data é
   conhecida; as demais ficam como "Aula N" e podem ser escritas à mão no
   cabeçalho da aba "TLC · Presença" (o código nunca reescreve o cabeçalho). */
var ABA_PRESENCA_TLC = 'TLC · Presença';
var AULAS_TLC = ['19/11', '', '', '', '', '', '', '', '', '', '', ''];

/* Rema Night: noite para quem serve nos times da igreja (destino=rema-night).
   A pessoa recebe um número de comprovante (RN-001, RN-002...) e precisa enviar
   esse comprovante pelo WhatsApp da igreja; a coluna "Confirmou no WhatsApp"
   é uma caixinha para a equipe marcar quem já mandou. Mesmo telefone não entra
   duas vezes. As inscrições fecham sozinhas em REMA_NIGHT_ENCERRA_EM
   (04/12/2026 às 22h, UTC-4). Manter igual a RN.encerraEm em
   public/rema-night/script.js. */
var ABA_REMA_NIGHT = 'Rema Night';
var ABA_PRESENCA_RN = 'Rema Night · Presença';
var REMA_NIGHT_ENCERRA_EM = '2026-12-04T22:00:00-04:00';
function remaNightAberto() { return new Date().getTime() < new Date(REMA_NIGHT_ENCERRA_EM).getTime(); }
var COLUNAS_REMA_NIGHT = [
  'Data/Hora', 'Nome', 'Telefone', 'Telefone (só dígitos)', 'Time(s)', 'Comprovante',
  'Consentimento LGPD', 'Confirmou no WhatsApp', 'Origem',
  // colunas novas entram no FIM: as linhas já gravadas continuam alinhadas
  'Valor (R$)', 'Pago', 'Obs.'
];
var COL_CODIGO_RN = 6;
var COL_CONFIRMOU_RN = 8;
var COL_VALOR_RN = 10;   // J
var COL_PAGO_RN = 11;    // K: caixinha que a equipe marca quando o Pix cai
var COL_OBS_RN = 12;     // L: texto livre da equipe
var VALOR_REMA_NIGHT = 35;

var ABA_TESTEMUNHOS = 'Testemunhos';
var COLUNAS_TESTEMUNHO = [
  // coluna nova entra no FIM: as linhas já gravadas continuam alinhadas
  'Data/Hora', 'Nome', 'Telefone', 'Testemunho', 'Pode compartilhar', 'Origem',
  'Elogio ou sugestão'
];

var ABA_PRESENCA_DEEP = 'Deep · Presença';
var AULAS_DEEP = ['21/09', '28/09', '05/10', '12/10', '19/10', '26/10'];
// Na aba Deep, a coluna I é onde a igreja anota o pagamento ("pg pix", "pg dinheiro"...)
var COL_PAGAMENTO_DEEP = 9;

function abrirPlanilha() {
  var ss = SpreadsheetApp.openById(PLANILHA_ID);
  // Garante o fuso na própria planilha: a data fica correta na exibição,
  // continua sendo data de verdade (ordena e filtra) e não depende de ajuste manual.
  if (ss.getSpreadsheetTimeZone() !== FUSO) ss.setSpreadsheetTimeZone(FUSO);
  return ss;
}

/**
 * Escreve uma fórmula na célula. O separador de argumentos depende do
 * idioma da planilha (vírgula em inglês, ponto e vírgula em português), então
 * testa os dois e fica com o que a planilha aceitar.
 */
function escreverFormulaLocal(celula, montar) {
  var separadores = [';', ','];
  for (var i = 0; i < separadores.length; i++) {
    celula.setFormula(montar(separadores[i]));
    SpreadsheetApp.flush();
    if (String(celula.getDisplayValue()).charAt(0) !== '#') return separadores[i];
  }
  return null;
}

/** Aba do Deep: cria na primeira inscrição, com o cabeçalho próprio. */
function abaDeep(ss) {
  var sheet = ss.getSheetByName('Deep') || ss.insertSheet('Deep', ss.getSheets().length);
  garantirCabecalho(sheet, COLUNAS_DEEP);
  return sheet;
}

/**
 * Aba de chamada do Deep. Colunas: Nome, Telefone, uma caixinha por aula e o
 * total de presenças da pessoa. A linha 2 soma os presentes de cada aula.
 * As fórmulas não usam separador de argumentos, então funcionam em planilha
 * de qualquer idioma, e usam ROW() para continuar certas quando a aba é
 * reordenada.
 */
function abaPresencaDeep(ss) {
  var sheet = ss.getSheetByName(ABA_PRESENCA_DEEP);
  if (sheet) return sheet;

  sheet = ss.insertSheet(ABA_PRESENCA_DEEP, ss.getSheets().length);
  var cab = ['Nome', 'Telefone'];
  AULAS_DEEP.forEach(function (data, i) { cab.push('Aula ' + (i + 1) + '\n' + data); });
  cab.push('Presenças');
  sheet.getRange(1, 1, 1, cab.length).setValues([cab])
    .setFontWeight('bold').setHorizontalAlignment('center').setWrap(true);

  sheet.getRange(2, 1).setValue('Presentes na aula');
  for (var c = 3; c < 3 + AULAS_DEEP.length; c++) {
    var letra = sheet.getRange(1, c).getA1Notation().replace(/\d+/g, '');
    sheet.getRange(2, c).setFormula('=SUMPRODUCT(' + letra + '3:' + letra + '*1)');
  }
  sheet.getRange(2, 1, 1, cab.length).setFontWeight('bold').setBackground('#EEF3F8');
  sheet.getRange(2, 3, 1, AULAS_DEEP.length + 1).setHorizontalAlignment('center');

  sheet.setFrozenRows(2);
  sheet.setFrozenColumns(1);
  sheet.setColumnWidth(1, 260);
  sheet.setColumnWidth(2, 130);
  for (var k = 3; k <= cab.length; k++) sheet.setColumnWidth(k, 85);
  return sheet;
}

/** Coluna "Pagamento" da chamada: logo depois de "Presenças". */
function colPagamentoPresenca() { return 3 + AULAS_DEEP.length + 1; }

/**
 * Pagamento de cada pessoa, puxado ao vivo da coluna I da aba Deep pelo
 * telefone. Em branco lá = "Não pago" aqui. É fórmula, então quando alguém
 * anota o pagamento na aba Deep a chamada já mostra, sem rodar nada.
 */
function formulaPagamento(sep) {
  var letra = String.fromCharCode(64 + COL_PAGAMENTO_DEEP);
  var achar = "INDEX('Deep'!" + letra + ':' + letra + sep +
    'MATCH(INDIRECT("B"&ROW())' + sep + "'Deep'!C:C" + sep + '0))';
  return '=IFERROR(IF(TRIM(' + achar + ')=""' + sep + '"Não pago"' + sep + 'TRIM(' + achar + '))' + sep + '"")';
}

/** Cria a coluna "Pagamento" (se faltar) e põe a fórmula nas linhas sem ela. */
function garantirColunaPagamento(pres) {
  var col = colPagamentoPresenca();
  var cab = pres.getRange(1, col);
  if (String(cab.getValue()).trim() === '') {
    cab.setValue('Pagamento').setFontWeight('bold').setHorizontalAlignment('center').setWrap(true);
    pres.setColumnWidth(col, 140);
    var regra = SpreadsheetApp.newConditionalFormatRule()
      .whenTextEqualTo('Não pago').setFontColor('#B3261E').setBackground('#FDECEA')
      .setRanges([pres.getRange(3, col, Math.max(pres.getMaxRows() - 2, 1), 1)]).build();
    var regras = pres.getConditionalFormatRules();
    regras.push(regra);
    pres.setConditionalFormatRules(regras);
  }
  var ultima = pres.getLastRow();
  if (ultima < 3) return;
  var formulas = pres.getRange(3, col, ultima - 2, 1).getFormulas();
  var valores = pres.getRange(3, col, ultima - 2, 1).getDisplayValues();

  /* Só preenche onde está realmente vazio. Quem foi anotado à mão (por
     exemplo alguém da turma anterior, repondo aula, que não está na aba Deep)
     mantém o que foi escrito: a fórmula não passa por cima. */
  function faltaFormula(i) {
    return !formulas[i][0] && String(valores[i][0]).trim() === '';
  }
  var primeira = -1;
  for (var i = 0; i < formulas.length; i++) { if (faltaFormula(i)) { primeira = i; break; } }
  if (primeira === -1) return;
  // descobre o separador na primeira célula vazia e usa o mesmo no resto
  var sep = escreverFormulaLocal(pres.getRange(3 + primeira, col), formulaPagamento);
  if (!sep) return;
  for (var j = 0; j < formulas.length; j++) {
    if (j !== primeira && faltaFormula(j)) {
      pres.getRange(3 + j, col, 1, 1).setFormula(formulaPagamento(sep)).setHorizontalAlignment('center');
    }
  }
  pres.getRange(3, col, formulas.length, 1).setHorizontalAlignment('center');
}

/**
 * Garante a fórmula de "Presenças" em todas as linhas. Linhas digitadas à mão
 * entram sem ela, e o total da pessoa fica em branco.
 */
function garantirTotalPresencas(pres) {
  var colTotal = 3 + AULAS_DEEP.length;
  var ultima = pres.getLastRow();
  if (ultima < 3) return;
  var letraFim = pres.getRange(1, colTotal - 1).getA1Notation().replace(/\d+/g, '');
  var formula = '=SUMPRODUCT(INDIRECT("C"&ROW()&":' + letraFim + '"&ROW())*1)';
  var atuais = pres.getRange(3, colTotal, ultima - 2, 1).getFormulas();
  for (var i = 0; i < atuais.length; i++) {
    if (!atuais[i][0]) {
      pres.getRange(3 + i, colTotal, 1, 1).setFormula(formula).setHorizontalAlignment('center');
    }
  }
}

/** Nome comparável: sem acento, sem espaço sobrando, tudo minúsculo. */
function chaveNome(nome) {
  return String(nome).normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ').trim().toLowerCase();
}

/** "KAROLINA KURTZ FERNANDES" → "Karolina Kurtz Fernandes" (só na chamada). */
function nomeBonito(nome) {
  var minusculas = ['de', 'da', 'do', 'das', 'dos', 'e'];
  return String(nome).trim().toLowerCase().split(/\s+/).map(function (p, i) {
    if (i > 0 && minusculas.indexOf(p) !== -1) return p;
    return p.charAt(0).toUpperCase() + p.slice(1);
  }).join(' ');
}

/**
 * Acrescenta no fim da chamada quem está inscrito no Deep e ainda não está
 * nela, sem mexer nas caixinhas já marcadas. Compara pelo telefone, a mesma
 * chave que impede inscrição repetida no Deep. Com `ordenar`, reordena por
 * nome; a inscrição automática não ordena, para as linhas não mudarem de
 * lugar enquanto alguém marca a presença. Devolve quantas pessoas entraram.
 */
function sincronizarPresencaDeep(ss, ordenar) {
  var deep = abaDeep(ss);
  var pres = abaPresencaDeep(ss);
  var ultimaDeep = deep.getLastRow();
  if (ultimaDeep < 2) return 0;

  var inscritos = deep.getRange(2, 2, ultimaDeep - 1, 3).getValues();
  var nomePorTelefone = {};
  inscritos.forEach(function (r) {
    var digitos = String(r[2]).replace(/\D/g, '');
    if (digitos && String(r[0]).trim()) nomePorTelefone[digitos] = nomeBonito(r[0]);
  });

  // A aba Deep é a fonte: nome corrigido lá é corrigido aqui também.
  var jaNaChamada = {};
  var ultimaPres = pres.getLastRow();
  if (ultimaPres >= 3) {
    var linhas = pres.getRange(3, 1, ultimaPres - 2, 2).getDisplayValues();
    var nomes = linhas.map(function (r) { return [r[0]]; });
    var mudou = false;
    linhas.forEach(function (r, i) {
      var digitos = String(r[1]).replace(/\D/g, '');
      jaNaChamada[digitos] = true;
      var certo = nomePorTelefone[digitos];
      if (certo && certo !== r[0]) { nomes[i][0] = certo; mudou = true; }
    });
    if (mudou) pres.getRange(3, 1, nomes.length, 1).setValues(nomes);
  }

  var novos = [];
  inscritos.forEach(function (r) {
    var nome = String(r[0]).trim();
    var digitos = String(r[2]).replace(/\D/g, '');
    if (!nome || !digitos || jaNaChamada[digitos]) return;
    if (nome.toUpperCase().indexOf('TESTE') === 0) return;
    jaNaChamada[digitos] = true;
    novos.push([nomeBonito(nome), String(r[1]).trim()]);
  });
  if (!novos.length) {
    garantirTotalPresencas(pres);
    garantirColunaPagamento(pres);
    if (ordenar) ordenarPresencaDeep(pres);
    return 0;
  }

  var inicio = Math.max(ultimaPres, 2) + 1;
  var n = novos.length;
  var colTotal = 3 + AULAS_DEEP.length;
  var letraFim = pres.getRange(1, colTotal - 1).getA1Notation().replace(/\d+/g, '');
  pres.getRange(inicio, 1, n, 2).setValues(novos);
  pres.getRange(inicio, 3, n, AULAS_DEEP.length).insertCheckboxes().setHorizontalAlignment('center');
  var formulas = [];
  for (var i = 0; i < n; i++) {
    formulas.push(['=SUMPRODUCT(INDIRECT("C"&ROW()&":' + letraFim + '"&ROW())*1)']);
  }
  pres.getRange(inicio, colTotal, n, 1).setFormulas(formulas).setHorizontalAlignment('center');
  garantirTotalPresencas(pres);
  garantirColunaPagamento(pres);

  if (ordenar) ordenarPresencaDeep(pres);
  return n;
}

/** Ordena por nome levando a linha inteira, inclusive colunas acrescentadas à mão. */
function ordenarPresencaDeep(pres) {
  var total = pres.getLastRow() - 2;
  if (total < 2) return;
  var largura = Math.max(pres.getLastColumn(), 3 + AULAS_DEEP.length);
  pres.getRange(3, 1, total, largura).sort({ column: 1, ascending: true });
}

/**
 * Uso manual, pelo editor (Executar): cria a chamada ou puxa quem falta, e
 * deixa tudo em ordem alfabética. Pode rodar quantas vezes quiser.
 */
function criarPresencaDeep() {
  var ss = abrirPlanilha();
  var entraram = sincronizarPresencaDeep(ss, true);
  Logger.log('Deep · Presença → ' + entraram + ' pessoa(s) acrescentada(s). Total na chamada: ' +
    (abaPresencaDeep(ss).getLastRow() - 2));
}

/** Aba da lista de espera do Deep, criada no primeiro envio. */
function abaInteresseDeep(ss) {
  var sheet = ss.getSheetByName(ABA_INTERESSE_DEEP);
  if (!sheet) {
    sheet = ss.insertSheet(ABA_INTERESSE_DEEP, ss.getSheets().length);
    sheet.setColumnWidth(2, 260);
    sheet.setColumnWidth(6, 320);
  }
  garantirCabecalho(sheet, COLUNAS_INTERESSE_DEEP);
  return sheet;
}

/** Escreve a fórmula da idade (em anos completos) numa linha da aba TLC. */
function escreverIdadeTlc(sheet, linha) {
  var nasc = 'G' + linha;
  return escreverFormulaLocal(sheet.getRange(linha, COL_IDADE_TLC), function (sep) {
    return '=IFERROR(IF(ISNUMBER(' + nasc + ')' + sep + 'DATEDIF(' + nasc + sep + 'TODAY()' + sep + '"Y")' + sep + '"")' + sep + '"")';
  });
}

/**
 * Uso manual, pelo editor (Executar): recoloca a fórmula da idade em todas as
 * linhas da aba TLC (útil se alguém apagou ou colou por cima).
 */
function refazerIdadesTlc() {
  var sheet = abaTlc(abrirPlanilha());
  var ultima = sheet.getLastRow();
  for (var r = 2; r <= ultima; r++) escreverIdadeTlc(sheet, r);
  Logger.log('Idades refeitas em ' + Math.max(ultima - 1, 0) + ' linha(s).');
}

/** Aba das inscrições do TLC, criada no primeiro envio. */
function abaTlc(ss) {
  var sheet = ss.getSheetByName(ABA_TLC);
  if (!sheet) {
    sheet = ss.insertSheet(ABA_TLC, ss.getSheets().length);
    sheet.setColumnWidth(2, 260);
    sheet.setColumnWidth(5, 220);
    sheet.setColumnWidth(6, 320);
    sheet.setColumnWidth(COL_IDADE_TLC, 70);
  }
  garantirCabecalho(sheet, COLUNAS_TLC);
  return sheet;
}

/**
 * Chamada do TLC. Colunas: Nome, Telefone, uma caixinha por aula, total de
 * presenças da pessoa e frequência (presenças ÷ aulas). A linha 2 soma os
 * presentes de cada aula. As fórmulas usam ROW(), então continuam certas se a
 * aba for ordenada, e não dependem do idioma da planilha.
 */
function abaPresencaTlc(ss) {
  var sheet = ss.getSheetByName(ABA_PRESENCA_TLC);
  if (sheet) return sheet;

  sheet = ss.insertSheet(ABA_PRESENCA_TLC, ss.getSheets().length);
  var cab = ['Nome', 'Telefone'];
  AULAS_TLC.forEach(function (data, i) { cab.push('Aula ' + (i + 1) + (data ? '\n' + data : '')); });
  cab.push('Presenças', 'Frequência');
  sheet.getRange(1, 1, 1, cab.length).setValues([cab])
    .setFontWeight('bold').setHorizontalAlignment('center').setWrap(true);

  sheet.getRange(2, 1).setValue('Presentes na aula');
  for (var c = 3; c < 3 + AULAS_TLC.length; c++) {
    var letra = sheet.getRange(1, c).getA1Notation().replace(/\d+/g, '');
    sheet.getRange(2, c).setFormula('=SUMPRODUCT(' + letra + '3:' + letra + '*1)');
  }
  sheet.getRange(2, 1, 1, cab.length).setFontWeight('bold').setBackground('#E7EEF9');
  sheet.getRange(2, 3, 1, AULAS_TLC.length + 2).setHorizontalAlignment('center');

  sheet.setFrozenRows(2);
  sheet.setFrozenColumns(1);
  sheet.setColumnWidth(1, 260);
  sheet.setColumnWidth(2, 130);
  for (var k = 3; k <= cab.length; k++) sheet.setColumnWidth(k, 85);
  return sheet;
}

/** Letra da coluna do número `col` (1 = A). */
function letraColuna(col) {
  var s = '';
  while (col > 0) { var m = (col - 1) % 26; s = String.fromCharCode(65 + m) + s; col = Math.floor((col - 1) / 26); }
  return s;
}

/** Põe as fórmulas de "Presenças" e "Frequência" nas linhas que estiverem sem elas. */
function garantirTotaisPresencaTlc(pres) {
  var colTotal = 3 + AULAS_TLC.length;
  var colFreq = colTotal + 1;
  var ultima = pres.getLastRow();
  if (ultima < 3) return;
  var letraFim = letraColuna(colTotal - 1);
  var letraTotal = letraColuna(colTotal);
  var fTotal = '=SUMPRODUCT(INDIRECT("C"&ROW()&":' + letraFim + '"&ROW())*1)';
  var fFreq = '=INDIRECT("' + letraTotal + '"&ROW())/' + AULAS_TLC.length;
  var totais = pres.getRange(3, colTotal, ultima - 2, 1).getFormulas();
  var freqs = pres.getRange(3, colFreq, ultima - 2, 1).getFormulas();
  for (var i = 0; i < totais.length; i++) {
    if (!totais[i][0]) pres.getRange(3 + i, colTotal).setFormula(fTotal).setHorizontalAlignment('center');
    if (!freqs[i][0]) pres.getRange(3 + i, colFreq).setFormula(fFreq).setNumberFormat('0%').setHorizontalAlignment('center');
  }
}

/**
 * Acrescenta no fim da chamada quem está inscrito no TLC e ainda não está
 * nela, sem mexer nas caixinhas já marcadas. Compara pelo telefone (a mesma
 * chave que barra inscrição repetida). Com `ordenar`, reordena por nome; a
 * inscrição automática não ordena, para as linhas não mudarem de lugar
 * enquanto alguém marca a presença. Devolve quantas pessoas entraram.
 */
function sincronizarPresencaTlc(ss, ordenar) {
  var tlc = abaTlc(ss);
  var pres = abaPresencaTlc(ss);
  var ultimaTlc = tlc.getLastRow();
  if (ultimaTlc < 2) return 0;

  var inscritos = tlc.getRange(2, 2, ultimaTlc - 1, 3).getValues(); // Nome, Telefone, Telefone (só dígitos)
  var nomePorTelefone = {};
  inscritos.forEach(function (r) {
    var digitos = String(r[2]).replace(/\D/g, '');
    if (digitos && String(r[0]).trim()) nomePorTelefone[digitos] = nomeBonito(r[0]);
  });

  // A aba TLC é a fonte: nome corrigido lá é corrigido aqui também.
  var jaNaChamada = {};
  var ultimaPres = pres.getLastRow();
  if (ultimaPres >= 3) {
    var linhas = pres.getRange(3, 1, ultimaPres - 2, 2).getDisplayValues();
    var nomes = linhas.map(function (r) { return [r[0]]; });
    var mudou = false;
    linhas.forEach(function (r, i) {
      var digitos = String(r[1]).replace(/\D/g, '');
      jaNaChamada[digitos] = true;
      var certo = nomePorTelefone[digitos];
      if (certo && certo !== r[0]) { nomes[i][0] = certo; mudou = true; }
    });
    if (mudou) pres.getRange(3, 1, nomes.length, 1).setValues(nomes);
  }

  var novos = [];
  inscritos.forEach(function (r) {
    var nome = String(r[0]).trim();
    var digitos = String(r[2]).replace(/\D/g, '');
    if (!nome || !digitos || jaNaChamada[digitos]) return;
    if (nome.toUpperCase().indexOf('TESTE') === 0) return;
    jaNaChamada[digitos] = true;
    novos.push([nomeBonito(nome), String(r[1]).trim()]);
  });

  if (novos.length) {
    var inicio = Math.max(ultimaPres, 2) + 1;
    pres.getRange(inicio, 1, novos.length, 2).setValues(novos);
    pres.getRange(inicio, 3, novos.length, AULAS_TLC.length).insertCheckboxes().setHorizontalAlignment('center');
  }
  garantirTotaisPresencaTlc(pres);
  if (ordenar) ordenarPresencaTlc(pres);
  return novos.length;
}

/** Ordena por nome levando a linha inteira, inclusive colunas acrescentadas à mão. */
function ordenarPresencaTlc(pres) {
  var total = pres.getLastRow() - 2;
  if (total < 2) return;
  var largura = Math.max(pres.getLastColumn(), 3 + AULAS_TLC.length + 1);
  pres.getRange(3, 1, total, largura).sort({ column: 1, ascending: true });
}

/**
 * Uso manual, pelo editor (Executar): cria a chamada do TLC ou puxa quem
 * falta, e deixa tudo em ordem alfabética. Pode rodar quantas vezes quiser.
 */
function criarPresencaTlc() {
  var ss = abrirPlanilha();
  var entraram = sincronizarPresencaTlc(ss, true);
  Logger.log('TLC · Presença → ' + entraram + ' pessoa(s) acrescentada(s). Total na chamada: ' +
    (abaPresencaTlc(ss).getLastRow() - 2));
}

/** Aba das inscrições da Rema Night, criada no primeiro envio. */
function abaRemaNight(ss) {
  var sheet = ss.getSheetByName(ABA_REMA_NIGHT);
  if (!sheet) {
    sheet = ss.insertSheet(ABA_REMA_NIGHT, ss.getSheets().length);
    sheet.setColumnWidth(2, 260);
    sheet.setColumnWidth(5, 280);
    sheet.setColumnWidth(COL_CONFIRMOU_RN, 150);
  }
  garantirCabecalho(sheet, COLUNAS_REMA_NIGHT);
  garantirPagamentoRn(sheet);
  return sheet;
}

/**
 * Colunas de pagamento: valor (R$ 35), caixinha "Pago" e "Obs.". Completa as
 * linhas que ainda não têm (inclusive as gravadas antes destas colunas
 * existirem), sem mexer no que a equipe já marcou ou escreveu.
 */
function garantirPagamentoRn(sheet) {
  var ultima = sheet.getLastRow();
  if (sheet.getColumnWidth(COL_OBS_RN) < 200) {
    sheet.setColumnWidth(COL_VALOR_RN, 90);
    sheet.setColumnWidth(COL_PAGO_RN, 70);
    sheet.setColumnWidth(COL_OBS_RN, 320);
  }
  if (ultima < 2) return;
  var n = ultima - 1;
  var valores = sheet.getRange(2, COL_VALOR_RN, n, 1).getValues();
  var faltaValor = false;
  for (var i = 0; i < n; i++) {
    if (valores[i][0] === '' || valores[i][0] === null) { valores[i][0] = VALOR_REMA_NIGHT; faltaValor = true; }
  }
  if (faltaValor) sheet.getRange(2, COL_VALOR_RN, n, 1).setValues(valores);
  sheet.getRange(2, COL_VALOR_RN, n, 1).setNumberFormat('"R$" #,##0.00').setHorizontalAlignment('center');
  // caixinha só onde ainda não há: não desmarca quem já foi marcado como pago
  var regras = sheet.getRange(2, COL_PAGO_RN, n, 1).getDataValidations();
  for (var j = 0; j < n; j++) {
    if (!regras[j][0]) sheet.getRange(2 + j, COL_PAGO_RN).insertCheckboxes().setHorizontalAlignment('center');
  }
}

/**
 * Uso manual, pelo editor (Executar): acrescenta as colunas de pagamento nas
 * inscrições que já existem e atualiza a lista de presença. Pode rodar de novo.
 */
function atualizarPagamentoRemaNight() {
  var ss = abrirPlanilha();
  abaRemaNight(ss);
  var entraram = sincronizarPresencaRemaNight(ss, false);
  Logger.log('Rema Night → colunas de pagamento conferidas; ' + entraram + ' pessoa(s) nova(s) na presença.');
}

/**
 * Lista de presença da noite. Colunas: Presente (caixinha), Nome, Telefone,
 * Time(s), Comprovante e "Confirmou no WhatsApp" (puxado ao vivo da aba de
 * inscrições pela fórmula, então quando a equipe marca lá, aparece aqui).
 * A linha 2 conta os presentes.
 */
function abaPresencaRemaNight(ss) {
  var sheet = ss.getSheetByName(ABA_PRESENCA_RN);
  if (sheet) { garantirColunaPagoPresencaRn(sheet); return sheet; }
  sheet = ss.insertSheet(ABA_PRESENCA_RN, ss.getSheets().length);
  var cab = ['Presente', 'Nome', 'Telefone', 'Time(s)', 'Comprovante', 'Confirmou no WhatsApp'];
  sheet.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold').setHorizontalAlignment('center');
  // separador de argumentos conforme o idioma da planilha (; em português)
  escreverFormulaLocal(sheet.getRange(2, 1), function (sep) { return '=COUNTIF(A3:A' + sep + 'TRUE)'; });
  sheet.getRange(2, 2).setValue('presentes');
  sheet.getRange(2, 1, 1, cab.length).setFontWeight('bold').setBackground('#EDEDED');
  sheet.setFrozenRows(2);
  sheet.setColumnWidth(1, 80);
  sheet.setColumnWidth(2, 260);
  sheet.setColumnWidth(3, 140);
  sheet.setColumnWidth(4, 260);
  sheet.setColumnWidth(5, 110);
  sheet.setColumnWidth(6, 170);
  garantirColunaPagoPresencaRn(sheet);
  return sheet;
}

/** Fórmula que traz o "Pago" da aba de inscrições pelo comprovante. */
function formulaPagoRn(sep) {
  var aba = "'" + ABA_REMA_NIGHT + "'!";
  var achou = 'INDEX(' + aba + 'K:K' + sep + 'MATCH(INDIRECT("E"&ROW())' + sep + aba + 'F:F' + sep + '0))';
  return '=IFERROR(IF(' + achou + sep + '"Sim"' + sep + '"Não")' + sep + '"")';
}

/** Coluna G "Pago" na presença (criada se faltar) e o total de pagos em G2. */
function garantirColunaPagoPresencaRn(pres) {
  if (String(pres.getRange(1, 7).getValue()).trim() === '') {
    pres.getRange(1, 7).setValue('Pago').setFontWeight('bold').setHorizontalAlignment('center');
    pres.setColumnWidth(7, 90);
    escreverFormulaLocal(pres.getRange(2, 7), function (sep) { return '=COUNTIF(G3:G' + sep + '"Sim")&" pagos"'; });
    pres.getRange(2, 7).setFontWeight('bold').setBackground('#EDEDED').setHorizontalAlignment('center');
  }
  var ultima = pres.getLastRow();
  if (ultima < 3) return;
  var atuais = pres.getRange(3, 7, ultima - 2, 1).getFormulas();
  var sep = null;
  for (var i = 0; i < atuais.length; i++) {
    if (atuais[i][0]) continue;
    if (!sep) { sep = escreverFormulaLocal(pres.getRange(3 + i, 7), formulaPagoRn) || ','; }
    else pres.getRange(3 + i, 7).setFormula(formulaPagoRn(sep));
    pres.getRange(3 + i, 7).setHorizontalAlignment('center');
  }
}

/** Fórmula que traz o "Confirmou no WhatsApp" da aba de inscrições pelo comprovante. */
function formulaConfirmouRn(sep) {
  var aba = "'" + ABA_REMA_NIGHT + "'!";
  var achou = 'INDEX(' + aba + 'H:H' + sep + 'MATCH(INDIRECT("E"&ROW())' + sep + aba + 'F:F' + sep + '0))';
  return '=IFERROR(IF(' + achou + sep + '"Sim"' + sep + '"Não")' + sep + '"")';
}

/**
 * Acrescenta na lista quem se inscreveu e ainda não está nela, sem mexer nas
 * presenças já marcadas. Compara pelo comprovante. Com `ordenar`, reordena por
 * nome. Devolve quantas pessoas entraram.
 */
function sincronizarPresencaRemaNight(ss, ordenar) {
  var insc = abaRemaNight(ss);
  var pres = abaPresencaRemaNight(ss);
  var ultima = insc.getLastRow();
  if (ultima < 2) return 0;
  var linhas = insc.getRange(2, 2, ultima - 1, 5).getValues(); // Nome, Telefone, dígitos, Times, Comprovante
  var ja = {};
  var ultimaPres = pres.getLastRow();
  if (ultimaPres >= 3) {
    pres.getRange(3, 5, ultimaPres - 2, 1).getValues().forEach(function (r) { ja[String(r[0])] = true; });
  }
  var novos = [];
  linhas.forEach(function (r) {
    var nome = String(r[0]).trim(), codigo = String(r[4]).trim();
    if (!nome || !codigo || ja[codigo]) return;
    if (nome.toUpperCase().indexOf('TESTE') === 0) return;
    ja[codigo] = true;
    novos.push([false, nomeBonito(nome), String(r[1]).trim(), String(r[3]).trim(), codigo]);
  });
  if (novos.length) {
    var inicio = Math.max(ultimaPres, 2) + 1;
    pres.getRange(inicio, 1, novos.length, 5).setValues(novos);
    pres.getRange(inicio, 1, novos.length, 1).insertCheckboxes().setHorizontalAlignment('center');
    pres.getRange(inicio, 5, novos.length, 1).setHorizontalAlignment('center');
    var sep = escreverFormulaLocal(pres.getRange(inicio, 6), formulaConfirmouRn) || ',';
    for (var i = 1; i < novos.length; i++) pres.getRange(inicio + i, 6).setFormula(formulaConfirmouRn(sep));
    pres.getRange(inicio, 6, novos.length, 1).setHorizontalAlignment('center');
  }
  garantirColunaPagoPresencaRn(pres);
  if (ordenar && pres.getLastRow() - 2 >= 2) {
    pres.getRange(3, 1, pres.getLastRow() - 2, Math.max(pres.getLastColumn(), 6)).sort({ column: 2, ascending: true });
  }
  return novos.length;
}

/**
 * Uso manual, pelo editor (Executar): cria a lista de presença da Rema Night
 * ou puxa quem falta, em ordem alfabética. Pode rodar quantas vezes quiser.
 */
function criarPresencaRemaNight() {
  var ss = abrirPlanilha();
  var entraram = sincronizarPresencaRemaNight(ss, true);
  Logger.log('Rema Night · Presença → ' + entraram + ' pessoa(s) acrescentada(s). Total na lista: ' +
    (abaPresencaRemaNight(ss).getLastRow() - 2));
}

/** Comprovante da linha já gravada com esse telefone (ou '' se não houver). */
function codigoRemaNight(sheet, digitos, nome) {
  /* Repetida = mesmo telefone E mesmo nome. Só o telefone não basta: casal
     ou família costuma usar um celular só, e a segunda pessoa era barrada. */
  var ultima = sheet.getLastRow();
  if (ultima < 2) return '';
  var alvo = chaveNome(nome);
  var linhas = sheet.getRange(2, 2, ultima - 1, COL_CODIGO_RN - 1).getValues(); // B..F
  for (var i = 0; i < linhas.length; i++) {
    var mesmoTel = String(linhas[i][2]).replace(/\D/g, '') === digitos;
    if (mesmoTel && chaveNome(linhas[i][0]) === alvo) return String(linhas[i][COL_CODIGO_RN - 2]);
  }
  return '';
}

/** Aba dos testemunhos, criada no primeiro envio. */
function abaTestemunhos(ss) {
  var sheet = ss.getSheetByName(ABA_TESTEMUNHOS);
  if (!sheet) {
    sheet = ss.insertSheet(ABA_TESTEMUNHOS, ss.getSheets().length);
    sheet.setColumnWidth(2, 240);
    sheet.setColumnWidth(4, 620);
    sheet.setColumnWidth(7, 420);
  }
  garantirCabecalho(sheet, COLUNAS_TESTEMUNHO);
  return sheet;
}

function doPost(e) {
  // Uma inscrição por vez: evita que dois envios simultâneos gravem na mesma
  // linha ou furem a checagem de duplicidade.
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(20000);
  } catch (err) {
    return json({ ok: false, erro: 'ocupado' });
  }

  try {
    var p = (e && e.parameter) ? e.parameter : {};
    var nome = String(p.nome || '').trim();
    var telefone = String(p.telefone || '').trim();
    var digitos = telefone.replace(/\D/g, '');

    // Testemunho é outro tipo de envio: texto obrigatório, telefone opcional.
    if (String(p.destino || '').toLowerCase() === 'testemunho') {
      var texto = String(p.testemunho || '').trim();
      if (nome.length < 3 || texto.length < 10) {
        return json({ ok: false, erro: 'dados incompletos' });
      }
      abaTestemunhos(abrirPlanilha()).appendRow([
        new Date(),
        nome,
        telefone,
        texto,
        String(p.compartilhar || '').trim(),
        String(p.origem || 'site'),
        String(p.sugestao || '').trim()
      ]);
      return json({ ok: true, duplicado: false });
    }

    // Validação mínima no servidor (o site já valida, mas nunca confie só no cliente)
    if (nome.length < 3 || digitos.length < 10) {
      return json({ ok: false, erro: 'dados incompletos' });
    }

    var ss = abrirPlanilha();
    var destino = String(p.destino || '').toLowerCase();

    if (destino === 'deep' && DEEP_FECHADO) {
      return json({ ok: false, erro: 'deep-fechado' });
    }

    if (destino === 'deep-interesse') {
      var listaEspera = abaInteresseDeep(ss);
      if (jaInscrito(listaEspera, digitos)) {
        return json({ ok: true, duplicado: true });
      }
      listaEspera.appendRow([
        new Date(),
        nome,
        telefone,
        "'" + digitos,
        String(p.email || '').trim(),
        String(p.endereco || '').trim(),
        String(p.nascimento || '').trim(),
        String(p.origem || 'site')
      ]);
      return json({ ok: true, duplicado: false });
    }
    if (destino === 'tlc') {
      // Prazo conferido aqui, dentro do lock: vale mesmo que a página esteja aberta há dias.
      if (!tlcAberto()) {
        return json({ ok: false, erro: 'tlc-encerrado' });
      }
      var inscritosTlc = abaTlc(ss);
      // Repetida = mesmo telefone OU mesmo e-mail já na aba.
      if (jaInscritoTlc(inscritosTlc, digitos, p.email)) {
        return json({ ok: true, duplicado: true });
      }
      var nascimento = String(p.nascimento || '').trim();
      var nascData = null;
      try { nascData = Utilities.parseDate(nascimento, FUSO, 'dd/MM/yyyy'); } catch (errData) {}
      inscritosTlc.appendRow([
        new Date(),
        nome,
        telefone,
        "'" + digitos,
        String(p.email || '').trim(),
        String(p.endereco || '').trim(),
        nascData || nascimento, // data de verdade, para a idade poder ser calculada
        '',                     // idade: preenchida pela fórmula logo abaixo
        String(p.sexo || '').trim(),
        String(p.anfitriao || '').trim(),
        String(p.origem || 'site')
      ]);
      var linhaTlc = inscritosTlc.getLastRow();
      inscritosTlc.getRange(linhaTlc, COL_NASC_TLC).setNumberFormat('dd/MM/yyyy');
      // Idade sempre em dia: a planilha recalcula sozinha todo ano/dia.
      try { escreverIdadeTlc(inscritosTlc, linhaTlc); } catch (errIdade) {}
      // A chamada é um extra: se falhar, a inscrição já está gravada.
      try { sincronizarPresencaTlc(ss, false); } catch (errPresencaTlc) {}
      return json({ ok: true, duplicado: false });
    }
    if (destino === 'rema-night') {
      if (!remaNightAberto()) {
        return json({ ok: false, erro: 'rema-night-encerrado' });
      }
      var times = String(p.times || '').trim();
      if (!times || String(p.consentimento || '') !== 'Sim') {
        return json({ ok: false, erro: 'dados incompletos' });
      }
      var sn = abaRemaNight(ss);
      var jaTem = codigoRemaNight(sn, digitos, nome);
      if (jaTem) {
        return json({ ok: true, duplicado: true, codigo: jaTem });
      }
      var numero = Math.max(sn.getLastRow(), 1); // linha 1 é o cabeçalho
      var codigo = 'RN-' + ('00' + numero).slice(-3);
      sn.appendRow([
        new Date(),
        nome,
        telefone,
        "'" + digitos,
        times.slice(0, 300),
        codigo,
        'Sim',
        false,
        String(p.origem || 'site'),
        VALOR_REMA_NIGHT,
        false,
        ''
      ]);
      // caixinhas para a equipe: comprovante no WhatsApp e pagamento conferido
      try {
        var lin = sn.getLastRow();
        sn.getRange(lin, COL_CONFIRMOU_RN).insertCheckboxes();
        sn.getRange(lin, COL_PAGO_RN).insertCheckboxes().setHorizontalAlignment('center');
        sn.getRange(lin, COL_VALOR_RN).setNumberFormat('"R$" #,##0.00').setHorizontalAlignment('center');
      } catch (errCaixa) {}
      // A lista de presença é um extra: se falhar, a inscrição já está gravada.
      try { sincronizarPresencaRemaNight(ss, false); } catch (errPresSn) {}
      return json({ ok: true, duplicado: false, codigo: codigo });
    }
    // Só o Deep chega até aqui; qualquer outro destino é recusado, para nunca
    // gravar na aba errada.
    if (destino !== 'deep') {
      return json({ ok: false, erro: 'destino-invalido' });
    }
    var sheet = abaDeep(ss);

    // Duplicidade pelo telefone normalizado, dentro da própria aba.
    if (jaInscrito(sheet, digitos)) {
      return json({ ok: true, duplicado: true });
    }

    sheet.appendRow([
      new Date(),
      nome,
      telefone,
      "'" + digitos, // apóstrofo força texto: preserva o zero à esquerda
      String(p.email || '').trim(),
      String(p.endereco || '').trim(),
      String(p.nascimento || '').trim(),
      String(p.origem || 'site')
    ]);
    // A chamada é um extra: se falhar, a inscrição já está gravada.
    try { sincronizarPresencaDeep(ss, false); } catch (errPresenca) {}

    return json({ ok: true, duplicado: false });
  } catch (err) {
    return json({ ok: false, erro: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/**
 * Inscrição repetida no TLC: o mesmo telefone (só dígitos, coluna D) ou o mesmo
 * e-mail (sem diferença de maiúsculas, coluna E) já está na aba.
 * Roda dentro do lock do doPost, então dois envios simultâneos não passam.
 */
function jaInscritoTlc(sheet, digitos, email) {
  var ultima = sheet.getLastRow();
  if (ultima < 2) return false;
  var mail = String(email || '').trim().toLowerCase();
  var linhas = sheet.getRange(2, COL_TELEFONE_DIGITOS, ultima - 1, 2).getValues();
  for (var i = 0; i < linhas.length; i++) {
    if (String(linhas[i][0]).replace(/\D/g, '') === digitos) return true;
    if (mail && String(linhas[i][1]).trim().toLowerCase() === mail) return true;
  }
  return false;
}

function jaInscrito(sheet, digitos) {
  var ultima = sheet.getLastRow();
  if (ultima < 2) return false;
  var existentes = sheet.getRange(2, COL_TELEFONE_DIGITOS, ultima - 1, 1).getValues();
  for (var i = 0; i < existentes.length; i++) {
    if (String(existentes[i][0]).replace(/\D/g, '') === digitos) return true;
  }
  return false;
}

/**
 * Escreve o cabeçalho se a aba estiver vazia. Se a aba já existe, só preenche
 * títulos de colunas novas que ainda estão em branco — nunca sobrescreve.
 */
function garantirCabecalho(sheet, colunas) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(colunas);
    sheet.getRange(1, 1, 1, colunas.length).setFontWeight('bold');
    sheet.setFrozenRows(1);
    return;
  }
  var atual = sheet.getRange(1, 1, 1, colunas.length).getValues()[0];
  for (var i = 0; i < colunas.length; i++) {
    if (String(atual[i]).trim() === '') {
      sheet.getRange(1, i + 1).setValue(colunas[i]).setFontWeight('bold');
    }
  }
}

function json(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

/**
 * O site consulta por GET o que esta implantação já sabe gravar (aceitaTlc,
 * aceitaInteresseDeep...). Com ?diag=1 devolve também contagens (só números,
 * nenhum dado pessoal): inscritos do Deep, chamada, interessados e TLC.
 */
function doGet(e) {
  try {
    var ss = abrirPlanilha();
    var resposta = {
      ok: true,
      servico: 'inscricoes-igreja-vitoria',
      deep: { aberto: !DEEP_FECHADO },
      // dizem ao site que esta implantação já sabe gravar cada coisa
      aceitaTestemunho: true,
      aceitaSugestao: true,
      aceitaInteresseDeep: true,
      aceitaTlc: true,
      aceitaRemaNight: true,
      remaNightAberto: remaNightAberto(),
      tlcAberto: tlcAberto()
    };
    if (e && e.parameter && e.parameter.diag) {
      var pres = ss.getSheetByName(ABA_PRESENCA_DEEP);
      var deep = ss.getSheetByName('Deep');
      resposta.deep = {
        aberto: !DEEP_FECHADO,
        inscritos: deep ? Math.max(deep.getLastRow() - 1, 0) : 0,
        abaPresencaExiste: !!pres,
        naChamada: pres ? Math.max(pres.getLastRow() - 2, 0) : 0
      };
      var test = ss.getSheetByName(ABA_TESTEMUNHOS);
      resposta.testemunhos = test ? Math.max(test.getLastRow() - 1, 0) : 0;
      var espera = ss.getSheetByName(ABA_INTERESSE_DEEP);
      resposta.deep.interessados = espera ? Math.max(espera.getLastRow() - 1, 0) : 0;
      var tlc = ss.getSheetByName(ABA_TLC);
      var snAba = ss.getSheetByName(ABA_REMA_NIGHT);
      var snPres = ss.getSheetByName(ABA_PRESENCA_RN);
      resposta.remaNight = { aberto: remaNightAberto(), encerraEm: REMA_NIGHT_ENCERRA_EM, inscritos: snAba ? Math.max(snAba.getLastRow() - 1, 0) : 0,
        abaPresencaExiste: !!snPres, naLista: snPres ? Math.max(snPres.getLastRow() - 2, 0) : 0 };
      var presTlc = ss.getSheetByName(ABA_PRESENCA_TLC);
      resposta.tlc = { aberto: tlcAberto(), encerraEm: TLC_ENCERRA_EM, inscritos: tlc ? Math.max(tlc.getLastRow() - 1, 0) : 0,
        abaPresencaExiste: !!presTlc, naChamada: presTlc ? Math.max(presTlc.getLastRow() - 2, 0) : 0 };
    }
    return json(resposta);
  } catch (err) {
    return json({ ok: false, erro: String(err) });
  }
}

/**
 * Utilitário de uso manual: apaga as linhas de teste (Nome começando com
 * "TESTE") de todas as abas. Rode pelo editor (Executar), nunca pela web —
 * de propósito não está exposto no doPost.
 */
function limparTestes() {
  var ss = abrirPlanilha();
  var total = 0;
  ss.getSheets().forEach(function (sheet) {
    var ultima = sheet.getLastRow();
    if (ultima < 2) return;
    var nomes = sheet.getRange(2, 2, ultima - 1, 1).getValues(); // coluna Nome
    // De baixo para cima: apagar de cima desloca as linhas seguintes.
    for (var i = nomes.length - 1; i >= 0; i--) {
      if (String(nomes[i][0]).trim().toUpperCase().indexOf('TESTE') === 0) {
        sheet.deleteRow(i + 2);
        total++;
      }
    }
  });
  Logger.log('Linhas de teste removidas: ' + total);
}
