# De la demo a producción: conexión con los datos reales

> **⏸ En pausa hasta la reunión con GRAVL.** No se avanza con la Partner API ni con datos reales hasta tener sus respuestas (sección 2).

> **Cómo se usa este documento.**
> - **Vos:** cuando tengas la información de GRAVL (sección 2), pegámela o adjuntala y decime: *"Leé `docs/tecnico/paso-a-produccion.md` y arrancá la conexión con esto"*.
> - **Claude:** este documento es el plan. Leé la sección 2 contra lo que te dieron, completá las decisiones de la sección 3 y ejecutá las fases de la sección 5 en orden, verificando cada criterio de "listo". No inventes datos que falten: preguntá.

---

## 1. Dónde estamos

| Pieza | Estado | Dónde |
| --- | --- | --- |
| Reglas de negocio (contacto, riesgo, acceso, pricing, consentimiento) | **Listas y testeadas**: sirven tal cual en producción | `packages/domain` |
| Contrato de la API que necesita el portal | **Escrito** (21 endpoints) | `api/partner-api.yaml` |
| Esquema de base B2B con aislamiento por partner | **Escrito y validado** en PostgreSQL 16 | `db/schema.sql` |
| Cliente de la API pública de GRAVL | **Listo y testeado** | `packages/gravl-api` |
| Seguridad (sesión, proxy, headers) | **Lista** para demo; ampliar a cuentas por usuario | `packages/auth`, `seguridad.md` |
| Datos | **Simulados** | `packages/mock-data` |
| Backend (Partner API) | **No existe todavía** | — |

Lo único que es descartable es `packages/mock-data`. Todo lo demás se usa en producción.

---

## 2. La información que necesito (checklist para la reunión)

Marcá lo que te den y pegámelo. Con 🔴 alcanza para arrancar; 🟡 se puede después.

### 2.1 Core de GRAVL (la app)
- 🔴 **Stack del backend**: lenguaje, framework, hosting (¿.NET? ¿Node? ¿AWS/GCP/Azure?).
- 🔴 **Base de datos**: motor (PostgreSQL, SQL Server, Mongo, Firebase…), región y si existe **réplica de lectura**.
- 🔴 **Modelo de datos** de: usuario, entrenamiento, serie, ejercicio, equipamiento, gimnasio (los nombres de tablas o colecciones y sus campos alcanzan).
- 🔴 **¿El entrenamiento guarda en qué gimnasio se hizo?** (`gymId` o equivalente). Sin esto no hay nada "por sede".
- 🔴 **¿Se registra el evento "máquina ocupada → cambiar ejercicio"?** ¿Con qué campos?
- 🟡 Cómo se calculan el Strength Score y el readiness, y dónde se guardan.
- 🟡 Catálogo de gimnasios ("Busca tu gimnasio"): cómo se guarda el inventario por gimnasio.

### 2.2 Identidad y permisos
- 🔴 **Proveedor de identidad** (Auth0, Cognito, Firebase Auth, propio).
- 🔴 ¿Los scopes OAuth de `api.gravl.ai` se pueden **ampliar con scopes de partner** (`partner:activity`, `partner:messaging`)?
- 🟡 ¿Hay SSO corporativo (Google Workspace) para el staff de GRAVL? Lo necesita la consola.

### 2.3 Mensajería y eventos
- 🔴 **Cómo se manda un push hoy** (FCM/APNs directo, OneSignal, Braze…) y si se puede mandar **con la marca del partner**.
- 🟡 ¿Hay bus de eventos (Kafka, SNS/SQS, Pub/Sub, webhooks)? Si no, empezamos por la réplica de lectura.

### 2.4 Negocio
- 🔴 Ingreso neto por suscriptor Pro, mix mensual/anual, costo por usuario activo (ver `../negocio/modelo.md` §11).
- 🟡 Términos y política de privacidad: ¿cubren el compartir datos con un gimnasio con consentimiento? (si no, hay que actualizarlos).

### 2.5 De cada partner (empieza por SportClub)
- 🔴 **Sistema de gestión / ERP** y si tiene API (en SportClub el paquete de la app es `com.muvinai.carnet2`: hay que confirmar si el sistema es de Muvinai).
- 🔴 Cómo informa: alta y baja de socio, plan, estado de la cuota, **apto médico (estado y vencimiento)**, check-ins del molinete.
- 🔴 Cómo valida hoy el molinete / carnet (¿consulta online? ¿con qué latencia?).
- 🟡 Identificador común con GRAVL (DNI, email, nro. de socio) para vincular cuentas.

---

## 3. Decisiones que se toman con esas respuestas

| Si GRAVL responde… | Entonces… |
| --- | --- |
| Core en **.NET** | Partner API en **.NET 8 (ASP.NET Core)**, mismo equipo y prácticas. |
| Core en otro stack | Partner API igual en .NET 8 (contrato = `api/partner-api.yaml`) o en el stack del core si el equipo lo prefiere. El contrato no cambia. |
| Base **SQL** con réplica de lectura | **Vistas** en la réplica que ya filtran por consentimiento y vínculo; el Partner API lee de ahí y arma read models en su PostgreSQL. |
| Base **SQL sin réplica** | Pedir réplica. Mientras tanto, job nocturno que exporta agregados (nunca dashboards contra la base primaria). |
| **Mongo / Firebase** | Change streams o triggers que publican eventos → read models en PostgreSQL del Partner API. |
| Hay **bus de eventos** | Consumir `workout.completed`, `exercise.swapped`, `pr.achieved`, `membership.revoked` y armar los read models. Es el camino ideal. |
| El entrenamiento **no tiene `gymId`** | Bloqueante: hay que agregarlo en el core (la app ya sabe el gimnasio porque adapta la rutina). |
| Push **sin marca de partner** | Primera versión: push de GRAVL con el nombre del partner en el texto. Después, plantillas por partner. |

Regla que no se negocia en ninguna variante: **el consentimiento se aplica antes de que el dato salga del core**, no en la pantalla.

---

## 4. Mapa de datos: qué reemplaza a cada dato simulado

| Pantalla | Usa hoy (`@gravl/mock-data`) | Endpoint (`api/partner-api.yaml`) | Fuente real | Estado |
| --- | --- | --- | --- | --- |
| Sidebar, TopBar | `demoTenants`, `scopeStats`, `locations`, `opsAlerts` | `GET /me`, `/stats`, `/locations`, `/alerts` | Partner DB + core | Construir |
| Command Center | `scopeStats`, `membersInScope`, `retentionCohorts`, `peakHoursForScope`, `liveWorkoutFeed` | `/stats`, `/members`, `/activity/heatmap`, `/activity/stream` | core (`gymId`) + ERP | Necesita `gymId` |
| Copiloto (acciones) | `membersInScope`, `isNewJoinerAtRisk`, `scopeLocations` | `/members?segment=`, `/locations/{id}/equipment`, `POST /nudges` | core + ERP + Engagement | Necesita push |
| Socios | `members`, `inSegment`, `segmentCount`, `nudgeTemplates` | `/members`, `/members/{id}`, `POST /nudges` | core + ERP | Construir |
| Ficha del socio | `memberWeeklyHistory`, `churnFactors`, `memberAccess` | `/members/{id}` | core + ERP | Construir |
| **Accesos & apto** | `accessStats`, `accessLog`, `memberAccess` | `/access/decisions`, `/access/log`, `POST /access/check` | **ERP del partner** + `domain/access.ts` | Necesita ERP |
| Equipamiento | `locations[].equipmentProfile` | `/locations/{id}/equipment` (+PUT status) | Partner DB + core (series, swaps) | Necesita evento swap |
| Comunidad | `challenges`, `leaderboard` | `/challenges`, `/leaderboard` | Partner DB + core | Construir |
| Acuerdo & Activación | `organization`, `qrFunnel`, `integrationCards` | `/deal`, `/stats` | Partner DB | Construir |
| Corporate | `departments`, `readinessTrend` | `/corporate/departments` | core (agregado k≥5) | Necesita readiness |
| Coach | `coachClients`, `formCheckInbox` | `/coach/clients`, `/coach/form-checks` | **API pública hoy** (`packages/gravl-api`) | **Se puede hoy** |
| Configuración | `brandOverrides` (navegador) | `GET /me`, `PUT /branding` | Partner DB + storage | Construir |

---

## 5. Plan de implementación (en orden, con criterio de "listo")

### Fase 0 · Modo dual (½ día)
- Variable `DATA_SOURCE=mock|api` en el portal. `mock` mantiene la demo intacta para ventas; `api` usa el Partner API.
- **Listo cuando:** la demo sigue igual con `mock` y el build pasa con ambas.

### Fase 1 · Partner API mínima (1–2 semanas)
- Proyecto `services/partner-api` (.NET 8): auth con el IdP, `GET /me`, `/locations`, `/deal`.
- PostgreSQL con `db/schema.sql` (RLS por partner) + migraciones.
- Cliente tipado generado desde `api/partner-api.yaml` → `packages/partner-api-client`.
- **Listo cuando:** el portal con `DATA_SOURCE=api` muestra el partner y sus sedes reales; un test confirma que un partner no ve a otro.

### Fase 2 · Lectura del core (2–3 semanas)
- Según la sección 3: vistas en réplica o consumo de eventos → `daily_location_stats` y actividad por socio.
- Filtro de consentimiento en la fuente. Port de `packages/domain` al backend (o el backend llama a un servicio Node con el dominio).
- **Listo cuando:** Command Center y Socios muestran datos reales y coinciden con un conteo manual en la base.

### Fase 3 · Pantallas, una por una
Orden: Sidebar/TopBar → Command Center → Socios + Ficha → Equipamiento → Comunidad → Acuerdo → Configuración → Corporate.
- Cada página pasa a pedir datos al Partner API (server components + `fetch`); el cálculo de reglas queda en el servidor.
- **Listo cuando:** la pantalla no importa `@gravl/mock-data` con `DATA_SOURCE=api`.

### Fase 4 · Escrituras (1–2 semanas)
- `POST /nudges` (reevalúa `nudgeDecision` en el servidor, registra en `nudge` con grupo de control).
- Mantenimiento de máquinas → el motor de rutinas deja de usarla.
- Retos con push de lanzamiento.
- **Listo cuando:** un nudge llega al teléfono real y queda auditado.

### Fase 5 · ERP del partner y acceso (2–4 semanas, según el ERP)
- Conector del ERP de SportClub: plan, cuota, apto (estado y vencimiento), altas/bajas, check-ins.
- `POST /access/check` con latencia < 150 ms (cache de decisiones, invalidación por evento).
- **Listo cuando:** el molinete de una sede piloto consulta a GRAVL y el panel de Accesos muestra las pasadas reales.

### Fase 6 · Producción
- Cuentas por usuario y roles (Dirección, Gerente de sede, Recepción); consola con SSO + MFA.
- Rate limit en Redis/KV, logs y métricas, backups, `audit_log`, alertas.
- Pentest externo, DPA con cada partner, actualización de términos y privacidad.
- **Listo cuando:** checklist de `seguridad.md` completo y piloto firmado.

---

## 6. Cómo verificamos que no se rompe nada

- **Dominio:** los tests de `packages/domain` (reglas) se corren igual contra datos reales.
- **Contrato:** tests que validan cada respuesta del Partner API contra `api/partner-api.yaml`.
- **Aislamiento:** test automático "el partner A no puede leer nada del partner B" en cada endpoint.
- **Consentimiento:** test "un socio sin PERFORMANCE no devuelve Strength Score".
- **E2E:** los flujos de la demo (nudge, acceso, mantenimiento, reto) contra un entorno de staging.

---

## 7. Riesgos y cómo se mitigan

| Riesgo | Mitigación |
| --- | --- |
| El core no guarda el gimnasio del entrenamiento | Pedirlo primero; es un campo, no un proyecto |
| Dashboards pesados degradan la app | Nunca leer la base primaria: réplica o read models |
| El ERP del partner no tiene API | Arrancar con export diario (CSV/SFTP) y migrar a API |
| Fuga de datos entre partners | RLS en la base + test automático por endpoint |
| Datos de salud (apto, readiness) | GRAVL solo guarda estado y fecha del apto; readiness solo agregado y con consentimiento explícito |

---

## 8. Prompt sugerido para arrancar

> "Te paso la información de GRAVL [pegar/adjuntar]. Leé `docs/tecnico/paso-a-produccion.md`, completá la sección 3 con estas respuestas, decime qué falta de la sección 2 y arrancá por la Fase 0 y la Fase 1."
