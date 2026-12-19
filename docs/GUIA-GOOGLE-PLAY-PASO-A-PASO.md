# Playlist Músicos: guía para Google Play

Guía preparada el 15/12/2026. Seguí los pasos en orden. Los nombres de algún menú pueden variar según el idioma o la cuenta; dentro de Play Console seleccioná siempre Playlist Músicos.

## Datos de la aplicación

| Dato | Valor |
|---|---|
| Nombre | Playlist Músicos |
| Responsable | Marcos Sebastián Abella |
| Soporte | marcos.s.abella@gmail.com |
| Web | [playlistmusicos.netlify.app](https://playlistmusicos.netlify.app) |
| Privacidad | [Política de privacidad](https://playlistmusicos.netlify.app/privacidad.html) |
| Eliminación de cuenta | [Eliminar mi cuenta](https://playlistmusicos.netlify.app/eliminar-cuenta.html) |
| Contacto público | [Soporte](https://playlistmusicos.netlify.app/soporte.html) |
| Supabase propio | lvixlwxosoyqpjuzcyvo |

La web se publica en Netlify y Android incluye sus recursos. Google Play procesa las suscripciones y Supabase valida los derechos de acceso. No se necesita Render.

Hoy existe un APK de prueba; todavía no hay un AAB de producción firmado y listo para subir. Los cobros y los límites comerciales siguen desactivados.

## 1. Crear o abrir la cuenta de desarrollador

Entrá a [Google Play Console](https://play.google.com/console/). Si todavía no tenés cuenta, iniciá el [registro de desarrollador](https://play.google.com/apps/publish/signup).

1. Usá la cuenta Google con la que vas a administrar la aplicación.
2. Elegí cuenta personal si vas a publicar como persona; organización si corresponde a una entidad real y podés aportar sus datos.
3. Completá nombre, país, dirección y contacto con datos reales.
4. Leé y aceptá los acuerdos y completá el registro. Google informa una cuota única de USD 25.
5. Realizá la verificación de identidad y las comprobaciones de teléfono, correo o dispositivo que te solicite la consola.

Estos pasos personales los completás vos. No hace falta compartir contraseña, códigos de verificación ni documentos por el chat. [Ayuda oficial de registro](https://support.google.com/googleplay/android-developer/answer/6112435?hl=es).

**Al terminar:** podés entrar al panel de tu cuenta de desarrollador.

## 2. Configurar el perfil para recibir pagos

Dentro de Play Console, buscá **Configuración / Perfil de pagos** y seguí el proceso para vender productos. También podés consultar el [Centro de pagos de Google](https://payments.google.com/).

Completá titular, domicilio fiscal, datos tributarios y cuenta bancaria según lo que pida tu país. El perfil que Google usa para pagarte debe quedar asociado a la cuenta de desarrollador. Esta configuración es necesaria para vender suscripciones. [Preparación de Google Play Billing](https://developer.android.com/google/play/billing/getting-ready?hl=es-419).

**Al terminar:** el perfil de comerciante queda habilitado o en verificación. Comprobá en la consola la comisión, impuestos, monedas y condiciones aplicables a tu cuenta; los precios de esta guía son referencias en USD.

## 3. Definir el identificador y preparar el AAB firmado

Este paso lo preparo técnicamente antes de la primera subida:

- Identificador actual de prueba: **com.playlistmusicos.preview**.
- Propuesta para producción: **com.playlistmusicos.app**. Es una propuesta; todavía no está aplicada ni reservada en Google.
- Nombre visible: **Playlist Músicos**.
- Preparar la clave de subida, su copia de seguridad y **Play App Signing**.
- Verificar el retorno OAuth de Android, las URL públicas y los requisitos vigentes de Android/Billing.
- Generar y verificar un **AAB de producción firmado**. El APK de prueba actual no reemplaza ese archivo.

El identificador del paquete se debe acordar antes de registrar/subir la aplicación: después identifica a esa aplicación y no se cambia para una actualización. Conservá de forma segura la clave de subida y sus contraseñas. [Firma de aplicaciones de Android](https://developer.android.com/studio/publish/app-signing?hl=es-419).

**Al terminar:** tendrás el identificador definitivo y un archivo .aab que coincida con él. No actives releaseReady solo para saltar las verificaciones: faltan la configuración y la comprobación real de la firma.

## 4. Crear Playlist Músicos en Play Console

Abrí [Play Console](https://play.google.com/console/), elegí **Crear aplicación** y completá:

| Campo | Qué poner |
|---|---|
| Nombre | Playlist Músicos |
| Idioma | Español, preferentemente Latinoamérica |
| Tipo | Aplicación |
| Precio de descarga | Gratis |
| Correo de contacto | marcos.s.abella@gmail.com |
| Paquete, si lo solicita | El identificador definitivo del paso 3 |

La descarga gratis es compatible con vender suscripciones dentro de la app. Revisá las declaraciones y guardá. [Creación de una aplicación](https://support.google.com/googleplay/android-developer/answer/9859152?hl=es).

**Al terminar:** aparece la ficha de Playlist Músicos y su lista de tareas pendientes.

## 5. Revisar el ingreso con Google para testers y revisores

Abrí el proyecto propio en [Google Auth Platform](https://console.cloud.google.com/auth/overview).

- [Clientes](https://console.cloud.google.com/auth/clients): el cliente de ingreso actual es de tipo **Aplicación web**, porque Android usa el navegador seguro y Supabase. No hace falta reemplazarlo por un cliente Android para este flujo.
- Origen web: **https://playlistmusicos.netlify.app**.
- Callback autorizado en Google: **https://lvixlwxosoyqpjuzcyvo.supabase.co/auth/v1/callback**.
- [Marca](https://console.cloud.google.com/auth/branding): nombre Playlist Músicos, correo de soporte, web y política de privacidad de la tabla inicial.
- [Público / Audience](https://console.cloud.google.com/auth/audience): mientras esté en pruebas, autorizá los correos de los testers. Antes del lanzamiento general, prepará el acceso de producción y atendé las verificaciones que Google solicite.
- Mantener solo los permisos básicos necesarios para el ingreso: openid, correo y perfil.

Crear testers en Play Console no los agrega automáticamente a la lista de usuarios de prueba de Google OAuth. Son configuraciones diferentes. El acceso de los revisores debe estar operativo. [Google con Supabase](https://supabase.com/docs/guides/auth/social-sign-in/auth-google).

**Al terminar:** un tester autorizado puede ingresar desde la instalación de Android, y existe una forma funcional de acceso para revisión.

## 6. Completar la ficha de Play Store

En tu app buscá **Presencia en Google Play Store / Ficha principal**. Completá categoría, descripciones, contacto y recursos gráficos.

Propuesta de descripción breve: **Tus letras, acordes y repertorios listos para el escenario.**

Categoría sugerida: **Música y audio**. La descripción debe reflejar las funciones reales: lectura offline de contenido guardado, listas personales, biblioteca y listas de banda, ingreso con Google y respaldo de repertorios. No anuncies cobros activos hasta completar su habilitación.

Preparar un icono de tienda de **512 × 512 px**, gráfico de funciones de **1024 × 500 px** y capturas reales de la aplicación. Recomiendo cuatro capturas de teléfono de **1080 × 1920 px**, mostrando repertorio, lector, banda y ajustes. Confirmá los requisitos que muestre la consola antes de subirlas. [Especificaciones oficiales de recursos](https://support.google.com/googleplay/android-developer/answer/9866151?hl=es).

**Al terminar:** se puede previsualizar una ficha completa y coherente con el AAB.

## 7. Completar Contenido de la aplicación

Dentro de la app buscá **Política y programas / Contenido de la aplicación** y resolvé sus tareas:

1. **Privacidad:** pegar https://playlistmusicos.netlify.app/privacidad.html.
2. **Eliminación de cuenta:** pegar https://playlistmusicos.netlify.app/eliminar-cuenta.html donde lo pida el formulario correspondiente.
3. **Anuncios:** la versión actual no incorpora publicidad.
4. **Acceso a la app:** explicar que se ingresa con Google y cómo acceder a las funciones que deban revisar. Si Google pide credenciales de demostración, usar una cuenta exclusiva para revisión con datos de prueba y permisos suficientes; no la cuenta personal del responsable.
5. **Audiencia y clasificación:** responder según el público y contenido reales. La clasificación se obtiene del cuestionario; no se asigna por suposición.
6. Completar las otras declaraciones que correspondan a las funciones y permisos efectivamente incluidos.

[Ayuda para preparar la revisión](https://support.google.com/googleplay/android-developer/answer/9859455?hl=es).

En **Seguridad de los datos**, revisar la autenticación, nombre/correo/identificadores, contenido guardado, servicios de búsqueda, información técnica de proveedores y compras cuando se habiliten. No declarar que no se recopilan datos: existe ingreso y respaldo en Supabase. La clasificación de recopilación y compartición debe seguir las definiciones de Google y la versión final; no se completa copiando respuestas genéricas. [Formulario y definiciones oficiales](https://support.google.com/googleplay/android-developer/answer/10787469?hl=es).

**Al terminar:** todas las declaraciones necesarias quedan respondidas y el revisor puede acceder a la app.

## 8. Subir el primer AAB a prueba interna

En [Play Console](https://play.google.com/console/), seleccioná la app y buscá **Probar y publicar / Pruebas / Prueba interna**.

1. Crear una versión de prueba interna.
2. Configurar Play App Signing cuando lo solicite.
3. Subir el AAB firmado del paso 3 y sus notas de versión.
4. Agregar tus correos de prueba y guardar la versión.
5. Distribuir el enlace de participación que genere Google.
6. Instalar desde ese enlace con la cuenta Google autorizada y probar el ingreso y las funciones.

Esta subida también permite habilitar las opciones de facturación del paquete que incluye la biblioteca de Google Play Billing. [Canales de prueba](https://support.google.com/googleplay/android-developer/answer/9845334?hl=es), [Preparación de Billing](https://developer.android.com/google/play/billing/getting-ready?hl=es-419).

**Al terminar:** la aplicación se instala desde Google Play en los teléfonos de prueba, con el paquete definitivo.

## 9. Crear los productos de suscripción

En la app de Play Console abrí **Monetizar / Productos / Suscripciones**. Crear estos productos con los IDs exactos que usa el código:

| Producto | ID exacto | Plan base sugerido | Período | Precio de referencia |
|---|---|---|---|---|
| Solista mensual | playlist_solista_mensual | mensual | 1 mes | USD 4,99 |
| Solista anual | playlist_solista_anual | anual | 1 año | USD 49,99 |
| Banda mensual | playlist_banda_mensual | mensual | 1 mes | USD 6,99 |
| Banda XL mensual | playlist_banda_xl_mensual | mensual | 1 mes | USD 8,99 |

Para cada uno: crear producto, añadir un plan base **de renovación automática**, elegir período, configurar precio y países, revisar la vista previa y activar el plan. Revisar precios locales, impuestos y conversiones en la consola. La app muestra el precio que devuelve Google Play.

Se usan productos separados mensual/anual porque así está preparado el código actual. Los IDs no deben renombrarse o sustituirse por otros sin adaptar también la app y el servidor. [Creación de suscripciones y planes base](https://support.google.com/googleplay/android-developer/answer/140504?hl=es).

No crear ofertas de cobro para **playlist_banda_anual** o **playlist_banda_xl_anual** todavía: sus precios no fueron confirmados. El plan Gratis se administra en la app; no requiere un producto de cobro.

Solista incluye un usuario; Banda hasta seis integrantes y XL hasta quince, contando al responsable. La suscripción se vincula a un proyecto y el responsable paga; los integrantes incluidos no compran otra suscripción para esa banda.

Antes de ampliar la contratación, hay que resolver y probar el cambio directo entre planes y la contratación de varias bandas del mismo plan por el mismo comprador: esos recorridos todavía no están implementados para producción. La versión actual remite a gestionar una suscripción ya activa en lugar de reemplazarla automáticamente.

**Al terminar:** los cuatro productos activos coinciden con sus IDs y precios previstos.

## 10. Crear el acceso técnico de Google Play a Supabase

Este es un paso técnico, distinto del cliente OAuth que permite iniciar sesión:

1. Elegir el proyecto exclusivo de Playlist Músicos en [Google Cloud](https://console.cloud.google.com/).
2. Habilitar [Google Play Android Developer API](https://console.cloud.google.com/apis/library/androidpublisher.googleapis.com).
3. Abrir [IAM / Cuentas de servicio](https://console.cloud.google.com/iam-admin/serviceaccounts) y crear la cuenta de servicio para verificar compras.
4. En Play Console, **Usuarios y permisos**, invitar el correo de esa cuenta de servicio y limitar su acceso a esta app. Dar los permisos de consulta financiera/pedidos y administración de pedidos/suscripciones necesarios para Billing.
5. Preparar la credencial de servidor y guardarla solo en Supabase, nunca en el APK, Netlify ni variables VITE_. No pegar su clave privada en el chat.

Google indica que ya no hace falta vincular la cuenta de desarrollador a un proyecto de Cloud para acceder a esta API; sí habilitarla y otorgar acceso a la cuenta de servicio. [Configuración oficial de la API](https://developers.google.com/android-publisher/getting_started?hl=es-419).

**Al terminar:** Supabase puede consultar y confirmar compras de este paquete con permisos de servidor.

## 11. Configurar notificaciones de renovaciones y cancelaciones

Abrir [Google Cloud Pub/Sub](https://console.cloud.google.com/cloudpubsub/topic/list) en el proyecto propio.

1. Crear un tema, por ejemplo playlist-musicos-suscripciones.
2. En los permisos del tema, agregar **google-play-developer-notifications@system.gserviceaccount.com** con el rol **Pub/Sub Publisher**.
3. En Play Console, **Monetizar / Configuración de monetización / Notificaciones en tiempo real**, indicar el nombre completo del tema y guardar. El mensaje de prueba se envía después de desplegar el receptor del paso 12.

[Configuración RTDN de Google Play](https://developer.android.com/google/play/billing/getting-ready#configure-rtdn).

Crear una suscripción push autenticada de ese tema hacia:

https://lvixlwxosoyqpjuzcyvo.supabase.co/functions/v1/play-notifications

Usar una cuenta de servicio emisora OIDC y esa URL exacta como audiencia. Configurar sus permisos de emisión de tokens conforme al proyecto. No confundir esta cuenta de envío con la cuenta de Google Play que publica en el tema. Nuestro receptor valida emisor, audiencia y correo y consulta el estado actual de la compra. [Autenticación de entregas push](https://cloud.google.com/pubsub/docs/authenticate-push-subscriptions?hl=es).

**Al terminar:** el tema y la entrega push están configurados. La recepción completa se comprueba después del paso 12.

## 12. Completar las funciones y secretos de Supabase

Abrir el [proyecto Supabase de Playlist Músicos](https://supabase.com/dashboard/project/lvixlwxosoyqpjuzcyvo). La base, Google y eliminación de cuenta ya están configurados. Para facturar todavía hay que desplegar y conectar **verify-play-purchase** y **play-notifications**.

También están preparadas **song-search**, **billing-catalog** y **billing-quote**; estas últimas no son un checkout de Mercado Pago. Ninguna publicación de Netlify las despliega por sí sola.

La configuración de servidor usa:

- GOOGLE_PLAY_PACKAGE_NAME: paquete definitivo del AAB.
- GOOGLE_PLAY_SERVICE_ACCOUNT_JSON: credencial de la cuenta de servicio, solo en secretos de Supabase.
- PLAY_PERSONAL_PRODUCT / PLAY_PERSONAL_ANNUAL_PRODUCT: los dos IDs de Solista.
- PLAY_BAND_PRODUCT / PLAY_BAND_XL_PRODUCT: IDs mensuales de Banda y XL.
- PLAY_BAND_ANNUAL_PRODUCT / PLAY_BAND_XL_ANNUAL_PRODUCT: conservar los IDs reservados del archivo de configuración, aunque sus ofertas sigan deshabilitadas. El mapa actual de verificación requiere esas variables.
- APP_ALLOWED_ORIGINS: https://localhost,https://playlistmusicos.netlify.app.
- PLAY_RTDN_AUDIENCE: URL exacta del receptor de notificaciones.
- PLAY_RTDN_SERVICE_ACCOUNT_EMAIL: correo de la cuenta OIDC de entrega push.
- PLAY_BILLING_ENABLED: se habilita al preparar las pruebas de compra, después de conectar lo anterior.

Para el AAB interno que vaya a probar compras se prepara VITE_PLAY_BILLING_ENABLED=true en el entorno Android, sin activar cobros en la versión pública por este paso. Los cupos globales se dejan para la activación comercial; sus pruebas se realizan con usuarios/proyectos controlados.

Con el receptor desplegado y configurado, volver a RTDN en Play Console y enviar el mensaje de prueba. Verificar que Supabase lo recibe y responde correctamente. Revisar también los requisitos de facturación y las tarifas de Pub/Sub en Google Cloud; no se necesita contratar Render.

**Al terminar:** el receptor está comprobado y una compra de prueba puede verificarse en el servidor. Elegir un plan localmente no concede una membresía.

## 13. Probar pagos con cuentas de licencia

En Play Console buscá **Pruebas de licencia** y agregá los correos de prueba. Un participante de prueba interna no se convierte automáticamente en tester de licencia.

Usar las tarjetas de prueba que Google muestre para esos testers y comprobar:

- Compra aprobada, rechazada y pendiente.
- Activación del plan solo tras la verificación del servidor.
- Reconocimiento de compra, renovación, vencimiento e impago.
- Restauración en otro dispositivo con la cuenta y el proyecto correctos.
- Cancelación: conservar el acceso durante el período ya pagado cuando corresponda.
- Reembolso/revocación y actualización posterior del acceso.
- Cupos de Solista, Banda y XL; propietario e integrantes no pueden activar planes por su cuenta.
- Eliminar cuenta: confirmar sus consecuencias y gestionar la suscripción por separado.

Las renovaciones de prueba pueden estar aceleradas. Verificar también el comportamiento final que no dependa de esos tiempos de prueba. [Guía oficial de pruebas de Billing](https://developer.android.com/google/play/billing/test?hl=es-419).

**Al terminar:** compras, restauraciones y notificaciones funcionan de punta a punta; no basta con ver el botón de suscripción.

## 14. Hacer la prueba cerrada que corresponda

Para cuentas personales creadas después del 13/11/2023, Google exige actualmente una prueba cerrada con al menos **12 testers durante 14 días continuos** antes de solicitar acceso a producción. La prueba interna no sustituye ese requisito. Comprobar en la consola lo aplicable a tu cuenta. [Requisitos oficiales](https://support.google.com/googleplay/android-developer/answer/14151465?hl=es).

Invitá a los participantes, compartí el enlace, recogé sus observaciones y corregí fallos. Usá letras y datos que puedas distribuir para las pruebas. Probá teléfono real, modo avión, retorno PC↔móvil, modo claro/oscuro y copias de recuperación.

**Al terminar:** solicitá acceso a producción y respondé las preguntas de Google sobre las pruebas y sus resultados. El cumplimiento del plazo no implica aprobación automática.

## 15. Activación comercial y publicación en Google Play

Cuando todo lo anterior esté verificado:

1. Confirmar identificador, firma, precios, países y condiciones del lanzamiento.
2. Preparar el AAB final con los flags de compra y cupos acordados, y habilitar la aplicación de límites en Supabase de forma coordinada.
3. Subir una versión con un versionCode mayor que los ya distribuidos para ese mismo paquete.
4. Completar las tareas pendientes del panel y enviar la versión a revisión.
5. Tras la aprobación, realizar el lanzamiento que permita tu cuenta y verificar compras reales, ingreso y páginas de soporte.

No hay un AAB comercial listo todavía; esta guía no afirma que los pagos o la ficha de tienda ya estén activos. Las publicaciones futuras se hacen únicamente cuando las pidas. La publicación actual de Netlify no publica Android en Google Play.

## Orden práctico para continuar

**Ahora:** completar cuenta de desarrollador, verificaciones y perfil de pagos. Después, confirmar el paquete definitivo y preparar el AAB firmado para la prueba interna. Luego seguimos con productos, verificación y notificaciones.

Para avanzar alcanza con informar que la cuenta está habilitada y en qué paso estás. No enviar contraseñas ni credenciales bancarias por el chat.
