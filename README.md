# Manual CIE-11

App móvil (React Native + Expo + TypeScript) para consultar el manual de la CIE-11 (OMS): capítulos, bloques, diagnósticos, definiciones, inclusiones, exclusiones, sinónimos y postcoordinación.

## Funcionalidades (prototipo inicial)
- Búsqueda por código o término clínico (sin acentos), filtro por capítulo.
- Explorador de los 28 capítulos (01–26, V, X) con jerarquía bloque → categoría → subcategoría.
- Ficha diagnóstica: definición, notas de codificación, exclusiones navegables, constructor de clústeres (`&`, `/`).
- Favoritos e historial persistentes, tema claro/oscuro.
- Modo híbrido: catálogo local offline + API oficial ICD-11 de la OMS (https://icd.who.int/icdapi).

## Ejecutar
```bash
npm install
npx expo start      # Expo Go (Android/iOS)
npm run web
```

## Aviso
El catálogo local es una **muestra representativa** y debe validarse contra la CIE-11 oficial antes de uso clínico. Para acceder al manual completo configure sus credenciales de la API de la OMS en la pestaña «OMS API» (o use un proxy propio para no exponer el secreto). Contenido CIE-11 © OMS.

## Próximos pasos
Importar el MMS completo (ICD-API/linearización) a SQLite, árbol jerárquico completo, tests, EAS Build.
