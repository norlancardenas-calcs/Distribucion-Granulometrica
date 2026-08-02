/* Módulo 6 — Integración con Google Sheets vía Google Apps Script Web App */

const SHEETS_URL_KEY = 'hemco_sheets_url';

function getSheetsUrl(){
  try { return localStorage.getItem(SHEETS_URL_KEY) || ''; }
  catch(e){ return ''; }
}
function setSheetsUrl(url){
  try { localStorage.setItem(SHEETS_URL_KEY, url.trim()); return true; }
  catch(e){ return false; }
}

/* Envía un análisis al histórico (append row). Usa text/plain para evitar preflight CORS. */
async function saveAnalysisToSheet(analysis){
  const url = getSheetsUrl();
  if (!url) throw new Error('No se ha configurado la URL de Google Sheets.');

  const ggsWin = analysis.ggs.r2 >= analysis.rr.r2;
  const payload = {
    action: 'append',
    timestamp: new Date().toISOString(),
    fecha: analysis.fecha,
    sampleId: analysis.sampleId,
    rango: analysis.rango,
    application: analysis.application,
    operador: analysis.operador,
    tara: analysis.tara,
    fondo: analysis.fondo,
    balance: analysis.balance,
    estado: analysis.estado,
    p80_ggs: analysis.ggs.p80,
    p80_rr: analysis.rr.p80,
    r2_ggs: analysis.ggs.r2,
    r2_rr: analysis.rr.r2,
    k_ggs: analysis.ggs.k,
    m_ggs: analysis.ggs.m,
    d_rr: analysis.rr.dPrime,
    n_rr: analysis.rr.n,
    modelo: ggsWin ? 'GGS' : 'RR',
    p80_final: ggsWin ? analysis.ggs.p80 : analysis.rr.p80,
    limite_min: analysis.limit && analysis.limit.aplica ? analysis.limit.min : '',
    limite_max: analysis.limit && analysis.limit.aplica ? analysis.limit.max : '',
    conforme: analysis.limit && analysis.limit.aplica
      ? (((ggsWin?analysis.ggs.p80:analysis.rr.p80) >= analysis.limit.min &&
          (ggsWin?analysis.ggs.p80:analysis.rr.p80) <= analysis.limit.max) ? 'Conforme':'No conforme')
      : 'N/A',
    datos_tamizado: JSON.stringify(analysis.sieveRows.map(r=>({m:r.malla,u:r.micras,g:r.masaRetenida})))
  };

  const res = await fetch(url, {
    method:'POST',
    headers:{'Content-Type':'text/plain;charset=utf-8'},
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error('Respuesta del servidor: '+res.status);
  return await res.json();
}

/* Lee el histórico desde la hoja */
async function fetchHistory(){
  const url = getSheetsUrl();
  if (!url) throw new Error('No se ha configurado la URL de Google Sheets.');
  const res = await fetch(url + '?action=list', {method:'GET'});
  if (!res.ok) throw new Error('Respuesta del servidor: '+res.status);
  return await res.json();
}
