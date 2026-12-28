# Paulo César — Portafolio de Software

Portafolio personal de **Paulo César (Paulinter)**, estudiante de Ingeniería de Software. Sitio estático en español, construido con HTML, CSS y JavaScript nativo.

[Ver el portafolio](https://pagina-web-beta.onrender.com/) · [Proyectos](https://pagina-web-beta.onrender.com/#proyectos) · [Ordenamiento burbuja](https://pagina-web-beta.onrender.com/#lab-title) · [Pearson: ejemplo con x = 14](https://pagina-web-beta.onrender.com/?pearson-x=14#pearson)

## Diseño e interacciones

- Identidad de Paulinter con fondo azul oscuro, acentos cian y rojo, y el banner y el avatar de su canal.
- Tarjetas de proyectos con imágenes locales del canal y gráficos CSS y SVG.
- Diseño responsivo, menú móvil con estado accesible y navegación por secciones. «Ordenamiento» y «Pearson» en el menú principal permiten abrir directamente cada laboratorio y resaltan la sección que estás leyendo. Las fichas de proyectos aprovechan el ancho y muestran los accesos a los dos laboratorios juntos en escritorio, conservando sus textos, destinos y foco al cerrarlas. La sección «Sobre mí» recupera espacio de lectura cuando se amplía el texto: conserva las fuentes, el banner y las acciones de contacto, YouTube y página de creador. Las tarjetas de «Mi enfoque» también aprovechan el ancho disponible y conservan sus enlaces a los proyectos web, las prácticas y el ordenamiento burbuja. La franja «Tecnologías» utiliza mejor el ancho disponible con letra ampliada, conservando los nombres y sus símbolos. Los filtros y las tarjetas de proyectos también recuperan espacio sin cambiar sus textos, categorías, conteos ni enlaces. El pie de página alinea el nombre y «Volver arriba» sobre los derechos de autor en móvil, con un botón de al menos 44 px y menos espacio decorativo al ampliar la letra.
- Filtros de proyectos y detalles mediante diálogos nativos: cierre con Escape y devolución del foco.
- Dos sitios publicados con enlaces a sus repositorios y dos prácticas de programación. Desde la ficha del canal puedes visitar su página; desde la ficha del portafolio puedes abrir directamente cualquiera de los dos laboratorios. En las cuatro fichas, «Copiar enlace al proyecto» permite compartir la tarjeta concreta, por ejemplo [Portafolio de ingeniería](https://pagina-web-beta.onrender.com/#proyecto-portfolio). El enlace destaca la tarjeta sin abrir automáticamente el diálogo.
- Dos laboratorios: ordenamiento burbuja y correlación de Pearson.
- Contacto por correo, botón para copiar la dirección y formulario con validación nativa.
- Enlace para saltar al contenido, foco visible y respeto a la preferencia de movimiento reducido.
- Metadatos de descripción y Open Graph.

## Laboratorios interactivos

- **Ordenamiento burbuja:** elige «Ya ordenada» y ejecuta los modos «Completo» y «Optimizado». El resultado es 28 frente a 7 comparaciones, sin intercambios en ninguno. También puedes probar listas mezcladas, inversas, con repetidos o personalizadas (ocho números enteros del 1 al 9). Aplica tu lista y ejecuta ambos modos para comparar sus resultados; editar y aplicar otra lista reinicia los contadores. Cuando ambos hayan terminado, «Descargar resultados CSV» guarda las listas inicial y ordenada, comparaciones, intercambios y pasadas de los dos modos en un archivo local para una hoja de cálculo. Abre «Ver pares invertidos» para comprobar cuántos intercambios necesita la lista inicial, con las posiciones de cada par; los valores iguales no cuentan. Abre «Ver detalle por pasada» para ver cuántas comparaciones e intercambios se hicieron en cada pasada y por qué el modo Optimizado se detiene. Pulsa «Completar pasada» para ejecutar solo las comparaciones restantes de esa pasada, conservar los contadores y dejar la ejecución en pausa. En «¿Y con 10 000 datos?» puedes calcular las comparaciones teóricas para una lista ya ordenada de 2 a 1 000 000 elementos: Completo hace n(n−1)/2, Optimizado n−1. Es un cálculo, no una medición de tiempo ni una ejecución de una lista real. Usa «Volver a los controles» desde los pares invertidos, el detalle por pasada, los resultados guardados o el cálculo teórico para regresar al gráfico sin perder el progreso.
- **Pearson:** compara dos gráficos cuyo coeficiente r redondea a 0,816, aunque tienen formas distintas. Cambia «Decimales de r» entre 2 y 6: con tres coinciden, desde cuatro se distinguen (0,8164 y 0,8162). Puedes seleccionar un dato con el menú de x o avanzar con «Anterior» y «Siguiente», ver la recta aproximada y las gráficas de residuos, copiar el enlace a ese dato y descargar un CSV. En «Ver las rectas calculadas y el R²» se comparan las ecuaciones de mínimos cuadrados y la proporción de variación explicada (66,65 % frente a 66,62 %) sin confundirlas con la recta aproximada del simulador. En «¿Qué pasa si omitimos un dato?» puedes recalcular r sin el par elegido, usando las medias de los diez pares restantes; por ejemplo, con x = 14, A baja a 0,776239 y B sube a 0,890312. La tabla, las gráficas y el CSV originales no cambian: es un análisis de sensibilidad, no una justificación para eliminar datos. Al final de los cinco detalles, «Volver a los controles de Pearson» regresa al simulador sin perder el punto seleccionado, la precisión ni la prueba de sensibilidad. Los datos vienen del [cuarteto de Anscombe](https://www.itl.nist.gov/div898/handbook/eda/section1/eda16.htm).

## Archivos

- `index.html`: contenido y estructura semántica.
- `css/style.css`: identidad visual, ilustraciones y estilos responsivos.
- `js/main.js`: navegación, filtros, diálogos, contacto y laboratorios interactivos.
- Favicons y archivo de verificación de Google existentes.

## Vista local

No hay instalación ni compilación de la web. Abre `index.html` o sirve la carpeta con un servidor estático. Las fuentes se cargan desde Google Fonts; el sitio tiene fuentes de respaldo si ese servicio no está disponible. Los gráficos son locales.

**No envíes el formulario de contacto como parte de una prueba local:** al servir la página por HTTP, incluso en localhost, el formulario puede enviar un correo real.

## Publicación

El sitio se publica en Render desde la raíz de la rama `main`. No necesita un comando de construcción. Los enlaces a CSS, JavaScript y favicon son relativos para admitir otros alojamientos estáticos. Conserva las protecciones existentes.

Si se configura GitHub Pages, selecciona la rama y la raíz que contienen el sitio; esto no requiere cambiar la publicación actual en Render.

## Contacto

Destinatario: **paulo.escobar.dev@gmail.com**.

El formulario publicado envía los mensajes mediante **Google Apps Script**, con la identidad de Bot Paulinter. Al enviarlos, Google muestra si se pudieron completar. El enlace de correo funciona de forma independiente. Tras intentar enviar con campos incorrectos, aparece una explicación en español debajo de cada campo; los avisos desaparecen al corregir los datos. Con texto ampliado, la sección aprovecha mejor el ancho de pantalla, conserva los tamaños de letra y mantiene los campos y el botón de envío accesibles. En el HTML local, «Ver ejemplo de un campo con error» permite revisar el diseño sin habilitar el formulario ni enviar mensajes.

La copia local abierta como archivo con JavaScript habilitado ofrece continuar en el formulario publicado en lugar de enviar directamente. La vista HTML portátil también desactiva el envío directo. En la página en línea, el botón se restablece al volver atrás y se incluye un campo señuelo contra bots.

## Comprobaciones locales

- Prueba el ordenamiento y verifica que la lista final esté en orden ascendente y conserve exactamente los valores iniciales.
- Prueba los modos con el ejemplo «Ya ordenada»: 28 y 7 comparaciones, respectivamente.
- Comprueba que los filtros muestren cuatro proyectos en total y dos por categoría.
- Abre los detalles de cada proyecto. Solo los dos sitios publicados deben ofrecer un repositorio. Comprueba también que la ficha del canal enlaza a la página publicada y que los dos accesos de la ficha del portafolio llevan al laboratorio correspondiente, cierran el diálogo y conservan los filtros al volver.
- Abre Pearson, selecciona x = 14 y comprueba que el punto y la fila correspondan en ambos gráficos. Cambia los decimales de r de 3 a 6 y verifica 0,816421 frente a 0,816237 sin alterar los puntos.
- Revisa la interfaz de contacto sin enviar ningún mensaje.
