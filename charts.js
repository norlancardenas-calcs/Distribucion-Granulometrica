/* Módulo de gráfico granulométrico — Chart.js con eje de tamaño decreciente */
let _chartInstance = null;

function renderGranChart(points, ggs, rr){
  const canvas = document.getElementById('granChart');
  const ctx = canvas.getContext('2d');
  if (_chartInstance) _chartInstance.destroy();

  const raw = points.map(p => ({x:p.micras, y:p.pasante}));
  const xMin = Math.min(...points.map(p=>p.micras)) * 0.8;
  const xMax = Math.max(...points.map(p=>p.micras)) * 1.2;
  const ggsCurve = [], rrCurve = [];
  for (let i=0;i<=60;i++){
    const x = xMin * Math.pow(xMax/xMin, i/60);
    ggsCurve.push({x, y: ggsPassing(x, ggs.k, ggs.m)});
    rrCurve.push({x, y: rrPassing(x, rr.dPrime, rr.n)});
  }

  _chartInstance = new Chart(ctx, {
    type:'scatter',
    data:{ datasets:[
      {label:'Datos experimentales', data:raw, backgroundColor:'#00493C', pointRadius:5, showLine:false, borderColor:'#fff', borderWidth:0.5},
      {label:'Ajuste GGS', data:ggsCurve, borderColor:'#76C810', backgroundColor:'transparent', pointRadius:0, showLine:true, borderWidth:2.2},
      {label:'Ajuste RR', data:rrCurve, borderColor:'#23CF7D', backgroundColor:'transparent', pointRadius:0, showLine:true, borderWidth:2.2, borderDash:[6,4]}
    ]},
    options:{
      responsive:true, maintainAspectRatio:false,
      scales:{
        x:{ type:'logarithmic', reverse:true,
            title:{display:true, text:'Tamaño de partícula (μm) — decreciente →', font:{family:'Sora',size:12,weight:'600'}, color:'#00493C'},
            grid:{color:'#E1E1DC'}, ticks:{color:'#5F5E5A', font:{family:'Sora'}} },
        y:{ min:0, max:100,
            title:{display:true, text:'% Pasante acumulado', font:{family:'Sora',size:12,weight:'600'}, color:'#00493C'},
            grid:{color:'#E1E1DC'}, ticks:{color:'#5F5E5A', font:{family:'Sora'}} }
      },
      plugins:{
        legend:{labels:{font:{family:'Sora',size:12}, color:'#00493C', usePointStyle:true}},
        tooltip:{callbacks:{label:(c)=>`${c.dataset.label}: (${c.parsed.x.toFixed(0)} μm, ${c.parsed.y.toFixed(1)}%)`}}
      }
    }
  });
  return _chartInstance;
}

/* Imagen del gráfico en base64 para el PDF */
function getChartImage(){
  return _chartInstance ? _chartInstance.toBase64Image('image/png', 1.0) : null;
}
