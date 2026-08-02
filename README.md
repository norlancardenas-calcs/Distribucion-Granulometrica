# Análisis Granulométrico — Control Metalúrgico HEMCO

Aplicación web para el análisis granulométrico de muestras de mineral en el Plantel de Beneficio de HEMCO Mineros Nicaragua, S.A. Determina la curva de distribución granulométrica sin ajustar y ajustada mediante los modelos Gates-Gaudin-Schuhmann (GGS) y Rosin-Rammler (RR), calcula el tamaño de partícula P80 por ambos métodos, genera un informe PDF con la identidad de marca institucional, y consolida el histórico en Google Sheets.

La aplicación es completamente estática (HTML, CSS y JavaScript), por lo que se ejecuta desde GitHub Pages sin necesidad de servidor propio. El histórico se guarda en una hoja de Google Sheets a través de un backend de Google Apps Script.

## Contenido del repositorio

```
.
├── index.html                  Interfaz principal
├── css/styles.css              Estilos con paleta y tipografía del manual de marca
├── js/
│   ├── data.js                 Configuración de rangos de mallas (estándar HEMCO)
│   ├── calc.js                 Cálculos GGS, RR, P80, percentiles y balance
│   ├── charts.js               Gráfico granulométrico (eje de tamaño decreciente)
│   ├── pdf.js                  Generación del informe PDF
│   ├── sheets.js               Integración con Google Sheets
│   └── app.js                  Orquestación de los seis módulos
├── assets/                     Logotipos (versión negativo y color)
├── apps-script/Code.gs         Backend de Google Apps Script para el histórico
├── .github/workflows/deploy.yml Despliegue automático en GitHub Pages
└── README.md
```

## Flujo de trabajo de la aplicación

1. Selección del rango de mallas (Finas, Gruesas o Intermedias) según el tipo de muestra.
2. Ajuste de las mallas disponibles: eliminar o agregar mallas dentro del rango permitido (mínimo cinco).
3. Ingreso de la TARA y de las masas retenidas por malla, en orden descendente. El fondo se calcula automáticamente como la TARA menos la suma de lo retenido; el sistema valida el cierre de balance de masa (tolerancia ±2%).
4. Análisis de la curva: ajustes GGS y RR, coeficientes R², determinación del P80 y recomendación del modelo de mejor ajuste. Cálculos opcionales de límites permisibles de P80 y de percentiles característicos (D10, D30, D50, D60, D90, Cu, Cc).
5. Generación del informe PDF y consolidación del registro en el histórico de Google Sheets.

## Puesta en marcha

### Parte A — Publicar la aplicación en GitHub Pages

1. Crea un repositorio nuevo en GitHub (por ejemplo, `hemco-granulometria`).
2. Sube todo el contenido de esta carpeta al repositorio, en la rama `main`.
3. En el repositorio, entra en `Settings` > `Pages`.
4. En `Build and deployment`, selecciona `Source: GitHub Actions`.
5. El flujo de trabajo incluido publicará la aplicación automáticamente en cada `push` a `main`. La URL pública aparecerá en `Settings` > `Pages` (con formato `https://<usuario>.github.io/<repositorio>/`).
6. Comparte esa URL con los operadores.

### Parte B — Configurar el histórico en Google Sheets

1. Crea una hoja de cálculo nueva en Google Sheets.
2. Abre `Extensiones` > `Apps Script`.
3. Borra el contenido por defecto y pega el archivo `apps-script/Code.gs` completo. Guarda.
4. Pulsa `Implementar` > `Nueva implementación` > tipo `Aplicación web`, con:
   - `Ejecutar como`: tu cuenta.
   - `Quién tiene acceso`: cualquier usuario.
5. Autoriza los permisos y copia la `URL de la aplicación web` (termina en `/exec`).
6. Abre la aplicación publicada, ve al paso 5 (`Informe e historial`), sección `Configuración de conexión`, pega la URL y pulsa `Guardar URL`. La URL queda almacenada en el navegador de cada operador.

## Estándar de mallas por rango

| Rango | Mallas incluidas | Aplicaciones típicas |
|-------|------------------|----------------------|
| Finas: 35–400 | 35, 40, 50, 70, 100, 140, 200, 270, 325, 400 | Overflow y underflow de hidrociclones, finos de tornillo, alimento a hidrociclones, cola final, alimento lixiviación |
| Gruesas: 3"–10 | 3", 2", 1.5", 1", 5/8", 1/2", 3/8", 1/4", 10 | Alimento y descarga de trituración primaria, alimento a trituración secundaria y terciaria |
| Intermedias: 5/16"–35 | 5/16", 1/4", 4, 5, 1/8", 10, 35 | Producto de trituración, mineral troja de finos, alimento a molinos primarios y secundarios |

Las mallas pueden ajustarse (agregar o eliminar) siempre dentro del rango de abertura permitido de cada categoría.

## Fundamento matemático

Modelo Gates-Gaudin-Schuhmann:

```
y = 100 (x/k)^m        log10(y) = m log10(x) - m log10(k) + 2
P80 = k (0.8)^(1/m)
```

Modelo Rosin-Rammler:

```
y = 100 (1 - e^{-(x/d')^n})     ln(-ln(1 - y/100)) = n ln(x) - n ln(d')
P80 = d' (ln 5)^(1/n)
```

Donde `y` es el porcentaje pasante acumulado y `x` el tamaño de abertura en micras. El modelo recomendado es el de mayor coeficiente de determinación R².

## Notas técnicas

- La aplicación no requiere backend propio: GitHub Pages sirve los archivos estáticos y Google Apps Script gestiona el almacenamiento del histórico.
- El envío a Google Sheets utiliza `Content-Type: text/plain` para evitar solicitudes de verificación previa (preflight) de CORS.
- La URL del backend se almacena localmente en cada navegador; no se incluye en el repositorio.
- El informe PDF cumple el manual de identidad visual de Mineros: logotipo en versión negativa sobre fondo verde, paleta de cuatro verdes oficiales y tipografía Arial (alternativa autorizada cuando Sora no está disponible).

---

© HEMCO Mineros Nicaragua, S.A. — Control Metalúrgico. Uso interno.
