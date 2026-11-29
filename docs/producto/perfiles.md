# Quién es quién (en una página)

Hay **dos ejes** que se suelen mezclar: *quién usa el sistema* y *qué tipo de cliente es*.

## Eje 1 · Quién entra y a qué app

| Perfil | Ejemplo | Entra a | Ve |
| --- | --- | --- | --- |
| **GRAVL (nosotros)** | founders, ventas, soporte | **Consola** (`apps/console`) | Todos los partners, precios, márgenes, mercados |
| **Partner** | SportClub: gerente general, gerente de sede | **Portal** (`apps/partner`) | Solo SU red: sus sedes, sus socios vinculados, su acuerdo |
| **Socio** | Sofía, socia de SportClub Palermo | **App GRAVL** (la que ya existe) | Su entrenamiento. Y puede ver y revocar a quién le comparte datos |

Son tres puertas distintas, con logins distintos. Nadie entra por la puerta de otro.

Dentro del partner hay roles. **Ya están en la demo**: arriba a la derecha, "Ver como".

| Rol | Alcance | Entra a |
| --- | --- | --- |
| **Dirección** | Todas las sedes, acuerdo, marca y equipo | Command Center |
| **Gerente de sede** | Solo su sede: socios, accesos, equipamiento, retos. No ve el acuerdo ni otras sedes | Command Center de su sede |
| **Recepción** | Su sede: validar socios en el ingreso y ver el molinete. Puede reportar una máquina rota | Accesos & apto |

La tabla completa de permisos está en el portal, en Configuración, y en código en `packages/domain/src/roles.ts`. En producción la aplica la Partner API: el portal solo oculta lo que el rol no puede ver.

## Eje 2 · Qué tipo de cliente es el partner

| Tipo | Ejemplo | Quién paga | Qué ve |
| --- | --- | --- | --- |
| **Cadena de gimnasios** | SportClub | La cadena | Socio por socio (con consentimiento) |
| **Empresa** (Corporate) | Nimbus Tech | RR. HH. | **Solo agregados** por área, nunca personas |
| **Coach** | Fuerza Studio | El coach | Sus clientes, uno por uno |

En la demo, el selector de arriba a la izquierda del portal cambia de tipo de cliente (SportClub, Nimbus, Fuerza Studio) para mostrar cómo se adapta el producto.

## Eje 3 (solo cadenas) · El plan del socio

Dentro de SportClub no todos los socios valen lo mismo para el negocio:

| Plan SportClub | Cómo paga | Qué conviene | Qué hace GRAVL |
| --- | --- | --- | --- |
| **Flex** | Base + cada uso (con tope) | Que venga más: cada visita es ingreso | Reactiva a quien dejó de venir |
| **Plus / Total** | Abono fijo | Que no se dé de baja | No molesta al que paga y no viene. Actúa solo si quiere darse de baja |

Esto es lo que antes llamábamos "low-cost / débito automático". No es un tipo de gimnasio: **es un tipo de plan**, y conviven en la misma cadena.

> Planes y categorías de sede (Flex, Plus, Total, Elite; +1.100 sedes) tomados de sportclub.com.ar. Todos los números de socios, actividad y bajas de la demo son **simulados**.
