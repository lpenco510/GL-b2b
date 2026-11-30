# Mapa de la documentación

Cuatro carpetas. Si leés una sola cosa, leé **[capas](producto/capas.md)**.

| | Carpeta | Para qué | Empezá por |
| --- | --- | --- | --- |
| 🧩 | [producto/](producto/) | Qué es y cómo funciona | [capas](producto/capas.md) · [perfiles y roles](producto/perfiles.md) |
| 💼 | [negocio/](negocio/) | Por qué y cómo gana plata | [modelo](negocio/modelo.md) · [sistemas de gimnasios](negocio/sistemas-de-gimnasios.md) |
| 🤝 | [comercial/](comercial/) | Cómo se vende y se arranca un cliente | [onboarding](comercial/onboarding.md) · [discovery](comercial/discovery.md) |
| ⚙️ | [tecnico/](tecnico/) | Cómo está hecho y cómo pasa a producción | [arquitectura](tecnico/arquitectura.md) |

## Todo, en una lista

**🧩 Producto**
- [capas.md](producto/capas.md): el sistema por capas (integrar o proveer) y mi opinión.
- [perfiles.md](producto/perfiles.md): quién entra a qué, los roles dentro del gimnasio y los planes.
- [funcionalidades-gimnasio.md](producto/funcionalidades-gimnasio.md): qué necesita un gimnasio (apto, QR, cobro) y qué parte hace GRAVL.
- [design-system.md](producto/design-system.md): reglas visuales.

**💼 Negocio**
- [sistemas-de-gimnasios.md](negocio/sistemas-de-gimnasios.md): qué usan SportClub y las grandes cadenas (EVO, etc.) y qué significa para GRAVL.
- [modelo.md](negocio/modelo.md): qué vendemos, a quién, cómo cobramos y qué no hacemos.
- [mercados.md](negocio/mercados.md): moneda, cobro, factura y ley de datos por país.
- [roadmap.md](negocio/roadmap.md): próximos pasos y **preguntas abiertas**.
- [para-el-equipo-gravl.md](negocio/para-el-equipo-gravl.md): resumen corto para mandar a GRAVL.

**🤝 Comercial**
- [proceso.md](comercial/proceso.md): de prospecto a cliente.
- [onboarding.md](comercial/onboarding.md): discovery → capas → entregables → implementación.
- [discovery.md](comercial/discovery.md): las preguntas de la primera reunión.
- [demo-con-su-marca.md](comercial/demo-con-su-marca.md): la demo con el logo del prospecto en 2 minutos.

**⚙️ Técnico**
- [arquitectura.md](tecnico/arquitectura.md): apps, paquetes y cómo se aíslan los datos.
- [identidad-y-datos.md](tecnico/identidad-y-datos.md): la cuenta es del socio; consentimiento.
- [integracion-gravl.md](tecnico/integracion-gravl.md): qué se conecta hoy con la API de GRAVL.
- [seguridad.md](tecnico/seguridad.md): cómo está protegido y qué falta.
- [paso-a-produccion.md](tecnico/paso-a-produccion.md): ⏸ el plan para dejar los datos simulados (en pausa hasta la reunión).
- Contrato de la API: [`api/partner-api.yaml`](../api/partner-api.yaml) · Base de datos: [`db/schema.sql`](../db/schema.sql).
