# Playlist Músicos

Aplicación Android y web para bandas y solistas. **No requiere Render ni un servidor permanente.**

Cada músico elige sus canciones, ordena sus listas y controla su lectura, velocidad, fuente y colores. La biblioteca de una banda puede compartirse por Supabase. El responsable y los editores pueden publicar listas para los integrantes; cada integrante puede consultarlas o hacer una copia personal sin cambiar la de los demás.

## Desarrollo y pruebas

`npm install` y `npm run dev` → http://localhost:5174. No hay que ejecutar otro servidor para desarrollar.

`npm run build` compila la web en dist y prepara las funciones de Supabase sin publicarlas. `npm start` sirve únicamente una vista local estática en http://localhost:4174. Android incluye sus propios recursos y no necesita ese proceso.

`npm run android:apk` genera releases/Playlist-Musicos-Android-Prueba.apk. `npm run android:check-release` comprueba la configuración pendiente antes de preparar una publicación. El identificador sigue siendo provisional.

Sin Supabase se puede usar la biblioteca, las listas personales, las copias JSON y la lectura offline en este dispositivo. Con Supabase y Google configurados se agregan respaldo privado de listas, biblioteca de banda, integrantes, listas compartidas y verificación de membresías.

## Servicios

- Supabase Auth: ingreso con Google.
- Supabase Database: biblioteca de banda, listas personales privadas, listas compartidas y permisos.
- Supabase Edge Functions: búsqueda de acordes, consulta de cotización para la web y verificación/notificaciones de compras.
- Google Play: suscripciones Android. Mercado Pago para la web sigue pendiente de integración.
- Hosting estático opcional para la web (por ejemplo Netlify). No hay un servicio WebSocket de Músicos para contratar.

Configurar .env.local (web) o .env.android.local (Android) a partir de .env.example. No se utilizan VITE_SYNC_URL ni VITE_API_BASE_URL. No poner claves secretas en variables VITE_.

Guía de puesta en marcha: [Sin Render](docs/SIN-RENDER.md). [Planes y precios](docs/PLANES-Y-PRECIOS.md). [Android y Google Play](docs/ANDROID-Y-PLAY-STORE.md).

La sincronización del director, los grupos por código y la colaboración temporal por WebSocket se retiraron de la aplicación actual. El código anterior se conserva como referencia en legacy/tiempo-real y no forma parte de la compilación ni de las pruebas activas. No se borraron las bibliotecas locales.

No publicar sin pedido expreso del usuario. Kalen y Playlist Shows son proyectos independientes y no se modifican desde aquí.
