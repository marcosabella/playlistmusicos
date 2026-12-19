# Pendientes para retomar — 31/10/2026

Este archivo resume lo acordado con el usuario y el punto donde quedó el proyecto.

## Decisiones confirmadas

- App independiente de Kalen: no reutilizar sus credenciales, datos, conexiones, servidores ni identificadores de publicación.
- Público inicial: Argentina.
- Solista: **USD 4,99 por mes o USD 49,99 por año, por solista**.
- Banda: **USD 14,99 por mes, por banda**.
- Medio de cobro elegido: cuenta propia del titular en **Mercado Pago**, con cobro en pesos argentinos.
- Conversión: **dólar oficial Banco Nación, billete vendedor**; mostrar fuente, fecha y total en pesos antes de pagar.
- No publicar sin pedido expreso del usuario. No se configuraron repositorio remoto, Render ni Netlify.
- Integrantes de Banda: el responsable agrega el correo de Google y el permiso; al ingresar con ese correo verificado, la banda aparece automáticamente. **Sin envío de correos, enlaces ni aceptación manual.** Solo el responsable paga la suscripción de esa banda; los colaboradores no pagan otra por participar (los cobros y sus reglas siguen pendientes de implementar).
- El responsable puede **pausar, reactivar o eliminar** integrantes, incluso antes de su primer ingreso. Pausar conserva su registro y permiso; eliminar exige agregarlo nuevamente. No se elimina al propietario ni se borran copias ya descargadas por un integrante.

## Lista pendiente

1. **Repositorio propio.** Inicializar Git en esta carpeta y crear/conectar el repositorio remoto exclusivo del proyecto. Guardar el código con historial de versiones.
2. **Render.** Crear el servicio exclusivo para el servidor Node de esta app. Configurar HTTPS/WebSocket, orígenes permitidos y la dirección del servidor en el frontend. Probar colaboración y sincronización por Internet. No usar el servicio de Kalen.
3. **Supabase y Google.** Crear un Supabase exclusivo, aplicar las migraciones `202610310001_initial.sql` y `202610310002_band_email_access.sql` en orden y configurar Google OAuth. Validar cuentas, recuperación entre dispositivos y acceso automático de integrantes por correo verificado, sin enlaces. La colaboración temporal sin cuenta ya existe y no depende de esta integración.
4. **Cotización oficial.** Verificar la conexión y el HTML real del Banco Nación desde el servidor que se use. El entorno de desarrollo bloqueó la consulta saliente de Node con `EACCES`; parser y caché están probados con respuestas de prueba. Si no se obtiene una cotización válida, la app no inventa un total ARS.
5. **Mercado Pago.** Crear una integración exclusiva en la cuenta propia; configurar credenciales solo en el servidor; completar checkout en ARS, persistencia de órdenes y suscripciones asociadas a cada banda o solista, confirmación de pagos desde el proveedor y notificaciones. Implementar renovaciones, actualización mensual de la cuota según dólar oficial, bajas e impagos. Activar el plan solo tras verificar el pago; nunca por la elección del plan ni por el regreso del navegador. Todavía no hay checkout ni débitos activos.
6. **Alcance de los planes.** Definir límites y diferencias: proyectos, integrantes y otras restricciones. Los precios están confirmados, pero no hay restricciones comerciales aplicadas.
7. **Netlify y dominio.** Crear la configuración exclusiva y publicar únicamente cuando el usuario lo pida expresamente. No vincular al sitio de Kalen.
8. **Validación real.** Probar Android e iPhone físicos: instalación, uso offline, pantalla encendida y lectura durante un show. Probar colaboración con dispositivos reales y, tras conectar la nube, cuentas diferentes, permisos, revocaciones y conflictos. Seguir también `docs/VALIDACION-NUBE.md`.

## Estado funcional

Ya desarrollados: bandas/solistas, biblioteca de canciones, letras y acordes, listas de shows, lectura en escenario, preferencias, exportación/importación, modo local y PWA offline. Colaboración temporal sin cuentas: anfitrión, edición/consulta, códigos revocables, detección de conflictos y copias locales.

Planes: elección persistente, resumen y cálculo de USD a ARS preparados; guardar una elección no envía una solicitud ni activa una contratación. Precios en `billing.config.json`.

## Últimos ajustes de interfaz aceptados

- Navegación principal por tarjetas.
- **Colaborar sin cuenta** tiene tarjeta propia, al mismo nivel que Nueva canción, Repertorio y Biblioteca; abre su propia pantalla.
- **Mi espacio** agrupa Mis proyectos y Banda y shows. Se quitó la antigua barra de cuenta con esas acciones.
- No mostrar el aviso «Modo local · datos guardados en este navegador».
- Salida siempre visible; **Salir** en modo local conserva los datos y vuelve al acceso. Con una cuenta, **Cerrar sesión**. No duplicar como tarjeta dentro de Mi espacio.
- Una sola barra verde superior: **nombre de la banda a la izquierda, nombre del show centrado y Salir a la derecha**. Ejemplo del usuario: SUREÑOS / Mi primer show / Salir.
- Botones hacia la pantalla principal unificados como **Volver al inicio**, también en celular. Mis proyectos tiene regreso a la banda anteriormente abierta. Los regresos a otros destinos conservan una leyenda acorde al destino.

## Verificación y arranque

- `npm test`: 46 pruebas automáticas aprobadas en la última ejecución completa, incluyendo acceso automático por correo y administración de integrantes.
- `npm run build`: aprobado tras el último cambio de interfaz.
- `npm run test:workspace`: aprobado durante los ajustes de navegación, regreso desde Mis proyectos y persistencia al salir.
- `npm run test:collaboration`: aprobado tras integrar la barra verde; incluye tres navegadores, permisos, conflictos, revocación y emulación móvil en vertical/horizontal, salida visible y recarga offline.
- No se probaron teléfonos físicos ni Safari real. El código de autoscroll y bloqueo de pantalla se comparó con Kalen; no se copiaron datos ni conexiones.
- Nueva validación: `node --test tests/band-access.test.mjs` pasa las tres pruebas de alta por correo, permisos, pausa/reactivación/eliminación, primer ingreso y migración de invitaciones antiguas. Pendiente verificación con Supabase y Google reales.
- Resultados y capturas en `docs/workspace-results.json`, `docs/collaboration-mobile-results.json` y `docs/screenshots/`.

Para abrir: `npm start` → http://localhost:4174. Para desarrollo: `npm run dev` → http://localhost:5174; el servidor de puerto 4174 debe estar ejecutándose para los WebSocket de desarrollo. Si cambió el código, ejecutar antes `npm run build` para actualizar la versión servida.

Documentación adicional: `README.md`, `docs/COLABORACION-Y-PLANES.md` y `docs/VALIDACION-NUBE.md`.

## Al retomar

Leer este archivo, revisar los archivos actuales y continuar según el siguiente paso solicitado por el usuario. No asumir que los servicios externos ya fueron configurados. No publicar por el solo hecho de retomar la sesión.

## Actualización 15/12/2026

Incorporados selector Internet/Notebook con conexiones persistentes, preferencia de formato recibido, copias del repertorio con/sin estilos y herramientas de servidor portable HTTP/HTTPS con confianza propia y renovación. Se conservan proyectos, permisos, colaboración y planes. Internet continúa requiriendo servidor propio; no se reutilizaron conexiones ni certificados de Kalen. Puertos HTTPS/preparación: 4175/4181. Ver README y guías locales.

Validación de esta actualización: compilación de producción y 54 pruebas automáticas aprobadas; recorridos test:workspace, test:collaboration y test:parity aprobados en Chrome. Generado releases/Playlist Musicos-Servidor-Local-HTTPS-Permanente-Windows.zip. test:portable:https aprobado sobre copia aislada: runtime portable desde otra carpeta, HTTPS con CA verificada, claves inaccesibles por HTTP, PWA, WSS con origen propio, estilos, colaboración, planes y CA conservada tras reiniciar. No se instalaron certificados en Windows ni se publicó la app. Android/iPad físicos siguen pendientes.

## Preparación Android — 15/12/2026

Base Capacitor 8/SDK 36, código Google OAuth nativo con PKCE, recursos locales, exportación nativa, control de pantalla y planes Android con Play Billing. Identificador de prueba y cobros deshabilitados. Migración 202612150001_mobile_memberships.sql y funciones verify-play-purchase/play-notifications preparadas, sin aplicar ni desplegar. Ver docs/ANDROID-Y-PLAY-STORE.md para cuentas, firma, precios, soporte de eliminación, límites comerciales y pruebas reales pendientes. No publicar por el solo hecho de completar la configuración.

Validación Android completa: compilaciones web/Android y firma de prueba verificadas; 58 pruebas automáticas y recorridos mobile/workspace/parity/collaboration aprobados. APK en releases/Playlist-Musicos-Android-Prueba.apk. Ver docs/VALIDACION-ANDROID.md para evidencia y límites. No hubo publicación ni cobros.

## Eliminar bandas y proyectos — 15/12/2026

Agregada eliminación desde Mis proyectos y Mi espacio → Banda y shows, exclusiva del propietario y confirmada escribiendo el nombre. Limpia el proyecto local y sus preferencias sin afectar otros proyectos. La eliminación en nube usa delete_project, requiere Internet y la migración 202612150002_delete_project.sql después de las anteriores; no se aplicó en servicios remotos. Los comprobantes de membresía se conservan desvinculados: eliminar no cancela suscripciones. Salir de la colaboración temporal antes de eliminar. APK actualizado a 0.1.1.

## Precio Solista actualizado — 15/12/2026

Solista: USD 4,99 por mes o USD 49,99 por año. Banda conserva USD 14,99 por mes. Catálogo y cotización distinguen mensual/anual; Android prepara ambos productos y usa el precio que entregue Google Play. Agregar PLAY_PERSONAL_ANNUAL_PRODUCT en servidor y crear el producto anual en Play Console cuando exista la cuenta. No se activaron cobros.

## Esquema definitivo de suscripciones — 15/12/2026

Reemplaza propuestas anteriores. Gratis: USD 0, 1 usuario, 1 lista, 10 canciones. Solista: USD 4,99/mes o 49,99/año, 1 usuario. Banda: USD 14,99/mes o 149,99/año, hasta 6 integrantes. Banda XL / Orquesta: USD 24,99/mes o 249,99/año, hasta 15 integrantes. El responsable está incluido. Ver PLANES-Y-PRECIOS.md. Límites preparados con activación explícita: migración 202612150003_subscription_scheme.sql; subscription_settings.enforce_limits=false y VITE_ENFORCE_PLAN_LIMITS=false por defecto mientras no haya servicios ni compras activos. No se recortan datos anteriores. Crear los seis productos de pago y desplegar las funciones actualizadas antes de activar cobros.

Validación final de eliminación y suscripciones: compilaciones web y APK 0.1.2 aprobadas; 62 pruebas de la suite y prueba adicional SQL de cupos aprobadas; recorridos delete-project, subscription-plans, mobile y collaboration aprobados. APK actualizado en releases/Playlist-Musicos-Android-Prueba.apk. Cobros y aplicación de cupos desactivados; migraciones de nube preparadas, sin aplicar.
