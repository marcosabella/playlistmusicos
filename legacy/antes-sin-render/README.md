# Playlist Músicos

Para retomar el desarrollo, leer [Pendientes y estado actual](docs/PENDIENTES.md).

Proyecto independiente para bandas y solistas. No contiene datos, logos, credenciales ni conexiones al sitio de Kalen.

## Desarrollo

Requiere Node 22.12 o superior.

```powershell
npm install
npm run dev
```

Abrir http://localhost:5174. La app funciona sin Supabase mediante **Usar en este dispositivo**. Cada proyecto empieza vacío. El modo local no se convierte automáticamente en una cuenta: exportar el proyecto e importarlo luego de ingresar con Google.

```powershell
npm run build
npm test
npm run test:workspace
```

Para probar la PWA: `npm start` y abrir http://localhost:4174. La instalación offline requiere HTTPS o localhost. El guardado en IndexedDB es privado por cuenta y proyecto; cerrar sesión oculta los datos, pero conserva la copia local para uso offline al volver a ingresar. La revocación de miembros se comprueba al reconectar: no puede retirar copias ya descargadas.

## Funciones

- Ingreso con Google mediante Supabase Auth, PKCE, sesión persistente y cierre de sesión.
- Perfil artístico y múltiples proyectos de banda o solista.
- Biblioteca con letras, acordes, tonalidad, formato, lectura en escenario, desplazamiento automático y ajustes de pantalla.
- Varias listas de shows por proyecto; exportación de repertorio o proyecto completo e importación validada.
- Caché aislada por usuario y proyecto, cola de cambios locales, sincronización y detección de conflictos por revisión. Ante un conflicto, exportar la copia y elegir cargar la nube; no se sobrescribe silenciosamente.
- Integrantes de banda por correo de Google verificado, sin enlaces ni aceptación: edición o consulta, pausa, reactivación y eliminación; permisos comprobados en la base.
- Copias públicas de shows mediante enlace secreto y revocable, sin exponer el resto de la biblioteca.
- Planes Gratis, Solista (USD 4,99/mes o 49,99/año), Banda (USD 14,99/mes o 149,99/año) y Banda XL / Orquesta (USD 24,99/mes o 249,99/año). Ver [esquema definitivo](docs/PLANES-Y-PRECIOS.md). Cobros y cupos comerciales pendientes de activación.

## Pendiente: conectar Supabase y Google

1. Crear un proyecto Supabase exclusivo para Playlist Músicos.
2. Ejecutar `supabase/migrations/202610310001_initial.sql` y luego `supabase/migrations/202610310002_band_email_access.sql` en ese proyecto.
3. Configurar Google Cloud: consentimiento y cliente OAuth web; agregar el callback de Supabase a las URI autorizadas.
4. Habilitar Google en Supabase Auth e ingresar allí Client ID y Client Secret. El secreto de Google no va en el frontend.
5. Configurar Site URL y Redirect URLs con http://localhost:5174 y, cuando se autorice publicar, el dominio exclusivo de esta app.
6. Copiar `.env.example` a `.env.local`: completar URL y clave publicable de Supabase. Nunca usar service_role.
7. Reiniciar desarrollo o recompilar.
8. Ejecutar las pruebas de nube indicadas en `docs/VALIDACION-NUBE.md` con cuentas reales antes de habilitar el servicio para usuarios.

Referencias: https://supabase.com/docs/guides/auth/social-sign-in/auth-google y https://supabase.com/docs/guides/database/postgres/row-level-security.

## Publicación y repositorio

Carpeta de proyecto independiente; Git todavía no está inicializado y no hay remoto configurado. Configuración Netlify genérica sin site ID ni vínculo al sitio de Kalen. No se publicó esta app. No ejecutar scripts de despliegue del proyecto de Kalen para esta carpeta.

El servidor local mantiene la sincronización de escenario por código de grupo del sistema original. Usar una dirección propia del nuevo proyecto. Esta sincronización es una sesión de lectura compartida con quienes conozcan el código; los permisos privados de la biblioteca se gestionan por Supabase.

## Colaboración sin cuenta y planes

El servidor propio permite compartir proyectos temporales con códigos de edición y consulta, detectar conflictos y revocar accesos, sin Supabase ni Google. Ver [COLABORACION-Y-PLANES.md](docs/COLABORACION-Y-PLANES.md) para instrucciones, precios y límites de validación.

La prueba ampliada se ejecuta con `npm run test:collaboration`. No se probó en un teléfono físico. La consulta automática al Banco Nación necesita validarse desde un servidor con salida a Internet.

## Sincronización Internet / Notebook y copias

Sincronizar recuerda ambas conexiones y el modo elegido en este navegador. Internet requiere configurar un servidor exclusivo de Playlist Músicos; no hay una dirección prestablecida. Notebook usa HTTPS en el puerto 4175 (HTTP de desarrollo: 4174). Cada músico puede activar o desactivar **Recibir formato de las canciones** sin modificar la canción original. Ajustes permite exportar e importar el repertorio con o sin colores, negrita, cursiva y subrayado. Las copias completas de proyectos conservan su formato.

Paquete Windows portable recomendado: `npm run package:local:permanent`. Incluye Node, la app y el servidor de sincronización y colaboración; no incluye cuentas, datos locales ni credenciales. Ejecutar `INICIAR-MUSICOS-HTTPS.cmd`. Cada notebook genera su propia confianza y renueva automáticamente su certificado TLS. No es necesario instalar Node en la notebook de destino. Ver las guías de servidor local en docs.

Para aceptar conexiones desde una app alojada en un dominio propio, configurar `MUSICOS_ALLOWED_ORIGINS` con ese origen HTTPS exacto antes de iniciar el servidor (varios orígenes separados por coma). La conexión desde la app servida por la propia notebook funciona sin esa variable. Los puertos HTTPS 4175 y preparación 4181 evitan usar los de Kalen.

Alternativa HTTPS con mkcert: ejecutar `npm run setup:local:https` para descargar la herramienta y preparar el entorno; luego `npm run package:local:https`. El paquete permanente no necesita descargar mkcert. Ambos empaquetadores descargan la licencia de Node durante la generación. `npm run package:local` genera la variante HTTP, con las limitaciones habituales de PWA y pantalla encendida fuera de localhost.

## Android y Google Play

Preparación nativa en android/. Ejecutar `npm run android:apk` para generar un APK local de prueba, o `npm run android:open` para Android Studio. Identificador provisional; compras deshabilitadas. Google, productos, verificación de compras y notificaciones requieren configuración propia. Guía completa: [Android y Play Store](docs/ANDROID-Y-PLAY-STORE.md). `npm run android:check-release` identifica configuración pendiente y bloquea la salida de publicación mientras siga provisional.
