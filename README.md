# Manual CIE-11

App móvil (React Native + Expo + TypeScript) para consultar la **CIE-11 completa en español (versión 2026-01)**, 100 % sin conexión, con la identidad visual **«Taller de luz»**.

## Funcionalidades
- Los **28 capítulos oficiales de la CIE-11 MMS 2026-01 (OMS)** incluidos en base SQLite local (`assets/cie11-mms-es.db`), agrupados en **8 familias cromáticas** con forma geométrica asociada y contraste WCAG AA en modo claro y oscuro.
- **Búsqueda sin conexión** por código, diagnóstico, términos del índice, siglas y expresiones de uso común («miedo a volar»), sin distinguir acentos.
- **Navegación jerárquica completa** por capítulos, bloques, agrupaciones, categorías y subcategorías.
- **Ficha clínica completa**: definición, descripción ampliada, notas de codificación, inclusiones, exclusiones y referencias cruzadas navegables.
- **Constructor oficial de códigos compuestos (`&`, `/`)** con búsqueda y navegación de todos los ejes y valores admitidos por cada código.
- **Guardados e historial** persistentes en el dispositivo, áreas táctiles ≥ 48 dp, tipografías empaquetadas sin conexión (*Atkinson Hyperlegible*, *IBM Plex Mono* y *Fraunces*), colección de arte SVG original y respeto por *reducir movimiento*.

## Ejecutar
```bash
npm install
npx expo start      # Expo Go (Android / iOS)
npm run web
```
La versión web usa `expo-sqlite` sobre WebAssembly/OPFS y requiere aislamiento de origen cruzado (`Cross-Origin-Embedder-Policy` + `Cross-Origin-Opener-Policy`). En desarrollo las agrega `metro.config.js`; en alojamientos estáticos como GitHub Pages (`docs/`) las habilita `coi-serviceworker.js`.

## Expresiones de búsqueda
Las expresiones de uso común y sus códigos están en `src/data/searchPhrases.ts`. Después de cambiarlas o de actualizar los datos, `npm run check:search` (Node 22.18 o posterior) comprueba que cada código exista y que cada expresión lo encuentre.

## Actualizar los datos
La base `assets/cie11-mms-es.db` se genera desde el contenedor oficial de la OMS (requiere Docker y Node 22.13 o posterior):
```bash
docker run -p 80:80 -e acceptLicense=true -e include=2026-01_es whoicd/icd-api:2.6.0
node scripts/fetch-mms.mjs mms-es.jsonl
node scripts/build-mms-db.mjs mms-es.jsonl assets/cie11-mms-es.db
```
Al cambiar de versión, actualice también `DATABASE_NAME` en `src/services/catalog.ts` y los textos que mencionan la versión.

## Fuente y licencia de los datos
Clasificación Internacional de Enfermedades, 11.ª revisión (CIE-11), Organización Mundial de la Salud (OMS), 2026, https://icd.who.int. Licencia [CC BY-ND 3.0 IGO](https://icd.who.int/en/docs/ICD11-license.pdf): el contenido de la OMS no se puede modificar. La licencia MIT de este repositorio se aplica solo al código y a los recursos visuales propios.

La OMS no avala esta app. No es un producto médico: no diagnostica, trata, cura ni previene enfermedades, y no reemplaza el criterio profesional.

## Privacidad
La app no envía datos a nadie: los guardados y el historial quedan en el dispositivo. Política completa: https://ignabidon.github.io/cie11-manual-app/privacidad.html (se edita en `scripts/pwa/privacidad.html`).

## Instalar en el teléfono (sin consola, sin tiendas)

### Android: APK
1. En GitHub, entrá a **Releases** del repositorio y descargá `manual-cie11.apk` de la última versión.
2. Abrí el archivo descargado. Si Android lo pide, habilitá **«Instalar apps de origen desconocido»** para el navegador o el administrador de archivos que estés usando.
3. Tocá **Instalar**. La app trae la CIE-11 completa dentro y no necesita conexión.

Para generar un APK nuevo: pestaña **Actions → «Compilar APK Android» → Run workflow**. El APK se firma siempre con la misma clave (secretos `ANDROID_KEYSTORE_BASE64` y `ANDROID_KEYSTORE_PASSWORD`), así que cada versión se instala encima de la anterior sin perder los guardados.

### Android e iPhone: PWA
1. Abrí https://ignabidon.github.io/cie11-manual-app/ con Chrome (Android) o Safari (iPhone).
2. Esperá a que cargue la primera vez (descarga ~35 MB para quedar disponible sin conexión).
3. Android: menú ⋮ → **Instalar app**. iPhone: botón Compartir → **Añadir a pantalla de inicio**.

La versión web se regenera con `npx expo export --platform web --output-dir docs && node scripts/postprocess-pages.mjs`.
