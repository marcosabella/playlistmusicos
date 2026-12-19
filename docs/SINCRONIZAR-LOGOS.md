# Sincronizar logos entre móvil y PC

La versión anterior guardaba el logo únicamente en el navegador o teléfono. Esta actualización sincroniza el logo original optimizado, mostrar nombre/logo y quitar fondo blanco mediante la cuenta Google, para cada banda o solista. Cada músico conserva su elección personal. El tema claro/oscuro sigue siendo propio del dispositivo.

## Activar en producción

1. En el proyecto Supabase **propio de Playlist Músicos** (`lvixlwxosoyqpjuzcyvo`), abrir SQL Editor y ejecutar el contenido de `supabase/migrations/202612160003_project_branding.sql` una sola vez. También puede aplicarse con el flujo habitual de migraciones. No usar el proyecto Kalen.
2. Publicar la carpeta `dist` de la compilación nueva en el sitio Netlify `playlistmusicos`. Publicar solamente Netlify sin ejecutar la migración no habilita esta función.
3. Actualizar la app web en ambos dispositivos. Abrir la misma banda con la misma cuenta Google en el dispositivo que ya tiene el logo. Su imagen local se sube automáticamente si todavía no existe una copia en la nube. Cuando la pantalla muestre **Sincronizado con tu cuenta**, abrir esa banda en el otro dispositivo.

La sincronización consulta al entrar, al volver a la app, al recuperar conexión y cada 30 segundos mientras está visible. No hace falta volver a subir el archivo. No se cambia automáticamente una APK instalada: para ella hay que compilar e instalar una versión nueva por separado.

## Sin conexión y conflictos

Una modificación offline queda marcada **Pendiente de sincronizar** y se conserva incluso al cerrar o recargar. Si otra copia ya modificó el logo, se permite elegir **Usar versión de la nube** o **Conservar mi versión** antes de reemplazarlo. Quitar un logo también se sincroniza para que otro dispositivo no lo vuelva a subir por error.

Si falta la tabla o falla la conexión, aparece un aviso y **Reintentar sincronización**. El logo continúa disponible localmente. La biblioteca, los shows y sus revisiones no se modifican.

La tabla tiene acceso privado por cuenta y pertenencia al proyecto. Se elimina automáticamente al borrar la cuenta o el proyecto. La imagen normalizada PNG (hasta 1024 × 512) se guarda junto con sus opciones y revisión en una sola transacción; no se crean archivos públicos ni objetos huérfanos en Storage.

## Validación local

`npm run test:branding-sync` comprueba dos navegadores independientes (móvil y PC), cambios en ambas direcciones, recarga, migración de logos locales anteriores, cambios offline, errores/reintentos, conflictos y eliminación. `node --test tests/branding-sql.test.mjs` comprueba permisos, revisiones y borrado en PostgreSQL local mediante PGlite. Las pruebas usan cuentas simuladas.

La migración se aplicó y verificó en el Supabase propio el 16/12/2026. La tabla, función y permisos están activos, y el historial registra 202612160003. La publicación web sigue pendiente: el intento automático de acceso a api.netlify.com fue bloqueado por la red del entorno (EACCES). La carpeta dist está compilada para subirla manualmente al sitio existente.
