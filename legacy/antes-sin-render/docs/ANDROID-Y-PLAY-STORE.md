# Android y Google Play — preparación del 15/12/2026

## Estado

Versión Android con Capacitor 8, SDK objetivo 36, recursos incluidos en el APK, modo local y biblioteca offline. Google OAuth abre el navegador seguro de Android y vuelve a la app mediante un código PKCE validado con Supabase. Exportación JSON mediante el menú nativo de compartir, botón Atrás y pantalla encendida en escenario. La web conserva sus funciones y su sistema de planes.

El identificador **com.playlistmusicos.preview** y el esquema **playlistmusicos-preview** son provisionales. No se creó una ficha de Play Store, no se publicó nada y no se activaron cobros. Las funciones de servidor y la nueva migración están preparadas, pero no se aplicaron en ningún Supabase remoto.

## Abrir y compilar

- `npm run android:sync`: compilar recursos separados en dist-android y sincronizar Android.
- `npm run android:apk`: generar APK de prueba en releases/Playlist-Musicos-Android-Prueba.apk.
- `npm run android:open`: abrir el proyecto en Android Studio.
- `npm run android:check-release`: listar configuración que falta para publicación.
- `npm run android:bundle`: generar AAB sin publicar; se bloquea si sigue la configuración provisional. La firma definitiva se configura luego en Android Studio/Play App Signing. No distribuir un AAB sin firmar.

Requiere Windows x64, JDK 21, Android SDK 36 y Node. La CLI usa Node 22 instalado dentro de node_modules, sin cambiar el Node global. Android Studio suele aportar el JDK. ANDROID_HOME/JAVA_HOME permiten indicar otras instalaciones. No instalar certificados locales en el sistema como parte de estas compilaciones.

## Cuando esté la cuenta de desarrollador

1. Confirmar appId definitivo, esquema de retorno único y productos en mobile.config.json. No usar identificadores de Kalen. Elegir appId antes de la primera publicación: identifica permanentemente la app en Play.
2. Crear Supabase exclusivo y aplicar las migraciones en orden, incluida 202612150001_mobile_memberships.sql.
3. Crear/configurar Google OAuth y habilitarlo en Supabase Auth. Autorizar el callback de Supabase en Google y `ESQUEMA://auth/callback` exacto en Supabase Redirect URLs. Este flujo usa el navegador del sistema y PKCE; no pide contraseñas Google dentro de un WebView. El Client Secret queda en Supabase.
4. Crear .env.android.local con VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_API_BASE_URL (origen HTTPS del servidor propio), VITE_SYNC_URL (WSS), VITE_PUBLIC_WEB_URL y las URLs públicas de privacidad y eliminación. Mantener VITE_PLAY_BILLING_ENABLED=false hasta probar los productos y el servidor.
5. Autorizar **https://localhost** (origen del WebView Android) en ALLOWED_ORIGINS del servidor WebSocket. La API de acordes requiere CORS para ese origen. La notebook también debe aceptar ese origen; no habilitar comodines. El modo Notebook desde Android requiere confiar en su CA para el WebView: validar en un teléfono real; Android no confía por defecto en todas las CA instaladas por el usuario. No se habilita tráfico HTTP inseguro.
6. Crear productos Solista y Banda con planes mensuales autorrenovables en Play Console. Los IDs iniciales son sugerencias configurables. La app muestra el importe devuelto por Google Play; no convierte esos precios con Banco Nación. El plan Banda lo compra el responsable para esa banda y se consulta por sus integrantes; no se cobra a cada colaborador.
7. Crear cuenta de servicio de Google con acceso mínimo a suscripciones en Play Console; guardar su JSON únicamente como secreto GOOGLE_PLAY_SERVICE_ACCOUNT_JSON en Supabase. Configurar variables de supabase/functions/.env.example. No pasar secretos por chat ni agregarlos al Git.
8. Revisar y desplegar manualmente las funciones verify-play-purchase y play-notifications al Supabase propio. Están declaradas con verify_jwt=false porque cada función valida su autenticación: sesión Supabase para verificar compras; token OIDC de Pub/Sub con audiencia y correo exactos para notificaciones. No quitar esas comprobaciones.
9. Configurar Pub/Sub RTDN con autenticación OIDC y audiencia igual al endpoint, y PLAY_RTDN_SERVICE_ACCOUNT_EMAIL igual a la cuenta emisora del push. Renovaciones, cancelaciones e impagos vuelven a consultar Google; el contenido del mensaje no activa una membresía por sí solo.
10. Probar compra, pendiente, cancelación, restauración, renovación, reembolso e impago con usuarios de licencia. Solo después habilitar PLAY_BILLING_ENABLED en servidor y VITE_PLAY_BILLING_ENABLED en la app y recompilar.
11. Preparar firma de publicación, icono definitivo, ficha, capturas reales, clasificación, Data safety, revisión de permisos/contenido y pruebas internas/cerradas exigidas por tu cuenta. Verificar los requisitos vigentes al publicar.

## Membresías y datos

La app nunca activa una membresía con un estado local ni con la pantalla de pago. La función verifica la sesión, el propietario, el producto y los identificadores ofuscados de cuenta y proyecto; consulta Google, reconoce la compra cuando corresponde y registra el estado en tablas protegidas. Los clientes solo consultan su membresía, no acceden al purchase token ni pueden activar un plan. Una cancelación conserva el período pagado; pausa, impago fuera de gracia, expiración y compra pendiente no conceden acceso. `has_active_membership` comprueba el vencimiento con la hora del servidor. Restaurar una compra no cambia su banda original.

Los límites comerciales de cada plan y el tratamiento offline al vencer siguen por definir. Esta preparación no bloquea las funciones existentes de lectura ni cambia los planes web. Antes de imponer límites, aplicarlos también en el servidor; ocultar un botón no alcanza. Se consultan las compras anteriores antes del checkout para evitar duplicados; restaurar filtra por proyecto y el servidor vuelve a comprobar esa vinculación. La integración inicial permite asociar un mismo producto a un único proyecto por cuenta de compra. Cobrar simultáneamente el mismo plan a varias bandas del mismo responsable y los cambios de responsable requieren definir e implementar ese modelo antes de ofrecerlo.

## Privacidad y eliminación de cuenta

Mi espacio incluye solicitud de eliminación para cuentas autenticadas. Registra una petición privada en account_deletion_requests y comunica que queda pendiente; no simula haber borrado la cuenta. Antes de publicar se debe definir responsable de soporte, plazo, tratamiento de bandas del propietario y datos que deban conservarse, además de procesar las solicitudes. Eliminar una cuenta no cancela por sí solo una suscripción de Google Play.

La página web pública debe permitir solicitar eliminación fuera de la app y la política de privacidad debe describir el funcionamiento real y quién es el titular. Los enlaces se configuran con VITE_PRIVACY_URL y VITE_ACCOUNT_DELETION_URL; no se publicaron textos legales ficticios ni direcciones de soporte inventadas.

## Referencias oficiales

- https://capacitorjs.com/docs/android
- https://supabase.com/docs/guides/auth/native-mobile-deep-linking
- https://supabase.com/docs/guides/auth/social-sign-in/auth-google
- https://developer.android.com/google/play/billing/backend
- https://support.google.com/googleplay/android-developer/answer/9858738
- https://support.google.com/googleplay/android-developer/answer/13327111

Las integraciones de Google/Supabase/Play con cuentas reales y la instalación en teléfonos físicos siguen pendientes hasta disponer de configuración y dispositivos.

### Esquema definitivo posterior

La tabla vigente es PLANES-Y-PRECIOS.md: Solista 4,99/49,99; Banda 14,99/149,99; Banda XL 24,99/249,99 USD mensual/anual. Sustituye el anual previo de Solista. Hay seis productos configurables. Aplicar 202612150003_subscription_scheme.sql, configurar los seis IDs del ejemplo de secretos y desplegar funciones actualizadas antes de habilitar compras. Los cupos del esquema se activan en servidor con subscription_settings.enforce_limits y en frontend con VITE_ENFORCE_PLAN_LIMITS; ambos quedan false en esta preparación. La colaboración temporal sin cuenta conserva el modo de prueba; no habilitarla en un servicio comercial con cupos sin añadir validación de plan al servidor de colaboración.
