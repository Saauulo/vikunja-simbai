# Web frontend for Vikunja

> The todo app to organize your life.

[![License: AGPL-3.0-or-later](https://img.shields.io/badge/License-AGPL--3.0--or--later-blue.svg)](LICENSE)
[![Translation](https://badges.crowdin.net/vikunja/localized.svg)](https://crowdin.com/project/vikunja)

This is the web frontend for Vikunja, written in Vue.js.

Take a look at [our roadmap](https://my.vikunja.cloud/share/UrdhKPqumxDXUbYpEGJLSIyNTwAnbBzVlwdDpRbv/auth) (hosted on Vikunja!) for a list of things we're currently working on!

For general information about the project, refer to the top-level readme of this repo.

## Project setup

```shell
pnpm install
```

### Development

#### Define backend server

You can develop the web front end against any accessible backend, including the demo at https://try.vikunja.io

In order to do so, you need to set the `DEV_PROXY` env variable. The recommended way to do so is to:

- Copy `.env.local.example` as `.env.local`
- Uncomment the `DEV_PROXY` line
- Set the backend url you want to use

In the end, it should look like `DEV_PROXY=https://try.vikunja.io` if you work against the online demo backend.


#### Start dev server (compiles and hot-reloads)

```shell
pnpm run dev
```

### Compiles and minifies for production

```shell
pnpm run build
```

### Lints and fixes files

```shell
pnpm run lint
```

## Próximas en SIMBAI

- La vista abre los próximos siete días. El rango, las dos casillas y la página pueden compartirse mediante la URL de `/tasks/by/upcoming`. Cambiar un filtro vuelve a la primera página.
- Las fechas de calendario se guardan como `YYYY-MM-DD`. La API compara desde el inicio del primer día, incluido, hasta el inicio del día siguiente al último, excluido. Usa la zona horaria de la cuenta o la del servidor si la cuenta carece de una. Las horas explícitas y los rangos relativos mantienen el límite final exclusivo.
- «Mostrar tareas vencidas» amplía la búsqueda a las tareas anteriores al comienzo del rango. «Incluir tareas sin fecha» añade las tareas pendientes que carecen de vencimiento.
- El calendario aplica el rango al seleccionar los dos días. Para editar las fechas como texto, usa «Aplicar rango» o Intro. Se admiten expresiones como `now/d+1d` y `2026-04-02||+2d`. Los campos inválidos conservan el filtro aplicado.
- El mensaje de lista vacía se muestra tras una consulta satisfactoria. Si la carga falla, la vista permite reintentar. Si falla una actualización, conserva las tareas ya cargadas.

Desde la raíz del repositorio, la prueba de navegador levanta la API y una base SQLite aislada.

```shell
mage test:e2e "tests/e2e/task/upcoming-date-range.spec.ts tests/e2e/task/overview.spec.ts"
```

## License

This project is licensed under the AGPL-3.0-or-later license. See the [LICENSE](LICENSE) file for details.
