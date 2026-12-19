# Colaboración sin cuenta y planes

## Colaboración temporal

No requiere Supabase, Google, repositorio ni alojamiento externo. El servidor Node de este proyecto incluye `/collaborate`, además de la sincronización de escenario `/sync`.

1. Ejecutar `npm run build` y `npm start` en esta carpeta. Abrir http://localhost:4174.
2. Elegir **Usar en este dispositivo**, abrir un proyecto, abrir la tarjeta **Colaborar sin cuenta** del inicio.
3. El anfitrión elige **Compartir este proyecto** y entrega el código de edición o consulta al integrante.
4. El integrante abre la app en otro navegador o dispositivo, crea un proyecto local vacío y pega el código en **Ingresar a colaboración**. Usar un proyecto vacío evita reemplazar una biblioteca existente.
5. Los editores guardan canciones y shows localmente y pulsan **Enviar mis cambios** para compartirlos. Los demás reciben el proyecto actualizado y conservan su propia selección de show.
6. Si hay modificaciones simultáneas, se conserva la copia local, se ofrece exportarla y luego cargar la versión compartida. No hay fusión automática de letras.

En una red local, los teléfonos deben acceder a `http://IP-DE-LA-PC:4174` y tener acceso al puerto del servidor. `localhost` en el teléfono designa al teléfono. El acceso a la red local debe estar disponible en Windows. La instalación offline y el bloqueo de pantalla requieren un contexto seguro (HTTPS o localhost); en HTTP de red local se puede colaborar, pero esas funciones dependen de HTTPS.

En desarrollo, ejecutar también `npm start`: Vite deriva los WebSocket al servidor de puerto 4174. Para dispositivos fuera de esa red, se necesita alojar este servidor propio y configurar `VITE_SYNC_URL`; no se usará el servidor de otro proyecto.

El anfitrión puede revocar todos los accesos de edición o consulta, generando un código nuevo, y finalizar la sesión para todos. La revocación impide seguir participando; no borra copias ya descargadas. Los códigos dan acceso al proyecto completo y deben compartirse solo con los integrantes elegidos. Se puede reconectar mientras siga existiendo la sesión. Al salir, recargar o cambiar de proyecto, el navegador conserva los documentos, pero la conexión temporal termina.

El servidor conserva las sesiones solamente en memoria: desaparecen al reiniciarlo o tras 30 minutos sin dispositivos conectados y respondiendo. No sustituyen las cuentas ni el acceso privado por correo de Supabase. Cada sala admite hasta 30 conexiones; los documentos y mensajes tienen validación, límite de tamaño y control de revisión.

Para bandas con cuenta, el responsable agrega el correo de Google del integrante y su permiso. El acceso se incorpora automáticamente al iniciar sesión con ese correo verificado; no se envían mensajes ni se comparten enlaces. En Banda y shows se puede pausar, reactivar o eliminar la autorización, incluso antes del primer ingreso. Esta administración requiere las dos migraciones de Supabase y la conexión de Google, todavía pendientes de configurar. Las comprobaciones de acceso se realizan en el servidor; un integrante pausado o eliminado no vuelve a incorporarse por iniciar sesión otra vez. Las copias ya descargadas se conservan.

## Planes y precios definidos

- **Solista: USD 4,99 por mes o USD 49,99 por año, por solista.**
- **Banda: USD 14,99 por mes, por banda.**
- Público inicial: Argentina. Medio de cobro previsto: la cuenta propia del titular en Mercado Pago, con importe en ARS.
- Referencia elegida: dólar oficial **Banco Nación, billete vendedor**, publicado en https://www.bna.com.ar/Personas.

Los precios están en `billing.config.json`; no contiene credenciales. `billing-server.mjs` sirve el catálogo y calcula el total en pesos desde el servidor. `official-rate.mjs` consulta la publicación del Banco Nación y conserva fuente, fecha y momento de consulta, con caché de una hora. Acepta la última publicación durante fines de semana y feriados, con un máximo de siete días. Si cambia el formato, falla la red o la fecha deja de ser válida, no genera una cotización en pesos.

El cálculo usa enteros para redondear a centavos, valida que el catálogo no haya cambiado y entrega un resumen válido durante diez minutos. La selección de plan puede guardarse, eliminarse o descargarse como borrador. Ese borrador es local: no es una solicitud enviada, contrato, pago ni suscripción activa.

Las variables de servidor `BILLING_PRICE_CURRENCY`, `BILLING_PERSONAL_PRICE`, `BILLING_BAND_PRICE`, `BILLING_RATE_PROVIDER`, `BILLING_USD_ARS_RATE`, `BILLING_RATE_DATE` y `BILLING_RATE_SOURCE` permiten reemplazar la configuración. Una cotización manual sin consulta automática vence a las 24 horas. No introducir secretos de Mercado Pago en variables `VITE_`.

## Falta para activar cobros

Todavía no hay checkout conectado a Mercado Pago ni débitos activos. Se necesita crear una integración exclusiva de esta app en la cuenta propia, configurar credenciales del servidor, URLs públicas y persistencia de órdenes y suscripciones asociadas a cada proyecto. Luego implementar y verificar checkout, confirmación de pagos desde el proveedor, notificaciones, renovaciones, bajas, impagos y acceso según vigencia. La elección de plan o el regreso del navegador desde un pago no deben activar acceso por sí solos.

Para actualizar cada cuota mensual con el dólar oficial, el servicio deberá recalcular y gestionar el importe de la siguiente cuota con la regla comunicada al usuario. Mercado Pago no se considera una fuente automática de conversión para la integración local. Su API Exchange Rate está documentada para Cross Border: https://www.mercadopago.com.ar/developers/es/docs/resources/localization/crossborder-integration.

No se creó un repositorio remoto, no se configuraron Render o Netlify y no se publicó la app.

## Validación realizada

`npm test`: 43 pruebas, incluyendo permisos, revisión, revocación, precios, redondeo, cotización vencida y parser de cotización oficial con respuestas de prueba.

`npm run test:collaboration`: tres contextos de Chrome para anfitrión, editor y consulta, cambios simultáneos, exportación y revocación. Pruebas de elección persistente y cotización con valores ficticios aislados en el servidor de prueba. Emulación móvil en 320×568, 390×844, 844×390 y 768×1024: controles de escenario dentro de pantalla, letras y acordes, desplazamiento automático, ocultar/mostrar controles y recarga offline.

`useWakeLock` y `useAutoScroll` se compararon con los archivos de Kalen y son idénticos; no se copiaron datos ni conexiones. Se ocultan los encabezados de cuenta, proyecto y colaboración al entrar en escenario para conservar toda la altura de pantalla. Los IDs de proyecto y show usan el generador compatible con HTTP local.

**Limitaciones de validación:** no se probó un teléfono físico ni Safari real. La consulta saliente a Banco Nación desde el proceso Node fue bloqueada por este entorno (`EACCES`), por lo que el parser y la caché están probados con respuestas de prueba; falta confirmar el HTML real y la conectividad desde el servidor que se use. La app no inventa un total ARS si no obtiene esa cotización.

Resultados: `docs/collaboration-mobile-results.json` y capturas `docs/screenshots/escenario-*.png`.
