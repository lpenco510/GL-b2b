# Capas: cómo se arma GRAVL B2B para cada cliente

> En una frase: **un solo sistema con capas que se encienden según el cliente**. Cada capa de operación se puede encender de dos formas: **la provee GRAVL** o **se integra con lo que el cliente ya tiene**.

```mermaid
flowchart TB
  subgraph C0["Capa 0 · GRAVL (siempre)"]
    T[Entrenamiento y retención]
    CO[Comunidad y retos]
    EQ[Equipamiento]
  end
  subgraph C1["Capa 1 · Operación"]
    S[Socios y planes]
    A[Acceso y apto médico]
  end
  subgraph C2["Capa 2 · Administración"]
    B[Cobros recurrentes]
    F[Facturación electrónica]
    R[Reservas y clases]
  end
  C0 --> C1 --> C2
```

| Capa | Módulo | Integrar (cliente con sistema) | Proveer GRAVL (cliente sin sistema) | Hoy |
| --- | --- | --- | --- | --- |
| 0 | Entrenamiento y retención | — | Siempre | Demo |
| 0 | Comunidad · Equipamiento | — | Opcional | Demo |
| 1 | Socios y planes | Conector con su sistema | Padrón en GRAVL | Integrar: demo · GRAVL: por construir |
| 1 | Acceso y apto | Leer apto y cuota, su carnet | Carnet QR en la app GRAVL | Integrar: demo · GRAVL: por construir |
| 2 | Cobros | Leer el estado de la cuota | Débito vía procesador de pagos | Integrar: demo · GRAVL: por construir |
| 2 | Facturación | Mandar cobros a su sistema | Vía proveedor de facturación | Por construir |
| 2 | Reservas | Leer reservas | Reservas en la app | Por construir |

**Ejemplos:**
- **SportClub:** capa 0 completa. Socios, acceso y cobros se **integran**. Facturación y reservas **no aplican**: ya las tienen.
- **Gimnasio independiente de 1 a 3 sedes sin sistema:** capa 0, más socios, acceso, cobros y facturación **provistos por GRAVL**.

## Qué pienso de la idea (sin endulzar)

**Está bien:**
1. **Capas que se desbloquean es la estructura correcta.** Permite vender lo mismo a SportClub y a un gimnasio de barrio sin hacer dos productos.
2. **"Integrar o proveer" por capa es la clave técnica.** Las pantallas leen siempre lo mismo (un socio, su apto, su cuota); solo cambia de dónde sale el dato. Así lo construimos: el panel de Accesos funciona igual en los dos modos.
3. **Ser el sistema de gestión del gimnasio chico genera permanencia.** Si GRAVL tiene el padrón y el cobro, irse cuesta. Es la "obligación de quedarse" que buscabas, ganada por utilidad y no por contrato.

**Lo que corregiría:**
1. **No es ERP ni SAP.** Un gimnasio no necesita contabilidad, stock ni sueldos. Necesita **gestión**: socios, cobro, acceso y factura. Si decimos "ERP", el cliente espera algo enorme que no vamos a hacer.
2. **Cobros y facturación no se construyen de cero.** Son temas regulados: tarjetas (seguridad PCI), débito y factura electrónica (CAE de ARCA en Argentina, otra norma en cada país). GRAVL **orquesta** sobre un procesador de pagos (Mercado Pago, Stripe) y un proveedor de facturación por país. Nunca guarda tarjetas.
3. **El orden importa más que la lista.** La capa 0 es lo que nadie más tiene; las capas 1 y 2 las tienen muchos competidores (sistemas de gestión locales). Si arrancamos por cobros y facturas, competimos donde somos más débiles. Orden sugerido:
   1. **Capa 0 + integraciones** (vender a cadenas tipo SportClub).
   2. **Socios y acceso provistos por GRAVL** (abre gimnasios chicos sin sistema; es poco y de alto valor).
   3. **Cobros vía procesador.**
   4. **Facturación y reservas**, solo si un cliente grande lo pide y lo paga.
4. **Hay un riesgo de foco para GRAVL.** GRAVL es una empresa de app de entrenamiento. Proveer gestión de gimnasios es otro negocio, con soporte, cumplimiento legal y mercados distintos. Conviene presentarlo a los founders como **fase 2 opcional**, no como el centro del pitch. El centro es: *"retención con datos reales de entrenamiento"*.
5. **Cada capa provista por GRAVL es un compromiso de soporte.** Si el molinete no abre un lunes a las 7 de la mañana, el problema es nuestro. Para el piloto conviene integrar siempre que se pueda.

## Cómo se vende

- Se cobra la **capa 0** como base y cada capa de operación como **adicional** (estructura, sin montos).
- Integrar una capa cuesta un **setup** (conector); proveerla tiene **abono mensual**.
- El onboarding define las capas. Ver [onboarding](../comercial/onboarding.md) y el **configurador** en la consola (Onboarding).

## Dónde está en el código

- Definición de capas, dependencias y entregables: `packages/domain/src/modules.ts` (con tests).
- Configuración por cliente: `packages/mock-data/src/partners.ts` (`modules`).
- Portal: el menú muestra solo las capas activas; Configuración → **Capas del sistema**.
- Consola: **Onboarding** recomienda capas a partir del discovery y arma la lista de entregables.
