# Configurar el plan Pro de una instancia de Simbai

El plan se configura en el servidor y se aplica a toda la instancia. Puedes elegir qué funciones se activan, cuándo caducan y cuántas cuentas humanas admite el servidor. Si omites el bloque `simbai`, se activan todas las funciones, sin fecha de caducidad ni límite de cuentas. La licencia de distribución del código se encuentra en [LICENSE](LICENSE).

## 1. Ejecutar una versión que incluya el cambio

Si tu instalación ya usa una compilación con este cambio, pasa al paso 2. Para una instalación existente con Docker Compose, localiza el servicio de Vikunja con `docker compose config --services`. En los ejemplos se llama `vikunja`. Conserva su configuración de base de datos, volúmenes, puertos y demás opciones.

Clona la rama publicada y construye la imagen del fork una vez. Si ya tienes el código de esa versión, ejecuta solo el último comando desde la raíz del repositorio.

```sh
git clone --branch feat/plan-simbai https://github.com/Saauulo/vikunja-simbai.git
cd vikunja-simbai
docker build -t simbai/vikunja:plan-local .
```

En el archivo Compose de tu despliegue, cambia el valor de `image` del servicio a `simbai/vikunja:plan-local`. Si ese servicio ya se construye con `build`, comprueba que el contexto apunta al código del fork. La compilación solo se repite al actualizar el código.

## 2. Escribir el plan

Abre el `config.yml` que usa tu instancia. Añade este bloque en la raíz del archivo, al mismo nivel que `service` o `database`. Si ya existe un bloque `simbai`, edítalo en su sitio.

```yaml
simbai:
  expiresat: "2027-01-01T00:00:00+01:00"
  maxusers: 10
  features: "admin_panel,time_tracking,audit_logs"
```

Este ejemplo permite diez cuentas y activa tres funciones hasta la medianoche del 1 de enero de 2027 en la España peninsular. Las invitaciones quedan desactivadas.

| Ajuste | Valores admitidos | Efecto |
| --- | --- | --- |
| `expiresat` | Fecha RFC 3339 entre comillas, con `Z` para UTC o un desfase como `+01:00`. Usa `""` para duración indefinida. | Al llegar a ese instante, el servidor deja de ofrecer las funciones Pro. Las cuentas conservan el acceso básico. |
| `maxusers` | Entero mayor o igual que cero. `0` significa ilimitado. | Cuenta las cuentas humanas registradas, incluidas las desactivadas y las pendientes de confirmar. Excluye los bots. |
| `features` | `all`, `none` o identificadores separados por comas. | Selecciona las funciones disponibles mientras el plan esté vigente. Las comprobaciones de permisos siguen aplicándose a cada usuario. |

| Identificador | Función |
| --- | --- |
| `admin_panel` | Panel de administración para administradores de la instancia |
| `time_tracking` | Registro del tiempo dedicado a tareas |
| `audit_logs` | Auditoría de actividad |
| `user_invites` | Invitaciones de usuarios mediante enlaces |

Para gestionar invitaciones desde la interfaz, habilita tanto `admin_panel` como `user_invites` y entra como administrador.

## 3. Aplicar los ajustes

**Si usas un archivo con Docker Compose**, añade el montaje a los volúmenes existentes del servicio. El archivo de origen debe existir en el host y ser legible por el contenedor. Esta línea supone que `config.yml` está junto al archivo Compose.

```yaml
services:
  vikunja:
    image: simbai/vikunja:plan-local
    volumes:
      - ./config.yml:/etc/vikunja/config.yml:ro
      # Conserva aquí los demás volúmenes de tu instalación.
```

**Si prefieres variables de entorno**, añade estas tres entradas a `environment` en ese mismo servicio. Las variables tienen prioridad sobre los valores equivalentes del archivo.

```yaml
    environment:
      VIKUNJA_SIMBAI_EXPIRESAT: "2027-01-01T00:00:00+01:00"
      VIKUNJA_SIMBAI_MAXUSERS: "10"
      VIKUNJA_SIMBAI_FEATURES: "admin_panel,time_tracking,audit_logs"
```

Desde el directorio del archivo Compose, recrea el contenedor y revisa su arranque. Al usar varias réplicas, aplica el mismo plan a todas y a los procesos que crean usuarios mediante la CLI.

```sh
docker compose up -d --force-recreate --no-deps vikunja
docker compose logs --tail=50 vikunja
```

**Si usas el binario**, indica el archivo con `vikunja web --config /ruta/config.yml`. Si el proceso está gestionado por un servicio, configura esa ruta en el servicio y reinícialo. Cada edición del plan requiere volver a arrancar el proceso. La llegada de una fecha de caducidad ya cargada surte efecto en ejecución.

## 4. Comprobar el resultado

Cambia la URL por la de tu servidor. Esta consulta pública muestra las funciones activas y requiere `curl` y `jq`.

```sh
curl -fsS https://tareas.ejemplo.es/api/v2/info | jq '.enabled_pro_features'
```

Con el ejemplo del paso 2, antes de la caducidad, el resultado es:

```json
["admin_panel", "audit_logs", "time_tracking"]
```

Al caducar, la lista pasa a `[]`. Con el panel activado, un administrador puede consultar la sección de licencia del resumen de administración. El endpoint autenticado `GET /api/v2/admin/overview` incluye `license.max_users`, `license.licensed` y, cuando se define una fecha, `license.expires_at`.

## 5. Renovar, cambiar de plan o corregir un ajuste

| Quieres… | Modificación y resultado |
| --- | --- |
| Renovar el plan | Cambia `expiresat` por una fecha futura y vuelve a arrancar el servicio. Se reactivan las funciones seleccionadas. Puedes hacerlo desde el servidor aunque haya caducado el panel. |
| Añadir invitaciones | Añade `user_invites` a `features`, aplica el cambio y comprueba `/api/v2/info`. |
| Ampliar de 10 a 25 cuentas | Cambia `maxusers` a `25` y aplica el cambio. Las altas vuelven a estar disponibles mientras queden plazas. |
| Reducir el cupo | Las cuentas existentes se conservan. Las altas se bloquean mientras el total sea igual o superior al nuevo límite. Desactivar una cuenta conserva su plaza. |
| Mantener el cupo al caducar | El límite de registros se sigue aplicando después del vencimiento. Se cambia por separado con `maxusers`. |
| Volver a los valores iniciales | Establece `expiresat: ""`, `maxusers: 0` y `features: "all"`. Aplica el cambio en todas las réplicas. |

Si el servicio no arranca, busca `Invalid Simbai plan` en los registros. Comprueba la zona horaria de la fecha, que el cupo sea un entero no negativo y que los identificadores estén escritos exactamente como en la tabla. Si arranca con valores inesperados, revisa la imagen, la ruta del archivo y las tres variables de entorno. Si una alta devuelve HTTP `409` con el código `1042`, se ha alcanzado el cupo de esa instancia.

## Cómo funciona por dentro

1. **Lectura del plan.** El arranque del backend llama a `license.Init()`. Crea o recupera el identificador de instancia, valida los ajustes y guarda en memoria una copia del plan. Este recorrido usa la configuración local y funciona sin clave comercial ni consultas periódicas a un servidor de licencias. [Inicialización](pkg/initialize/init.go) · [Ajustes y valores iniciales](pkg/config/config.go) · [Lógica del plan](pkg/license/license.go)
2. **Caducidad y funciones.** Cada consulta del estado compara la hora del servidor con el vencimiento. La API y los controles de acceso a funciones consultan ese mismo estado. Habilitar el panel mantiene el requisito de que el usuario sea administrador. [Estado y funciones](pkg/license/license.go) · [Información de la instancia](pkg/routes/api/shared/info.go)
3. **Cupo de cuentas.** Cuando hay límite, la creación de un usuario humano bloquea la fila de estado de la licencia dentro de la transacción, cuenta las cuentas humanas y acepta o rechaza el alta antes de insertarla. Así se coordina la última plaza entre solicitudes simultáneas. Una cuenta reactivada ya estaba incluida en el recuento. [Creación y recuento](pkg/user/user_create.go) · [Error de cupo](pkg/user/error.go)
4. **Pruebas al modificar el código.** Desde la raíz, con el entorno de desarrollo del proyecto preparado, ejecuta la siguiente selección. Cubre el plan predeterminado, los valores configurados y el registro HTTP al agotarse la última plaza. [Pruebas del plan](pkg/license/offline_test.go) · [Prueba de registro](pkg/webtests/huma_auth_test.go)

```sh
go tool mage test:filter 'TestConfiguredInstancePlan|TestBundledFeaturesAtStartup|TestHumaInstanceUserLimit'
```
