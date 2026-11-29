# Qué necesita un gimnasio para funcionar y qué parte hace GRAVL

> La regla: **si el gimnasio ya tiene sistema (SportClub), GRAVL se integra y no duplica nada. Si no tiene, GRAVL puede proveer esas capas.** Ver [capas.md](capas.md).

## 1. Cómo opera SportClub hoy (lo que se puede ver en público)

- **Carnet digital con QR.** El socio entra a la sede escaneando un QR desde la app "SportClub" (el paquete Android es `com.muvinai.carnet2`, así que probablemente el sistema es de Muvinai). Fuentes: [Google Play](https://play.google.com/store/apps/details?id=com.muvinai.carnet2&hl=en_US), [App Store](https://apps.apple.com/app/id1583613615), [El Cronista](https://www.cronista.com/informacion-gral/experiencia-digital-a-otro-nivel-la-nueva-actualizacion-de-la-app-sportclub).
- **Apto médico obligatorio.** En CABA la Ley 5.397 obliga a pedir el apto físico a los socios de gimnasios; la reglamentación define su vigencia. Sin apto vigente, el socio no debería entrar. Fuentes: [Ley 5.397](https://archivo.consejo.org.ar/noticias16/files/Ley_5397.pdf), [Boletín Oficial CABA](https://documentosboletinoficial.buenosaires.gob.ar/publico/PE-DIS-MJYSGC-DGLYTAGC-6-20-ANX-23.pdf). Hay servicios que emiten el apto en el día, lo que vuelve viable avisarle al socio antes de que venza: [Salud y Movimiento](https://saludymovimiento.com.ar/apto-fisico-deportivo-en-el-dia/).
- **Planes por categoría de sede.** Hay planes (Flex, Plus, Total y otros) que habilitan distintos grupos de sedes. Algunas sedes se pueden usar con cargo extra.
- **Convenios corporativos y con prepagas.** Por ejemplo con OSDE y con consejos profesionales. Fuentes: [OSDE](https://www.osde.com.ar/novedades/osde-y-sportclub-volve-al-gimnasio-con-mas-beneficios-22782.html), [Consejo Profesional](https://www.consejo.org.ar/storage/attachments/MasInformacion-SportClub.pdf-g74tjB3UYE.pdf).
- **Débito automático** con tarjeta, con gestión de morosidad.

**Contexto del mercado.** Los sistemas de gestión de gimnasios argentinos resuelven socios, cobro con débito, facturación electrónica (CAE de ARCA), control de acceso y reservas ([referencia](https://developargentina.com/blog/sistema-gestion-gimnasios-argentinos-2025)). El check-in con QR o carnet es el estándar internacional ([Zenoti](https://www.zenoti.com/es/thecheckin/gym-check-in-software-guide)).

## 2. Mapa de funcionalidades

Estado: **Hecho** = está en la demo y la regla es real · **Demo** = pantalla lista con datos simulados · **Integración** = depende del sistema del gimnasio · **Roadmap** = no está construido.

| Necesidad del gimnasio | ¿Quién la resuelve? | En GRAVL | Estado |
| --- | --- | --- | --- |
| Alta y baja de socios, planes | Su sistema, o GRAVL (capa 1) | Se lee el plan y la sede | Integrar: Demo · GRAVL: Roadmap |
| Cobro, débito, morosidad | Su sistema, o GRAVL vía procesador (capa 2) | Se lee el estado del pago; la cuota impaga bloquea el acceso y frena los nudges | Integrar: Demo · GRAVL: Roadmap |
| Facturación electrónica (CAE) | Su sistema, o GRAVL vía proveedor (capa 2) | SportClub: no aplica | Roadmap |
| **Apto médico** | Sistema de gestión (lo guarda) | **Solo se lee el estado** (vigente / por vencer / vencido / falta) y la fecha. GRAVL nunca recibe el certificado | Hecho (regla) · Integración (dato) |
| **Habilitación para el QR** | Molinete + sistema de gestión | `accessDecision`: apto + cuota + plan↔sede, con motivo; panel **Accesos & apto** | Hecho (regla) · Demo (panel) |
| Aviso de apto por vencer | — (hoy nadie lo hace bien) | Lista de socios con apto a menos de 30 días para recordarles por push | Demo |
| Uso de sedes con cargo extra | Sistema de gestión | Se marca en la decisión de acceso | Hecho |
| Reservas de clases | Su sistema, o GRAVL (capa 2) | SportClub: no aplica | Roadmap |
| Retención basada en uso real | — | Riesgo de baja por entrenamientos, intención de baja, cuotas en riesgo | Demo |
| Contactar o no al socio inactivo | — | Política por plan (abono fijo: no se reactiva; base + uso: sí) | Hecho |
| Entrenamiento personalizado | Profes (a mano) | La app GRAVL con el equipamiento de cada sede | Hecho (app) |
| Equipamiento y mantenimiento | Planilla | Inventario por sede, series registradas, "máquina ocupada", mantenimiento | Demo · Integración (eventos) |
| Horas pico | Molinete | Mapa de calor con inicios de entrenamiento | Demo |
| Comunidad y retos | Redes sociales | Retos y ranking con consentimiento | Demo |
| Convenios corporativos | Comercial | Panel de Empresas agregado (k ≥ 5) | Demo |
| Marca del gimnasio en la app | — | Logo, color y bienvenida configurables | Demo |
| Roles (Dirección, Gerente, Recepción) | — | Permisos por rol, equipo, "Ver como" y "Validar socio" para Recepción; falta el login por usuario | Demo |

## 3. Para SportClub, a propósito no

- **No cobramos, no facturamos, no reservamos clases y no generamos el QR.** Ya lo tienen: duplicarlo vuelve la venta más lenta y más riesgosa. Esas capas sirven para gimnasios que no las tienen.
- **No guardamos el certificado médico.** Es dato de salud: con el estado y la fecha alcanza.
- **No decidimos el acceso en el molinete al principio.** Primero mostramos la habilitación en el panel; consultar `POST /access/check` desde el molinete se hace en una segunda etapa, cuando su sistema lo permita.

## 4. Preguntas para validar con SportClub

1. ¿Qué sistema de gestión usan y tiene API? ¿Es de Muvinai?
2. ¿Dónde está el apto hoy: campo con fecha, archivo escaneado o las dos cosas?
3. ¿El QR se valida en línea contra el sistema o el carnet se genera sin conexión?
4. ¿Qué pasa hoy cuando un socio llega con el apto vencido? ¿Quién lo resuelve?
5. ¿Cuántos socios se dan de baja por mes y cuántos por cuota impaga?
