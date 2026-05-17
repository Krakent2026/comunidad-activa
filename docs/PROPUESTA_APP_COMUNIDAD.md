# 🏢 ComunidadActiva — Propuesta integral de aplicación para la gestión de Comunidades de Propietarios

> Documento de diseño funcional y técnico para la implementación de una aplicación móvil + web orientada a fomentar comunidades de vecinos **activas, unidas y bien gestionadas**, con integración con administradores de fincas.

---

## 📑 Índice

1. [Visión y propuesta de valor](#1-visión-y-propuesta-de-valor)
2. [Análisis de mercado y competencia](#2-análisis-de-mercado-y-competencia)
3. [Público objetivo y modelo de negocio](#3-público-objetivo-y-modelo-de-negocio)
4. [Roles y permisos](#4-roles-y-permisos)
5. [Funcionalidades completas](#5-funcionalidades-completas)
6. [Arquitectura técnica](#6-arquitectura-técnica)
7. [Modelo de datos](#7-modelo-de-datos)
8. [Flujos clave (diagramas)](#8-flujos-clave-diagramas)
9. [Integración con administradores de fincas](#9-integración-con-administradores-de-fincas)
10. [Aspectos legales y seguridad](#10-aspectos-legales-y-seguridad)
11. [UX / UI y accesibilidad](#11-ux--ui-y-accesibilidad)
12. [Propuesta de desarrollo por fases (roadmap)](#12-propuesta-de-desarrollo-por-fases-roadmap)
13. [KPIs y métricas de éxito](#13-kpis-y-métricas-de-éxito)
14. [Riesgos y mitigaciones](#14-riesgos-y-mitigaciones)
15. [Stack tecnológico recomendado](#15-stack-tecnológico-recomendado)

---

## 1. Visión y propuesta de valor

**ComunidadActiva** es una plataforma (app móvil iOS/Android + portal web) que digitaliza la gestión cotidiana de una comunidad de propietarios y, sobre todo, fomenta la **convivencia activa** entre vecinos.

### Diferenciadores frente a la competencia

| Eje | Propuesta diferencial |
|-----|----------------------|
| 🤝 **Vida vecinal** | No es solo una app administrativa: incluye foro, eventos, ayuda mutua, marketplace vecinal. |
| 🗳️ **Gobernanza inteligente** | Sugerencia automática de candidatos a presidente según rotación e historial, votaciones telemáticas con validez legal (Ley 10/2022). |
| 🔗 **Modelo dual** | Funciona **con o sin** administrador de fincas. Si lo hay, se integra; si no, la comunidad puede autogestionarse. |
| 🤖 **IA integrada** | Resúmenes automáticos de actas, clasificación de incidencias, traducción multilingüe del foro. |
| 📅 **Calendarios reales** | Integración nativa con Google/Apple/Outlook Calendar (ICS estándar). |
| 💬 **Comunicación segura** | Chat E2E cifrado, foro moderado, notificaciones push segmentadas. |

---

## 2. Análisis de mercado y competencia

### Comparativa con apps existentes

| App | Fortalezas | Debilidades | Lo que mejoramos |
|-----|-----------|-------------|------------------|
| **TocToc** (España) | Adopción amplia, integración con administradores | UX anticuada, poco social, foco solo administrativo | UX moderna + capa social + IA |
| **Fincas Plus / Gesfincas** | Integración profesional ERP | Pensada para administradores, no para vecinos | App vecino-céntrica con experiencia consumer |
| **Vecinos.app** | Foro vecinal | Sin gestión documental ni votaciones | Plataforma 360° |
| **Nextdoor** | Red social de barrio | No es comunidad legal de propietarios | Cumplimiento legal LPH + red social |
| **Building Link / Mila (USA/UK)** | Madurez funcional | No adaptada al marco legal español | Adaptación LPH española y multilenguaje |
| **Aytos / sedes municipales** | Integración con admin. público | Nada vecinal | Espacio privado vecinal |

### Conclusión del análisis
El mercado está dividido entre **apps administrativas frías** (TocToc, FincasPlus) y **redes sociales sin valor legal** (Nextdoor). Existe un hueco claro para una solución que combine **gestión legal + comunidad humana + IA**.

---

## 3. Público objetivo y modelo de negocio

### Segmentos
- 🏘️ **Comunidades autogestionadas** (sin administrador) — pequeñas, 5–20 viviendas.
- 🏢 **Comunidades con administrador de fincas** — medias/grandes, 20–500 viviendas.
- 🏬 **Administradores de fincas profesionales** — gestionan carteras de comunidades.
- 🏗️ **Promotoras / Property Managers** — entrega de promociones nuevas.

### Modelo de monetización (freemium + B2B)

```mermaid
flowchart LR
    A[Plan Gratuito<br/>hasta 10 viviendas] --> B[Plan Comunidad<br/>2-3€/vivienda/mes]
    B --> C[Plan Administrador<br/>licencia por cartera]
    C --> D[Plan Enterprise<br/>promotoras + API]
    
    E[Ingresos extra] --> E1[Marketplace<br/>servicios verificados]
    E --> E2[Seguros y suministros<br/>comisión partner]
    E --> E3[Firma digital<br/>pay-per-use]
```

---

## 4. Roles y permisos

```mermaid
graph TD
    SuperAdmin[🛡️ Super Admin<br/>Plataforma]
    Admin[👔 Administrador de Fincas]
    Pres[🎩 Presidente]
    Vice[🥈 Vicepresidente]
    Sec[📝 Secretario]
    Tes[💰 Tesorero]
    Vec[🏠 Propietario / Vecino]
    Inq[🔑 Inquilino]
    Inv[👥 Invitado / Familiar]

    SuperAdmin -.gestiona.-> Admin
    Admin -.gestiona N comunidades.-> Pres
    Pres --> Vice
    Pres --> Sec
    Pres --> Tes
    Pres -.aprueba.-> Vec
    Vec -.invita.-> Inq
    Vec -.invita.-> Inv
```

| Rol | Permisos clave |
|-----|---------------|
| **Super Admin** | Gestión global de la plataforma, soporte, facturación SaaS. |
| **Administrador de fincas** | Multi-comunidad, contabilidad, generación de actas, convocatorias oficiales. |
| **Presidente** | Aprobar incidencias, convocar reuniones, firmar actas, moderar foro. |
| **Junta (Vice/Sec/Tes)** | Permisos delegados según cargo. |
| **Propietario** | Voto, foro, incidencias, eventos, documentos. |
| **Inquilino** | Acceso restringido (chat, eventos, incidencias) sin voto. |
| **Invitado** | Acceso temporal (ej. familiar) a información mínima. |

---

## 5. Funcionalidades completas

### 5.1 Bloque administrativo (núcleo legal)

- ✅ **Alta/baja de propietarios** con verificación documental (DNI + escritura/nota simple).
- ✅ **Censo y coeficientes de participación** por vivienda.
- ✅ **Convocatorias de junta** (ordinaria/extraordinaria) con plazos legales automáticos (LPH art. 16).
- ✅ **Orden del día** colaborativo: vecinos pueden proponer puntos antes del cierre.
- ✅ **Asistencia híbrida**: presencial + telemática con quórum y coeficientes en tiempo real.
- ✅ **Votaciones telemáticas** con validez legal (Ley 10/2022): mayoría simple, 3/5, unanimidad.
- ✅ **Actas digitales** firmadas con firma electrónica (eIDAS) y resumen IA automático.
- ✅ **Calendario de reuniones** con exportación ICS / Google / Apple / Outlook.
- ✅ **Repositorio documental**: estatutos, actas históricas, contratos, seguros, certificados.
- ✅ **Cuotas, derramas y morosidad**:
  - 💶 **Cuotas ordinarias** mensuales/trimestrales por vivienda (calculadas con coeficiente o cuota fija).
  - 🧾 **Derramas extraordinarias** (obras, sentencias, fondos puntuales) con: importe total, reparto por coeficiente, calendario de pagos (fraccionable), aprobación vinculada a un acuerdo de junta y trazabilidad del acta de origen.
  - 📊 **Estado de cuentas por vivienda** y por concepto (cuota / derrama / recargo).
  - 🔔 **Recordatorios automáticos** y **plan de pago** para morosos.
  - 🏦 **Saldo de la cuenta de la comunidad** visible para todos los vecinos, con desglose de movimientos (ingresos por cuotas/derramas, pagos a proveedores, retenciones de fondo de reserva).
  - 🔐 **Gestión por el presidente / tesorero**: registro manual de movimientos, conciliación bancaria (manual en Fase I, PSD2 automatizada en Fase IV), validación de gastos y publicación periódica del estado financiero.
  - 📄 **Justificantes**: cada movimiento puede llevar adjunto (factura, recibo, transferencia) accesible al vecino.

### 5.2 Gobernanza y rotación de cargos ⭐ (idea clave del usuario)

```mermaid
flowchart TD
    Start([Inicio mandato presidente]) --> Wait[⏳ Contador 11 meses]
    Wait --> Notif[📢 Aviso a comunidad:<br/>'Próximas elecciones en 1 mes']
    Notif --> Calc[🧮 Algoritmo sugerencia:<br/>1 Excluir quienes ya fueron<br/>2 Excluir exentos legalmente<br/>3 Selección aleatoria<br/>4 Respeta turno por portal/planta]
    Calc --> Suggest[👤 Sugiere candidato<br/>+ orden de suplencia]
    Suggest --> Vote{Decisión<br/>en junta}
    Vote -->|Renueva actual| Renew[✅ Renovación<br/>+1 año]
    Vote -->|Acepta sugerido| Accept[✅ Nuevo presidente]
    Vote -->|Vota otro| Other[✅ Candidato alternativo]
    Renew --> Wait
    Accept --> Wait
    Other --> Wait
```

- 🔔 **Alertas automáticas** a 60, 30 y 7 días del fin del mandato.
- 🎲 **Sugerencia justa** basada en historial: vecinos que nunca han sido + aleatoriedad + exenciones legales (mayores de 70, discapacidad, etc.).
- 🗳️ **Votación opcional** para renovar al actual o aceptar la rotación.
- 📜 **Histórico de cargos** consultable.

### 5.3 Incidencias y mantenimiento

```mermaid
sequenceDiagram
    actor V as Vecino
    participant App
    actor P as Presidente
    actor A as Administrador
    participant Prov as Proveedor

    V->>App: Crea incidencia (foto + ubicación + categoría)
    App->>P: 🔔 Notificación pendiente aprobación
    P->>App: Aprueba / Rechaza / Pide info
    alt Aprobada
        App->>A: Reenvía a administrador
        A->>Prov: Solicita presupuesto
        Prov->>A: Envía presupuesto
        A->>App: Sube presupuesto
        App->>V: Notifica avance
        Prov-->>App: Actualiza estado: en curso → resuelto
        App->>V: ✅ Resuelto + valoración
    else Rechazada
        App->>V: ❌ Motivo del rechazo
    end
```

**Categorías:** fontanería, electricidad, ascensor, limpieza, jardinería, ruidos, seguridad, otros.
**Estados:** Pendiente → Aprobada → Asignada → En curso → Resuelta → Cerrada.
**Extras:** SLA por categoría, votación vecinal en incidencias caras (>X €), historial por zona común.

### 5.4 Comunicación: chat, foro y tablón

- 💬 **Chat 1-a-1 y grupos** (junta, escalera, todos) con E2E.
- 📋 **Foro temático**: anuncios, mercadillo, perdidos/encontrados, sugerencias.
- 📌 **Tablón oficial** (solo presidente/admin): comunicados con acuse de lectura.
- 🔇 **Moderación**: reportes, palabras prohibidas, mute temporal.
- 🌍 **Traducción automática** (útil en zonas turísticas o multiculturales).

### 5.5 Eventos y vida comunitaria

- 🎉 **Eventos sociales**: barbacoas, fiestas, asambleas informales.
- ✋ **Sistema de RSVP** con cupos y lista de espera.
- 🍽️ **Aportaciones colaborativas** (quién trae qué).
- 📸 **Galería del evento** post-celebración (con consentimiento RGPD).

### 5.6 Red de ayuda vecinal ⭐

```mermaid
flowchart LR
    Vec[🏠 Vecino necesita ayuda] -->|Publica petición| Feed[📰 Feed de ayuda]
    Feed --> Cat{Categoría}
    Cat --> C1[🛒 Compra/recados]
    Cat --> C2[🐕 Cuidar mascota]
    Cat --> C3[🔧 Pequeña reparación]
    Cat --> C4[👵 Compañía mayores]
    Cat --> C5[📦 Recoger paquete]
    C1 & C2 & C3 & C4 & C5 --> Match[🤝 Vecino se ofrece]
    Match --> Karma[⭐ Sistema de karma/agradecimientos]
```

Sistema de **karma vecinal** (no monetario) que refuerza la cultura de ayuda y reputación positiva.

### 5.7 Directorio de contactos

- 📞 Presidente, vicepresidente, administrador, conserje, seguridad.
- 🚨 Contactos de emergencia: bomberos, policía, ascensor 24h, fontanero urgencias.
- 🛠️ Proveedores habituales con valoración vecinal.

### 5.8 Marketplace vecinal y servicios verificados

- 🛍️ Compra/venta/regalo entre vecinos.
- 🧹 Servicios profesionales **verificados** (limpieza, canguro, paseador) con seguro.
- 🤝 Trueque de habilidades.

### 5.9 Reservas de zonas comunes

- 🏊 Piscina, 🎾 pista pádel, 🍻 sala social, 🅿️ plaza visita, 🧺 lavandería.
- Calendario por recurso, cuotas de uso, lista de espera, penalización por no-show.

### 5.10 Domótica y sostenibilidad (futuro)

- ⚡ Consumo energético zonas comunes (placas solares, ascensor).
- 💧 Lectura de contadores comunitarios.
- 🚗 Gestión de plazas de carga eléctrica compartidas.
- ♻️ Calendario de recogida de basuras + retos sostenibles.

### 5.11 Seguridad y accesos

- 🔑 **Llaves digitales** invitados (QR temporales para portal/garaje).
- 📷 Integración con videoporteros IP (Fermax, Comelit).
- 🚨 Botón de emergencia para vecinos vulnerables (mayores).

### 5.12 IA asistente "ComuBot" 🤖

- Responde dudas sobre estatutos y LPH.
- Resume actas largas en 5 puntos.
- Clasifica automáticamente incidencias.
- Sugiere agenda de reunión.
- Detecta morosos y propone plan de pago.

---

## 6. Arquitectura técnica

```mermaid
graph TB
    subgraph Clientes
        iOS[📱 iOS App<br/>React Native]
        Android[📱 Android App<br/>React Native]
        Web[💻 Web Portal<br/>Next.js]
        Admin[🖥️ Backoffice Admin<br/>Next.js]
    end

    subgraph Edge
        CDN[🌐 CDN / WAF<br/>Cloudflare]
        APIGW[🚪 API Gateway<br/>Kong / AWS API GW]
    end

    subgraph Backend
        Auth[🔐 Auth Service<br/>Keycloak / Auth0]
        Core[⚙️ Core API<br/>NestJS]
        Notif[🔔 Notification Service<br/>FCM/APNs/Email/SMS]
        Chat[💬 Chat Service<br/>WebSocket / Matrix]
        AI[🤖 AI Service<br/>OpenAI / Llama]
        Pay[💳 Payments<br/>Stripe / Redsys]
        Sign[✍️ E-Sign<br/>Signaturit / Docusign]
        Files[📁 File Service]
    end

    subgraph Datos
        PG[(🐘 PostgreSQL<br/>OLTP)]
        Redis[(⚡ Redis<br/>cache + colas)]
        S3[(☁️ S3 / MinIO<br/>documentos)]
        ES[(🔍 OpenSearch<br/>foro / búsqueda)]
        DW[(📊 Data Warehouse<br/>analytics)]
    end

    subgraph Integraciones
        Cal[📅 Google/Apple/Outlook]
        ERP[🏢 ERP Administradores<br/>Gesfincas, Fincas Plus]
        Banks[🏦 Bancos PSD2<br/>Open Banking]
        Gov[🏛️ FNMT / Cl@ve]
    end

    iOS & Android & Web & Admin --> CDN --> APIGW
    APIGW --> Auth & Core & Chat
    Core --> Notif & AI & Pay & Sign & Files
    Core --> PG & Redis & S3 & ES
    Core --> DW
    Core --> Cal & ERP & Banks & Gov
    Chat --> Redis
```

### Patrones aplicados
- **Modular monolith** inicial → migración a microservicios cuando escale.
- **Event-driven** (Kafka/Redis Streams) para incidencias, votaciones, notificaciones.
- **Multi-tenant** por comunidad con aislamiento lógico (row-level security en PostgreSQL).
- **API REST + GraphQL** para clientes ricos.
- **WebSocket** para chat y votaciones en directo.

---

## 7. Modelo de datos

```mermaid
erDiagram
    COMUNIDAD ||--o{ EDIFICIO : tiene
    EDIFICIO ||--o{ VIVIENDA : contiene
    VIVIENDA ||--o{ PROPIETARIO_VIVIENDA : pertenece_a
    PROPIETARIO_VIVIENDA }o--|| USUARIO : es
    VIVIENDA ||--o{ INQUILINO : alquilada_a
    COMUNIDAD ||--o{ JUNTA : celebra
    JUNTA ||--o{ PUNTO_ORDEN_DIA : incluye
    JUNTA ||--|| ACTA : genera
    JUNTA ||--o{ VOTACION : contiene
    VOTACION ||--o{ VOTO : recibe
    USUARIO ||--o{ VOTO : emite
    COMUNIDAD ||--o{ INCIDENCIA : registra
    USUARIO ||--o{ INCIDENCIA : crea
    INCIDENCIA ||--o{ COMENTARIO : tiene
    COMUNIDAD ||--o{ EVENTO : organiza
    EVENTO ||--o{ ASISTENCIA : registra
    COMUNIDAD ||--o{ DOCUMENTO : almacena
    COMUNIDAD ||--o{ CARGO : asigna
    USUARIO ||--o{ CARGO : ocupa
    COMUNIDAD ||--o{ MENSAJE : foro
    COMUNIDAD ||--o{ CUOTA : factura
    VIVIENDA ||--o{ CUOTA : paga
    COMUNIDAD ||--o{ DERRAMA : aprueba
    DERRAMA ||--o{ CUOTA : genera
    COMUNIDAD ||--|| CUENTA_COMUNIDAD : posee
    CUENTA_COMUNIDAD ||--o{ MOVIMIENTO : registra
    CUOTA ||--o{ MOVIMIENTO : concilia
    COMUNIDAD ||--o{ ZONA_COMUN : ofrece
    ZONA_COMUN ||--o{ RESERVA : recibe
    USUARIO ||--o{ AYUDA_PETICION : publica
    AYUDA_PETICION ||--o{ AYUDA_OFRECIMIENTO : recibe

    USUARIO {
        uuid id PK
        string nombre
        string email
        string telefono
        string dni_hash
        enum rol_global
        datetime alta
    }
    COMUNIDAD {
        uuid id PK
        string nombre
        string cif
        string direccion
        json estatutos_meta
    }
    VIVIENDA {
        uuid id PK
        uuid edificio_id FK
        string identificador
        decimal coeficiente
    }
    JUNTA {
        uuid id PK
        uuid comunidad_id FK
        enum tipo
        datetime convocatoria
        datetime celebracion
        string lugar
        enum estado
    }
    INCIDENCIA {
        uuid id PK
        uuid comunidad_id FK
        uuid creador_id FK
        enum categoria
        enum estado
        text descripcion
        json adjuntos
        datetime created_at
    }
    CARGO {
        uuid id PK
        uuid usuario_id FK
        uuid comunidad_id FK
        enum tipo
        date inicio
        date fin
        boolean renovado
    }
```

---

## 8. Flujos clave (diagramas)

### 8.1 Onboarding de un vecino

```mermaid
sequenceDiagram
    actor V as Vecino
    participant App
    participant Backend
    actor P as Presidente

    V->>App: Descarga + email/teléfono
    App->>Backend: Solicita acceso a Comunidad X (código)
    Backend->>P: 🔔 Solicitud pendiente verificación
    P->>Backend: Aprueba (verifica titularidad)
    Backend->>V: ✅ Acceso concedido
    V->>App: Completa perfil (vivienda, coeficiente, datos contacto)
    App->>Backend: Guarda + genera ICS calendario inicial
    Backend->>V: 📧 Bienvenida + tutorial
```

### 8.2 Convocatoria de junta + voto telemático

```mermaid
stateDiagram-v2
    [*] --> Borrador
    Borrador --> Convocada: Publicar (cumple plazos LPH)
    Convocada --> Recordatorio_T-7
    Recordatorio_T-7 --> Recordatorio_T-1
    Recordatorio_T-1 --> EnCelebracion: Hora inicio
    EnCelebracion --> Votando: Punto del día con votación
    Votando --> Votando: Siguientes puntos
    Votando --> Cerrada: Fin sesión
    Cerrada --> ActaBorrador: IA genera resumen
    ActaBorrador --> ActaFirmada: Presidente + Secretario firman
    ActaFirmada --> Publicada
    Publicada --> [*]
```

### 8.3 Ciclo anual de presidencia

```mermaid
gantt
    title Ciclo de presidencia con avisos
    dateFormat  YYYY-MM-DD
    section Mandato
    Presidencia activa            :a1, 2026-01-01, 365d
    section Avisos automáticos
    Aviso T-60 días               :milestone, 2026-11-02, 0d
    Aviso T-30 días               :milestone, 2026-12-02, 0d
    Aviso T-7 días                :milestone, 2026-12-25, 0d
    Junta de elecciones           :milestone, 2027-01-01, 0d
```

### 8.4 Flujo integración administrador de fincas

```mermaid
flowchart LR
    subgraph Comunidad
        Vec[Vecinos]
        Pres[Presidente]
    end
    subgraph App[ComunidadActiva]
        Inc[Incidencias]
        Doc[Documentos]
        Cuot[Cuotas]
    end
    subgraph ERP[ERP Administrador]
        Cont[Contabilidad]
        Fact[Facturación]
        Prov[Proveedores]
    end

    Vec --> Inc
    Pres --> Inc
    Inc -- API/Webhook --> ERP
    ERP -- Sincroniza saldos --> Cuot
    ERP -- Sube actas/contratos --> Doc
    Cuot -- Recibos PDF --> Vec
```

---

## 9. Integración con administradores de fincas

### Modos de operación

1. **Modo autónomo**: la comunidad usa la app sin administrador externo.
2. **Modo cooperativo**: el administrador tiene un panel propio multi-comunidad y la app es la "ventana" hacia el vecino.
3. **Modo white-label**: el administrador ofrece la app **bajo su marca** a sus comunidades (ingreso B2B para nosotros).

### APIs de integración
- **REST + Webhooks** para los principales ERP del sector (Fincas Plus, Gesfincas, Aytos, TAAF).
- **Importador CSV** estándar para administradores sin ERP moderno.
- **PSD2 / Open Banking** para conciliación automática de cuotas.

---

## 10. Aspectos legales y seguridad

### Marco normativo (España)
- **Ley de Propiedad Horizontal (LPH)** — convocatorias, quórums, mayorías, actas.
- **Ley 10/2022** — validez de juntas y votaciones telemáticas.
- **RGPD + LOPDGDD** — consentimiento explícito, minimización, derecho de supresión.
- **eIDAS** — firma electrónica avanzada/cualificada para actas.
- **Ley de Servicios Digitales (DSA)** — moderación del foro.

### Medidas de seguridad
- 🔐 Cifrado en tránsito (TLS 1.3) y reposo (AES-256).
- 🔑 MFA obligatorio para roles de junta y administradores.
- 🛡️ Auditoría completa (audit log inmutable).
- 🧪 Pentests anuales + bug bounty.
- 🌍 Hosting EU (cumplimiento RGPD).
- 🗑️ Política de retención y derecho al olvido automatizada.

---

## 11. UX / UI y accesibilidad

- 📱 **Mobile-first**, también web responsive.
- ♿ **WCAG 2.2 AA**: contraste, lectores de pantalla, fuentes adaptables (importante para vecinos mayores).
- 🌗 Modo oscuro/claro.
- 🌐 Multilenguaje: español, catalán, gallego, euskera, inglés, francés, alemán, árabe.
- 🧓 **Modo Senior**: UI simplificada con texto grande, menús reducidos.
- 🔔 Notificaciones push segmentadas (no spammear).

---

## 12. Propuesta de desarrollo por fases (roadmap)

```mermaid
gantt
    title Roadmap ComunidadActiva
    dateFormat  YYYY-MM-DD
    axisFormat  %b %y

    section Fase 0 · Discovery
    Investigación usuarios + legal     :done, f0a, 2026-05-01, 30d
    Diseño UX + prototipo Figma        :f0b, after f0a, 30d
    Validación con 5 comunidades piloto:f0c, after f0b, 15d

    section Fase 1 · MVP (núcleo)
    Auth + onboarding + roles          :f1a, after f0c, 25d
    Censo + perfil comunidad           :f1b, after f1a, 15d
    Incidencias (alta+aprobación)      :f1c, after f1b, 20d
    Calendario de reuniones + ICS      :f1d, after f1c, 15d
    Documentos (actas+estatutos)       :f1e, after f1d, 15d
    Directorio contactos               :f1f, after f1e, 7d
    Notificaciones push                :f1g, after f1f, 10d
    Saldo cuenta + cuotas/derramas (b\u00e1sico) :f1h, after f1g, 20d
    Pruebas piloto Fase 1              :milestone, after f1h, 0d

    section Fase 2 · Comunidad activa
    Foro + chat 1-a-1 y grupal         :f2a, after f1g, 35d
    Eventos sociales + RSVP            :f2b, after f2a, 15d
    Red de ayuda vecinal               :f2c, after f2b, 20d
    Tablón oficial                     :f2d, after f2c, 10d

    section Fase 3 · Gobernanza avanzada
    Convocatorias con plazos LPH       :f3a, after f2d, 20d
    Votaciones telemáticas + eIDAS     :f3b, after f3a, 30d
    Algoritmo rotación presidente      :f3c, after f3b, 15d
    Acta digital + firma + IA resumen  :f3d, after f3c, 25d

    section Fase 4 · Administración financiera
    Cuotas + morosidad                 :f4a, after f3d, 25d
    Integración PSD2 bancaria          :f4b, after f4a, 30d
    Integración ERP administradores    :f4c, after f4b, 35d
    Reservas zonas comunes             :f4d, after f4c, 20d

    section Fase 5 · Crecimiento
    Marketplace vecinal                :f5a, after f4d, 30d
    ComuBot IA asistente               :f5b, after f5a, 30d
    Modo white-label administradores   :f5c, after f5b, 30d
    Internacionalización               :f5d, after f5c, 25d

    section Fase 6 · Innovación
    Domótica + sostenibilidad          :f6a, after f5d, 45d
    Llaves digitales + videoporteros   :f6b, after f6a, 30d
    Analytics avanzados + BI           :f6c, after f6b, 25d
```

### Resumen por fase

| Fase | Objetivo | Entrega clave | Indicador de salida |
|------|----------|---------------|---------------------|
| **0. Discovery** | Validar problema y diseño | Prototipo Figma + 5 cartas de intención | 5 comunidades piloto firmadas |
| **1. MVP** | Funcionalidad mínima útil | App con incidencias, calendario, documentos, directorio | 50 comunidades activas |
| **2. Vida vecinal** | Diferenciador social | Foro, chat, eventos, ayuda | Ratio engagement >40% MAU |
| **3. Gobernanza** | Validez legal completa | Votación telemática + acta firmada + rotación | 1ª junta 100% telemática válida |
| **4. Finanzas** | Cierre del ciclo administrativo | Cuotas, banca, ERP, reservas | 5 administradores B2B firmados |
| **5. Crecimiento** | Ingresos extra y escala | Marketplace, IA, white-label, i18n | Break-even / 1.000 comunidades |
| **6. Innovación** | Liderazgo de mercado | Domótica, IoT, BI | Ticket medio +30% |

---

## 13. KPIs y métricas de éxito

| Categoría | KPI | Objetivo año 1 |
|-----------|-----|----------------|
| **Adopción** | Comunidades activas | 500 |
| **Adopción** | Vecinos registrados | 25.000 |
| **Engagement** | DAU/MAU | >25% |
| **Engagement** | Incidencias/mes/comunidad | >5 |
| **Engagement** | Mensajes foro/semana | >20 |
| **Producto** | Tasa resolución incidencias | >85% en 30 días |
| **Producto** | Asistencia juntas telemáticas | +30% vs presencial |
| **Negocio** | MRR | 50.000 € |
| **Negocio** | Churn mensual | <2% |
| **Negocio** | NPS | >50 |
| **Calidad** | Crash-free sessions | >99,5% |

---

## 14. Riesgos y mitigaciones

| Riesgo | Impacto | Mitigación |
|--------|---------|------------|
| Baja adopción de vecinos mayores | Alto | Modo Senior, onboarding asistido, tutoriales en vídeo, posibilidad de delegar en familiar |
| Resistencia de administradores tradicionales | Alto | Modelo cooperativo + white-label + comisiones |
| Cambios normativos LPH | Medio | Capa de reglas configurable, asesor legal en plantilla |
| Disputas vecinales en el foro | Medio | Moderación + IA detección tóxica + reportes |
| Brecha de seguridad (datos sensibles) | Crítico | Pentests, MFA, ISO 27001, ciberseguro |
| Dependencia de un solo ERP | Medio | Conectores múltiples + importador CSV |
| Coste de adquisición B2C alto | Alto | Foco B2B con administradores que arrastran cartera |

---

## 15. Stack tecnológico recomendado

| Capa | Tecnología | Justificación |
|------|------------|---------------|
| **Mobile** | React Native + Expo | Un solo código iOS/Android, equipo pequeño |
| **Web** | Next.js 15 + React 19 | SEO, SSR, ecosistema maduro |
| **UI Kit** | Tailwind + shadcn/ui + Radix | Consistencia y accesibilidad |
| **Backend** | NestJS (Node) + TypeScript | Modular, DI, fácil onboarding devs |
| **DB** | PostgreSQL 16 + Row Level Security | Multi-tenant seguro |
| **Cache/Colas** | Redis + BullMQ | Notificaciones, jobs |
| **Search** | OpenSearch | Foro, documentos |
| **Storage** | S3-compatible (MinIO/AWS) | Documentos cifrados |
| **Auth** | Keycloak o Auth0 | OIDC, MFA, social, SSO |
| **Realtime** | Socket.IO o Matrix | Chat y votaciones |
| **IA** | OpenAI API / Llama autohospedado | Resúmenes, clasificación |
| **Pagos** | Stripe + Redsys | España + internacional |
| **Firma** | Signaturit / Validated ID | eIDAS cualificada |
| **Notificaciones** | FCM, APNs, Twilio, SendGrid | Push, SMS, email |
| **Observabilidad** | OpenTelemetry + Grafana + Sentry | Trazas, logs, errores |
| **CI/CD** | GitHub Actions + Turborepo | Monorepo eficiente |
| **Infra** | AWS (Frankfurt) o Hetzner + Terraform | Compliance EU + IaC |

---

## 🧭 Próximos pasos sugeridos

1. ✅ **Validar este documento** con 3–5 presidentes de comunidad y 1–2 administradores de fincas reales.
2. ✅ **Diseñar el prototipo de alta fidelidad** (Figma) del MVP (Fase 1).
3. ✅ **Constituir entidad legal** + asesoría LPH/RGPD.
4. ✅ **Cerrar 5 comunidades piloto** dispuestas a usar el MVP gratis durante 6 meses a cambio de feedback.
5. ✅ **Arrancar desarrollo de Fase 1** con un equipo mínimo: 1 PM, 2 fullstack, 1 mobile, 1 diseñador, 1 QA.

---

> *Documento vivo — versión 1.0 — preparado para guiar la implementación end-to-end de ComunidadActiva.*
