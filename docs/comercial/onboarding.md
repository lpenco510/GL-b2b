# Onboarding

**Para qué sirve:** entender y dejar registradas las necesidades del cliente para saber **qué capas activar y qué entregarle**. La implementación viene después y depende de esto.

```
Discovery  →  Capas  →  Entregables  →  Implementación  →  Lanzamiento
(qué tiene)   (qué activo)  (qué prometo)  (semanas)          (piloto)
```

## Paso 1 · Discovery: qué tiene y qué le falta

Se hace en la primera reunión con [discovery.md](discovery.md). Las 8 preguntas que definen las capas:

| Pregunta | Si dice SÍ | Si dice NO |
| --- | --- | --- |
| ¿Tiene sistema de gestión de socios? | Socios: **integrar** | Socios: **GRAVL** |
| ¿Tiene carnet, QR o molinete? | Acceso: **integrar** | Acceso: **GRAVL** (si pide apto) |
| ¿Pide apto médico? | Acceso obligatorio | — |
| ¿Cobra con débito automático? | Cobros: **integrar** | Cobros: **GRAVL** vía procesador |
| ¿Necesita factura por cada cobro? / ¿ya la tiene? | Integrar o GRAVL | No aplica |
| ¿Tiene clases con cupo? / ¿ya tiene reservas? | Integrar o GRAVL | No aplica |

## Paso 2 · Capas

En la consola → **Onboarding**: se cargan las respuestas y sale la recomendación. Se ajusta con el cliente ahí mismo. Detalle de cada capa en [capas.md](../producto/capas.md).

## Paso 3 · Entregables

El mismo configurador arma la lista. Botón **Copiar plan**: va a la propuesta.
- Lo que está **Listo** o **En demo** se puede prometer con fecha.
- Lo que está **Por construir** se vende como roadmap, nunca como disponible.

## Paso 4 · Implementación (cadena con capas integradas, tipo SportClub)

| Semana | Qué pasa |
| --- | --- |
| 0 | Firma: contrato, DPA (tratamiento de datos) y anexo de integración. Un responsable de cada lado. Sedes de piloto y de control |
| 1 | Marca (logo, isotipo, color). Sedes con categoría. Planes y qué sedes habilita cada uno. Inventario de equipamiento. **Usuarios del equipo con su rol** |
| 2 | Conector con su sistema (aunque sea export diario): socios, plan, cuota, **apto (estado y fecha)**, ingresos. Revisar que Accesos & apto coincida con su sistema |
| 3 | Kits QR de activación en cada sede. Capacitación por rol: Gerente (30 min), Recepción (15 min, "Validar socio") |
| 4 | Lanzamiento: push de bienvenida con su marca y primer reto |
| 5–12 | Piloto con Copiloto activo. Seguimiento en semana 6. Cierre en semana 12 contra el grupo de control |

**Si GRAVL provee capas** (gimnasio sin sistema), se agregan:
- carga inicial del padrón desde planilla;
- configuración del carnet QR y de la tablet de recepción;
- alta del procesador de pagos a nombre del gimnasio.

## Versiones cortas

- **Empresa:** solo capa 0. Lista de áreas (sin nombres), invitación a empleados y lanzamiento con reto. Métricas solo agregadas por área con 5 personas o más.
- **Coach:** solo capa 0. Se hace en el día: se conecta con su cuenta GRAVL y cada cliente autoriza desde la app.
