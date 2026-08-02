/* Aplicación principal — orquesta los 6 módulos */

const state = {
  step: 1,
  rango: null,
  meshes: [],       // {malla, micras}
  sample: {},
  sieveRows: [],    // {malla, micras, masaRetenida, pasante}
  results: null
};

/* ---------- Navegación de pasos ---------- */
function goStep(n){
  state.step = n;
  document.querySelectorAll('.view').forEach(v=>v.classList.remove('active'));
  document.getElementById('view-'+n).classList.add('active');
  document.querySelectorAll('.step').forEach(s=>{
    const sn = parseInt(s.dataset.step);
    s.classList.toggle('active', sn===n);
    s.classList.toggle('done', sn<n);
  });
  window.scrollTo({top:0, behavior:'smooth'});
}

function alertBox(id, type, msg){
  const el = document.getElementById(id);
  el.className = 'alert show alert-'+type;
  el.textContent = msg;
}
function clearAlert(id){ const el=document.getElementById(id); el.className='alert'; el.textContent=''; }

/* ---------- PASO 1: Rango ---------- */
function initRangeCards(){
  const grid = document.getElementById('rangeGrid');
  grid.innerHTML = '';
  Object.values(RANGOS).forEach(r=>{
    const card = document.createElement('div');
    card.className = 'range-card';
    card.innerHTML = `${sieveSVG(r.densidad)}<h3>${r.nombre}</h3>
      <p>${r.mallas.length} mallas · ${r.rangoParticulas.split(' ')[0]}–${r.mallaMin} μm</p>
      <span class="range-badge">${r.mallaMin}–${r.mallaMax} μm</span>`;
    card.onclick = ()=>selectRange(r.id, card);
    grid.appendChild(card);
  });
}
function selectRange(id, card){
  state.rango = RANGOS[id];
  state.meshes = state.rango.mallas.map(m=>({...m}));
  document.querySelectorAll('.range-card').forEach(c=>c.classList.remove('selected'));
  card.classList.add('selected');
  const r = state.rango;
  document.getElementById('infoTitle').textContent = r.titulo;
  document.getElementById('infoList').innerHTML = r.aplicaciones.map(a=>`<li>${a}</li>`).join('');
  document.getElementById('infoRange').textContent = r.rangoParticulas;
  document.getElementById('expandedInfo').style.display = 'block';
  document.getElementById('toStep2').disabled = false;
  // Precargar select de aplicaciones
  const sel = document.getElementById('application');
  sel.innerHTML = r.aplicaciones.map(a=>`<option>${a}</option>`).join('');
}

/* ---------- PASO 2: Configurar mallas ---------- */
function renderMeshList(){
  const list = document.getElementById('selectedMeshList');
  const ordered = [...state.meshes].sort((a,b)=>b.micras-a.micras);
  state.meshes = ordered;
  list.innerHTML = ordered.map((m,i)=>`
    <div class="mesh-item">
      <div class="mesh-item-info"><span class="mesh-item-name">${m.malla}</span><span class="mesh-item-micras">${m.micras} μm</span></div>
      <button class="mesh-remove" data-i="${i}">Eliminar</button>
    </div>`).join('');
  list.querySelectorAll('.mesh-remove').forEach(btn=>{
    btn.onclick = ()=>removeMesh(parseInt(btn.dataset.i));
  });
  const s = document.getElementById('meshSummary');
  s.classList.add('show');
  s.innerHTML = `<strong>Total mallas:</strong> ${ordered.length} &nbsp;·&nbsp; <strong>Rango cubierto:</strong> ${ordered[ordered.length-1].micras}–${ordered[0].micras} μm`;
}
function removeMesh(i){
  if (state.meshes.length <= 5){ alertBox('alert2','error','Mínimo 5 mallas requeridas. No se puede eliminar más.'); return; }
  state.meshes.splice(i,1);
  clearAlert('alert2');
  renderMeshList();
}
function addMesh(){
  clearAlert('alert2');
  const name = document.getElementById('newMeshName').value.trim();
  const micras = parseInt(document.getElementById('newMeshMicras').value);
  if (!name || isNaN(micras)){ alertBox('alert2','error','Completa designación y micras.'); return; }
  const r = state.rango;
  if (micras < r.mallaMin || micras > r.mallaMax){
    alertBox('alert2','error',`La malla debe estar entre ${r.mallaMin} y ${r.mallaMax} μm. Valor: ${micras} μm.`); return;
  }
  if (state.meshes.some(m=>m.micras===micras)){ alertBox('alert2','error',`Ya existe una malla de ${micras} μm.`); return; }
  state.meshes.push({malla:name, micras});
  document.getElementById('newMeshName').value='';
  document.getElementById('newMeshMicras').value='';
  alertBox('alert2','ok',`Malla ${name} (${micras} μm) agregada.`);
  renderMeshList();
}

/* ---------- PASO 3: Ingreso de datos ---------- */
function buildSieveTable(){
  const ordered = [...state.meshes].sort((a,b)=>b.micras-a.micras);
  const tbody = document.getElementById('sieveTableBody');
  tbody.innerHTML = ordered.map((m,i)=>`
    <tr>
      <td class="malla-num-cell">${m.malla}</td>
      <td class="num-cell">${m.micras}</td>
      <td><input type="number" class="masa-input" data-i="${i}" step="0.1" min="0" placeholder="0.00"></td>
      <td class="num-cell" id="ret-${i}">0.00</td>
      <td class="num-cell" id="pas-${i}">0.00</td>
      <td id="val-${i}">-</td>
    </tr>`).join('');
  state.sieveRows = ordered.map(m=>({malla:m.malla, micras:m.micras, masaRetenida:0, pasante:0}));
  tbody.querySelectorAll('.masa-input').forEach(inp=>{
    inp.oninput = ()=>updateSieve(parseInt(inp.dataset.i), inp);
  });
}
function updateSieve(i, inp){
  const tara = parseFloat(document.getElementById('taraInput').value) || 0;
  if (tara === 0){ alertBox('alert3','error','Ingresa la TARA antes de capturar datos.'); return; }
  clearAlert('alert3');
  let masa = parseFloat(inp.value) || 0;
  if (masa !== 0 && masa < 0.5){ alertBox('alert3','warn',`Masa menor a 0.5 g (resolución mínima). Se considera 0.`); masa=0; inp.value='0.00'; }
  state.sieveRows[i].masaRetenida = masa;
  recomputeSieve(tara);
}
function recomputeSieve(tara){
  let acum = 0;
  state.sieveRows.forEach((r,i)=>{
    const pctRet = (r.masaRetenida/tara)*100;
    acum += pctRet;
    r.pasante = 100 - acum;
    document.getElementById('ret-'+i).textContent = pctRet.toFixed(2);
    document.getElementById('pas-'+i).textContent = r.pasante.toFixed(2);
    const val = document.getElementById('val-'+i);
    val.textContent = r.masaRetenida===0 ? '-' : '✓ Válido';
    val.style.color = r.masaRetenida===0 ? '#5F5E5A' : '#3B6D11';
  });
  const bal = computeBalance(state.sieveRows, tara);
  document.getElementById('fondoMasa').textContent = bal.fondo.toFixed(2);
  document.getElementById('fondoPct').textContent = (bal.fondo/tara*100).toFixed(2);
  const fv = document.getElementById('fondoVal');
  const fondoRaw = tara - bal.totalRet;
  fv.textContent = fondoRaw<0?'❌ Exceso':(fondoRaw===0?'⚠️ Cero':'✓ Válido');
  fv.style.color = fondoRaw<0?'#E24B4A':(fondoRaw===0?'#BA7517':'#3B6D11');

  document.getElementById('scTotal').textContent = bal.totalMasa.toFixed(2);
  document.getElementById('scBalance').textContent = bal.balance.toFixed(2);
  const st = document.getElementById('scStatus');
  st.textContent = bal.estado;
  const msg = document.getElementById('balanceMsg');
  msg.classList.add('show');
  if (bal.estado==='Aceptado'){ msg.className='balance-msg show balance-ok'; msg.textContent=`✓ Balance aceptable (${bal.balance.toFixed(2)}% — dentro del ±2%)`; st.style.color='#27500A'; document.getElementById('toStep4').disabled=false; }
  else if (bal.estado==='Alerta'){ msg.className='balance-msg show balance-warn'; msg.textContent=`⚠️ Balance fuera de rango (${bal.balance.toFixed(2)}% — revisar datos)`; st.style.color='#633806'; document.getElementById('toStep4').disabled=false; }
  else if (bal.estado==='Rechazado'){ msg.className='balance-msg show balance-err'; msg.textContent=`❌ Balance crítico (${bal.balance.toFixed(2)}% — reanalizar)`; st.style.color='#A32D2D'; document.getElementById('toStep4').disabled=true; }
  else { msg.classList.remove('show'); }
}

/* ---------- PASO 4: Análisis ---------- */
function runAnalysis(){
  const tara = parseFloat(document.getElementById('taraInput').value) || 0;
  const points = computePassing(state.sieveRows, tara);
  const ggs = fitGGS(points), rr = fitRR(points);
  if (!ggs || !rr){ alert('Datos insuficientes para el ajuste. Ingresa más mallas con masa.'); return false; }
  state.results = { points, ggs, rr };

  const setR2 = (id,r2)=>{ const c=classifyR2(r2); const el=document.getElementById(id); el.innerHTML=`<span class="r2-tag ${c.cls}">${r2.toFixed(4)} · ${c.label}</span>`; };
  document.getElementById('ggsK').textContent = ggs.k.toFixed(2)+' μm';
  document.getElementById('ggsM').textContent = ggs.m.toFixed(4);
  setR2('ggsR2', ggs.r2);
  document.getElementById('ggsP80').textContent = ggs.p80.toFixed(1)+' μm';
  document.getElementById('rrD').textContent = rr.dPrime.toFixed(2)+' μm';
  document.getElementById('rrN').textContent = rr.n.toFixed(4);
  setR2('rrR2', rr.r2);
  document.getElementById('rrP80').textContent = rr.p80.toFixed(1)+' μm';

  const ggsWin = ggs.r2 >= rr.r2;
  document.getElementById('ggsBadge').hidden = !ggsWin;
  document.getElementById('rrBadge').hidden = ggsWin;
  document.getElementById('ggsCard').classList.toggle('recommended', ggsWin);
  document.getElementById('rrCard').classList.toggle('recommended', !ggsWin);

  const recModel = ggsWin?'GGS':'RR', recP80 = ggsWin?ggs.p80:rr.p80, recR2 = ggsWin?ggs.r2:rr.r2;
  const diff = Math.abs(ggs.p80 - rr.p80);
  document.getElementById('conclusion').innerHTML =
    `<strong>Modelo recomendado:</strong> ${recModel} (R² = ${recR2.toFixed(4)}). <strong>P80 = ${recP80.toFixed(1)} μm.</strong><br>
     Diferencia entre modelos: ${diff.toFixed(1)} μm. ` +
    (diff<15?'Alta concordancia, refuerza la confiabilidad del análisis.':'Divergencia notable; revisar mineralogía o multimodalidad.');

  renderGranChart(points, ggs, rr);
  refreshOptionals();
  return true;
}

function refreshOptionals(){
  if (!state.results) return;
  const { ggs, rr } = state.results;
  // Límite
  if (document.getElementById('applyLimit').checked){
    const min = parseFloat(document.getElementById('p80Min').value);
    const max = parseFloat(document.getElementById('p80Max').value);
    const res = document.getElementById('limitResult');
    if (!isNaN(min) && !isNaN(max)){
      const p80 = ggs.r2>=rr.r2?ggs.p80:rr.p80;
      const ok = p80>=min && p80<=max;
      res.hidden = false;
      res.className = 'limit-result ' + (ok?'limit-pass':'limit-fail');
      res.textContent = ok
        ? `✓ P80 (${p80.toFixed(1)} μm) dentro del rango [${min}–${max} μm]. Muestra conforme.`
        : `✗ P80 (${p80.toFixed(1)} μm) fuera del rango [${min}–${max} μm]. Muestra no conforme.`;
    } else res.hidden = true;
  }
  // Percentiles
  if (document.getElementById('applyPercentiles').checked){
    const pc = computePercentiles(ggs, rr);
    document.getElementById('percRow').innerHTML =
      `<td>${pc.d[10].toFixed(1)} μm</td><td>${pc.d[30].toFixed(1)} μm</td><td>${pc.d[50].toFixed(1)} μm</td>
       <td>${pc.d[60].toFixed(1)} μm</td><td>${pc.d[90].toFixed(1)} μm</td><td>${pc.cu.toFixed(2)}</td><td>${pc.cc.toFixed(2)}</td>`;
  }
}

/* ---------- PASO 5: Informe e historial ---------- */
function buildAnalysisObject(){
  const tara = parseFloat(document.getElementById('taraInput').value) || 0;
  const bal = computeBalance(state.sieveRows, tara);
  const applyLimit = document.getElementById('applyLimit').checked;
  const applyPerc = document.getElementById('applyPercentiles').checked;
  return {
    sampleId: document.getElementById('sampleId').value || 'SIN-ID',
    fecha: formatDate(document.getElementById('analysisDate').value),
    operador: document.getElementById('operator').value || '—',
    application: document.getElementById('application').value || '—',
    rango: state.rango.nombre,
    tara,
    sieveRows: state.sieveRows.map(r=>({...r})),
    fondo: bal.fondo,
    balance: bal.balance,
    estado: bal.estado,
    ggs: state.results.ggs,
    rr: state.results.rr,
    chartImage: getChartImage(),
    limit: applyLimit ? {aplica:true, min:parseFloat(document.getElementById('p80Min').value), max:parseFloat(document.getElementById('p80Max').value)} : {aplica:false},
    percentiles: applyPerc ? computePercentiles(state.results.ggs, state.results.rr) : null
  };
}
function formatDate(iso){
  if (!iso) return new Date().toLocaleDateString('es-NI');
  const [y,m,d] = iso.split('-');
  return `${d}/${m}/${y}`;
}
function buildReportSummary(){
  const a = buildAnalysisObject();
  const ggsWin = a.ggs.r2>=a.rr.r2;
  document.getElementById('reportSummary').innerHTML =
    `<strong>Muestra:</strong> ${a.sampleId} &nbsp;·&nbsp; <strong>Rango:</strong> ${a.rango}<br>
     <strong>Operador:</strong> ${a.operador} &nbsp;·&nbsp; <strong>Fecha:</strong> ${a.fecha}<br>
     <strong>TARA:</strong> ${a.tara.toFixed(2)} g &nbsp;·&nbsp; <strong>Balance:</strong> ${a.balance.toFixed(2)}% (${a.estado})<br>
     <strong>Modelo recomendado:</strong> ${ggsWin?'GGS':'RR'} &nbsp;·&nbsp; <strong>P80:</strong> ${(ggsWin?a.ggs.p80:a.rr.p80).toFixed(1)} μm`;
  return a;
}

async function loadHistory(){
  const body = document.getElementById('historyBody');
  if (!getSheetsUrl()){ body.innerHTML='<tr><td colspan="7" class="muted" style="text-align:center;">Configura la URL de Google Sheets para ver el historial.</td></tr>'; return; }
  body.innerHTML='<tr><td colspan="7" class="muted" style="text-align:center;">Cargando…</td></tr>';
  try{
    const data = await fetchHistory();
    if (!data.rows || !data.rows.length){ body.innerHTML='<tr><td colspan="7" class="muted" style="text-align:center;">Sin registros.</td></tr>'; return; }
    body.innerHTML = data.rows.slice().reverse().map(r=>`
      <tr><td>${r.fecha||''}</td><td>${r.sampleId||''}</td><td>${r.rango||''}</td>
      <td class="num-cell">${r.tara!=null?Number(r.tara).toFixed(2):''}</td>
      <td class="num-cell">${r.p80_final!=null?Number(r.p80_final).toFixed(1):''}</td>
      <td>${r.modelo||''}</td><td>${r.estado||''}</td></tr>`).join('');
  }catch(e){
    body.innerHTML=`<tr><td colspan="7" class="muted" style="text-align:center;">Error: ${e.message}</td></tr>`;
  }
}

/* ---------- Wiring ---------- */
document.addEventListener('DOMContentLoaded', ()=>{
  initRangeCards();
  document.getElementById('analysisDate').valueAsDate = new Date();
  document.getElementById('sheetsUrl').value = getSheetsUrl();
  preloadLogo();

  document.getElementById('toStep2').onclick = ()=>{ renderMeshList(); goStep(2); };
  document.getElementById('backTo1').onclick = ()=>goStep(1);
  document.getElementById('addMeshBtn').onclick = addMesh;
  document.getElementById('toStep3').onclick = ()=>{ buildSieveTable(); goStep(3); };
  document.getElementById('backTo2').onclick = ()=>goStep(2);
  document.getElementById('taraInput').oninput = ()=>{
    const tara = parseFloat(document.getElementById('taraInput').value)||0;
    if (tara>0) recomputeSieve(tara);
  };
  document.getElementById('toStep4').onclick = ()=>{ if(runAnalysis()) goStep(4); };
  document.getElementById('backTo3').onclick = ()=>goStep(3);
  document.getElementById('applyLimit').onchange = (e)=>{ document.getElementById('limitConfig').hidden=!e.target.checked; refreshOptionals(); };
  document.getElementById('p80Min').oninput = refreshOptionals;
  document.getElementById('p80Max').oninput = refreshOptionals;
  document.getElementById('applyPercentiles').onchange = (e)=>{ document.getElementById('percentilesBox').hidden=!e.target.checked; refreshOptionals(); };
  document.getElementById('toStep5').onclick = ()=>{ buildReportSummary(); goStep(5); loadHistory(); };
  document.getElementById('backTo3').onclick = ()=>goStep(3);

  document.getElementById('downloadPdf').onclick = async ()=>{
    clearAlert('alert5');
    try{ await generateReportPDF(buildAnalysisObject()); }
    catch(e){ alertBox('alert5','error','Error al generar PDF: '+e.message); }
  };
  document.getElementById('saveHistory').onclick = async ()=>{
    clearAlert('alert5');
    try{
      alertBox('alert5','warn','Guardando en Google Sheets…');
      await saveAnalysisToSheet(buildAnalysisObject());
      alertBox('alert5','ok','Análisis guardado en el historial.');
      loadHistory();
    }catch(e){ alertBox('alert5','error','No se pudo guardar: '+e.message); }
  };
  document.getElementById('saveUrl').onclick = ()=>{
    setSheetsUrl(document.getElementById('sheetsUrl').value);
    alertBox('alert5','ok','URL guardada en este navegador.');
    loadHistory();
  };
  document.getElementById('refreshHistory').onclick = loadHistory;
  document.getElementById('newAnalysis').onclick = ()=>{ location.reload(); };
});
