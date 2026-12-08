-- Que nadie pueda averiguar desde fuera si un correo está en el club.
--
-- Antes, la web llamaba a `inscribirse()` y a `unirse_club()` con la clave pública, que
-- cualquiera puede ver en el navegador. Así, llamándolas directamente con un correo ajeno:
--   · `inscribirse()` devolvía el token de cancelación de esa persona si ya estaba apuntada
--     (con él se veía su nombre y se podía cancelar su plaza);
--   · `unirse_club()` decía si ya era miembro y sobrescribía su nombre, su Instagram
--     y su suscripción a los emails.
-- Ahora solo las puede llamar el servidor (con la clave secreta), y la web responde igual
-- tanto si el correo ya estaba como si no.

revoke execute on function public.inscribirse(uuid, text, text) from public, anon, authenticated;
grant  execute on function public.inscribirse(uuid, text, text) to service_role;

-- Unirse al club: si el correo ya es miembro, no se toca nada (devuelve false).
create or replace function public.unirse_club(p_nombre text, p_email text, p_instagram text, p_quiere_agenda boolean)
returns boolean  -- true si es nueva
language plpgsql security definer set search_path = public
as $$
declare
  v_nueva boolean;
begin
  insert into public.miembros (nombre, email, instagram, quiere_agenda)
  values (trim(p_nombre), lower(trim(p_email)), '@' || ltrim(trim(p_instagram), '@'), p_quiere_agenda)
  on conflict (email) do nothing
  returning true into v_nueva;
  return coalesce(v_nueva, false);
end;
$$;

revoke execute on function public.unirse_club(text, text, text, boolean) from public, anon, authenticated;
grant  execute on function public.unirse_club(text, text, text, boolean) to service_role;
