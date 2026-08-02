/* Módulo de generación de informe PDF — jsPDF + autotable */
/* Cumple manual de marca: banda verde, logo negativo, cuatro verdes oficiales */

const VERDE_OSCURO = [0,73,60];
const VERDE_MEDIO  = [35,207,125];
const VERDE_LIMA   = [118,200,16];
const VERDE_PALIDO = [204,248,149];
const VERDE_AGUA   = [234,246,240];
const GRIS         = [95,94,90];
const BLANCO       = [255,255,255];

let _logoDataUrl = null;
function preloadLogo(){
  return new Promise((resolve)=>{
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = ()=>{
      const c = document.createElement('canvas');
      c.width = img.width; c.height = img.height;
      c.getContext('2d').drawImage(img,0,0);
      _logoDataUrl = c.toDataURL('image/png');
      resolve(_logoDataUrl);
    };
    img.onerror = ()=>resolve(null);
    img.src = 'assets/logo-negativo.png';
  });
}

async function generateReportPDF(analysis){
  const { jsPDF } = window.jspdf;
  const doc = new jsPDF({unit:'mm', format:'a4'});
  const W = doc.internal.pageSize.getWidth();
  const H = doc.internal.pageSize.getHeight();

  if (!_logoDataUrl) await preloadLogo();

  function header(){
    doc.setFillColor(...VERDE_OSCURO);
    doc.rect(0,0,W,28,'F');
    doc.setFillColor(...VERDE_LIMA);
    doc.rect(0,28,W,1.5,'F');
    if (_logoDataUrl){
      try{ doc.addImage(_logoDataUrl,'PNG',16,5,40,18); }catch(e){}
    }
    doc.setTextColor(...BLANCO); doc.setFont('helvetica','bold'); doc.setFontSize(11);
    doc.text('HEMCO Mineros Nicaragua, S.A.', W-16, 12, {align:'right'});
    doc.setTextColor(...VERDE_PALIDO); doc.setFont('helvetica','normal'); doc.setFontSize(8);
    doc.text('Control Metalúrgico — Plantel de Beneficio', W-16, 18, {align:'right'});
  }
  function footer(){
    const page = doc.internal.getCurrentPageInfo().pageNumber;
    doc.setDrawColor(...VERDE_LIMA); doc.setLineWidth(0.4);
    doc.line(16, H-14, W-16, H-14);
    doc.setTextColor(...GRIS); doc.setFont('helvetica','normal'); doc.setFontSize(7);
    doc.text('Sistema de Análisis Granulométrico — Control Metalúrgico HEMCO', 16, H-9);
    doc.text('Página '+page, W-16, H-9, {align:'right'});
  }

  header();
  let y = 38;

  doc.setTextColor(...VERDE_OSCURO); doc.setFont('helvetica','bold'); doc.setFontSize(15);
  doc.text('Informe de análisis granulométrico', 16, y);
  y += 6;
  doc.setFont('helvetica','normal'); doc.setFontSize(9); doc.setTextColor(...GRIS);
  doc.text('Determinación de distribución de tamaño de partícula mediante modelos GGS y Rosin-Rammler', 16, y);
  y += 3;
  doc.setDrawColor(...VERDE_MEDIO); doc.setLineWidth(1); doc.line(16, y, W-16, y);
  y += 6;

  // Info de muestra
  doc.autoTable({
    startY: y,
    theme:'grid',
    styles:{font:'helvetica', fontSize:9, cellPadding:2.5, lineColor:BLANCO, lineWidth:0.3, textColor:[0,0,0]},
    bodyStyles:{fillColor:VERDE_AGUA},
    columnStyles:{0:{fontStyle:'bold',textColor:VERDE_OSCURO,cellWidth:40},1:{cellWidth:52},2:{fontStyle:'bold',textColor:VERDE_OSCURO,cellWidth:40},3:{cellWidth:'auto'}},
    body:[
      ['Identificación de muestra', analysis.sampleId, 'Rango de mallas', analysis.rango],
      ['Fecha de análisis', analysis.fecha, 'TARA (peso procesado)', analysis.tara.toFixed(2)+' g'],
      ['Operador responsable', analysis.operador, 'Tipo de aplicación', analysis.application]
    ],
    margin:{left:16,right:16}
  });
  y = doc.lastAutoTable.finalY + 8;

  // Gráfico
  doc.setFont('helvetica','bold'); doc.setFontSize(11); doc.setTextColor(...VERDE_OSCURO);
  doc.text('Curva de distribución granulométrica', 16, y); y += 4;
  if (analysis.chartImage){
    const imgW = W-32, imgH = imgW*0.57;
    doc.addImage(analysis.chartImage, 'PNG', 16, y, imgW, imgH);
    y += imgH + 3;
  }
  doc.setFont('helvetica','normal'); doc.setFontSize(8); doc.setTextColor(...GRIS);
  doc.text('Figura 1. Distribución con ajustes GGS (línea sólida) y Rosin-Rammler (segmentada). Eje de tamaño decreciente.', 16, y);
  y += 6;

  // Tabla de tamizado
  const sieveBody = analysis.sieveRows.map(r=>[
    r.malla, String(r.micras), r.masaRetenida.toFixed(2),
    (r.masaRetenida/analysis.tara*100).toFixed(2), r.pasante.toFixed(2)
  ]);
  sieveBody.push(['FONDO','—', analysis.fondo.toFixed(2), (analysis.fondo/analysis.tara*100).toFixed(2), '—']);
  doc.autoTable({
    startY: y,
    head:[['N.º Malla','Abertura (μm)','Masa Ret. (g)','% Retenido','% Pasante Acum.']],
    body: sieveBody,
    theme:'grid',
    styles:{font:'helvetica', fontSize:8, cellPadding:2, halign:'center', lineColor:[180,178,169], lineWidth:0.3},
    headStyles:{fillColor:VERDE_OSCURO, textColor:BLANCO, fontStyle:'bold'},
    alternateRowStyles:{fillColor:VERDE_AGUA},
    didParseCell:(d)=>{ if(d.row.index===sieveBody.length-1 && d.section==='body'){ d.cell.styles.fillColor=VERDE_PALIDO; d.cell.styles.fontStyle='bold'; d.cell.styles.textColor=VERDE_OSCURO; } },
    margin:{left:16,right:16}
  });
  y = doc.lastAutoTable.finalY + 8;

  if (y > H-70){ footer(); doc.addPage(); header(); y = 38; }

  // Parámetros de modelos
  doc.setFont('helvetica','bold'); doc.setFontSize(11); doc.setTextColor(...VERDE_OSCURO);
  doc.text('Parámetros de ajuste de modelos', 16, y); y += 4;
  const ggsWin = analysis.ggs.r2 >= analysis.rr.r2;
  const r2lbl = (r)=> r>0.98?'Excelente':(r>0.95?'Bueno':'Deficiente');
  doc.autoTable({
    startY: y,
    head:[['Modelo','Parámetro 1','Parámetro 2','R²','P80 (μm)','Recomendado']],
    body:[
      ['GGS (Gates-Gaudin-Schuhmann)', 'k = '+analysis.ggs.k.toFixed(2)+' μm', 'm = '+analysis.ggs.m.toFixed(4),
       analysis.ggs.r2.toFixed(4)+' ('+r2lbl(analysis.ggs.r2)+')', analysis.ggs.p80.toFixed(1), ggsWin?'SÍ':'—'],
      ['RR (Rosin-Rammler)', "d' = "+analysis.rr.dPrime.toFixed(2)+' μm', 'n = '+analysis.rr.n.toFixed(4),
       analysis.rr.r2.toFixed(4)+' ('+r2lbl(analysis.rr.r2)+')', analysis.rr.p80.toFixed(1), ggsWin?'—':'SÍ']
    ],
    theme:'grid',
    styles:{font:'helvetica', fontSize:8, cellPadding:2.5, halign:'center', lineColor:[180,178,169], lineWidth:0.3},
    headStyles:{fillColor:VERDE_OSCURO, textColor:BLANCO, fontStyle:'bold'},
    columnStyles:{0:{halign:'left'}},
    didParseCell:(d)=>{ const recRow = ggsWin?0:1; if(d.section==='body' && d.row.index===recRow){ d.cell.styles.fillColor=VERDE_AGUA; } },
    margin:{left:16,right:16}
  });
  y = doc.lastAutoTable.finalY + 6;

  // Conclusión
  const recModel = ggsWin ? 'GGS (Gates-Gaudin-Schuhmann)' : 'RR (Rosin-Rammler)';
  const recP80 = ggsWin ? analysis.ggs.p80 : analysis.rr.p80;
  const recR2 = ggsWin ? analysis.ggs.r2 : analysis.rr.r2;
  const diff = Math.abs(analysis.ggs.p80 - analysis.rr.p80);
  const conc = diff<15 ? 'Los modelos muestran alta concordancia (diferencia menor a 15 μm), lo que refuerza la confiabilidad del análisis.'
                       : 'Existe divergencia notable entre modelos; se recomienda revisar la mineralogía o posible multimodalidad de la distribución.';
  const conclTxt = `Modelo recomendado: ${recModel}, con R² = ${recR2.toFixed(4)}. El tamaño de partícula al 80% pasante es P80 = ${recP80.toFixed(1)} μm. La diferencia entre modelos es de ${diff.toFixed(1)} μm. ${conc}`;
  doc.setFillColor(...VERDE_AGUA);
  const lines = doc.splitTextToSize(conclTxt, W-40);
  const boxH = lines.length*4.6 + 8;
  doc.rect(16, y, W-32, boxH, 'F');
  doc.setFillColor(...VERDE_MEDIO); doc.rect(16, y, 1.5, boxH, 'F');
  doc.setTextColor(...VERDE_OSCURO); doc.setFont('helvetica','normal'); doc.setFontSize(9);
  doc.text(lines, 20, y+6);
  y += boxH + 8;

  // Límite permisible (opcional)
  if (analysis.limit && analysis.limit.aplica){
    const dentro = recP80 >= analysis.limit.min && recP80 <= analysis.limit.max;
    doc.setFillColor(...(dentro?[234,243,222]:[252,235,235]));
    doc.rect(16, y, W-32, 10, 'F');
    doc.setTextColor(...(dentro?[39,80,10]:[163,45,45])); doc.setFont('helvetica','bold'); doc.setFontSize(9);
    const msg = dentro
      ? `Límite permisible: P80 (${recP80.toFixed(1)} μm) dentro del rango [${analysis.limit.min}–${analysis.limit.max} μm]. Muestra conforme.`
      : `Límite permisible: P80 (${recP80.toFixed(1)} μm) fuera del rango [${analysis.limit.min}–${analysis.limit.max} μm]. Muestra no conforme.`;
    doc.text(msg, 20, y+6.5);
    y += 16;
  }

  if (y > H-60){ footer(); doc.addPage(); header(); y = 38; }

  // Percentiles (opcional)
  if (analysis.percentiles){
    doc.setFont('helvetica','bold'); doc.setFontSize(11); doc.setTextColor(...VERDE_OSCURO);
    doc.text('Análisis de percentiles característicos (cálculo opcional)', 16, y); y += 4;
    doc.setFont('helvetica','normal'); doc.setFontSize(8); doc.setTextColor(...GRIS);
    doc.text('Sección incluida únicamente cuando el analista activa el cálculo opcional. No forma parte del procedimiento reglamentario.', 16, y);
    y += 4;
    const pc = analysis.percentiles;
    doc.autoTable({
      startY: y,
      head:[['D10','D30','D50','D60','D90','Cu = D60/D10','Cc']],
      body:[[pc.d[10].toFixed(1)+' μm', pc.d[30].toFixed(1)+' μm', pc.d[50].toFixed(1)+' μm',
             pc.d[60].toFixed(1)+' μm', pc.d[90].toFixed(1)+' μm', pc.cu.toFixed(2), pc.cc.toFixed(2)]],
      theme:'grid',
      styles:{font:'helvetica', fontSize:8, cellPadding:2.5, halign:'center', lineColor:[180,178,169], lineWidth:0.3},
      headStyles:{fillColor:VERDE_OSCURO, textColor:BLANCO, fontStyle:'bold'},
      bodyStyles:{fillColor:VERDE_PALIDO, textColor:VERDE_OSCURO},
      margin:{left:16,right:16}
    });
    y = doc.lastAutoTable.finalY + 10;
  }

  // Firmas
  if (y > H-45){ footer(); doc.addPage(); header(); y = 40; }
  y += 8;
  doc.setDrawColor(...GRIS); doc.setLineWidth(0.3);
  doc.line(28, y, 90, y); doc.line(W-90, y, W-28, y);
  doc.setTextColor(0,0,0); doc.setFont('helvetica','bold'); doc.setFontSize(9);
  doc.text('Operador de Control Metalúrgico', 59, y+5, {align:'center'});
  doc.text('Supervisor de Control Metalúrgico', W-59, y+5, {align:'center'});
  doc.setTextColor(...GRIS); doc.setFont('helvetica','normal'); doc.setFontSize(7);
  doc.text('Nombre y firma', 59, y+9, {align:'center'});
  doc.text('Visto bueno', W-59, y+9, {align:'center'});

  footer();
  doc.save(`Informe_Granulometrico_${analysis.sampleId}.pdf`);
}
