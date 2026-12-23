# Manual CIE-11

App móvil (React Native + Expo + TypeScript) para consultar la CIE-11 completa en español, sin conexión.

## Funcionalidades
- Los 28 capítulos de la CIE-11 MMS 2026-01 (OMS), incluidos en la app.
- Búsqueda por código, diagnóstico, términos del índice y siglas frecuentes, sin importar los acentos.
- Navegación por todos los niveles de la clasificación.
- Ficha con definición, notas, inclusiones, exclusiones y referencias.
- Constructor de códigos compuestos (`&`, `/`) con los valores que admite cada código.
- Guardados e historial, tema claro y oscuro.

## Ejecutar
```bash
npm install
npx expo start      # Expo Go (Android/iOS)
npm run web
```
La versión web necesita las cabeceras `Cross-Origin-Embedder-Policy: credentialless` y `Cross-Origin-Opener-Policy: same-origin`. En desarrollo las agrega `metro.config.js`.

## Actualizar los datos
La base `assets/cie11-mms-es.db` se genera desde el contenedor oficial de la OMS (requiere Docker y Node 22.13 o posterior):
```bash
docker run -p 80:80 -e acceptLicense=true -e include=2026-01_es whoicd/icd-api:2.6.0
node scripts/fetch-mms.mjs mms-es.jsonl
node scripts/build-mms-db.mjs mms-es.jsonl assets/cie11-mms-es.db
```
Al cambiar de versión, actualice también `DATABASE_NAME` en `src/services/catalog.ts` y los textos que mencionan la versión.

## Fuente y licencia de los datos
Clasificación Internacional de Enfermedades, 11.ª revisión (CIE-11), Organización Mundial de la Salud (OMS), 2026, https://icd.who.int. Licencia [CC BY-ND 3.0 IGO](https://icd.who.int/en/docs/ICD11-license.pdf): el contenido no se puede modificar. La licencia de este repositorio se aplica solo al código.

La OMS no avala esta app. Es una herramienta de consulta y no reemplaza el criterio profesional.

`docs/index.html` es un prototipo anterior con una muestra de códigos sin validar.
