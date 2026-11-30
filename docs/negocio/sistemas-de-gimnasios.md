# Qué sistemas usan los gimnasios (y qué significa para GRAVL)

> Investigación pública, noviembre de 2026. Donde algo no se pudo confirmar, lo digo.

## SportClub (Argentina, +1.000 sedes)

| Qué | Lo que se sabe | Confirmado |
| --- | --- | --- |
| **App del socio** | App propia "SportClub", publicada por *Sportclub Tecnología*. Su paquete Android es `com.muvinai.carnet2`, así que probablemente la desarrolló **Muvinai** | El paquete sí; quién la hizo, no |
| **Acceso** | Carnet digital con **QR** en la app. Una ficha de la app menciona acceso con FaceID y huella | QR sí; biometría, a confirmar |
| **Apto médico** | Se **carga desde la app** (según la nota, lo que más pedían los socios) | Sí |
| **Contenido** | SportClub Online: +500 clases on demand y en vivo | Sí |
| **Beneficios** | +7.500 comercios con descuento | Sí |
| **Sistema interno** (socios, cobro, facturación) | No es público | No |

**Lo que no tiene, según lo publicado: entrenamiento de fuerza personalizado** que use lo que el socio hace en la sala. Ese es el hueco de GRAVL.

## Grandes cadenas de Latinoamérica: EVO (ABC Evo, ex-W12)

Según el fabricante, lo usan **Smart Fit Group, Bluefit, Bodytech y Selfit**. W12 es brasileña y la compró **ABC Fitness**, que también es dueña de Glofox.

Funciones de EVO:
- cobro recurrente con integración a procesadores;
- agenda, clases y reservas;
- CRM con email, SMS y WhatsApp;
- reportes (BI);
- **control de acceso** con reconocimiento facial, QR y biometría;
- **varias sedes y franquicias, con API**;
- permisos y comisiones del staff;
- **prescripción de rutinas y evaluación física**;
- app del alumno (por ejemplo, la de Bluefit, que solo funciona con EVO).

## Otros que aparecen en el mercado

| Proveedor | Para quién | Nota |
| --- | --- | --- |
| Mindbody | Cadenas y boutiques, sobre todo en EE. UU. | El más grande a nivel global |
| Glofox (ABC Fitness) | Boutiques y cadenas medianas | |
| Virtuagym | Gimnasios y entrenadores | Gestión + entrenamiento |
| Trainingym | España y Latinoamérica | Socio de Mercado Fitness en el relevamiento de gimnasios argentinos |
| Locales de Argentina y Uruguay (Molinete, GymAr, Titan, SmartGym) | Gimnasios chicos y medianos | Cuotas, acceso por DNI, QR o molinete |
| **Megatlon** | — | No se pudo confirmar qué usa. Es socio de Wellhub (ex-Gympass) |

## Contexto del mercado argentino

- **8.662 gimnasios activos** (relevamiento de Mercado Fitness con Trainingym).
- **La fuerza es la actividad más practicada**, con fuerte crecimiento entre mujeres.
- Crecen las cadenas **low cost** y llegan cadenas extranjeras.
- Muchos gimnasios llegan al verano con **menos socios que hace un año**. Retener es el problema.

## Qué significa para GRAVL

1. **Las cadenas grandes ya tienen acceso, cobro y apto resueltos.** Con ellas, GRAVL **se integra**: capas 1 y 2 en modo "integrar". Las capas propias son para gimnasios chicos.
2. **EVO ya "prescribe rutinas",** pero son planillas que arma un profesor. GRAVL tiene rutinas que se adaptan solas a cada sesión y a las máquinas de cada sede, y los datos de lo que el socio realmente levanta. **La diferencia no es tener rutinas: es usar el entrenamiento real para retener.**
3. **El primer conector a construir es EVO.** Tiene API y abre Smart Fit, Bluefit, Bodytech y Selfit. Le siguen el sistema de SportClub (¿Muvinai?) y Trainingym.
4. **Ninguno de los sistemas relevados usa datos de entrenamiento real para retención.** Lo más cercano son CRMs que mandan mensajes por inactividad (días sin venir). GRAVL sabe *qué* dejó de hacer el socio y *por qué*.

## Fuentes

- [SportClub en Google Play](https://play.google.com/store/apps/details?id=com.muvinai.carnet2&hl=en_US) · [ficha APK](https://apkcombo.com/es/sportclub/com.muvinai.carnet2/) · [El Cronista: la nueva app de SportClub](https://www.cronista.com/informacion-gral/experiencia-digital-a-otro-nivel-la-nueva-actualizacion-de-la-app-sportclub)
- [W12 / ABC Evo: funcionalidades](https://w12.com.br/funcionalidades/) · [Información oficial de ABC Evo](https://w12.com.br/ai-official-information-abc-evo/) · [Vindi: ABC compra EVO W12](https://blog.vindi.com.br/abc-financial-adquire-evo-w12-software-de-gestao-de-academia/) · [App Bluefit](https://play.google.com/store/apps/details?id=br.com.w12.bluefit&hl=en_US)
- [Mercado Fitness: proveedores de software](https://mercadofitness.com/proveedores-de-software-de-gestion-gimnasios/) · [Molinete](https://molineteapp.com/) · [SmartGym](https://smartgym.uy/) · [Titan Fit Manager](https://titanfitmanager.com/) · [GymAr](https://www.comparasoftware.com/gymar)
- [ABC Fitness: Glofox](https://abcfitness.com/?p=28722) · [Zenoti: mejor software de fitness 2026](https://www.zenoti.com/thecheckin/best-fitness-software-2026)
- [iProfesional: boom de la fuerza y del low cost](https://www.iprofesional.com/negocios/433377-boom-del-entrenamiento-de-fuerza-y-gimnasios-low-cost-que-mueve-al-mercado-del-fitness-en-argentina) · [iProfesional: gimnasios con menos socios antes del verano](https://www.iprofesional.com/negocios/469457-crisis-del-fitness-los-gimnasios-pierden-socios-antes-del-verano) · [iProfesional: Gympass y Megatlon](https://www.iprofesional.com/negocios/355013-gympass-y-megatlon-se-alian-para-mejorar-el-servicio-corporativo)
