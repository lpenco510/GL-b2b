# GRAVL B2B

El negocio B2B de GRAVL: el **portal** que usan gimnasios, empresas y coaches, y la **consola** interna con la que GRAVL vende y gestiona clientes.

## Demo online

| | URL | Para quién |
| --- | --- | --- |
| **Portal de partners** | https://gravl-partners.vercel.app | Gimnasios, empresas, coaches |
| **Consola interna** | https://gravl-console.vercel.app | Equipo GRAVL |

Son dos sitios con contraseñas distintas (`DEMO_PASSWORD` y `CONSOLE_PASSWORD`). Se cambian en Vercel → proyecto → Settings → Environment Variables → *Redeploy*.

**Se actualizan solos:** cada cambio que llega a la rama `main` de GitHub vuelve a publicar los dos sitios en 1–2 minutos. No hace falta hacer nada en tu computadora.

## Documentación

👉 **[docs/README.md](docs/README.md)**: el mapa, en una pantalla.

## Qué hay en el repo

```
apps/partner/    Portal del partner                       → localhost:3000
apps/console/    Consola interna de GRAVL                 → localhost:3001
packages/domain/ Reglas de negocio (capas, roles, acceso, planes…) + tests
packages/ui/     Design system
packages/mock-data/  Datos simulados (se reemplazan por la API)
packages/gravl-api/  Cliente de la API pública de GRAVL
packages/auth/   Sesión y login
api/             Contrato de la Partner API (OpenAPI)
db/              Esquema de base de datos propuesto
docs/            Documentación (producto, negocio, comercial, técnico)
```

## Recorrido sugerido (5 minutos)

En el portal (ejemplo: **SportClub**, 12 sedes, datos simulados):
1. **Command Center**: qué hacer hoy. Respeta el plan de cada socio: Flex se reactiva; Plus y Total no se molestan.
2. **Socios**: abrí uno para ver por qué se lo puede contactar o no.
3. **Accesos & apto**: quién puede entrar hoy, con el motivo; "Validar socio".
4. Arriba a la derecha, **Ver como → Recepción**: el portal se reduce a lo que necesita la recepción.
5. **Configuración**: equipo, permisos por rol y capas activas.

En la consola: **Onboarding** (discovery → capas → entregables) y **Demo para prospecto** (la demo con su marca).

## Correr la demo en tu computadora (opcional)

Necesitás [Node.js 20.9+](https://nodejs.org) y Git.

```bash
git clone https://github.com/lpenco510/GL-b2b.git
```

```bash
cd GL-b2b && npm install && npm run dev
```

| Comando | |
| --- | --- |
| `npm run dev` | Portal + consola en modo desarrollo (contraseña local: `gravl`) |
| `npm test` | Tests de las reglas de negocio |
| `npm run typecheck` / `npm run lint` / `npm run build` | Chequeos y build |

> Next.js 16 (`cacheComponents`) + Tailwind v4. Antes de tocar APIs de Next, leé `node_modules/next/dist/docs/` (ver `AGENTS.md`).
