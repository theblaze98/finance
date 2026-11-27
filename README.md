# Finanzas VE

Aplicación móvil de finanzas personales para Venezuela, **100 % offline**, construida con Ionic + React + TypeScript estricto + Vite + Capacitor + SQLite local.

No usa React Native, Expo, Firebase, Supabase ni servicios backend. Todos los datos viven en SQLite dentro del dispositivo.

## Requisitos previos

- Node.js 20+ (se instaló Node 26 en este equipo)
- JDK 21 (obligatorio; Capacitor 7 compila con `sourceCompatibility 21`)
- Android SDK (Android Studio) con plataforma Android 35 y build-tools
- Gradle incluido en `android/` (`gradlew`)

## Comandos

```powershell
npm install
npm test              # 17 pruebas de lógica financiera y SQLite
npm run build         # TypeScript estricto + Vite
npm run dev           # desarrollo en navegador (SQLite via sql.js, persistencia local)

# APK debug
npm run cap:sync      # build + cap sync android
cd android
.\gradlew assembleDebug
# Resultado: android\app\build\outputs\apk\debug\app-debug.apk

# O abrir en Android Studio
npm run cap:open
```

> La carpeta `android/` ya fue generada con `npx cap add android` y sincronizada.

## CI

`.github/workflows/ci.yml` se ejecuta en cada push y pull request:

- Instala dependencias con `npm ci`.
- Verifica que el manifiesto de Android no solicite permiso `INTERNET`.
- Ejecuta `npm test`.
- Compila con `npm run build` (TypeScript estricto + Vite).
- Sincroniza los assets web con Android mediante `npx cap sync android`.
- Sube `dist/` como artefacto.

El mismo workflow compila el APK debug en cada ejecución: usa JDK 21, Android SDK 35, ejecuta `assembleDebug` y sube `app-debug.apk` como artefacto.

## Funcionalidades

- Carteras múltiples (USD/VES): crear, editar, archivar, eliminar solo si no tienen movimientos.
- Ingresos, gastos y ajustes de saldo con historial completo, filtros y búsqueda.
- Tasa manual USD→VES con historial inmutable. Cambiarla **nunca** modifica registros históricos.
- Transferencias entre carteras (incluso con distinta moneda) en transacción SQLite atómica, con tasa aplicada y snapshot de la tasa manual.
- Dashboard: patrimonio consolidado, saldos USD/VES, ingresos/gastos del mes, balance, resumen de carteras, últimos movimientos y 3 gráficos (Recharts).
- Estadísticas: resúmenes diarios/semanales/mensuales, comparación ingresos vs. gastos, gastos por categoría.
- Ajustes: moneda de visualización, moneda por defecto, tema claro/oscuro/sistema, categorías, exportar/importar copias de seguridad (JSON validado con Zod) y restablecimiento confirmado.
- Navegación inferior con 5 pestañas, diseño mobile-first y tema claro/oscuro.

## Integridad financiera

- Importes almacenados como `INTEGER` en unidades menores (céntimos); tasas como `TEXT` decimal. Aritmética con `big.js`: **sin punto flotante**.
- `transactions.amount_minor` siempre con signo: `saldo = saldo_inicial + SUM(movimientos)`. No hay saldo cacheado que pueda desincronizarse.
- Operaciones multitabla envueltas en transacciones SQLite (`BEGIN`/`COMMIT`/`ROLLBACK`).
- Ajustes de saldo registrados como movimientos `adjustment`, nunca como edición silenciosa.
- Transferencias excluidas de las estadísticas de ingresos/gastos.
- Verificación de integridad (`verifyIntegrity`) tras importar backups y en pruebas.
- Migraciones versionadas con `PRAGMA user_version` + tabla `schema_migrations`.

## Arquitectura

```
src/
├── components/    componentes reutilizables
├── pages/         5 pantallas
├── layouts/       navegación IonTabs
├── features/      dominios (wallets, transactions, transfers, rates, dashboard, statistics, settings)
├── store/         Zustand (sin persistir datos financieros en memoria)
├── database/      conexión, migraciones, adaptadores Capacitor/web, reconciliación
├── repositories/  acceso a datos SQLite parametrizado
├── services/      reglas de negocio y transacciones
├── schemas/       Zod (formularios y backup)
├── hooks/         useZodForm, useTheme
├── utils/         dinero, fechas, IDs
├── types/         dominio + filas SQLite
└── theme/         tokens de tema claro/oscuro
```

El adaptador Capacitor usa `@capacitor-community/sqlite` y es el único en la APK. El adaptador `sql.js` existe solo para desarrollo en navegador y para las pruebas de Vitest.

## Esquema de base de datos (v1)

- `wallets`, `categories`, `exchange_rates`, `settings`, `transactions`, `transfers`, `schema_migrations`.
- Vista `v_wallet_balances` calcula el saldo desde el saldo inicial y los movimientos.
- Índices por cartera+fecha, fecha, tipo, categoría, transferencia y tasa.
- FK con `ON DELETE RESTRICT` en carteras y `ON DELETE CASCADE` para las patas de transferencia; `PRAGMA foreign_keys = ON` en cada conexión.

La descripción completa del diseño y las reglas de integridad se presentaron antes de la implementación y quedan reflejadas en este documento.
