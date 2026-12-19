# Ingreso con Google: estado y continuacion

Proyecto Supabase: lvixlwxosoyqpjuzcyvo (Playlist Musicos).

## Aplicado

- Sitio de desarrollo: http://localhost:5174.
- Retornos autorizados en Supabase: localhost y 127.0.0.1 en 5174, localhost en 4174 (con y sin barra final), y playlistmusicos-preview://auth/callback.
- La app usa PKCE y el navegador seguro en Android. El secreto OAuth pertenece a Supabase y no se incluye en VITE, JavaScript ni APK.
- scripts/configure-google-auth.ps1 consulta o actualiza solo el Supabase propio usando la sesion existente del CLI, sin imprimir tokens ni secretos. Sin parametros solo consulta. -ConfigureRedirects prepara retornos. -OAuthFile recibe el JSON web oficial de Google, comprueba que su callback sea el de este proyecto y habilita el proveedor.
- .secrets/ y client_secret_*.json se excluyen de Git.

## Estado actual

Google habilitado en Supabase mediante el JSON OAuth original proporcionado por el usuario. Client ID: 775691247491-qkrfdv0f31k0vh5msberav6fatke5o2n.apps.googleusercontent.com.

La clave se guarda en el proveedor de Supabase y la copia local se encuentra en .secrets/google-oauth.json, excluida de Git. No se incluye en el frontend ni el APK.

Verificado: Auth informa Google habilitado; inicio PKCE desde web local y Android devuelve HTTP 302 hacia accounts.google.com con Client ID y callback correctos. El usuario confirmó que completó el ingreso real con Google y que funciona. El navegador automatico continua sin poder iniciarse (helper_unknown_error).

## Configuracion en Google y prueba real

1. Entrar con la cuenta elegida por el usuario en https://console.cloud.google.com/auth/overview. Si hay autenticacion o verificacion personal, la completa el usuario.
2. Crear o elegir un proyecto exclusivo de Playlist Musicos. No reutilizar el proyecto ni clientes de Kalen/Shows.
3. Configurar marca Playlist Musicos, audiencia externa y contacto de soporte real elegido por el usuario. Pedir solo openid, email y profile. No inventar contactos, politicas ni dominios. Mientras este en pruebas, agregar las cuentas de prueba autorizadas; habilitar la audiencia de lanzamiento cuando corresponda.
4. Crear un cliente OAuth tipo Aplicacion web desde https://console.cloud.google.com/auth/clients/create. Este tipo corresponde al flujo de navegador + Supabase, tambien en el Android actual.
5. Origen local: http://localhost:5174. Callback exacto de Google: https://lvixlwxosoyqpjuzcyvo.supabase.co/auth/v1/callback. Agregar el origen web publico cuando se defina. El esquema de Android se configura en Supabase, no como callback HTTPS de Google.
6. Guardar el JSON oficial en una ruta local privada, por ejemplo .secrets/google-oauth.json. No pegar el secreto ni contrasenas en el chat.
7. Ejecutar scripts/configure-google-auth.ps1 -OAuthFile con la ruta del JSON. Verificar el resultado redacted y ejecutar node scripts/check-cloud-connection.mjs.
8. Comprobar que /auth/v1/authorize redirija al cliente correcto, completar ingreso real en web y Android, cierre de sesion, recuperacion de sesion y acceso por dos cuentas de banda. No considerar habilitado o probado hasta comprobarlo.

Los cobros y cupos permanecen desactivados. No se requieren cuenta Google Play ni Render para configurar el ingreso con Google.

Fuentes: https://supabase.com/docs/guides/auth/social-sign-in/auth-google y https://supabase.com/docs/reference/api/v1-update-auth-service-config
## Dominio web actual

La URL de la app es https://playlistmusicos.netlify.app. Supabase Auth usa esa Site URL y permite sus retornos exactos además de Android y localhost. Se comprobó el inicio OAuth hacia Google para ambos destinos, sin una sesión personal nueva. Google Cloud mantiene el callback de Supabase. El ajuste de Marca/Origenes del panel Google queda pendiente por el fallo del navegador automático; ver URL-PUBLICA.md.
