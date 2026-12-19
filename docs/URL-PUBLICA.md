# URL publica de Playlist Musicos

Web: https://playlistmusicos.netlify.app
Privacidad: https://playlistmusicos.netlify.app/privacidad.html
Eliminacion de cuenta: https://playlistmusicos.netlify.app/eliminar-cuenta.html
Soporte: https://playlistmusicos.netlify.app/soporte.html

Las cuatro paginas responden HTTPS 200 y las legales identifican a Marcos Sebastian Abella y su correo. La version del sitio publicada no se modifico en esta tarea.

## Configurado

- .env.local, .env.example y netlify.toml usan el dominio real y las URLs legales.
- Variables guardadas en el sitio Netlify playlistmusicos (dfa3804e-1cf2-4a5f-9da9-eeec084ea0b1): URL publica, privacidad, eliminacion, Supabase URL/clave publica y flags de cobros/cupos desactivados. No se subio el secreto OAuth ni service_role. No se cambio la cuenta ni se contrato un plan.
- Supabase Auth usa la web como Site URL. Autoriza el dominio con/sin barra, /index.html, los retornos locales previos y playlistmusicos-preview://auth/callback.
- APP_ALLOWED_ORIGINS en Supabase: https://localhost,https://playlistmusicos.netlify.app. Las funciones no se desplegaron como parte de esta tarea.
- Inicio OAuth verificado desde web y Android: Google recibe el Client ID existente y el callback https://lvixlwxosoyqpjuzcyvo.supabase.co/auth/v1/callback. No se inicio una sesion personal durante la prueba.
- Los enlaces compartidos generados en Android ahora tienen una URL web publica configurada.
- El validador Android ya no encuentra URLs faltantes; siguen pendientes identificador definitivo y releaseReady/firma/productos de lanzamiento.

## Google Cloud: ajuste pendiente del panel

La automatizacion del navegador no logra iniciarse (helper_unknown_error: setup refresh had errors). No se modificaron ni se afirmaron modificados los campos de Google Cloud.

En el cliente OAuth web de Playlist Musicos, agregar https://playlistmusicos.netlify.app a Origenes autorizados de JavaScript. Mantener el callback de Supabase actual, no reemplazarlo por Netlify. En Marca, usar https://playlistmusicos.netlify.app como pagina principal y https://playlistmusicos.netlify.app/privacidad.html como politica de privacidad. No hace falta agregar scopes de Google ni cambiar el secreto.

El flujo actual usa OAuth de servidor mediante Supabase, no Google Identity Services JavaScript: el retorno de la app ya esta configurado y comprobado en Supabase. Los cambios de Marca/Origenes se deben completar en Google Cloud cuando se disponga del panel.
