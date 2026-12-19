# Android y Google Play — sin Render

APK de desarrollo: releases/Playlist-Musicos-Android-Prueba.apk. Versión 0.2.0, identificador provisional com.playlistmusicos.preview. Recursos incluidos, biblioteca offline, exportación nativa, botón Atrás y pantalla encendida. No hay dirección de Render, WebSocket ni conexión Notebook para configurar.

## Comandos

- npm run android:apk: compilar APK de prueba con firma de depuración.
- npm run android:sync: actualizar recursos Android.
- npm run android:open: abrir Android Studio.
- npm run android:check-release: detectar configuración de lanzamiento faltante.
- npm run android:bundle: preparar AAB, bloqueado mientras falte configuración. No publica y no reemplaza la firma definitiva.
- npm run prepare:functions: preparar módulos de funciones Supabase desde las fuentes y precios actuales, sin desplegarlos.

## Antes de publicar

1. Confirmar appId y authScheme definitivos en mobile.config.json, aumentar versiones al distribuir actualizaciones y configurar Play App Signing. No se creó ficha ni se publicó nada.
2. Crear Supabase exclusivo y aplicar las migraciones en orden, incluida 202612160001_independent_reading.sql. Seguir SIN-RENDER.md.
3. Crear cliente OAuth Google, habilitar el proveedor en Supabase, autorizar el callback de Supabase en Google y ESQUEMA://auth/callback exacto en Supabase. El ingreso abre navegador seguro y vuelve con PKCE. El secreto de Google queda en Supabase.
4. Completar .env.android.local desde .env.example: VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_PUBLIC_WEB_URL, VITE_PRIVACY_URL y VITE_ACCOUNT_DELETION_URL. No usar VITE_SYNC_URL ni VITE_API_BASE_URL.
5. Desplegar funciones Supabase con APP_ALLOWED_ORIGINS incluyendo https://localhost y la web propia. billing-catalog/quote son consultas sin checkout; song-search valida la sesión y limita solicitudes. verify-play-purchase valida sesión y compra; play-notifications valida OIDC de Pub/Sub y vuelve a consultar Google.
6. Crear los productos mensuales Solista/Banda/XL y el anual Solista con sus precios confirmados. Reservar los IDs anuales de Banda/XL hasta confirmar los precios. La app no los consulta como ofertas mientras estén pendientes. Ver PLANES-Y-PRECIOS.md.
7. Crear cuenta de servicio de Google con permisos mínimos para suscripciones y guardar GOOGLE_PLAY_SERVICE_ACCOUNT_JSON solo como secreto en Supabase. Configurar los demás secretos de supabase/functions/.env.example. No incluir service_role ni secretos en el APK.
8. Configurar Pub/Sub RTDN con cuenta emisora OIDC y audiencia exacta. Probar pendiente, compra, reconocimiento, renovación, restauración, cancelación, reembolso e impago con cuentas de licencia. Solo después habilitar cobros y recompilar.
9. Privacidad, página de eliminación y soporte implementados. La eliminación propia ya borra cuenta y datos en Supabase tras confirmación; también elimina proyectos del propietario y advierte el alcance. Eliminar cuenta/proyecto no cancela suscripciones. Las páginas ya están disponibles en HTTPS en playlistmusicos.netlify.app; falta cargarlas en Play Console. Ver PRIVACIDAD-Y-SOPORTE.md.
10. Configurar ficha, icono definitivo, capturas, clasificación, Data safety y pruebas que exija la cuenta de Play. Validar en Android físico y revisar requisitos vigentes al publicar.

La biblioteca de banda se comparte; las listas personales son privadas. Publicar una lista de banda es una acción explícita y no dirige la lectura de nadie. Los roles se comprueban en la base. Las copias ya descargadas no se pueden retirar de un teléfono revocado.

La infraestructura vigente es Supabase + Google Play y hosting estático opcional. No hace falta un servidor permanente. Las guías de notebook/certificados y colaboración por códigos quedan como historia en legacy.
