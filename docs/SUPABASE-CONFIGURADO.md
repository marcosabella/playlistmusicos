# Supabase de Playlist Músicos — configuración aplicada

Proyecto: playlistmusicos. Referencia: lvixlwxosoyqpjuzcyvo.
URL: https://lvixlwxosoyqpjuzcyvo.supabase.co

## Cambios realizados

- Vinculado el CLI de este proyecto al Supabase indicado por el usuario.
- Antes de migrar se comprobó que no había usuarios, tablas, vistas ni funciones propias en public. No se reutilizaron cuentas ni datos de Shows/Kalen.
- Aplicadas las seis migraciones de supabase/migrations, desde 202610310001 hasta 202612160001. El historial remoto registra las seis.
- Creadas 13 tablas, todas con RLS: perfiles, proyectos, integrantes, autorizaciones por correo, invitaciones, biblioteca de canciones, listas personales, listas compartidas, membresías, comprobantes de Play, solicitudes de eliminación, límites de búsqueda y configuración comercial.
- .env.local contiene la URL y la clave pública obtenida de este mismo proyecto; no contiene service_role ni credenciales de Google. .env.example identifica la URL propia sin incluir claves.
- Cobros y aplicación de cupos siguen desactivados tanto en la app como en subscription_settings. No se otorgaron suscripciones de pago.
- No se desplegaron sitios ni Edge Functions. No se necesita Render.

## Verificación realizada

- Suite local: 61 pruebas aprobadas.
- Compilación web aprobada con la conexión propia.
- scripts/test-cloud-database.sql ejecutado en el Supabase real: crea usuarios y banda dentro de una transacción y termina con ROLLBACK. Comprobó biblioteca compartida, listas personales privadas incluso ante el responsable, permisos de consulta, copia personal, lectura de listas de banda, denegación a personas ajenas/anónimos, pérdida de acceso al pausar y protección de tokens/membresías.
- Tras la prueba quedaron 0 usuarios y 0 proyectos, igual que antes de ejecutarla.
- scripts/check-cloud-connection.mjs confirmó Auth accesible, lectura anónima de biblioteca denegada con HTTP 401 y cobros/cupos desactivados. No imprime claves.
- Google OAuth habilitado con cliente propio. Auth confirma googleEnabled=true y el inicio PKCE redirige a Google con Client ID/callback correctos desde web y Android. Falta completar un ingreso real con un usuario de prueba. Ver INGRESO-GOOGLE.md.

## Configuracion de ingreso con Google

Cliente OAuth web propio creado por el usuario e importado desde el archivo original de Google. El proveedor Google y los retornos locales/Android ya estan habilitados en este Supabase. No se reutilizaron clientes de otros proyectos. Falta completar el ingreso real con cuentas autorizadas en la audiencia de prueba.

URI de redirección autorizada en Google Cloud:

https://lvixlwxosoyqpjuzcyvo.supabase.co/auth/v1/callback

En Supabase Authentication / URL Configuration, autorizar los retornos que realmente se utilizarán: http://localhost:5174 para desarrollo, playlistmusicos-preview://auth/callback para el Android de prueba y la URL HTTPS de la web cuando se defina. Comprobar el retorno nativo contra mobile.config.json y src/mobile-domain.mjs antes de modificarlo. El identificador y el esquema de producción aún deben definirse.

Guardar el secreto OAuth únicamente en el proveedor de Supabase. Probar el ingreso de dos cuentas reales y la invitación por correo desde la app. La prueba SQL no sustituye este recorrido.

## Otros pendientes

- Desplegar funciones cuando se solicite, configurar orígenes autorizados y validar búsquedas/cotizaciones.
- Cuenta Play, firma definitiva, productos, verificación de compras, notificaciones y pruebas antes de activar cobros.
- Completar políticas, soporte y proceso de eliminación de cuentas.
- El asesor de Supabase señaló una versión de Postgres con parches pendientes y caducidad de OTP por correo superior a una hora. Revisar en el panel antes del lanzamiento; no se actualizó el motor ni se cambió la autenticación durante esta adaptación.
- El asesor también enumera la visibilidad de tablas autenticadas y RPC SECURITY DEFINER: son puntos de acceso explícitos usados por la app y protegidos por RLS/comprobaciones de rol; no equivalen a acceso irrestricto. Las pruebas reales anteriores verifican el aislamiento.

## Actualización de privacidad y cuenta

Aplicada la séptima migración, 202612160002_account_deletion.sql. Eliminación propia y cascadas verificadas en una transacción real con usuarios sintéticos y ROLLBACK, sin borrar cuentas reales. Responsable/contacto indicados por el usuario y páginas legales listas; ver PRIVACIDAD-Y-SOPORTE.md. El usuario confirmó que el acceso real con Google y el manejo principal de repertorios funcionan.
