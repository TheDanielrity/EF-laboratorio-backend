# API de reservas de restaurantes

Proyecto de laboratorio con NestJS, TypeScript, SQL Server, Redis y Keycloak. Usa Node.js 22 o superior, Docker Compose para los servicios locales y VS Code con la extensión REST Client para la demostración.

Para desplegar en AWS con GitHub Actions, sigue la [guía de CI/CD en EC2](deploy/README.md).

## 1. Iniciar SQL Server, Redis y Keycloak

Desde la raíz de la API, copia el archivo de entorno.

```powershell
Copy-Item .env.example .env
```

Completa `DB_PASSWORD` con una contraseña que cumpla la política de SQL Server y `KC_BOOTSTRAP_ADMIN_PASSWORD` con la contraseña de la consola local de Keycloak. Si la contraseña de SQL contiene `$`, enciérrala entre comillas simples en `.env` para conservar ese carácter. Con la configuración de ejemplo, la API se conecta al SQL Server del contenedor como `sa`.

```powershell
docker compose up -d --wait
docker compose exec redis redis-cli PING
```

SQL Server usa el puerto `1433`, Redis `6379` y Keycloak `8080`. Si SQL Server ya escucha en el primer puerto, asigna otro a `DB_PORT` en `.env` antes de levantar el contenedor. Redis conserva la caché en memoria.

Con ambos repositorios como carpetas hermanas, ejecuta la inicialización una vez desde la raíz de la API.

```powershell
$carpetaSql = '../restaurante-reservas-db'
$archivos = @(
  'ddl/01_creacion_tablas.sql',
  'ddl/02_creacion_indices.sql',
  'ddl/03_sp_registrar_reserva.sql',
  'ddl/04_gestion_reservas.sql',
  'dml/01_carga_inicial.sql'
)
foreach ($archivo in $archivos) {
  docker compose cp "$carpetaSql/$archivo" sqlserver:/tmp/restaurante.sql
  if ($LASTEXITCODE -ne 0) { throw "No se pudo copiar $archivo" }
  docker compose exec -T sqlserver /opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -C -b -f 65001 -i /tmp/restaurante.sql
  if ($LASTEXITCODE -ne 0) { throw "Falló $archivo" }
}
```

También puedes seguir el [orden de ejecución de SQL](../restaurante-reservas-db/README.md) en SSMS. Si la base ya está inicializada, utiliza el mismo bucle con `$archivos = @('ddl/04_gestion_reservas.sql', 'ddl/03_sp_registrar_reserva.sql')` para aplicar la actualización sin recargar los datos de prueba.

## 2. Configurar el usuario de prueba en Keycloak

1. Abre `http://localhost:8080/admin` e inicia sesión con las credenciales de administración de `.env`.
2. Selecciona `restaurante-realm`. Compose lo importa con el cliente público `restaurante-api`, Direct Access Grants y un mapper de audiencia para `restaurante-api`.
3. En **Users**, crea un usuario habilitado. En **Credentials**, asigna una contraseña con **Temporary** desactivado. Completa los campos obligatorios del perfil, como nombre, apellido y correo, si la consola los solicita. Guarda el usuario y la contraseña como `KEYCLOAK_TEST_USER` y `KEYCLOAK_TEST_PASSWORD` en `.env`.
4. En **Realm roles**, verifica que existan `personal-restaurantes` y `recepcionista`. Si el realm ya estaba importado, crea el rol que falte desde la consola. En **Users → Role mapping**, asigna `personal-restaurantes` al usuario principal y crea otro usuario que tenga solo el rol `recepcionista` de entre estos dos. Guarda sus credenciales en `.env` como `KEYCLOAK_RECEPCION_USER` y `KEYCLOAK_RECEPCION_PASSWORD`. Vuelve a ejecutar los bloques de login después de asignar los roles para obtener JWT nuevos.
5. Si creas el cliente manualmente, deja **Client authentication** desactivado, habilita **Direct access grants** y agrega un mapper **Audience** en el scope dedicado del cliente. Pon `restaurante-api` en **Included Custom Audience** y activa **Add to access token**.

El flujo `grant_type=password` de `request.http` está habilitado para la demostración local del examen. En un cliente real, usa Authorization Code con PKCE. [Documentación de Keycloak](https://www.keycloak.org/securing-apps/oidc-layers)

## 3. Ejecutar la API

```powershell
npm install --no-package-lock
npm start
```

La API lee `PORT` de `.env` o del proceso. El valor por defecto es `3000`. `npm run start:dev` reinicia el proceso al editar TypeScript. Ambos comandos de desarrollo funcionan sin `dist`. Para compilar y ejecutar la versión JavaScript, usa `npm run build` y `npm run start:prod`. `npm run lint` ejecuta ESLint y la comprobación de tipos.

## 4. Demostrar los endpoints

Abre [request.http](request.http) y ejecuta primero la petición `login`. REST Client reutiliza el `access_token` en los POST. Los bloques 12 a 18 demuestran el alta de un restaurante, el registro de su primera mesa y la reserva de esa mesa. Los bloques 19 a 28 prueban la edición, la reprogramación, la cancelación, el borrado de un cliente sin historial y la desactivación. Con `personal-restaurantes` puedes ejecutar los bloques 1 a 28. Los bloques 29 a 36 prueban las operaciones permitidas y denegadas con `recepcionista`. Ejecuta los bloques en orden. Si repites la demostración y el intervalo ya está ocupado, elige otro horario en la petición de alta.

| Endpoint | Resultado esperado |
| --- | --- |
| `GET /api/health` | `200` cuando SQL Server y Redis responden. `503` identifica cuál servicio no está disponible. |
| `GET /api/restaurantes` | Catálogo público con enlaces a las mesas. |
| `POST /api/restaurantes` | `201` al incorporar un restaurante activo. `403` con un JWT válido de un usuario sin el rol `personal-restaurantes`. |
| `PATCH /api/restaurantes/:id` | Edita el restaurante o cambia `activo`. |
| `GET /api/restaurantes/:id/mesas` | Mesas activas cacheadas y control para crear una reserva. |
| `POST /api/restaurantes/:id/mesas` | `201` al agregar una mesa. Requiere el rol `personal-restaurantes`. Devuelve `404` si el restaurante está inactivo o no existe y `409` si el número ya está registrado en ese restaurante. |
| `PATCH /api/restaurantes/:id/mesas/:idMesa` | Edita la mesa o cambia `activo`. Devuelve `404` si la mesa pertenece a otro restaurante. |
| `POST /api/clientes` | `201` con el rol `recepcionista` o `personal-restaurantes`. `400` con datos inválidos y `409` si el correo existe. |
| `PATCH /api/clientes/:id` | Edita datos del cliente. Requiere `recepcionista` o `personal-restaurantes`. |
| `DELETE /api/clientes/:id` | Requiere `personal-restaurantes`. Devuelve `204` si se elimina o `409` si el cliente tiene historial de reservas. |
| `GET /api/reservas` | Lista con ID de cliente y datos de la mesa. Requiere `recepcionista` o `personal-restaurantes`. |
| `POST /api/reservas` | Requiere `recepcionista` o `personal-restaurantes`. Devuelve `201` con código de confirmación y `409` ante bloqueo temporal o cruce horario. |
| `PATCH /api/reservas/:id` | Requiere `recepcionista` o `personal-restaurantes`. Reprograma con fechas o cantidad de personas, o cancela con `{"estado":"CANCELADA"}`. Devuelve `409` si el nuevo horario se cruza con otra reserva. |

Los permisos de ambos roles se aplican a todo el catálogo del realm. Los cambios de `activo` conservan el historial. Un restaurante inactivo desaparece del catálogo y una mesa inactiva desaparece de la lista de mesas. Se pueden reactivar con `{"activo":true}`. Las reservas existentes se pueden cancelar aunque la mesa o el restaurante ya estén inactivos. La cancelación libera el intervalo en SQL Server. Si el bloqueo de una solicitud reciente sigue vigente, espera a que venzan sus 10 segundos para volver a reservar.

### OpenAPI y Swagger UI

Con la API en ejecución, abre `http://localhost:3000/api/docs`. Si cambiaste `PORT`, usa el puerto configurado. El documento OpenAPI se descarga en `/api/docs/openapi.json`.

Para probar una operación protegida, ejecuta `login` en [request.http](request.http), copia el valor de `access_token` y pégalo en **Authorize** en Swagger UI. Los GET de restaurantes, mesas y salud son públicos. El listado de reservas requiere un token con uno de los dos roles. Los esquemas de entrada muestran ejemplos de restaurante, mesa, cliente y reserva, y el POST de reservas documenta ambos casos de `409`. [OpenAPI en NestJS](https://docs.nestjs.com/openapi/introduction)

### Qué almacena Redis

- Cache-Aside guarda el catálogo en `restaurantes:lista` y las mesas en `restaurante:{id}:mesas`, ambas durante 300 segundos. En un fallo de caché, las lecturas consultan SQL Server. El alta o edición de un restaurante borra la clave del catálogo. Cambiar `activo` también borra la lista de sus mesas. Las escrituras de mesas y reservas borran la clave de mesas del restaurante correspondiente. La siguiente lectura consulta SQL Server y repone la caché.
- Antes del procedimiento SQL, el servicio ejecuta `SET lock:mesa:{id_mesa}:{fecha} "1" EX 10 NX`. `fecha` es el día UTC del inicio. El bloqueo expira por sí solo. Si Redis falla, el alta devuelve `503`. SQL Server comprueba los cruces aunque las solicitudes tengan distintas fechas de inicio o el bloqueo ya haya expirado.

Para observar la caché, ejecuta los GET y luego consulta Redis. Justo después de reservar, el TTL de las mesas devuelve `-2` hasta que otro GET vuelva a llenar la caché.

```powershell
docker compose exec redis redis-cli TTL restaurantes:lista
docker compose exec redis redis-cli TTL restaurante:1:mesas
```

## Manejo de errores

El filtro global responde con `statusCode`, `message` y `path`. Si falla un DTO, `message` contiene la lista de mensajes de validación. El `503` de `/api/health` incluye el estado de SQL Server y Redis. Las excepciones inesperadas devuelven un `500` genérico y se registran en la consola del servidor.

## Archivos para la exposición

| Patrón o requisito | Archivo |
| --- | --- |
| Middleware global de peticiones | [logger.middleware.ts](src/common/middleware/logger.middleware.ts) |
| Filtro global de errores HTTP | [http-exception.filter.ts](src/common/filters/http-exception.filter.ts) |
| DTO y pipe global | [crear-reserva.dto.ts](src/modules/reservas/dto/crear-reserva.dto.ts) y [main.ts](src/main.ts) |
| Repository Pattern y parámetros SQL | [reservas.repository.ts](src/modules/reservas/reservas.repository.ts) |
| Service Layer, bloqueo e invalidación | [reservas.service.ts](src/modules/reservas/reservas.service.ts) |
| DI por tokens y providers | [database.module.ts](src/database/database.module.ts) |
| Factory Pattern aplicado a la respuesta | [reserva.factory.ts](src/common/factories/reserva.factory.ts) |
| Cache-Aside reutilizable | [cache.service.ts](src/database/cache.service.ts) |
| Passport JWT y JWKS de Keycloak | [jwt.strategy.ts](src/auth/jwt.strategy.ts) |
| Autorización por roles | [recepcion.guard.ts](src/auth/roles/recepcion.guard.ts) y [personal-restaurantes.guard.ts](src/auth/roles/personal-restaurantes.guard.ts) |
