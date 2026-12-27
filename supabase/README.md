# Supabase — galería mundial

## Arquitectura
- GitHub Pages continúa sirviendo el sitio estático.
- Supabase Auth gestiona el inicio de sesión del administrador.
- Postgres almacena metadatos, coordenadas y estado de publicación.
- Storage guarda las fotografías en el bucket `gallery-photos`.
- La autorización real se valida en Postgres con RLS; ocultar botones en JavaScript no cuenta como seguridad.

## Configuración inicial
1. Crear un proyecto en Supabase.
2. En Authentication → Users, crear/invitar únicamente la cuenta del propietario. Desactivar el registro público (Authentication → Providers / Signups, según la interfaz vigente).
3. Ejecutar `supabase/migrations/001_gallery.sql` completo en SQL Editor.
4. Copiar el UUID del usuario propietario desde Authentication → Users y ejecutar en SQL Editor, sustituyendo el marcador:
   ```sql
   insert into public.gallery_admins (user_id)
   values ('UUID_DEL_USUARIO')
   on conflict (user_id) do nothing;
   ```
5. En Authentication → URL Configuration, añadir la URL pública del sitio como Site URL y Redirect URL permitida.
6. Para el frontend solo se utilizarán Project URL y la clave publishable/anon. Nunca colocar service_role/secret key en GitHub, HTML o JavaScript.
7. Probar con sesión cerrada (lectura de fotos publicadas) y con la cuenta propietaria (alta/edición/baja).

## Seguridad y publicación
- Solo UUIDs incluidos en `gallery_admins` pueden crear, editar o borrar registros y objetos.
- Visitantes anónimos solo consultan registros con `is_published = true`.
- Las fotografías se alojan en un bucket público para que el mapa pueda mostrarlas sin sesión. Por ello, cualquier persona que obtenga la URL directa puede ver el archivo, incluso si el registro está en borrador. No subir fotos privadas o sensibles.
- El registro público debe permanecer desactivado. No compartir credenciales ni claves secretas por chat.
- No se crean ubicaciones ni fotografías ficticias.
