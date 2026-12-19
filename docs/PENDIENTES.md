# Estado vigente — Playlist Músicos sin Render

Solo modificar este proyecto. No publicar servicios ni sitios sin pedido expreso. Kalen/Playlist Shows y sus conexiones no se reutilizan ni se modifican.

## Decisiones vigentes

- No contratar ni configurar Render para Playlist Músicos. No hay WebSocket, director/seguidor, grupos por código ni modo Notebook en la app actual.
- Se conserva compartir listas de la banda mediante Supabase para Banda y Banda XL. Cada integrante consulta o copia una lista y controla su lectura y su orden por separado.
- Biblioteca de banda compartida; listas personales privadas por cuenta/proyecto; estilos de lectura y posición locales.
- Google OAuth con Supabase y retorno PKCE a Android preparado. Sin cuentas configuradas, el modo de dispositivo sigue funcionando offline.
- Precios vigentes: Gratis USD 0; Solista USD 4,99/mes o USD 49,99/año; Banda USD 6,99/mes (6 personas); Banda XL USD 8,99/mes (15 personas). Responsable incluido.
- Anuales de Banda y XL pendientes de respuesta del usuario; no mostrar ni ofrecer los importes anuales anteriores. Se propusieron USD 69,99 y USD 89,99 respectivamente, sin asumir aprobación.
- Cobros y cupos comerciales desactivados mientras se preparan los servicios. No se recortan bibliotecas anteriores.

## Pendiente para lanzamiento

1. Cuenta Google Play, identificador Android definitivo, firma y ficha de tienda.
2. Supabase propio configurado: lvixlwxosoyqpjuzcyvo. Siete migraciones aplicadas y pruebas de permisos/eliminación reales aprobadas. Google OAuth y retornos web/Android habilitados con cliente propio. El usuario confirmó que el ingreso real con Google y los recorridos principales de bandas/repertorios funcionan. Ver INGRESO-GOOGLE.md y SUPABASE-CONFIGURADO.md.
3. APP_ALLOWED_ORIGINS ya configurado en Supabase con https://playlistmusicos.netlify.app y https://localhost para Android. La Site URL y retornos de Supabase incluyen Netlify; se conservan Android y desarrollo local. No se requiere Render.
4. Preparar y desplegar las funciones Supabase: billing-catalog, billing-quote, song-search, verify-play-purchase y play-notifications. Las fuentes se preparan con npm run prepare:functions, sin publicar nada.
5. Crear productos y conectar verificación/renovaciones de Google Play. Los anuales de Banda/XL se habilitan solo tras confirmar sus precios. Mercado Pago web sigue pendiente.
6. Privacidad, soporte y eliminación de cuentas implementados. Responsable Marcos Sebastián Abella; contacto marcos.s.abella@gmail.com. Páginas públicas activas en https://playlistmusicos.netlify.app/privacidad.html, /eliminar-cuenta.html y /soporte.html. Falta registrar esas URLs en Play Console al preparar la tienda. Confirmar límites comerciales antes del lanzamiento. Ver PRIVACIDAD-Y-SOPORTE.md.
7. El usuario confirmó los pasos 1 y 2: Google y uso principal de la app funcionan. Restan las pruebas de compras, restauración, cancelaciones y una revisión final de lanzamiento. La nueva eliminación se validó con cuentas sintéticas; no probarla con cuentas reales que contengan repertorios a conservar.

## Desarrollo

npm run dev → localhost:5174, sin otro proceso. npm start solo ofrece vista estática local de dist en localhost:4174. npm run android:apk genera releases/Playlist-Musicos-Android-Prueba.apk. La web puede alojarse como archivos estáticos y Android incluye sus recursos. Ninguno requiere un servidor persistente.

Ver SIN-RENDER.md, ANDROID-Y-PLAY-STORE.md y PLANES-Y-PRECIOS.md. El código histórico se conserva en legacy y no forma parte de la app activa. No ejecutar sus servidores ni guías anteriores como arquitectura vigente.

## Validación completada

Compilaciones web/Android y cinco funciones Supabase verificadas. Suite de 60 pruebas más conservación de datos anteriores aprobadas. Recorridos band-sharing, independent, workspace, delete-project, subscription-plans y mobile aprobados. Ver VALIDACION-SIN-RENDER.md. APK de prueba 0.2.0 disponible; falta conectar servicios reales, confirmar anuales de Banda/XL y validar teléfonos físicos.

## Login actualizado

Ingreso centrado en Google, con logo oficial y diseño adaptable a móvil/escritorio. Se retiraron el texto explicativo de cuentas y el acceso «Usar en este dispositivo». El guardado y lectura offline de cuentas autenticadas se mantienen. No se borraron repertorios locales anteriores; los recorridos UI antiguos que ingresaban por el botón local necesitan adaptarse a cuentas de prueba. No se publicó la app.

### Ajuste de alineación del login

Encabezado con margen superior y área segura; bloque desde Bienvenido centrado horizontal y verticalmente. Columnas flexibles con ancho mínimo cero y decoración contenida. Verificado en 14 tamaños (280–1440 px, incluida pantalla horizontal), sin scroll horizontal y con el botón visible. Capturas en test-results/login-centered. Compilación web aprobada; APK regenerado con el ajuste.

## Privacidad y soporte

Páginas accesibles sin cuenta desde el login, disponibles también dentro de Mi espacio y como HTML estático para futura publicación. Eliminación definitiva propia activa en Supabase con correo y confirmación. Se borran también los proyectos del propietario, advertido en el diálogo. Sin suscripción ni servicios adicionales requeridos. 62 pruebas de lógica/SQL, recorrido UI y prueba transaccional real aprobados. APK actualizado. Sin publicación web ni activación de cobros.

## URL pública configurada

https://playlistmusicos.netlify.app. URLs guardadas en app, Android, netlify.toml y variables del sitio Netlify propio; Supabase Auth y orígenes de funciones actualizados. Las cuatro páginas públicas responden 200. Web y APK recompilados, sin publicar otra versión ni activar cobros/cupos. Google Cloud: falta agregar origen web y URLs de Marca/privacidad; el navegador automático continúa fallando al iniciarse. El callback de Google hacia Supabase no cambia. Ver URL-PUBLICA.md.

Se retiró el aviso de éxito «Biblioteca y tus listas respaldadas en la nube. Cada músico controla su lectura.» a pedido del usuario. El respaldo continúa; errores, conflictos y advertencias de cambios pendientes se conservan.

## Botones móviles de Mi espacio

En teléfonos (hasta 767 px), las acciones de Banda y shows y los accesos de privacidad de Mi espacio ocupan el ancho disponible, con altura mínima común de 64 px y separación uniforme. Incluye abrir, renombrar, eliminar listas, importar/exportar, actualizar y compartir. Se conserva la lectura completa de etiquetas largas y los colores de acciones destructivas. La navegación y los controles compactos del lector mantienen su función. Sin publicación en Netlify.

## Actualización bidireccional y modo claro

Implementada actualización PC↔móvil: al abrir, recuperar conexión o volver a la app se consulta la última versión confirmada en Supabase. Cambios compatibles se combinan; conflictos usan la última nube y guardan la copia pendiente automáticamente. No cambia la lectura durante el escenario. Se reemplazaron los botones de exportar/descartar como solución de conflictos por Actualizar sin perder mis cambios y Recuperar una versión. Historial local privado, hasta 10 copias/32 MiB por proyecto; recuperar agrega copias sin sobrescribir lo actual.

Mis proyectos, Banda y shows y diálogos ahora respetan el modo claro; se recuerda al recargar y sigue siendo local al dispositivo. Suite de 71 pruebas y recorrido PC/móvil con Supabase simulado aprobados. No se requiere migración ni Render. Sin publicación en Netlify; los dos dispositivos deben usar la versión nueva para ver esta mejora. Ver ACTUALIZACION-ENTRE-DISPOSITIVOS.md.

## Publicación autorizada y guía de Google Play

El usuario pidió expresamente publicar en Netlify y preparar una guía. Publicada y verificada la versión 6b21558b89c984cb7092fb9f en https://playlistmusicos.netlify.app el 2026-12-15T15:00:43.667Z. Incluye las mejoras de actualización bidireccional, historial, modo claro y botones móviles. No se activaron cobros ni se publicaron funciones Supabase. Esta autorización corresponde a esta publicación; las siguientes requieren pedido expreso.

Guía completa en docs/GUIA-GOOGLE-PLAY-PASO-A-PASO.md y releases/Guia-Google-Play-Playlist-Musicos.html. Cuenta Play, identidad/pagos, paquete definitivo, firma y AAB siguen pendientes; también productos, validación/notificaciones y pruebas de facturación.

## Tarjetas de Mis proyectos

Retirado «Volver al acceso» por duplicar Cerrar sesión. «Volver al inicio» se conserva solo para regresar a un proyecto abierto. Crear proyecto musical y Suscripciones ahora son tarjetas que despliegan el formulario o los planes. Los cuatro accesos de Privacidad y cuenta comparten ancho y alto: una fila en PC y una columna en móvil, conservando los colores de eliminación. Compilación web aprobada; cambios locales, sin publicación ni regeneración de APK.

La marca, el nombre del usuario y «Tu cuenta y tus proyectos musicales» se movieron al encabezado de Mis proyectos, antes del título y las tarjetas, tanto en móvil como en PC. Privacidad permanece al final, sin repetir los datos de cuenta. Mi espacio dentro de un proyecto conserva su encabezado de identidad.

Crear proyecto musical y Suscripciones ahora abren pantallas independientes dentro de la app, reemplazando el despliegue en Mis proyectos. Ambas tienen título y botón «Volver a Mis proyectos», compatible también con el botón Atrás de Android. Al abrir se muestra el inicio de la pantalla y se enfoca el título. El nombre y tipo del proyecto en preparación se conservan al volver. Compilación web aprobada; sin publicación ni regeneración de APK.

## Menú superior y cambio de banda

El nombre del proyecto en la barra superior abre un menú colapsable con Mis proyectos, Suscripciones, Mi espacio y Banda y shows (con un proyecto seleccionado). Incluye cambio directo entre bandas y solistas, marcando el proyecto actual. Disponible en móvil y PC; en móvil se prioriza el nombre del proyecto. Se cierra al elegir, tocar afuera o presionar Escape; Atrás de Android cierra primero el menú abierto. Suscripciones y Mi espacio mantienen el proyecto seleccionado y permiten volver a él. Se quitó la tarjeta Mi espacio del tablero de la banda a pedido del usuario.

Antes de cambiar de proyecto se espera la cola de guardado y sincronización. Sin conexión se conservan las copias privadas y cambios pendientes de cada proyecto. Pruebas con dos bandas simuladas, permisos de consulta, cambios pendientes offline, navegación móvil/PC y modo claro; sin cuentas reales. Validación: npm run test:navigation y npm run test:sync. Cambios locales; sin publicación ni regeneración de APK.

La identidad del usuario (marca Playlist Músicos, nombre y «Tu cuenta y tus proyectos musicales») ahora aparece como encabezado del menú desplegable, en móvil y PC. Se retiró de Mis proyectos y Mi espacio para evitar duplicaciones. La barra cerrada conserva el nombre de la banda o proyecto seleccionado. Sin publicación.

## Navegación lateral

Por aclaración del usuario, el menú superior desplegable se reemplazó por navegación lateral con iconos. En PC (desde 900 px), barra contraída de iconos y panel expandido con etiquetas e identidad del usuario; el contenido ocupa el espacio restante. En móvil y tablet se abre un panel desde el borde izquierdo, con fondo oscurecido, cierre al tocar afuera, Escape y Atrás de Android. Se mantienen las opciones y el cambio directo de banda con copias separadas. El botón de menú de la barra superior abre o contrae el lateral.

Retirados del inicio de la banda «TU MÚSICA, SIEMPRE A MANO» y «El próximo show empieza aquí». El tablero comienza directamente con sus acciones; Repertorio y Biblioteca conservan sus títulos. Sin publicación ni regeneración de APK.

Cerrar sesión se movió al final del menú lateral y se retiró de la barra superior. En PC contraída queda accesible mediante su icono con etiqueta y tooltip; en móvil y lateral expandido se muestra el texto completo.

En PC se integró el botón de expandir/contraer en el propio lateral; se retiró el acceso superior repetido «Mis proyectos». La barra superior muestra el nombre de la banda cuando hay un proyecto abierto y se omite su espacio vacío en Mis proyectos.

## Estilo vigente del menú: referencia Sistema Reservas Web

Se tomó como referencia visual y de interacción src/components/Sidebar.tsx de D:\Desarrollos\SISTEMA RESERVAS WEB, sin modificar ese proyecto ni reutilizar conexiones, configuración o datos. El menú de Playlist ahora abre expandido en PC desde 1024 px (256 px de ancho), permanece abierto al navegar y permite contraer a 64 px con un chevrón. Opciones planas con iconos, selección verde suave y submenú plegable «Cambiar de proyecto» con bandas/solistas indentados. En móvil se usa barra verde superior de 56 px y panel debajo, con fondo oscurecido y cierre al elegir. Se conserva el modo claro/oscuro propio, la identidad del usuario en el encabezado y Cerrar sesión al pie. Incluye Inicio del proyecto para regresar directamente a su tablero. El contenido y los accesos del menú anterior enmarcados fueron reemplazados. Sin publicación ni regeneración de APK.

Corrección de color pedida por el usuario: conservar únicamente la estructura del menú de referencia. Barra, marca y selección usan la paleta propia de Playlist Músicos (fondos de panel y acentos de la app), sin el verde intenso de Reservas. Se mantienen ambos temas.

En móvil el acceso al menú es un botón compacto de 44×44 px con el icono a la izquierda; el nombre del proyecto o la marca aparecen al lado como texto independiente. El encabezado completo ya no es un botón.

Validado en 320, 390, 768, 1024 y 1440 px: expansión/contracción, submenú de bandas, cierre móvil, navegación, cierre de sesión y separación de bibliotecas/cambios offline. Compilación y prueba de sincronización aprobadas; contraste del encabezado móvil claro verificado. Capturas en test-results/project-navigation. Sin publicación.

El encabezado interno del lateral ahora muestra el icono de usuario y el nombre de la cuenta en mayúsculas (ejemplo: DIXON), seguido del texto de cuenta. Se retiró la marca repetida y la segunda aparición del nombre. En móvil se conserva la marca o banda en el encabezado superior.

El encabezado superior de navegación ahora mantiene siempre «Playlist Músicos» al seleccionar una banda. Dentro del proyecto, la marca junto a Preferencias visuales se reemplazó por el nombre de la banda/solista seleccionado; conserva el acceso al inicio y el botón de ajustes. El nombre admite dos líneas y se actualiza al cambiar de proyecto. Compilación aprobada; sin publicación.

## Opciones generales fijas y acciones del proyecto

El lateral mantiene siempre Mis proyectos, Suscripciones, Mi espacio, Cambiar de proyecto y Cerrar sesión. Se retiraron los accesos condicionales Inicio del proyecto y Banda y shows. Banda y shows se accede mediante tarjeta en el tablero del proyecto, reemplazando la tarjeta anterior Listas de la banda que abría la misma administración. Para solistas se ofrece Proyecto y shows, conservando acceso a sus listas y administración. Se retiró también Banda y shows de Mi espacio para mantener esa pantalla como opciones generales de cuenta. El cambio directo de banda/solista permanece en el lateral. Sin publicación.

## Logo o nombre de la banda en Ajustes

En Ajustes → Nombre o logo del proyecto se puede subir/cambiar una imagen, ver la vista previa, alternar entre logo y nombre sin perder la imagen, o quitarla. El encabezado junto al botón de ajustes muestra la elección; Playlist Músicos permanece fijo en la barra superior. PNG/JPG/WebP hasta 5 MB, optimizados conservando proporción y transparencia; los archivos inválidos o errores de espacio conservan la elección anterior.

La configuración se guarda en IndexedDB por cuenta/proyecto en este dispositivo, como preferencia visual personal. Funciona offline; no se comparte ni sincroniza entre dispositivos o integrantes. Las imágenes se eliminan al limpiar el proyecto o la cuenta mediante los mecanismos existentes. No se modifican biblioteca, listas, nube ni permisos.

Prueba npm run test:branding aprobada en móvil y PC: carga y reducción, nombre/logo, recarga, cambio de banda, archivos inválidos/grandes/corruptos, fallo de almacenamiento, conservación de la imagen previa, offline y eliminación. Capturas en test-results/project-branding. Compilación web aprobada; sin publicación ni regeneración de APK.

## Login de PC sin scroll vertical

El panel de login adapta su altura al espacio disponible en escritorio desde 761 px, reemplazando el mínimo fijo de 660 px. Márgenes y decoración se reducen según la altura; ingreso, privacidad y firma permanecen accesibles. En ventanas bajas se retira la ilustración decorativa. Validado en 12 tamaños de escritorio (761–1920 px de ancho; 400–1080 px de alto), sin scroll vertical de página ni del bloque de ingreso, con botón Google y enlaces visibles. Diálogo de privacidad operativo y móvil conservado. Captura en test-results/login-no-scroll/pc-1366x600.png. Compilación aprobada; sin publicación.

## Identidad musical y Mi cuenta

La sección de nombre/logo en Ajustes se llama «Identidad musical», válida para banda o solista. Opciones «Mostrar nombre» y «Mostrar logo» en controles del mismo tamaño, una columna en móvil y dos en PC. Se excluyeron los radios de los estilos de campos de texto que estiraban los controles y cortaban las etiquetas.

Se conserva «Mi espacio musical» con los accesos anteriores a proyectos, privacidad y cuenta. Se agrega «Mi cuenta» como opción general independiente, siempre visible, para editar el nombre para mostrar en Playlist Músicos. Guarda solo display_name del perfil propio mediante el permiso existente de Supabase y actualiza el encabezado de usuario del lateral. El correo de Google se muestra como texto de consulta, sin campo editable. No modifica la cuenta de Google, el correo ni nombres de bandas. Requiere conexión para guardar; los errores mantienen el nombre anterior.

Validación con cuentas simuladas en móvil y PC: nombre guardado/recargado, menú actualizado, correo no editable, nombres vacíos bloqueados y conservación ante error/offline. Sin cambios de esquema ni publicaciones. Prueba: npm run test:account-settings. Capturas en test-results/account-settings.

Se retiró el catálogo de planes de la administración de bandas/solistas: duplicaba la pantalla general de Suscripciones. La administración mantiene solo sus funciones de proyecto; los planes siguen accesibles desde Suscripciones, conservando el proyecto seleccionado para Android. Sin cambios de precios ni publicación.

## Administración por tarjetas y enlaces compartidos

Banda y shows / Proyecto y shows abre un tablero con tarjetas: Perfil del proyecto, Mis listas de shows, Copias y respaldo en nube, listas compartidas e integrantes (solo bandas), Compartir el show actual y eliminación (solo propietario). Cada tarjeta abre su sección con botón para volver al tablero. Se conservan los permisos, listas personales independientes, respaldo, recuperación y administración existentes.

Al revocar el enlace seleccionado, el campo queda vacío y Copiar/Compartir se desactivan. Revocar otro enlace no borra el activo; si falla la revocación se conserva el enlace. Se agregó Compartir enlace junto a Copiar: selector nativo en Android, Web Share cuando está disponible y WhatsApp como alternativa del navegador. Cancelar el selector no genera un error. El campo conserva su valor si se vuelve al tablero y a la sección.

En Mis proyectos se retiraron Eliminar banda/solista y la tarjeta Suscripciones. La eliminación queda solo en administración, con su confirmación; Suscripciones queda en el menú lateral. No cambian precios ni cobros.

Validación: npm run test:manager (móvil, PC y puente Android simulado; tarjetas, navegación, copiar/compartir, WhatsApp, varios enlaces, errores y revocación real simulada, permisos de consulta y eliminación fuera del selector), npm run test:sync y npm run test:band-sharing aprobadas. Capturas en test-results/manager-cards. Sin cuentas reales, publicación ni regeneración de APK.

## Ajustes generales de la app

Se agregó Ajustes como opción fija del menú lateral. Modo claro/oscuro, contraste y preferencias de lectura ahora se guardan una sola vez para la app en este dispositivo (playlist-musicos:app-preferences), sin cambiar al entrar a otra banda. Se conserva el tema vigente del dispositivo y se migran una vez los ajustes de lectura anteriores del primer proyecto abierto; las claves antiguas no se borran ni vuelven a sobreescribir la preferencia general. Las pestañas del mismo navegador se actualizan mediante storage. Otros dispositivos conservan sus elecciones independientes.

El usuario descartó expresamente el selector de tema en el propio lateral: el modo solo se elige dentro de Ajustes. La pantalla de login también respeta el tema general. Dentro de la banda, el botón y tarjeta Identidad musical abren únicamente nombre/logo, que siguen separados por cuenta y proyecto. El acceso rápido de lectura del escenario modifica las mismas preferencias generales y permite volver sin perder la canción. Las copias con/sin formato del repertorio se conservaron dentro de Copias y respaldo; instalación y actualización pasan a los ajustes generales.

Pruebas npm run test:app-settings, test:sync y test:branding aprobadas: entrada a ajustes sin proyecto, varias bandas con temas antiguos opuestos, persistencia/recarga, pestañas, login, migración y lectura del escenario conservada. Sin cambios de biblioteca, publicación ni APK.

## Privacidad únicamente en Mi cuenta

El usuario confirmó eliminar Mi espacio musical. Se retiraron esa opción, su pantalla y sus accesos duplicados; Privacidad y cuenta queda únicamente en Mi cuenta dentro de la app autenticada. Se conservaron los cuatro botones con el mismo formato anterior: ancho y alto uniformes, fila de cuatro en PC, una columna en móvil y color de eliminación. Los datos del perfil mantienen su ancho de formulario y Privacidad aprovecha el ancho completo del contenido. Textos legales y guía de privacidad ahora indican Mi cuenta → Privacidad y cuenta. Los accesos legales públicos del login se conservan. Sin publicación.

## Ingreso directo sin pantalla de nombre

Se retiró «Tu nombre en el escenario» del ingreso: aparecía brevemente mientras se consultaba el perfil. Ahora se espera a que estén cargados el perfil y los proyectos, con un estado neutro de preparación. Una cuenta nueva recibe un nombre inicial desde Google (o el correo si no hay nombre), editable después en Mi cuenta; los perfiles existentes no se reemplazan. Se guarda el nombre en la copia privada por cuenta para el ingreso offline. Los errores ofrecen reintentar o cerrar sesión; las respuestas de otra sesión no se aplican a la cuenta actual.

Compilación y pruebas test:login-profile / test:account-settings aprobadas con cuentas simuladas: perfiles lentos en móvil/PC sin destellos, cuenta nueva, nombre alternativo desde correo, recarga sin sobrescribir, error/reintento y nombre guardado sin conexión. Sin cambios de esquema, publicación ni APK.

## Un solo logo para modo claro y oscuro

Identidad musical detecta un lienzo blanco uniforme y lo convierte automáticamente en transparencia, recortando los márgenes vacíos. Conserva una copia original normalizada y permite restaurar el fondo mediante «Quitar fondo blanco». No elimina fondos complejos ni de otros colores. Los logos negros transparentes se muestran blancos en oscuro; los blancos se muestran negros en claro. Los logos de color conservan sus colores y los detalles blancos internos. El encabezado no agrega un recuadro sólido al logo.

La pantalla muestra el mismo logo en vistas previas clara y oscura. También se adaptan los logos guardados anteriormente sin pedir otra carga. Se mantiene el almacenamiento privado por cuenta/proyecto en el dispositivo, sin sincronización ni procesamiento externo de imágenes.

Pruebas test:logo-image, test:logo-modes y test:branding aprobadas: fondo blanco PNG/JPEG, transparencia, contraste, colores y detalles blancos, restauración del original, registros anteriores, recarga y cambio de tema en móvil/PC. Capturas en test-results/logo-modes. Sin publicación ni regeneración de APK.

Corrección tras reporte de que el fondo no se quitaba: se amplió la detección para blancos ligeramente grisáceos y bordes parcialmente ocupados por el dibujo. «Quitar fondo blanco» permanece disponible aunque no se detecte automáticamente; al marcarlo fuerza la limpieza del blanco conectado a los bordes, conservando el original. Se agregaron regresiones para blanco cálido/grisáceo y activación manual con dibujo ocupando parte del borde. Falta comprobar el archivo exacto del usuario y confirmar si está probando local, web publicada o APK; los cambios siguen sin publicar.

## Publicación solicitada el 16/12/2026: bloqueada

El usuario autorizó publicar la versión actual. La compilación está preparada y las pruebas de logos aprobadas. No se pudo publicar: Netlify CLI no está disponible y su instalación temporal falló; el intento mediante la API del sitio propio fue bloqueado por la red del entorno (connect EACCES al puerto 443 de api.netlify.com), antes de crear un despliegue. La web sigue en su versión anterior. Se dejó scripts/publish-netlify.mjs para publicar dist usando la sesión local de Netlify, verificando primero nombre y URL del sitio; no guarda ni muestra el token. Sin cambios de Supabase ni APK.

El usuario informó después que completó la publicación manual desde Netlify. No repetir el despliegue. La herramienta web no pudo acceder al dominio para verificar el contenido publicado. Referencia de la última compilación local: asset index-B8kS30SS.js y versión PWA 6b9db43d93a0da14. La publicación manual queda informada por el usuario, sin verificación independiente del contenido.

## Logos sincronizados entre dispositivos (actualización posterior)

Se reemplazó el guardado exclusivamente local por sincronización privada por cuenta/proyecto: PNG original optimizado, nombre/logo y quitar fondo blanco. Conserva la copia local y cambios pendientes offline. Migra logos locales anteriores cuando no hay una copia en la nube. Consulta al entrar, recuperar conexión, volver a la app y cada 30 segundos visible, descargando la imagen solo cuando cambia la revisión. El modo claro/oscuro sigue siendo del dispositivo. Las preferencias visuales de otro músico no se modifican.

La tabla nueva project_branding incluye revisiones y guardado atómico mediante save_project_branding, RLS por usuario y pertenencia al proyecto, y eliminación en cascada con cuenta/proyecto. La eliminación del logo se guarda como una revisión sin imagen para evitar que vuelva a aparecer desde un dispositivo antiguo. Ante cambios simultáneos se elige entre nube y copia local, sin sobreescritura automática. Los fallos mantienen la copia pendiente y muestran reintento. El texto de privacidad incluye logos entre los datos sincronizados.

Pruebas test:branding, test:logo-modes y test:branding-sync aprobadas con móviles/PC y nube simulada; tests/branding-sql.test.mjs aprobado con PostgreSQL local (PGlite). Sin cambios de biblioteca o listas. Capturas en test-results/branding-sync. Guía: docs/SINCRONIZAR-LOGOS.md.

PENDIENTE DE PRODUCCIÓN: aplicar supabase/migrations/202612160003_project_branding.sql en el Supabase propio y publicar la nueva carpeta dist. La publicación manual informada anteriormente fue de la versión previa a esta sincronización. No se aplicó esta migración, no se publicó esta actualización ni se generó una APK.

El usuario autorizó después aplicar la migración y publicar. MIGRACIÓN APLICADA el 16/12/2026 en lvixlwxosoyqpjuzcyvo. Se corrigió el número a 202612160003 porque 202612160002 ya correspondía a account_deletion. El primer intento alcanzó a confirmar los objetos por el COMMIT del SQL y falló al registrar el número duplicado; se verificaron tabla, función, 7 columnas, RLS, política de acceso y permisos (authenticated solo SELECT/EXECUTE, sin INSERT directo), y se registró el número correcto con supabase migration repair. No se eliminaron ni recrearon objetos o datos.

PUBLICACIÓN WEB AÚN BLOQUEADA: scripts/publish-netlify.mjs vuelve a fallar antes de crear despliegue por connect EACCES a api.netlify.com:443. La última compilación lista está en dist, asset index-C-8tOaCL.js y versión PWA efb421aea8c51b3e. Falta subir esa carpeta al sitio Netlify existente. No se generó APK.

## Carga del logo al regresar del selector de archivos — 18/12/2026

Corregida una condición de carrera: volver del selector dispara focus y una consulta de nube; si la imagen llegaba durante esa consulta, se descartaba silenciosamente por el bloqueo de sincronización. Las consultas automáticas ya no deshabilitan los controles. La imagen seleccionada se conserva en la cola y muestra Guardando mientras espera; las acciones de nombre/fondo usan la versión más reciente al ejecutarse.

test:branding incluye apertura del selector y retorno con focus antes de entregar el archivo, con la consulta de nube retenida, en móvil y PC. Aprobados ese recorrido, guardado/recarga, archivos inválidos, falta de espacio, uso offline y separación de proyectos. test:branding-sync aprobado con nube simulada, conflictos, reintento y sincronización móvil/PC. No se utilizaron cuentas reales. Cambios locales; sin publicación ni APK.

Compilación npm run build aprobada. dist actualizado con asset index-CNvf6j3B.js y versión PWA 6124d31d54d6b8b9; reemplaza la compilación pendiente indicada anteriormente.

El usuario pidió publicar esta corrección. Intento del 18/12/2026 bloqueado al consultar el sitio propio: connect EACCES a api.netlify.com:443, antes de crear un despliegue. Tampoco está disponible el host de acceso al navegador. dist sigue listo para publicar; no se publicó ni se generó APK.

## Logo en tarjetas de Mis proyectos — 18/12/2026

Las tarjetas muestran el logo cargado en lugar del nombre; si no hay logo o la imagen no puede mostrarse, aparece el nombre. Esta elección es independiente de Mostrar nombre/logo en el encabezado. Reutiliza la identidad privada por cuenta/proyecto, su sincronización, copia offline y adaptación a modo claro/oscuro, sin abrir ni cambiar el proyecto activo.

Verificado con test:branding en móvil y PC: tarjetas con/sin logo, logo aunque el encabezado muestre el nombre, separación entre proyectos y sin desborde horizontal. Capturas cards-logo y cards-name en test-results/project-branding. npm run build aprobado; dist actualizado (index-1jaY39sb.js, PWA 3d518eb677b49fe1). Cambios locales, sin publicación ni APK.

Publicación solicitada para las tarjetas con logo el 18/12/2026: scripts/publish-netlify.mjs falló al consultar el sitio propio por connect EACCES a api.netlify.com:443. No se creó ningún despliegue. dist conserva la compilación validada index-1jaY39sb.js, PWA 3d518eb677b49fe1, lista para subir manualmente al sitio existente playlistmusicos.

## Publicación de lectura y ajustes (2026-12-19)

El usuario autorizó publicar, hacer commit y push de los cambios de esta sesión. Publicada la compilación PWA `9807bcb46ecfc3f9` en https://playlistmusicos.netlify.app, despliegue `6b291d6e2644378565e0fe0e`. Verificados el HTML y el service worker públicos contra `dist`, y el JavaScript principal con respuesta HTTP 200. Incluye alineación de letra/acordes, vista limpia del ojito, preferencia Mostrar acordes y scroll de Ajustes de lectura. Los bloqueos de publicación web anotados anteriormente quedan resueltos por este despliegue. No se generó APK ni se publicaron funciones Supabase.

## Scroll de Ajustes desde la canción (2026-12-19)

Corregido el bloqueo de desplazamiento en Ajustes de lectura abierto desde el escenario. El body permite scroll mientras hay una pantalla de ajustes abierta y recupera el bloqueo del escenario al regresar a la canción. Se conserva el bloqueo cuando el menú móvil está abierto.

`npm run test:app-settings` aprobado: scroll con rueda hasta el final, regreso al encabezado y vuelta al lector en 390 y 1440 px con altura de 620 px. Capturas `test-results/app-settings/reader-settings-scroll-*`. `npm run build` aprobado; PWA `9807bcb46ecfc3f9`. Cambios locales, sin publicación ni APK.

## Vista del ojito para monitor de piso (2026-12-19)

El ojito muestra solo el contenido de lectura y ocupa toda la ventana de la app: oculta menú lateral, barra superior, controles, avisos, botón flotante y texto de fin de canción. Se vuelve tocando la letra, con Escape, H o Enter; Atrás de Android también recupera los controles. Desplazarse no requiere mostrar los controles. Los atajos de canción y desplazamiento automático se conservan.

Agregada la opción Mostrar acordes en Ajustes de lectura y ajustes generales. Activada por defecto; al desactivarla se muestra la letra del cantante sin acordes, conservando palabras y formato. Preferencia local del dispositivo, persistente al recargar y cambiar de proyecto; no modifica las canciones guardadas. La vista del ojito respeta esa elección.

Verificado con `npm run test:app-settings` en 390 y 1440 px: ventana completa sin botones visibles, ambas opciones, formato, Escape, toque, H/Enter, recarga y recuperación de acordes. Capturas `test-results/app-settings/monitor-*`. `npm test`: 72 pruebas aprobadas. `npm run build` aprobado, PWA `828c8ff2fc831491`. Cambios locales; sin publicación ni APK. Atrás nativo preparado, sin prueba en teléfono físico.

## Alineación de letra con acordes (2026-12-19)

Corregido el desnivel entre fragmentos de letra dentro de un mismo renglón. Las unidades con acordes usan bloques en línea con la línea de base de la letra, en lugar de flex con alineación inferior, y heredan el interlineado elegido. El ajuste se comparte entre el lector y la vista previa del editor.

Verificación: `node scripts/test-chord-alignment-ui.mjs`, con detección del fallo anterior y 18 combinaciones de ancho móvil/PC, tamaño e interlineado aprobadas. Capturas en `test-results/chord-alignment`. `npm run build` aprobado; dist actualizado, PWA `a977fef3fe47d97e`. Cambios locales, sin publicación ni APK.

## Busqueda de acordes activada (2026-12-19)

Con autorizacion expresa del usuario se publico unicamente la funcion Supabase song-search en el proyecto propio lvixlwxosoyqpjuzcyvo. Estado ACTIVE, version 1; preflight desde https://playlistmusicos.netlify.app responde 204 y permite ese origen. Validacion previa: deno check y 11 pruebas de acordes/letras aprobadas. La app consulta primero LaCuerda y recurre a LRCLIB si no hay resultados o la fuente falla. La consulta requiere sesion autenticada; falta confirmar una busqueda real desde la cuenta del usuario. No se publico Netlify ni otras funciones. El pendiente de despliegue de song-search del punto 4 queda resuelto; las otras funciones siguen pendientes.

