# Guía de estilo · BESO bookclub

Esta guía es la referencia del diseño de la web, del panel y de los emails. **Léela antes de cambiar cualquier cosa visual o cualquier texto.** Si algo nuevo no encaja aquí, primero se decide y se añade a la guía, y después se programa.

Los valores exactos están en `src/app/globals.css` (`:root`). Si cambias un color o una letra, cámbialo allí y aquí a la vez.

![Portada de la web](img/portada.png)

---

## 1. La idea

Un club de lectura de Granada con estética **collage / scrapbook**: papel crema, polaroids, cinta adhesiva rosa, labios rojos, letras retro con mucho carácter. Cálido, cercano y con humor, nunca corporativo.

- **Sí:** cosas un poco torcidas (polaroids y tarjetas giradas 1–7°), cinta washi, sellos en diagonal, papel rayado.
- **No:** degradados de colores vivos, sombras duras, iconos de stock, fotos genéricas, azul.

## 2. Colores

| Token | Hex | Para qué se usa |
|---|---|---|
| `--rosa` | `#EBAAAC` | Rosa empolvado del logo. Fondo del hero, de «Cómo funciona», de las cabeceras de email y del bloque de fecha de las tarjetas. |
| `--rosa-claro` | `#F7D9D8` | Letras de «BESO» sobre rojo, barras de aforo vacías, textos sobre fondo oscuro. |
| `--rosa-chicle` | `#F4B8D0` | Solo para la cinta adhesiva decorativa. |
| `--rojo` | `#D23A2C` | Rojo labial. Botones, títulos de sección, enlaces e iconos. Es el color de acción. |
| `--rojo-osc` | `#A9271C` | Hover de los botones y texto sobre rosa. |
| `--crema` | `#FBF4EA` | Fondo general de la web, el panel y los emails. |
| `--papel` | `#F3EEE4` | Fondo de papel rayado (libro del mes). |
| `--tinta` | `#3B1D1B` | Texto principal, pie de página, barra del panel, botón de lista de espera. **Nunca negro puro.** |
| `--tinta-suave` | `#7A4A46` | Texto secundario, ayudas y pies de email. |
| `--verde` | `#2F6B4F` | Solo para «Gratis» y los estados correctos del panel. |

Reglas:
- El texto va en `--tinta` sobre crema o blanco, en blanco sobre rojo y en `--rosa-claro` sobre tinta.
- El rojo es para lo que se pulsa y para los títulos. No se usa para avisos de error (para eso está el fondo `#FDE8E5` con texto `--rojo-osc`).
- Sombras: solo `--sombra` (`0 10px 24px -12px rgba(80,20,20,.35)`), una sombra suave y rojiza.

## 3. Letras

Todas vienen de Google Fonts y se cargan con `next/font` en `src/app/layout.tsx`.

| Variable | Fuente | Uso | Nunca |
|---|---|---|---|
| `--f-groovy` | **Shrikhand** | «BESO», títulos de sección («Libro del mes», «Próximas actividades»), números grandes (día de la tarjeta, KPIs del panel). | En textos largos ni en botones. |
| `--f-script` | **Pinyon Script** | Toques manuscritos: «bookclub», la autora del libro, pies de polaroid, frases tipo «¡nunca es tarde!». | Para información importante (se lee mal en pequeño). Mínimo 20px. **Nunca en MAYÚSCULAS**: «BESO» dentro de una frase en Pinyon va en Shrikhand. |
| `--f-cond` | **Oswald** 300/500 | Antetítulos en MAYÚSCULAS con espaciado (`.cond`, `letter-spacing:.12em`): «AGENDA», «DICIEMBRE DE 2026», meses de las fechas, sellos. | En minúsculas o en párrafos. |
| `--f-texto` | **DM Sans** | Todo lo demás: párrafos, botones, formularios y el panel. | — |

Tamaños: los títulos usan `clamp()` para adaptarse (por ejemplo `.sec-head h2` va de 34 a 52px). El texto normal es de 15–16px con `line-height:1.5`. Los textos pequeños (etiquetas, ayudas) no bajan de 12px.

**En los emails no hay fuentes web** (Gmail las ignora). Por eso la cabecera es una imagen (`public/email/cabecera*.png`) y el texto va en Helvetica/Arial. Ver el punto 7.

## 4. Logo

- **Labios rojos con «BESO» en Shrikhand rosa claro** (`LogoLabios` en `src/components/Logo.tsx`). Junto a él, «BOOKCLUB» en Oswald o «bookclub» en Pinyon Script.
- No se deforma, no se cambia de color y no se pone sobre fotos.
- Favicon: `src/app/icon.svg`.

## 5. Componentes

| Componente | Cómo es |
|---|---|
| **Botón** (`.btn`) | Píldora roja (`border-radius:999px`), DM Sans 600, alto mínimo 44px (cómodo para el dedo). Variantes: `.ghost` (borde rojo, fondo transparente), `.wait` (tinta, para la lista de espera), `.sm` (36px). |
| **Tarjeta de actividad** (`.ticket`) | Una entrada de cine: tarjeta blanca con el bloque de fecha rosa (día en Shrikhand y mes en Oswald), línea perforada con medias lunas y abajo el aforo con su barra y el botón. «Completo» y «Últimas plazas» van como sello en diagonal. La descripción larga va plegada en «Más información». |
| **Libro del mes** | Sobre papel rayado, tarjeta blanca con una cinta rosa encima. La portada tiene esquinas asimétricas (como un libro de verdad) y sombra. |
| **Polaroids** | Fondo blanco, más margen abajo, pie en Pinyon Script, giradas de -7° a 6° y alguna con un clip. En la cabecera, las dos primeras llevan las fotos que se suben en el panel (*Fotos de portada*), sin pie, porque la tercera les tapa la parte de abajo. Sin foto, queda el recuadro de color. La tercera es la portada del libro del mes, con «¡nunca es tarde!». |
| **Libros de la votación** | Las candidatas son libros de frente sobre una balda, todos igual de gruesos, con la portada (la foto si la hay; si no, una dibujada con el título en Pinyon Script). El elegido sube y le sale una cinta roja de marcapáginas con un 💋 en un círculo blanco. En el móvil, con 4 o 5 candidatas, pasan a ser lomos en una estantería con un sujetalibros rosa, y debajo una ficha del libro elegido. |
| **Lector de la revista** (`/revista/N`) | La revista abierta sobre la mesa: en pantallas de 900px o más, dos páginas juntas (la portada sola y luego 2-3, 4-5…); en el móvil, una a una, que se pasan deslizando el dedo. Sombra suave debajo, flechas redondas blancas con el icono en rojo y una tira de miniaturas con la página actual marcada en rojo. Arriba, «Descargar PDF» (botón rojo) y «Todos los números» (`.ghost`). Al pasar, la hoja gira en 3D sobre el lomo (0,7 s, con una sombra que la cruza); con la revista cerrada (portada o contraportada) el libro se desliza al centro. Con «reducir movimiento» activado, las páginas cambian sin animación. |
| **Hemeroteca** (`/revista`) | Las portadas de todos los números como polaroids un poco giradas (±1,5°), del más nuevo al más antiguo, con «#N · MES DE AÑO» en Oswald y el título debajo. Al pasar el ratón se enderezan y suben un poco. |
| **Pasos «Cómo funciona»** | Notas de papel ligeramente giradas (±1,5°). En el móvil, rectas. |
| **Pastillas** (`.pill`) | Estados pequeños: Gratis (verde), precio, quedan plazas, completo. |
| **Formularios** | Campos con borde `1.5px` y esquinas de 10–12px. Al enfocarlos, el borde pasa a rojo. Siempre con `<label>`. |
| **Ayuda ⓘ** (`Info`) | Las explicaciones de los campos del panel van en un ⓘ junto a la etiqueta, que se abre al pasar el ratón, tocarlo o enfocarlo. Así no descuadran los campos que van en la misma fila. |
| **Subir foto** (`.subir`) | Caja de borde discontinuo rosa. Se pulsa o se arrastra una foto, y se reduce en el navegador a 1200px. |

Iconos: trazos finos en SVG (`stroke-width:2`) y en rojo. **Sin emojis** en la web, el panel ni los emails (tampoco en los asuntos), salvo que se pida expresamente. El favicon sí puede ser un emoji. Única excepción: el 💋 de la votación (sobre el libro elegido y en la estantería) y el del sello blanco de «¡Ya eres de BESO!» al unirse al club. Para decorar, iconos de trazo fino; los signos tipográficos (✻ ✓ ✕ ×) sí valen.

## 6. Tamaños de pantalla

El diseño está pensado para **1080px de ancho de contenido** (`.wrap`) y funciona igual de bien en todos los tamaños:

| Pantalla | Qué pasa |
|---|---|
| Móvil (< 760px) | Una columna, el menú superior se esconde y queda «Únete al club». Las polaroids encogen y los pasos dejan de estar girados. |
| Tablet y portátil | Rejillas de 2–3 columnas. |
| Pantalla grande (≥ 1600px) y ultrawide | Todo se amplía en proporción con `zoom` (1,15 → 1,75) para que no quede una tira pequeña en el centro. Los adornos se colocan respecto al contenido, no a los bordes de la pantalla. |
| Panel en el móvil | El menú lateral pasa a ser una barra arriba con «BESO panel», la sección en la que estás y un botón «Menú». Al pulsarlo se despliegan todas las secciones en dos columnas, con «Ver la web pública» y «Salir» debajo. Nada se desplaza de lado. |
| Tablas del panel en el móvil | Una tabla con botones por fila (actividades, revista, organizadoras) se convierte en fichas con la clase `tabla-fichas`: los datos arriba y los botones debajo, a todo el ancho y con 44 px de alto. Las celdas que ocupan toda la fila llevan `celda-entera` (y los botones, `celda-acciones`), y un número sin cabecera lleva su nombre delante con `data-etiqueta` («Lecturas 4»). |

Antes de publicar un cambio visual, revísalo en estas anchuras: **375, 440 (iPhone Pro Max), 820, 1280, 1920 y 3440 px**. No debe haber scroll horizontal.

## 7. Emails

- Estructura común en `src/lib/plantillas.ts` (`marco()`): fondo crema, tarjeta blanca de 520px con esquinas de 16px, cabecera-imagen rosa, título en rojo y pie con Instagram.
- El email para entrar al panel está en `supabase/templates/enlace.html`. Se sube a Supabase con `config push` (ver el README).
- **Todos los estilos van en línea**, porque los programas de correo no leen CSS externo.
- Solo Helvetica/Arial. Lo que necesite la letra de la marca va como imagen PNG a 2x con texto `alt`.
- Cada email lleva al final un texto oculto único (`Ref. …`). Si no, Gmail esconde el contenido repetido tras unos «•••».
- Botones de email: píldora roja con texto blanco en negrita.
- Si alguien se apunta a una actividad o se une al club con un correo que ya estaba, la pantalla dice lo mismo que a alguien nuevo (así no se puede averiguar quién está). A su correo le llega, con su nombre, su confirmación de nuevo o «Ya formabas parte de BESO».
- Si un envío grande no cabe en el límite de emails del día, antes de enviar sale un aviso ámbar (`aviso-reparto`) con cuántos salen hoy y cuántos después, y la confirmación del botón lo repite. Una vez enviado, el estado dice «Han salido X de N. El resto sale a las 10:00 de los próximos días». Estos avisos van en una o dos frases, sin explicar el porqué técnico (Brevo, cupos, reservas).
- La agenda y el aviso de la revista se mandan una sola vez (al mes y por número). Una vez enviados, el botón desaparece y queda un aviso verde (`aviso-enviada`) con cuándo, a cuántas y quién lo envió. El botón de prueba sigue.
- Cuando la votación se cierra sola, las organizadoras reciben un email sin pie de baja: «La votación se ha cerrado» (con la ganadora y sus votos) o «La votación se ha cerrado sin ganadora» (empate o ningún voto), con el botón «Abrir la votación en el panel».
- El aviso de número nuevo de la revista lleva la portada (240px de ancho, enlazada al lector) y el botón «Leer la revista». Se manda a quien marcó «Quiero recibir por email la agenda y la revista».

## 8. Tono y textos

- **Cercano y con chispa**, de tú, como si escribiera una amiga del club: «¡Nos vemos allí!», «Nunca es demasiado tarde para apuntarte a BESO».
- **Lenguaje inclusivo.** Cuando escribimos a la gente, evitamos el femenino y el masculino genérico: «¡Ya eres de BESO!» en lugar de «Bienvenida». Si hace falta, «chic@s». Los textos que mandan las organizadoras se respetan tal cual.
- **Sin subtítulos de relleno.** Si un título se entiende solo («Ya hemos leído»), no lleva frase debajo.
- **Frases cortas** y lo importante primero: fecha, hora, lugar y precio.
- Formato de fechas: «Sábado 12 de diciembre · 18:00 – 20:00», siempre en hora de Granada. Las fechas sin decidir se escriben «Fecha por concretar».
- Precios: «5 €» (con espacio). Lo gratis se escribe «Gratis», y lo que no tiene precio fijo (propinas), «La voluntad». Recordamos siempre que se paga allí, en efectivo o Bizum.
- Comillas españolas « » para títulos de libros y actividades.
- Los errores dicen qué hacer: «Revisa el email», «Espera un minuto antes de pedir otro enlace».

## 9. Accesibilidad

- Contraste (mínimo AA, 4,5:1 en texto normal): tinta sobre crema da 14:1, tinta suave sobre crema 6,6:1 y blanco sobre rojo 4,8:1. **Rojo sobre rosa da solo 2,5:1**, así que se usa solo en títulos grandes o en decoración. Rojo oscuro sobre rosa da 3,6:1, y solo vale para textos de 18px o más, o en negrita de 14px o más.
- Todo lo que se pulsa mide al menos 44px de alto en el móvil.
- Las imágenes llevan `alt`; las decorativas (flores ✻, cinta) llevan `aria-hidden`.
- Los formularios tienen `<label>` y los errores usan `role="alert"`.
