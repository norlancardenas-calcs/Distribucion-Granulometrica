/* Módulo de cálculos granulométricos — modelos GGS y Rosin-Rammler */

function linearRegression(xs, ys){
  const n = xs.length;
  const sumX = xs.reduce((a,b)=>a+b,0), sumY = ys.reduce((a,b)=>a+b,0);
  const sumXY = xs.reduce((s,x,i)=>s+x*ys[i],0), sumX2 = xs.reduce((s,x)=>s+x*x,0);
  const slope = (n*sumXY - sumX*sumY)/(n*sumX2 - sumX*sumX);
  const intercept = (sumY - slope*sumX)/n;
  const meanY = sumY/n;
  const ssTot = ys.reduce((s,y)=>s+Math.pow(y-meanY,2),0);
  const ssRes = ys.reduce((s,y,i)=>s+Math.pow(y-(slope*xs[i]+intercept),2),0);
  return {slope, intercept, r2: ssTot === 0 ? 0 : 1 - ssRes/ssTot};
}

/* Datos de pasante acumulado a partir de la tabla de tamizado */
function computePassing(sieveRows, tara){
  let acum = 0;
  const points = [];
  sieveRows.forEach(r => {
    acum += r.masaRetenida;
    points.push({ micras: r.micras, pasante: ((tara - acum)/tara)*100 });
  });
  return points;
}

/* GGS: y = 100 (x/k)^m  =>  log10(y) = m log10(x) - m log10(k) + log10(100) */
function fitGGS(points){
  const valid = points.filter(p => p.pasante > 0.5 && p.pasante < 99.5);
  if (valid.length < 2) return null;
  const reg = linearRegression(valid.map(p=>Math.log10(p.micras)), valid.map(p=>Math.log10(p.pasante)));
  const m = reg.slope;
  const k = Math.pow(10, (2 - reg.intercept)/m);   // factor log10(100)=2
  const p80 = k * Math.pow(0.8, 1/m);
  return { k, m, r2: reg.r2, p80 };
}

/* RR: y = 100 (1 - e^{-(x/d')^n})  =>  ln(-ln(1-y/100)) = n ln(x) - n ln(d') */
function fitRR(points){
  const valid = points.filter(p => p.pasante > 0.5 && p.pasante < 99.5);
  if (valid.length < 2) return null;
  const reg = linearRegression(valid.map(p=>Math.log(p.micras)),
                               valid.map(p=>Math.log(-Math.log(1 - p.pasante/100))));
  const n = reg.slope;
  const dPrime = Math.exp(-reg.intercept/n);
  const p80 = dPrime * Math.pow(Math.log(5), 1/n);
  return { dPrime, n, r2: reg.r2, p80 };
}

function ggsPassing(x,k,m){ return Math.min(100, 100*Math.pow(x/k,m)); }
function rrPassing(x,d,n){ return 100*(1-Math.exp(-Math.pow(x/d,n))); }

function classifyR2(r2){
  if (r2 > 0.98) return {cls:'r2-exc', label:'Excelente'};
  if (r2 > 0.95) return {cls:'r2-good', label:'Bueno'};
  return {cls:'r2-poor', label:'Deficiente'};
}

/* Percentiles característicos (opcional) usando el modelo de mejor ajuste */
function computePercentiles(ggs, rr){
  const usarGGS = ggs.r2 >= rr.r2;
  const fn = usarGGS
    ? (p)=> ggs.k * Math.pow(p/100, 1/ggs.m)
    : (p)=> rr.dPrime * Math.pow(-Math.log(1 - p/100), 1/rr.n);
  const d = {};
  [10,30,50,60,90].forEach(p => d[p] = fn(p));
  const cu = d[60]/d[10];
  const cc = Math.pow(d[30],2)/(d[60]*d[10]);
  return { d, cu, cc, modelo: usarGGS ? 'GGS' : 'RR' };
}

/* Balance de masa */
function computeBalance(sieveRows, tara){
  const totalRet = sieveRows.reduce((s,r)=>s+r.masaRetenida,0);
  const fondo = Math.max(0, tara - totalRet);
  const totalMasa = totalRet + fondo;
  const balance = tara > 0 ? Math.abs((totalMasa - tara)/tara)*100 : 0;
  let estado = 'Pendiente';
  if (tara > 0){
    if (balance <= 2) estado = 'Aceptado';
    else if (balance <= 5) estado = 'Alerta';
    else estado = 'Rechazado';
  }
  return { totalRet, fondo, totalMasa, balance, estado };
}
