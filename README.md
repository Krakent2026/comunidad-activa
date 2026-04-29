# 🏢 ComunidadActiva — Fase I (MVP)

Implementación de la Fase I del roadmap descrito en
[`PROPUESTA_APP_COMUNIDAD.md`](../PROPUESTA_APP_COMUNIDAD.md).

## Funcionalidades incluidas

- **Auth + onboarding + roles** (Auth.js v5, credenciales con bcrypt). Roles soportados: presidente, vicepresidente, secretario, tesorero, propietario, inquilino, invitado.
- **Censo y perfil de comunidad**: viviendas, coeficientes, alta de miembros, aprobación por presidente, gestión de roles.
- **Incidencias** con flujo `Pendiente → Aprobada/Rechazada → En curso → Resuelta → Cerrada` y notificación automática a la junta y al creador.
- **Calendario de reuniones** con orden del día y **exportación ICS** (Google / Apple / Outlook).
- **Documentos**: subida (PDF/imagen/Word/TXT, máx 10 MB), categorías (acta, estatutos, contrato, seguro, otros), descarga y borrado por la junta.
- **Directorio de contactos** (presidente, administrador, conserje, emergencias, proveedores).
- **Notificaciones in-app** con contador, marcado masivo como leídas.
- **Finanzas** (extra Fase I solicitado):
  - Saldo de la cuenta de la comunidad visible para todos.
  - Movimientos de ingreso/gasto registrados por presidente o tesorero.
  - Emisión de **cuotas ordinarias** con reparto por coeficiente o partes iguales.
  - **Derramas extraordinarias** con reparto por coeficiente, fraccionables en N pagos y referencia al acta de aprobación.
  - Marcado de cuotas como pagadas (genera movimiento de ingreso conciliado).
  - Vista por vivienda de cuotas pendientes/pagadas.

## Stack

- Next.js 15 (App Router, Server Actions)
- Prisma 5 + SQLite (en producción, cambiar `provider` a `postgresql`)
- Auth.js v5 (NextAuth) — credenciales
- TailwindCSS 3
- TypeScript estricto
- Validaciones con Zod

## Puesta en marcha

```bash
cd comunidad-activa
npm install
npm run db:push      # crea el esquema en SQLite (prisma/dev.db)
npm run db:seed      # carga datos de demostración
npm run dev          # http://localhost:3000
```

### Usuarios demo

| Email                | Contraseña | Rol          |
|----------------------|------------|--------------|
| presi@demo.com       | demo1234   | Presidente   |
| tesorero@demo.com    | demo1234   | Tesorero     |
| vecina@demo.com      | demo1234   | Propietaria  |

## Estructura

```
prisma/schema.prisma     # Modelo de datos
src/lib/                 # auth, prisma, permissions, notify, ics
src/app/(auth)/          # login + register
src/app/onboarding/      # alta/elección de comunidad
src/app/(app)/           # zona protegida
  ├── dashboard
  ├── comunidad          # censo + miembros + aprobaciones
  ├── incidencias
  ├── calendario         # + ruta /[id]/ics para exportar ICS
  ├── documentos
  ├── directorio
  ├── finanzas           # saldo + cuotas + derramas
  └── notificaciones
src/middleware.ts        # protección de rutas
```

## Decisiones de diseño

- **SQLite en dev** para arrancar sin dependencias externas; el cambio a Postgres es de una línea (`provider = "postgresql"`) cuando se quiera escalar.
- **Server Actions** en vez de API REST: menos boilerplate, formularios HTML progresivos.
- **Notificaciones in-app** como base; el conector push (FCM/APNs) entra en Fase IV.
- **Almacenamiento de archivos** en `/public/uploads/<comunidadId>` con nombres aleatorios (12 bytes hex). En producción se cambia a S3/MinIO.
- **Permisos** centralizados en `src/lib/permissions.ts` (`isJunta`, `isPresidente`, `isPresidenteOTesorero`).

## Lo que NO entra en Fase I (siguiente: Fase II/III/IV)

- Foro, chat, eventos, ayuda vecinal (Fase II).
- Votaciones telemáticas con eIDAS y rotación de presidente (Fase III).
- Conciliación bancaria PSD2 e integración con ERPs (Fase IV).
- Marketplace, ComuBot IA, white-label (Fase V).

## Seguridad — buenas prácticas aplicadas

- Cookies httpOnly de Auth.js, sesión JWT con secret en `.env`.
- Hash bcrypt (10 rondas) para contraseñas.
- Validación con Zod en todas las server actions.
- Comprobación de pertenencia a comunidad en cada operación.
- Whitelist de mimetypes y límite de tamaño en subida de archivos.
- Nombres de archivo aleatorios (no se confía en el nombre del cliente).

> **Cambia `AUTH_SECRET` en `.env` antes de desplegar a producción.**
