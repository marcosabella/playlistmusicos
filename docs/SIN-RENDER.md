# Arquitectura sin Render

Se conserva compartir listas con la banda para Banda y Banda XL. No se comparten la canción seleccionada ni la posición de lectura de un músico con los demás. Cada integrante controla su copia, sus listas, fuente, velocidad y formato.

## Configuración pendiente

1. Supabase propio ya vinculado y configurado: lvixlwxosoyqpjuzcyvo. Falta Google OAuth; ver SUPABASE-CONFIGURADO.md.
2. Las seis migraciones ya se aplicaron en el Supabase propio, incluida 202612160001_independent_reading.sql. La base estaba vacía; la prueba transaccional real confirmó aislamiento y permisos sin dejar datos de prueba. Para futuras migraciones con datos, realizar respaldo previo.
3. Ejecutar `npm run prepare:functions` para preparar los módulos compartidos de las funciones desde la configuración actual de precios. No publica nada.
4. Configurar APP_ALLOWED_ORIGINS en Supabase con los orígenes de la web y **https://localhost** para Android (separados por coma). No usar comodines. Añadir los orígenes localhost de desarrollo solo al entorno de pruebas.
5. Desplegar las funciones billing-catalog, billing-quote y song-search, además de verify-play-purchase y play-notifications cuando se configuren los pagos. La búsqueda de acordes requiere una cuenta autenticada y tiene un límite de solicitudes por usuario. Sin esa conexión queda la búsqueda directa de letras y la edición manual.
6. Configurar en web/Android únicamente la URL y clave publicable de Supabase y las URLs públicas de privacidad, eliminación y web. No hay servidor de sincronización ni dirección de API de Render.
7. Mantener cobros y cupos desactivados hasta completar cuentas, productos y pruebas reales. Los precios de referencia no equivalen a un checkout activo.

## Listas y lectura

- La biblioteca de canciones de la banda es común; responsable y editores pueden cambiarla.
- Las listas personales pertenecen al usuario y proyecto. Incluso un integrante de consulta puede organizar sus listas sin editar la biblioteca común.
- Compartir mi lista con la banda publica una copia explícita; los integrantes la ven al actualizar las listas.
- Usar esta lista crea una copia personal. Reordenarla no altera la publicada ni cambia la lectura de otros músicos.
- Las listas de banda requieren pertenecer a esa banda: sus tokens no permiten consultarlas de forma anónima. Los enlaces públicos existentes siguen siendo una acción distinta y explícita.
- Los cambios se guardan primero en el dispositivo y se respaldan cuando hay conexión. Se verifica revisión y se combinan cambios compatibles; ante conflictos se conserva una copia local y se usa la última versión confirmada en la nube. Las copias se recuperan desde el historial. No hay envío de estados de escenario.
- No hay consultas automáticas cada 15/30 segundos. Se consulta al abrir, recuperar conexión o pedir una actualización; los ajustes visuales permanecen locales.

## Costos y alcance

No hace falta crear un servicio Render para Playlist Músicos. Supabase, Google Play y el hosting estático que se elija mantienen sus propias condiciones y consumos. No se canceló ni modificó el servicio de Kalen ni se cambió Playlist Shows. Las cuotas de los planes siguen siendo las de PLANES-Y-PRECIOS.md; se actualizan allí cuando se confirmen nuevos precios.

## Actualización PC y móvil

La actualización al regresar a la app funciona en ambas direcciones; los cambios de lectura se mantienen locales y el escenario no se interrumpe. Ver ACTUALIZACION-ENTRE-DISPOSITIVOS.md para historial, límites, conflictos offline y pruebas vigentes.
