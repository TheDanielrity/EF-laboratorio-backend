# Despliegue en EC2 con GitHub Actions

El flujo usa dos repositorios. La API se valida y publica como imagen en GHCR. La base de datos verifica sus scripts en un SQL Server temporal. El despliegue actualiza solo el contenedor de la API y espera a que `/api/health` confirme acceso a SQL Server y Redis.

## 1. Preparar Ubuntu y los dominios

Usa una EC2 **Ubuntu Server 24.04 LTS x86-64** para ejecutar la imagen oficial de SQL Server 2022. Instala Docker Engine y el plugin Docker Compose desde el repositorio oficial. Reserva dos nombres DNS que apunten a la IP pública de la VM, por ejemplo `api.tudominio.pe` y `auth.tudominio.pe`. El proxy Caddy ocupa `80/tcp` y `443/tcp` para emitir los certificados, recibir HTTPS y redirigir HTTP. Administra la instancia por Session Manager o limita SSH a tu IP si lo necesitas. [Docker Engine para Ubuntu](https://docs.docker.com/engine/install/ubuntu/) · [SQL Server en Linux](https://learn.microsoft.com/en-us/sql/linux/containers/deploy?view=sql-server-ver16) · [Seguridad de la red de EC2](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/infrastructure-security.html)

Crea el usuario de despliegue y el directorio del servicio.

```bash
sudo adduser --disabled-password --gecos "" deploy
sudo usermod -aG docker deploy
sudo install -d -o deploy -g deploy -m 0750 /opt/restaurante
```

El grupo `docker` otorga control sobre Docker en la VM. Usa el runner solo con miembros y workflows de confianza en un repositorio privado. [Permisos de Docker](https://docs.docker.com/engine/install/linux-postinstall/) · [Runners propios](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/add-runners)

Copia `deploy/compose.ec2.yaml` y `deploy/Caddyfile` a `/opt/restaurante`. Copia `deploy/.env.ec2.example` como `/opt/restaurante/.env`. Completa los dominios, el CIDR de la IP que usará la consola de administración de Keycloak y las contraseñas. Usa valores distintos para las cuentas de SQL Server, la API y Keycloak. Enciérralas entre comillas simples en `.env` si contienen `$`. Limita el acceso al archivo con `chmod 600 /opt/restaurante/.env` y su propietario `deploy`.

Para los comandos siguientes, entra como `deploy` y usa Bash.

```bash
cd /opt/restaurante
compose=(docker compose --project-name restaurante --env-file .env -f compose.ec2.yaml)
"${compose[@]}" up -d --wait sqlserver redis
```

## 2. Inicializar SQL Server una vez

Desde la VM, guarda una copia de `restaurante-reservas-db` en un directorio accesible al usuario `deploy`. En una base nueva, ejecuta los DDL en orden. Para la VM publicada, crea los datos de demostración mediante la API. El script DML del repositorio queda para pruebas locales y CI.

```bash
set -e
repo_db=/ruta/a/restaurante-reservas-db
sqlcmd=(/opt/mssql-tools18/bin/sqlcmd -S localhost -U sa -C -b -f 65001)
for script in ddl/01_creacion_tablas.sql ddl/02_creacion_indices.sql \
              ddl/03_sp_registrar_reserva.sql ddl/04_gestion_reservas.sql; do
  "${compose[@]}" exec -T sqlserver "${sqlcmd[@]}" < "$repo_db/$script"
done
```

Abre `sqlcmd` como administrador sin pasar la contraseña por la línea de comandos.

```bash
"${compose[@]}" exec sqlserver "${sqlcmd[@]}"
```

En esa sesión, crea cuentas distintas para la API y Keycloak. Sustituye los valores de ejemplo por `APP_DB_PASSWORD` y `KEYCLOAK_DB_PASSWORD` de la VM. Para mantener la sintaxis de SQL simple en esta puesta en marcha, elige contraseñas largas sin comillas simples.

```sql
USE master;
GO
CREATE LOGIN reservas_api WITH PASSWORD = N'VALOR_DE_APP_DB_PASSWORD';
CREATE LOGIN keycloak WITH PASSWORD = N'VALOR_DE_KEYCLOAK_DB_PASSWORD';
GO
CREATE DATABASE KeycloakDB;
GO
ALTER DATABASE KeycloakDB SET READ_COMMITTED_SNAPSHOT ON;
GO
USE KeycloakDB;
GO
CREATE USER keycloak FOR LOGIN keycloak;
ALTER ROLE db_owner ADD MEMBER keycloak;
GO
USE RestauranteReservasDB;
GO
CREATE USER reservas_api FOR LOGIN reservas_api;
GRANT SELECT, INSERT, UPDATE ON dbo.RESTAURANTE TO reservas_api;
GRANT SELECT, INSERT, UPDATE ON dbo.MESA TO reservas_api;
GRANT SELECT, INSERT, UPDATE, DELETE ON dbo.CLIENTE TO reservas_api;
GRANT SELECT ON dbo.RESERVA TO reservas_api;
GRANT EXECUTE ON dbo.sp_RegistrarReserva TO reservas_api;
GRANT EXECUTE ON dbo.sp_ActualizarReserva TO reservas_api;
GO
```

Sal de `sqlcmd` con `QUIT`. Keycloak usará su propia base en SQL Server. [Keycloak con SQL Server](https://www.keycloak.org/server/db)

Si la base de reservas ya existe, aplica solo las migraciones revisadas que correspondan. Para migrar la primera versión a la actual, ejecuta primero `ddl/04_gestion_reservas.sql` y luego `ddl/03_sp_registrar_reserva.sql`. Haz una copia de seguridad antes de una actualización de esquema con datos. El workflow de la API reemplaza únicamente el contenedor `api`.

## 3. Configurar Keycloak en HTTPS

```bash
"${compose[@]}" up -d keycloak proxy
```

Cuando Keycloak responda en su dominio HTTPS, entra a su consola desde la IP configurada en `KEYCLOAK_ADMIN_CIDR` y crea:

1. Realm `restaurante-realm`.
2. Cliente OIDC público `restaurante-api` con **Standard flow** y PKCE `S256`. Registra la URI de redirección exacta de tu cliente OAuth.
3. Mapper **Audience** con `restaurante-api` como audiencia personalizada incluida en el token de acceso. Conserva el scope `roles` para obtener los roles del realm.
4. Roles de realm `personal-restaurantes` y `recepcionista`. Crea una cuenta de prueba por rol para verificar que recepción puede gestionar reservas y clientes, y recibe `403` al modificar el catálogo.

El flujo de contraseña de `request.http` sigue disponible para el realm de desarrollo local. Para la VM usa un cliente con Authorization Code y PKCE, y pega el token de acceso en **Authorize** de Swagger. La API valida el emisor público HTTPS y obtiene las claves desde el servicio interno de Keycloak. [Keycloak detrás de un proxy](https://www.keycloak.org/server/reverseproxy) · [Configuración de clientes en Keycloak](https://www.keycloak.org/docs/latest/server_admin/)

## 4. Registrar el runner y activar el despliegue

En el repositorio **privado de la API**, abre **Settings → Actions → Runners → New self-hosted runner → Linux → x64**. En EC2, ejecuta las instrucciones de registro de GitHub con el usuario `deploy` y añade la etiqueta `restaurante-ec2`. Instala el runner como servicio desde el directorio del runner.

```bash
sudo ./svc.sh install deploy
sudo ./svc.sh start
sudo ./svc.sh status
```

Configura el entorno de GitHub `ec2` para desplegar desde `main` y protege esa rama con revisiones. En **Settings → Secrets and variables → Actions → Variables**, crea la variable de repositorio `DEPLOY_EC2` con valor `true` cuando el servidor, los servicios y el runner estén listos. Si el paquete de GHCR ya existía, concede acceso de Actions al repositorio en la configuración del paquete. GitHub emite `GITHUB_TOKEN` para publicar y descargar la imagen durante cada job. [Runner como servicio](https://docs.github.com/en/actions/how-tos/manage-runners/self-hosted-runners/configure-the-application) · [Imágenes en GHCR](https://docs.github.com/en/actions/tutorials/publish-packages/publish-docker-images)

El job de despliegue está habilitado para repositorios privados. Para una entrega con repositorio público, la alternativa es ejecutar el despliegue desde un runner alojado mediante OIDC de AWS y Systems Manager. [OIDC de GitHub con AWS](https://docs.github.com/en/actions/how-tos/secure-your-work/security-harden-deployments/oidc-in-aws)

## 5. Comprobar una entrega

- Abre un PR. El workflow valida tipos, lint, compilación, el esquema OpenAPI y el rechazo de una escritura sin JWT.
- Integra el cambio en `main`. GitHub publica la imagen con el SHA del commit y el runner despliega por digest.
- Consulta `https://<API_DOMAIN>/api/health` y `https://<API_DOMAIN>/api/docs`.
- Verifica desde Swagger que las reservas existentes siguen disponibles.

Si la nueva imagen falla su healthcheck, el script intenta restaurar la última imagen verificada y el job queda en error. Los volúmenes siguen asociados al proyecto `restaurante`. Los cambios de Compose o Caddy se revisan y copian a `/opt/restaurante` por separado para que una publicación de la API solo reemplace ese servicio.
