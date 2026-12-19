# Validación de nube pendiente de cuentas reales

Las seis migraciones ya están aplicadas al Supabase propio y la prueba SQL transaccional de permisos pasó en la base real. Ver SUPABASE-CONFIGURADO.md. Falta habilitar Google y validar los recorridos completos siguientes con cuentas reales. No se requiere Render.

- Dos usuarios de la misma banda ven la biblioteca común y las listas publicadas para esa banda.
- Las listas personales de cada usuario no son visibles para otro, incluido el propietario.
- Un integrante de consulta puede organizar/copiar sus propias listas sin editar canciones de la biblioteca ni publicar listas de banda.
- Responsable/editor publica una copia de su lista. El integrante la consulta o copia, y cambia orden/canción/fuente sin afectar la del otro.
- Personas ajenas y anónimas no acceden a listas de banda aunque conozcan su token; los enlaces públicos explícitos se comprueban por separado.
- Revocar o pausar integrantes impide nuevas lecturas/escrituras en nube; no retira copias ya descargadas.
- Cambios offline se conservan; al recuperar conexión se respaldan sin enviar estado de escenario. Conflictos por revisión guardan una copia automática recuperable; cambios compatibles se combinan y los incompatibles usan la última versión confirmada de la nube.
- El escenario no cambia por actualizaciones remotas ni realiza consultas periódicas de la banda. No se abren conexiones WebSocket.
- Las funciones de búsqueda y cotización responden desde Supabase; si no hay cuenta/configuración se conserva edición manual y búsqueda directa de letras.
- Verificar compras, restauraciones y renovaciones antes de activar los cobros; probar cupos y eliminación con datos de prueba.

Las pruebas con Supabase simulado y PostgreSQL embebido no sustituyen Google OAuth, Edge Functions desplegadas ni teléfonos físicos.

La actualización bidireccional y el modo claro tienen un recorrido automatizado dedicado con dos sesiones y Supabase simulado: npm run test:sync. Ver ACTUALIZACION-ENTRE-DISPOSITIVOS.md. Estas pruebas no afirman una publicación ni sustituyen la comprobación final en dos teléfonos con la misma versión instalada.
