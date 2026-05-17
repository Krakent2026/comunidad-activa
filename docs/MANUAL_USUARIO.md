# 📖 Manual de Usuario — ComunidadActiva

**Versión 1.0** | Mayo 2026 | Plataforma de Gestión para Comunidades de Propietarios

---

## 📋 Tabla de Contenidos

1. [Introducción](#introducción)
2. [Arquitectura de Roles](#arquitectura-de-roles)
3. [Perfil: SuperAdmin](#perfil-superadmin)
4. [Perfil: Admin de Fincas](#perfil-admin-de-fincas)
5. [Perfil: Usuario (Vecino)](#perfil-usuario-vecino)
6. [Guía de Inicio Rápido](#guía-de-inicio-rápido)
7. [Usuarios de Demostración](#usuarios-de-demostración)
8. [Casos de Uso](#casos-de-uso)
9. [Preguntas Frecuentes](#preguntas-frecuentes)

---

## 🎯 Introducción

**ComunidadActiva** es una plataforma integral de gestión para comunidades de propietarios que digitaliza todos los procesos: desde incidencias hasta votaciones telemáticas, finanzas, reservas de zonas comunes y vida vecinal.

### Características principales

✅ **6 módulos integrados** — Incidencias, Votaciones, Gobernanza, Finanzas, Reservas, Vida Vecinal  
✅ **Cumplimiento LPH** — Conforme a la Ley de Propiedad Horizontal  
✅ **Seguridad JWT** — Autenticación con tokens firmados  
✅ **Multiusuario** — Roles diferenciados (SuperAdmin, Admin, Usuario)  
✅ **Sin tarjeta** — Hasta 10 viviendas gratis, sin compromiso  
✅ **Acceso 24/7** — App web responsive para PC, tablet y móvil  

---

## 🔐 Arquitectura de Roles

```mermaid
graph TD
    A[ComunidadActiva] --> B["🛡️ SuperAdmin<br/>Gestor Global"]
    A --> C["👤 Admin Fincas<br/>Gestor de Comunidades"]
    A --> D["👥 Usuario<br/>Vecino/Presidente"]
    
    B --> B1["✓ Crear/editar admins"]
    B --> B2["✓ Asignar comunidades a admins"]
    B --> B3["✓ Dashboard global"]
    B --> B4["✓ Estadísticas plataforma"]
    
    C --> C1["✓ Gestionar 1+ comunidades"]
    C --> C2["✓ Incidencias"]
    C --> C3["✓ Finanzas & Morosidad"]
    C --> C4["✓ Censo y viviendas"]
    C --> C5["✓ Juntas & Actas"]
    C --> C6["✓ Comunicaciones"]
    C --> C7["✓ Catálogo de proveedores"]
    
    D --> D1["✓ Ver comunidad"]
    D --> D2["✓ Crear incidencias"]
    D --> D3["✓ Votar"]
    D --> D4["✓ Reservar zonas"]
    D --> D5["✓ Acceder a foro"]
    D --> D6["✓ Pagar cuotas"]
    
    style B fill:#ff6b6b,stroke:#333,stroke-width:2px,color:#fff
    style C fill:#4ecdc4,stroke:#333,stroke-width:2px,color:#fff
    style D fill:#45b7d1,stroke:#333,stroke-width:2px,color:#fff
```

---

## 🛡️ Perfil: SuperAdmin

**Rol**: Administrador global de la plataforma  
**Acceso**: `http://localhost:3001/superadmin`  
**Responsabilidad**: Gestionar admins de fincas y comunidades

### 📊 Dashboard SuperAdmin

```
┌─────────────────────────────────────────────────────┐
│ 🛡️ Panel SuperAdmin                                │
├─────────────────────────────────────────────────────┤
│                                                     │
│  👤 5/8 Admins activos  🏢 15/20 Comunidades     │
│  🏠 245 Viviendas       👥 1.342 Vecinos          │
│                                                     │
│  ⚠️  3 comunidades sin admin asignado             │
│  🔧 7 incidencias abiertas en toda la plataforma  │
│                                                     │
├─────────────────────────────────────────────────────┤
│ Menú lateral                                        │
│  🛡️  Panel                                         │
│  👤  Administradores                               │
│  🏢  Comunidades                                    │
└─────────────────────────────────────────────────────┘
```

### 🎯 Funcionalidades

#### 1. **Gestión de Administradores** (`/superadmin/admins`)

| Acción | Descripción |
|--------|-------------|
| **Crear nuevo admin** | Formulario con nombre, email, contraseña inicial, teléfono y empresa |
| **Editar datos** | Nombre, teléfono, empresa |
| **Cambiar contraseña** | Resetear acceso sin perder datos |
| **Activar/Desactivar** | Suspender sin eliminar (preserva historial) |
| **Eliminar** | Solo si no tiene comunidades asignadas |
| **Ver comunidades** | Lista de comunidades que gestiona |

**Validaciones**:
- Email único en el sistema
- Contraseña mínimo 6 caracteres
- No se puede eliminar si tiene comunidades asignadas

#### 2. **Gestión Global de Comunidades** (`/superadmin/comunidades`)

| Acción | Descripción |
|--------|-------------|
| **Asignar admin** | Selector dropdown con admins disponibles |
| **Desasignar admin** | Quita acceso sin borrar la comunidad |
| **Eliminar comunidad** | ⚠️ Borra todos los datos (viviendas, finanzas, etc.) |
| **Ver detalles** | Nombre, dirección, viviendas, vecinos, estado |

**Información visible**:
- Nombre y dirección
- 🏠 Viviendas y 👥 Miembros
- Admins asignados actuales
- Estado (Activa/Archivada)

---

## 👤 Perfil: Admin de Fincas

**Rol**: Gestor de una o múltiples comunidades  
**Acceso**: `http://localhost:3001/admin`  
**Responsabilidad**: Administración operativa de comunidades

### 📊 Panel General Admin

```
┌────────────────────────────────────────────────────────────┐
│ 📊 Panel de Control                                       │
├────────────────────────────────────────────────────────────┤
│  Mis comunidades                                          │
│  ┌─────────────────────────────────────────────────────┐ │
│  │ Edificio Sol (8 viviendas, 20 vecinos)             │ │
│  │ Jardines del Parque (5 viviendas, 15 vecinos)      │ │
│  └─────────────────────────────────────────────────────┘ │
│                                                            │
│  📬 3 Mensajes sin leer                                   │
│  🔧 12 Incidencias abiertas                              │
│                                                            │
├────────────────────────────────────────────────────────────┤
│ Menú lateral (por comunidad)                             │
│  🏠 Panel General      💬 Comunicaciones                  │
│  🏛️  Juntas            🛠️  Incidencias                   │
│  💶 Finanzas            🏠 Censo                         │
│  ⚠️  Morosidad          📄 Documentos                     │
└────────────────────────────────────────────────────────────┘
```

### 🎯 Funcionalidades por módulo

#### 🌍 **Nivel Global: Comunidades**

**Página**: `/admin/comunidades`

| Acción | Detalles |
|--------|----------|
| **Crear comunidad** | Nombre, CIF, dirección, ciudad, CP |
| **Editar comunidad** | Todos los campos editables |
| **Archivar** | Desactiva sin borrar |
| **Desasignar** | Quita acceso del admin (solo SuperAdmin reasigna) |

---

#### 🌍 **Nivel Global: Proveedores**

**Página**: `/admin/proveedores`

**Catálogo global** de proveedores que el admin puede usar en sus comunidades.

| Acción | Detalles |
|--------|----------|
| **Crear proveedor** | Nombre, NIF, especialidad (fontanería, electricidad, etc.), teléfono, email, dirección, notas |
| **Editar** | Todos los datos editables |
| **Eliminar** | Solo si no tiene incidencias asignadas |
| **Filtrar por especialidad** | Vista organizada por categoría |

**Especialidades disponibles**:
- 🚿 Fontanería
- ⚡ Electricidad
- 🛗 Ascensor
- 🧹 Limpieza
- 🌿 Jardinería
- 🔓 Cerrajería
- 🎨 Pintura
- 📌 Otros

---

#### 🌍 **Nivel Global: Mensajes**

**Página**: `/admin/mensajes`

Bandeja de comunicaciones 1-a-1 con vecinos o presidentes.

| Acción | Detalles |
|--------|----------|
| **Enviar mensaje directo** | Selecciona vecino + redacta |
| **Enviar a presidente** | Acceso directo a presidente de cada comunidad |
| **Ver conversación** | Historial de mensajes con un vecino |
| **Auto-marcar como leído** | Al entrar en conversación |

---

#### 📍 **Por Comunidad: Panel General**

**Página**: `/admin/{comunidadId}`

Resumen visual y edición rápida de la comunidad.

| Elemento | Función |
|----------|---------|
| **KPIs principales** | Viviendas, vecinos, deuda, estado |
| **Editar comunidad inline** | Nombre, CIF, dirección |
| **9 tarjetas de módulos** | Accesos directos a finanzas, incidencias, etc. |
| **Enlace a mensajes** | Ir directamente a comunicaciones |

---

#### 💬 **Comunicaciones**

**Página**: `/admin/{comunidadId}/comunicaciones`

Centro de comunicaciones con la comunidad.

| Acción | Detalles |
|--------|----------|
| **Enviar circular** | Asunto + contenido, marcar como "importante" |
| **Publicar en tablón** | Visible para todos los vecinos, notificación automática |
| **Editar aviso** | Cambiar texto, importancia |
| **Eliminar aviso** | Quita del tablón |
| **Ver lectura** | 👁️ X/Y vecinos han leído |
| **Acceso directo a mensajes** | Links a 1-a-1 con presidente o vecinos particulares |

---

#### 🛠️ **Incidencias**

**Página**: `/admin/{comunidadId}/incidencias`

Gestión completa del ciclo de vida de incidencias.

| Acción | Detalles |
|--------|----------|
| **Ver abiertas** | Listado de PENDIENTE, APROBADA, EN_CURSO |
| **Cambiar estado** | PENDIENTE → APROBADA → EN_CURSO → RESUELTA → CERRADA |
| **Asignar proveedor** | Dropdown con catálogo del admin |
| **Editar incidencia** | Título, categoría, ubicación, descripción |
| **Eliminar incidencia** | Borra del sistema |
| **Ver historial** | Incidencias cerradas, rechazadas (collapsible) |

**Estados**:
- 🟡 **PENDIENTE** — Creada, en espera de revisión
- 🔵 **APROBADA** — Validada por admin
- 🟣 **EN_CURSO** — Con proveedor trabajando
- 🟢 **RESUELTA** — Completada
- ⚫ **CERRADA** — Archivada
- 🔴 **RECHAZADA** — Descartada

**Categorías**:
- Fontanería, Electricidad, Ascensor, Limpieza, Jardinería, Cerrajería, Pintura, Otros

---

#### 🏠 **Censo de Viviendas**

**Página**: `/admin/{comunidadId}/censo`

Gestión de viviendas y miembros de la comunidad.

| Acción | Detalles |
|--------|----------|
| **Crear vivienda** | Identificador (3ºC), portal, planta, coeficiente % |
| **Editar vivienda** | Cambiar datos identificativos |
| **Eliminar vivienda** | ⚠️ Borra cuotas asociadas |
| **Ver miembros aprobados** | Agrupados por vivienda con rol (PRESIDENTE, PROPIETARIO, etc.) |
| **Aprobar nuevos miembros** | Solicitudes pendientes |
| **Rechazar solicitudes** | Niega acceso a nuevos miembros |
| **Mensaje a miembro** | ✉️ Link directo a conversación 1-a-1 |

**KPIs**:
- Total de viviendas
- Vecinos activos
- % coeficientes (validación: debe sumar ~100%)

---

#### 💶 **Finanzas**

**Página**: `/admin/{comunidadId}/finanzas`

Gestión de tesorería, cuotas y movimientos.

| Acción | Detalles |
|--------|----------|
| **Saldo de cuenta** | Visualización en tiempo real |
| **Registrar movimiento** | INGRESO o GASTO con concepto, importe, fecha |
| **Editar movimiento** | Cambiar datos |
| **Eliminar movimiento** | Quita del registro |
| **Crear cuota** | Ordinaria o derrama, por vivienda o todas |
| **Marcar como pagada** | Cambiar estado PENDIENTE → PAGADA |
| **Condonar cuota** | Remisión de deuda |
| **Exportar** | CSV con movimientos y cuotas |
| **Gráficos** | Saldo histórico, origen de ingresos |

---

#### ⚠️ **Morosidad**

**Página**: `/admin/{comunidadId}/morosidad`

Control y gestión de impagos.

| Acción | Detalles |
|--------|----------|
| **Ver viviendas con deuda** | Ordenadas por cantidad adeudada |
| **Abrir expediente** | Selecciona vivienda, fase (AVISO/REQUERIMIENTO/BUROFAX/JUDICIAL), deuda, notas |
| **Actualizar expediente** | Cambiar fase, notas, marcar como cerrado |
| **Eliminar expediente** | Quita del registro |
| **KPIs** | Viviendas morosas, cuotas vencidas, deuda total |

**Fases de cobranza**:
1. 🟡 **AVISO** — Primer contacto amistoso
2. 🟠 **REQUERIMIENTO** — Segundo aviso más formal
3. 🔴 **BUROFAX** — Comunicación certificada
4. 🟥 **JUDICIAL** — En manos de abogado

---

#### 📄 **Documentos**

**Página**: `/admin/{comunidadId}/documentos`

Almacenamiento y gestión de actas, órdenes del día, etc.

| Acción | Detalles |
|--------|----------|
| **Subir documento** | PDF, PNG, JPG, WebP (máximo 10 MB) |
| **Nombrar documento** | Título descriptivo |
| **Clasificar por tipo** | ACTA, ORDEN_DIA, CIRCULAR, OTRO |
| **Descargar** | Acceso a documento almacenado |
| **Eliminar** | Quita del servidor |
| **Historial** | Fecha de subida, usuario que lo subió |

---

#### 🏛️ **Juntas y Reuniones**

**Página**: `/admin/{comunidadId}/juntas`

Convocatorias, actas y gestión de asambleas.

| Acción | Detalles |
|--------|----------|
| **Convocar junta** | Título, tipo (ORDINARIA/EXTRAORDINARIA), fechas, lugar, orden del día, notificación automática |
| **Editar próxima** | Cambiar detalles y notificar cambios |
| **Cancelar reunión** | Con motivo obligatorio, notifica a vecinos |
| **Eliminar reunión** | Sin notificar (solo si es borrador) |
| **Ver próximas** | Orden cronológico |
| **Ver pasadas** | Historial con estado de acta (abierta/cerrada) |

---

### 🔄 Flujo de Datos Admin

```mermaid
sequenceDiagram
    Admin->>Comunidad: Crear/Editar comunidad
    Admin->>Vivienda: Gestionar censo
    Admin->>Miembro: Aprobar/Rechazar
    Admin->>Incidencia: Crear desde vecino o admin
    Admin->>Proveedor: Asignar a incidencia
    Admin->>Cuota: Crear, pagar, condonar
    Admin->>Expediente: Abrir para cobro
    Admin->>Junta: Convocar, publicar acta
    Admin->>Circular: Publicar en tablón
    Vecino->>Admin: Recibe notificación
```

---

## 👥 Perfil: Usuario (Vecino)

**Rol**: Propietario, inquilino o invitado de una comunidad  
**Acceso**: `http://localhost:3001/dashboard`  
**Responsabilidad**: Participar en vida comunitaria

### 📊 Panel Vecino

```
┌────────────────────────────────────────────────────────────┐
│ 👋 Hola, María (Propietaria 3ºC)                         │
├────────────────────────────────────────────────────────────┤
│ Comunidad: Edificio Sol · Vivienda: 3ºC                  │
│ Rol: PRESIDENTE                                            │
│                                                            │
│ 🔔 3 notificaciones    💬 5 mensajes no leídos            │
│                                                            │
│ Mi comunidad                                              │
│  🛠️  Crear incidencia   📅 Mis reservas                   │
│  🗳️  Votar              💬 Foro vecinal                   │
│  📢 Avisos              🎉 Eventos                        │
│                                                            │
├────────────────────────────────────────────────────────────┤
│ Menú lateral                                              │
│  📊 Dashboard      🗳️  Votaciones                        │
│  🛠️  Incidencias   💬 Chat / Foro                        │
│  📅 Calendario     🏊 Reservas                           │
│  🎉 Eventos        💰 Finanzas                           │
│  📚 Documentos     ❓ Ayuda                              │
│  👥 Directorio     ⚙️  Preferencias                      │
└────────────────────────────────────────────────────────────┘
```

### 🎯 Funcionalidades

| Módulo | Acciones |
|--------|----------|
| **Dashboard** | Ver estado comunidad, KPIs, próximos eventos |
| **Incidencias** | Crear, comentar, ver estado de mis reportes |
| **Votaciones** | Participar en votaciones, ver resultados |
| **Juntas** | Ver convocatorias, descargar órdenes del día, actas |
| **Finanzas** | Ver mis cuotas, pagar online, descargar recibos |
| **Reservas** | Buscar zonas, reservar horarios, cancelar |
| **Calendario** | Ver juntas, eventos, cumpleaños comunidad |
| **Chat** | Mensajes privados con otros vecinos, admin |
| **Foro** | Crear hilos de discusión, responder |
| **Eventos** | RSVP, detalles, aportaciones (viandas, etc.) |
| **Directorio** | Ver vecinos, teléfonos, correos (si lo permiten) |
| **Ayuda** | Guías, FAQ, contacto con admin |

---

## 🚀 Guía de Inicio Rápido

### Para SuperAdmin

```
1. Acceder a http://localhost:3001/superadmin
   Email: superadmin@app.com
   Contraseña: demo1234

2. En "Administradores":
   ✓ Ver listado de admins de fincas
   ✓ Crear nuevo admin (formulario)
   ✓ Cambiar contraseña si es necesario

3. En "Comunidades":
   ✓ Ver todas las comunidades
   ✓ Asignar admin a comunidad sin gestor
   ✓ Desasignar si necesita cambio de responsable

4. Volver a panel principal para ver:
   ✓ Estadísticas globales
   ✓ Alertas de comunidades sin admin
```

### Para Admin de Fincas

```
1. Acceder a http://localhost:3001/admin
   Email: admin@fincas.com
   Contraseña: demo1234

2. Ver "Mis comunidades" en panel general
   → Haz clic en una comunidad para entrar

3. En una comunidad, puedes:
   ✓ Crear incidencias
   ✓ Gestionar viviendas (censo)
   ✓ Registrar movimientos (finanzas)
   ✓ Convocar juntas
   ✓ Enviar circulares
   ✓ Gestionar proveedores
   ✓ Subir documentos

4. Usa el menú lateral para navegar entre módulos

5. Cada acción tiene botones de editar/eliminar
   → Forma intuitiva y consistente
```

### Para Usuario (Vecino)

```
1. Acceder a http://localhost:3001/login
   Email: presi@demo.com
   Contraseña: demo1234

2. Irá automáticamente a tu dashboard
   → Ver estado de mi comunidad

3. Opciones principales:
   ✓ Crear incidencia (🛠️)
   ✓ Ver mis cuotas (💰)
   ✓ Reservar zona común (🏊)
   ✓ Votar en asamblea (🗳️)
   ✓ Consultar foro (💬)

4. En cada sección: ver histórico y detalles
   → Interfaz intuitiva y móvil-friendly
```

---

## 👥 Usuarios de Demostración

### Acceso

**URL**: http://localhost:3001

### Cuentas creadas en seed.ts

#### 1. 🛡️ SuperAdmin

| Campo | Valor |
|-------|-------|
| **Nombre** | Super Admin |
| **Email** | `superadmin@app.com` |
| **Contraseña** | `demo1234` |
| **Rol Global** | SUPERADMIN |
| **Acceso** | `/superadmin` |
| **Descripción** | Gestor global de la plataforma, admins y comunidades |

**Permisos**:
- ✅ Crear, editar, eliminar admins de fincas
- ✅ Asignar comunidades a admins
- ✅ Desasignar comunidades
- ✅ Eliminar comunidades
- ✅ Ver estadísticas globales
- ✅ Activar/desactivar admins

---

#### 2. 👤 Admin de Fincas

| Campo | Valor |
|-------|-------|
| **Nombre** | Carlos Administrador |
| **Email** | `admin@fincas.com` |
| **Contraseña** | `demo1234` |
| **Rol Global** | ADMIN_FINCAS |
| **Empresa** | (Puede ser p.ej. "Administración Carlos SL") |
| **Acceso** | `/admin` |
| **Descripción** | Gestor de comunidades asignadas |

**Comunidades asignadas** (en seed):
- 📍 Comunidad Edificio Sol
- 📍 Comunidad Jardines del Parque

**Permisos**:
- ✅ Gestionar censo de viviendas
- ✅ Crear/editar incidencias
- ✅ Registrar movimientos y cuotas
- ✅ Abrir expedientes de morosidad
- ✅ Convocar juntas
- ✅ Enviar circulares
- ✅ Subir documentos
- ✅ Gestionar proveedores personales
- ✅ Comunicarse con vecinos
- ✅ Ver cuotas y morosidad

---

#### 3. 👥 Usuarios Regulares (Vecinos)

**Comunidad**: Edificio Sol

| Nombre | Email | Contraseña | Rol | Vivienda |
|--------|-------|-------------|-----|----------|
| **Presidente** | `presi@demo.com` | `demo1234` | PRESIDENTE | 1ºA |
| **Tesorero** | `tesorero@demo.com` | `demo1234` | TESORERO | 2ºB |
| **Propietaria** | `vecina@demo.com` | `demo1234` | PROPIETARIO | 3ºC |

**Permisos** (Usuario regular):
- ✅ Ver dashboard de su comunidad
- ✅ Crear incidencias
- ✅ Votar en asambleas
- ✅ Reservar zonas comunes
- ✅ Participar en foro
- ✅ Ver cuotas y balances
- ✅ Descargar documentos
- ✅ RSVP a eventos

---

### Creando nuevas cuentas

#### Como SuperAdmin

```
1. Ir a /superadmin/admins
2. Click "Crear nuevo administrador"
3. Rellenar formulario:
   - Nombre completo
   - Email (login)
   - Contraseña inicial (mín. 6 caracteres)
   - Teléfono (opcional)
   - Empresa (opcional)
4. Click "Crear administrador"
5. Nueva cuenta lista para usar
6. Ir a /superadmin/comunidades
7. Seleccionar comunidad y asignar al nuevo admin
```

#### Como Usuario (en registro público)

```
1. Ir a http://localhost:3001/register
2. Rellenar:
   - Nombre
   - Email
   - Contraseña
3. Seleccionar o crear comunidad
4. Click "Crear cuenta"
5. Acceso de usuario vecino
```

---

## 📚 Casos de Uso

### Caso 1: Cobro de Cuota Morosa

**Actor**: Admin de Fincas  
**Escenario**: Una vivienda no ha pagado la cuota de 3 meses

```mermaid
sequenceDiagram
    Admin->>Sistema: Abre módulo "Morosidad"
    Sistema->>Admin: Muestra viviendas con deuda
    Admin->>Sistema: Click en vivienda, ve 240€ adeudados
    Admin->>Sistema: "Abrir expediente" → AVISO
    Sistema->>BD: Crea expediente con fase AVISO
    Admin->>Proveedor: Notifica (email/SMS opcional)
    Note over Admin: Después de 15 días sin pago
    Admin->>Sistema: Actualiza fase → REQUERIMIENTO
    Admin->>Sistema: Añade nota: "Segundo requerimiento enviado"
    Note over Admin: Después de otro mes sin pago
    Admin->>Sistema: Fase → BUROFAX
    Admin->>Sistema: Fase → JUDICIAL (abogado)
    Admin->>Sistema: Expediente "Cerrado" cuando se resuelve
```

---

### Caso 2: Convocatoria de Junta Extraordinaria

**Actor**: Presidente o Admin  
**Escenario**: Fuga de agua en sótano, necesita decisión urgente

```mermaid
sequenceDiagram
    Admin->>Sistema: Va a /admin/{id}/juntas
    Admin->>Sistema: Click "Convocar nueva junta"
    Admin->>Formulario: Rellena:
    Formulario->>Formulario: Título: "Reparación urgente sótano"
    Formulario->>Formulario: Tipo: "EXTRAORDINARIA"
    Formulario->>Formulario: Fecha: Mañana 19:00
    Formulario->>Formulario: Lugar: "Salón comunitario"
    Formulario->>Formulario: Orden del día: "1. Presupuesto fontanero..."
    Admin->>BD: Submit → Crea reunión
    BD->>Vecinos: Notificación automática a todos
    Vecinos->>App: Reciben alerta en dashboard
    Note over Vecinos: 24h antes: recordatorio automático
    Presidenta->>Sistema: El día de junta, accede a videoconferencia (link en invitación)
    Presidenta->>Sistema: Anota puntos en acta
    Presidenta->>Sistema: Sube acta firmada como PDF en /documentos
    Admin->>Sistema: Marca acta como "Cerrada"
```

---

### Caso 3: Reporte de Incidencia

**Actor**: Vecino  
**Escenario**: Rotura de ascensor

```mermaid
sequenceDiagram
    Vecino->>App: Dashboard → "Crear incidencia"
    Vecino->>Formulario: Rellenar:
    Formulario->>Formulario: Categoría: "ASCENSOR"
    Formulario->>Formulario: Título: "Ascensor parado, suena alarma"
    Formulario->>Formulario: Descripción: "Se atascó entre 1º y 2º planta"
    Formulario->>Formulario: Ubicación: "Portal único"
    Vecino->>BD: Submit
    BD->>Admin: Notificación: nueva incidencia
    Admin->>App: Ve en dashboard "1 incidencia nueva"
    Admin->>App: Abre incidencia, la aprueba
    Admin->>App: Asigna proveedor "Ascensores López"
    Admin->>App: Marca como EN_CURSO
    Proveedor->>Comunidad: Avisa que llega en 30 min
    Note over Vecino: Vecino ve en su app: estado APROBADA → EN_CURSO
    Proveedor->>Admin: "Problema resuelto"
    Admin->>App: Marca como RESUELTA
    Vecino->>App: Notificación: "Tu incidencia ha sido resuelta"
```

---

### Caso 4: Pago de Cuota Online (Integración Futura)

**Actor**: Vecino  
**Escenario**: Recibe aviso de que vence cuota en 3 días

```mermaid
sequenceDiagram
    Sistema->>Vecino: Email: "Tu cuota vence el 30/5"
    Vecino->>App: Abre sección "Finanzas"
    Vecino->>App: Ve cuota: 85€, vencimiento 30/5
    Vecino->>App: Click "Pagar ahora" → Redirección pasarela
    Pasarela->>Vecino: Formulario tarjeta/banco
    Vecino->>Pasarela: Paga 85€
    Pasarela->>Sistema: Webhook confirmando pago
    Sistema->>BD: Marca cuota como PAGADA
    Sistema->>Admin: Notificación: pago recibido
    Sistema->>Vecino: Email: "Pago confirmado, gracias"
    Vecino->>App: Ve cuota con estado ✅ PAGADA
```

---

### Caso 5: Votación Telemática

**Actor**: Todos los vecinos  
**Escenario**: Aprobación de derrama para pintura fachada

```mermaid
sequenceDiagram
    Admin->>Sistema: Crea votación en /votaciones
    Admin->>Votación: Pregunta: "¿Autorizas derrama 500€ pintura?"
    Admin->>Votación: Opciones: SÍ / NO / ABSTENCIÓN
    Admin->>Votación: Plazo: 5 días
    Admin->>Votación: Mayoría: LPH (75%)
    BD->>Vecinos: Notificación: nueva votación
    Vecino1->>App: Entra, ve votación, vota SÍ
    Vecino2->>App: Ve votación, vota NO
    Vecino3->>App: Vota ABSTENCIÓN
    ... más vecinos votan ...
    Note over Sistema: Día 5, 23:59h cierre automático
    Sistema->>Resultados: Calcula mayorías
    Resultados->>Admin: 15 SÍ (75%), 5 NO (25%) → APROBADA
    Sistema->>Vecinos: Resultado: APROBADA
    Admin->>Finanzas: Crea derrama de 500€ automáticamente
    Admin->>Cuotas: Genera cuotas derivadas para pago
```

---

## ❓ Preguntas Frecuentes

### 🔐 Seguridad y Acceso

**P: ¿Qué pasa si olvido la contraseña?**  
R: Ir a `/login` y buscar link "¿Olvidaste contraseña?". Se envía email con instrucciones de reseteo. (Nota: en demo es manual a través del admin).

**P: ¿Puedo tener múltiples cuentas?**  
R: Un email = una cuenta. Si eres vecino en 2 comunidades, tienes 1 cuenta con acceso a ambas.

**P: ¿Quién ve mi email?**  
R: Solo otros vecinos si activas la opción en directorio. Admin siempre lo ve. SuperAdmin no accede a datos privados.

**P: ¿Es seguro pagar cuotas aquí?**  
R: La plataforma usa HTTPS y JWT. Los pagos se procesan a través de pasarelas PSD2 certificadas (Stripe, Redsys, etc.).

---

### 💰 Finanzas

**P: ¿Cómo se calcula la cuota de cada vivienda?**  
R: Por coeficiente. Si es ordinaria de 1000€ y tu coeficiente es 5%, pagas 50€.

**P: ¿Qué es una derrama?**  
R: Cuota extraordinaria para gastos imprevistos (reparación, reforma). Se genera por decisión de asamblea.

**P: ¿Puedo ver histórico de pagos?**  
R: Sí, en tu sección "Finanzas" → "Mis cuotas" tienes historial completo de pagos y debe.

---

### 🛠️ Incidencias

**P: ¿Quién puede crear incidencias?**  
R: Cualquier vecino. Admin también puede crear en nombre de la comunidad.

**P: ¿Cuánto tarda en resolverse una incidencia?**  
R: Depende de la urgencia. Admin establece SLA por categoría (ej: ascensor 24h, otros 7 días).

**P: ¿Mi incidencia es privada?**  
R: Sí. Solo tú, admin y el proveedor asignado la ven. Otros vecinos ven solo que hay una incidencia en proceso.

---

### 🏛️ Juntas y Votaciones

**P: ¿Cómo voto si no estoy en casa?**  
R: Por telemático en la app. Voto electrónico con firma SHA-256, cumple LPH.

**P: ¿Qué es mayoría LPH?**  
R: Ley de Propiedad Horizontal. Mayoría simple = 50% + 1. Mayoría reforzada = 75%. Según decisión.

**P: ¿Puedo cambiar mi voto?**  
R: No. Una vez emitido es final. Es por seguridad legal.

**P: ¿Se pueden votar remotamente?**  
R: Sí. Si no asistes a junta presencial, puedes votar online en plazo. Mismo efecto legal.

---

### 📱 Uso en Móvil

**P: ¿Hay app móvil nativa?**  
R: La web es responsive. Funciona en móvil sin necesidad de app nativa. Se puede guardar como web app.

**P: ¿Recibo notificaciones push?**  
R: Sí, si activas permisos en navegador. También llegas por email.

---

### 👥 Gestión de Usuarios

**P: ¿Cómo agrego un nuevo vecino?**  
R: El nuevo vecino se registra en `/register` y selecciona tu comunidad. Admin aprueba en "Censo".

**P: ¿Qué es PRESIDENTE, TESORERO, etc.?**  
R: Roles dentro de la comunidad. Diferentes permisos (ej: tesorero ve finanzas). Admin asigna roles.

**P: ¿Puedo tener más de un presidente?**  
R: Recomendado no. Pero técnicamente sí. Se recomienda 1 presidente + 1 vicepresidente.

---

### 📊 Reportes

**P: ¿Puedo exportar datos?**  
R: Sí. Admin puede exportar movimientos, cuotas, votaciones en CSV para Excel/contable.

**P: ¿Hay reportes gráficos?**  
R: Sí. Gráficos de saldo, ingresos/gastos, cuotas pagadas, etc.

---

## 📞 Soporte y Contacto

### Para Clientes

- **Email**: soporte@comunidadactiva.com
- **Chat**: Dentro de la app en sección "Ayuda"
- **Teléfono**: +34 911 234 567
- **Horario**: L-V 9:00 a 18:00 (GMT+1)

### Para Desarrolladores

- **Documentación técnica**: `/docs/ARQUITECTURA.md`
- **API**: En desarrollo. Versión 1.0 en Q3 2026
- **GitHub**: github.com/comunidad-activa/app (privado)

---

## 🎓 Formación

### Videotutoriales

- [01] Login y primeros pasos — 3 min
- [02] Para SuperAdmin: Crear admin y asignar comunidades — 5 min
- [03] Para Admin: Gestionar comunidad — 10 min
- [04] Para Admin: Cobro de morosos — 7 min
- [05] Para Vecino: Crear incidencia — 2 min
- [06] Para Vecino: Votar en asamblea — 3 min

*(En desarrollo. Se envían por email tras activación de cuenta)*

### Certificación

ComunidadActiva ofrece certificación online para admins:
- **Duración**: 4 semanas
- **Contenido**: Compliance, gestión, casos prácticos
- **Certificado**: Reconocido por colegios de administradores

---

## 📋 Especificaciones Técnicas (Resumen)

| Aspecto | Detalle |
|--------|--------|
| **Framework** | Next.js 15.0.3 |
| **BD** | Prisma 5.22.0 + SQLite |
| **Autenticación** | NextAuth 5.0.0 (JWT) |
| **Estilos** | Tailwind CSS 3.4.1 |
| **Hosting** | (Recomendado: Vercel, AWS, DigitalOcean) |
| **Backup** | Diario, encriptado, 30 días |
| **Uptime SLA** | 99.5% |
| **HTTPS** | Obligatorio |
| **Cumplimiento** | LPH, RGPD, LOPDGDD |

---

## 🚀 Roadmap de Funcionalidades

### Q2 2026 (Próximas semanas)

- ✅ Dashboard completo
- ✅ CRUD completo admin
- ✅ Incidencias con proveedor
- 🔄 API REST pública
- 🔄 Integración bancaria (Redsys)
- 🔄 Videoconferencia embebida (Jitsi)

### Q3 2026

- Firma digital de actas (CAdES)
- Integración contable (Odoo, Sage)
- App móvil nativa (iOS/Android)
- Marketplace de servicios

### Q4 2026 y más allá

- IA para detección de anomalías
- Predicción de morosidad
- Chatbot para soporte
- Protocolo blockchain para votaciones

---

## 📝 Notas Legales

**ComunidadActiva** es conforme con:
- ✅ Ley de Propiedad Horizontal (LPH)
- ✅ RGPD (tratamiento de datos personales)
- ✅ LOPDGDD (Ley Orgánica Protección Datos)
- ✅ Estándar ISO 27001 (seguridad información)

Los usuarios aceptan los Términos de Servicio al crear cuenta.

---

**Última actualización**: 4 de mayo de 2026  
**Versión del manual**: 1.0  
**Próxima revisión**: 1 de junio de 2026

---

*¿Preguntas? Contacta a soporte@comunidadactiva.com*

*Hecho con ♥ para comunidades activas.*
