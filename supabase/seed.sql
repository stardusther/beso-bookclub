-- Datos de ejemplo para desarrollo local (no se usan en producción).
insert into public.organizadoras (email, nombre) values ('organizadora@besobookclub.test', 'Organizadora de prueba');

insert into public.actividades (id, titulo, tipo, etiqueta, inicio, fin, lugar, nota, aforo, precio) values
  ('00000000-0000-0000-0000-000000000001', 'Presentación de «Debajo del muérdago» con Natalia Belchí', 'especial', 'Presentación',
   date_trunc('day', now()) + interval '10 days 19 hours', date_trunc('day', now()) + interval '10 days 20 hours 30 minutes',
   'Librería de ejemplo · Centro', 'Firma de libros al terminar', 40, 0),
  ('00000000-0000-0000-0000-000000000002', 'Comentamos el final de «Debajo del muérdago»', 'lectura', 'Club de lectura',
   date_trunc('day', now()) + interval '18 days 18 hours', date_trunc('day', now()) + interval '18 days 20 hours',
   'Librería de ejemplo · Centro', 'Trae el libro (o tus notas)', 25, 0),
  ('00000000-0000-0000-0000-000000000003', 'Amigo invisible: regala un libro, recibe un libro', 'especial', 'Besoquedada navideña',
   date_trunc('day', now()) + interval '19 days 17 hours', date_trunc('day', now()) + interval '19 days 19 hours 30 minutes',
   'Cafetería por confirmar · Centro', 'Libro envuelto, máx. 20 €', 3, 0),
  ('00000000-0000-0000-0000-000000000004', 'Taller de pulseras y marcapáginas', 'taller', 'Taller',
   date_trunc('day', now()) + interval '39 days 11 hours', date_trunc('day', now()) + interval '39 days 13 hours',
   'Espacio por confirmar · Centro', 'Material incluido', 15, 8);

insert into public.inscripciones (actividad_id, nombre, email, estado) values
  ('00000000-0000-0000-0000-000000000003', 'Lucía', 'lucia@ejemplo.test', 'confirmada'),
  ('00000000-0000-0000-0000-000000000003', 'Carmen', 'carmen@ejemplo.test', 'confirmada'),
  ('00000000-0000-0000-0000-000000000003', 'Paula', 'paula@ejemplo.test', 'confirmada'),
  ('00000000-0000-0000-0000-000000000003', 'Sara', 'sara@ejemplo.test', 'espera');

insert into public.libros (mes, titulo, autora, sinopsis, etiquetas, paginas, donde_comprar, enlace_comentarios, actividad_final_id) values
  (date_trunc('month', now())::date, 'Debajo del muérdago', 'Natalia Belchí',
   'Una historia para leer con manta y chocolate. (Sinopsis de ejemplo.)',
   array['Romance navideño', 'Con la autora'], 380,
   '[{"nombre":"Librería de ejemplo","nota":"10 % de descuento diciendo «BESO»","url":""},{"nombre":"Biblioteca","nota":"disponible para préstamo","url":""}]',
   'https://www.instagram.com/besobookclub/', '00000000-0000-0000-0000-000000000002'),
  ((date_trunc('month', now()) - interval '1 month')::date, 'Un invierno cruel contigo', 'Autora de ejemplo', null, '{}', 320, '[]', null, null),
  ((date_trunc('month', now()) - interval '2 months')::date, 'Libro de ejemplo', 'Autora de ejemplo', null, '{}', 300, '[]', null, null);

insert into public.miembros (nombre, email, instagram, quiere_agenda, anadida_grupo) values
  ('Lucía Martín', 'lucia@ejemplo.test', '@lucialee', true, true),
  ('Paula Jiménez', 'paula@ejemplo.test', '@paulajz', false, false);

insert into public.magazines (numero, titulo, enlace) values (3, 'Especial Navidad', 'https://www.instagram.com/besobookclub/');
