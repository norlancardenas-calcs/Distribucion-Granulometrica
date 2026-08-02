/* Configuración de rangos de mallas — estándar HEMCO Control Metalúrgico */
const RANGOS = {
  1: {
    id: 1,
    nombre: "Finas: 35–400",
    titulo: "Muestras finas: rango 35–400",
    mallas: [
      {malla:"35",micras:500},{malla:"40",micras:420},{malla:"50",micras:297},
      {malla:"70",micras:210},{malla:"100",micras:149},{malla:"140",micras:105},
      {malla:"200",micras:74},{malla:"270",micras:53},{malla:"325",micras:44},
      {malla:"400",micras:38}
    ],
    mallaMin: 38, mallaMax: 500,
    aplicaciones: ["Overflow hidrociclones","Underflow hidrociclones","Finos de tornillo",
                   "Alimento a hidrociclones","Cola final","Alimento lixiviación"],
    rangoParticulas: "500 μm (malla 35) a 38 μm (malla 400)",
    densidad: "fina"
  },
  2: {
    id: 2,
    nombre: 'Gruesas: 3"–10',
    titulo: 'Muestras gruesas: rango 3"–10',
    mallas: [
      {malla:'3"',micras:76200},{malla:'2"',micras:50800},{malla:'1.5"',micras:38100},
      {malla:'1"',micras:25400},{malla:'5/8"',micras:15900},{malla:'1/2"',micras:12700},
      {malla:'3/8"',micras:9530},{malla:'1/4"',micras:6350},{malla:"10",micras:1680}
    ],
    mallaMin: 1680, mallaMax: 76200,
    aplicaciones: ["Alimento a trituración primaria","Descarga trituradora primaria",
                   "Alimento trituración secundaria","Alimento trituración terciaria"],
    rangoParticulas: '76.2 mm (3") en adelante',
    densidad: "gruesa"
  },
  3: {
    id: 3,
    nombre: 'Intermedias: 5/16"–35',
    titulo: 'Muestras intermedias: rango 5/16"–35',
    mallas: [
      {malla:'5/16"',micras:7920},{malla:'1/4"',micras:6350},{malla:"4",micras:4760},
      {malla:"5",micras:3360},{malla:'1/8"',micras:3180},{malla:"10",micras:1680},
      {malla:"35",micras:500}
    ],
    mallaMin: 500, mallaMax: 9000,
    aplicaciones: ["Producto trituración","Mineral troja de finos",
                   "Alimento molinos primarios","Alimento molinos secundarios"],
    rangoParticulas: '9 mm (5/16") a 0.5 mm (malla 35)',
    densidad: "media"
  }
};

/* SVG del tamiz según densidad de malla */
function sieveSVG(densidad){
  const dens = densidad === "fina" ? 2 : densidad === "media" ? 3.2 : 4.5;
  const r = densidad === "fina" ? 0.6 : densidad === "media" ? 1.2 : 1.8;
  return `<svg viewBox="0 0 80 104" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="40" cy="8" rx="30" ry="6" fill="#76C810" opacity="0.8"/>
    <ellipse cx="40" cy="8" rx="28" ry="5" fill="#B4B2A9" opacity="0.6"/>
    <rect x="12" y="8" width="56" height="20" fill="#A8A8A0" stroke="#666" stroke-width="0.5"/>
    <circle cx="18" cy="10" r="2" fill="#333"/><circle cx="62" cy="10" r="2" fill="#333"/>
    <pattern id="m${densidad}" x="0" y="0" width="${dens}" height="${dens}" patternUnits="userSpaceOnUse">
      <circle cx="${dens/2}" cy="${dens/2}" r="${r}" fill="none" stroke="#888780" stroke-width="0.4"/>
    </pattern>
    <rect x="12" y="28" width="56" height="26" fill="url(#m${densidad})" stroke="#888780" stroke-width="0.5"/>
    <rect x="12" y="54" width="56" height="18" fill="#A8A8A0" stroke="#666" stroke-width="0.5"/>
    <circle cx="18" cy="56" r="2" fill="#333"/><circle cx="62" cy="56" r="2" fill="#333"/>
    <ellipse cx="40" cy="72" rx="30" ry="6" fill="#00493C" opacity="0.9"/>
    <ellipse cx="40" cy="72" rx="28" ry="5" fill="#666" opacity="0.7"/>
    <text x="40" y="92" font-size="8" text-anchor="middle" fill="#00493C" font-weight="600">Fondo</text>
  </svg>`;
}
