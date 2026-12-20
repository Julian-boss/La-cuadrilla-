/* =============================================================
   LA CUADRILLA · script.js
   Aquí cambias el número de WhatsApp, los servicios y precios,
   las fotos de los trabajos y el horario para agendar citas.
   ============================================================= */

/* ---------- 1. NÚMERO DE WHATSAPP ----------
   52 + los 10 dígitos. A este número llegan todos los mensajes:
   los de los servicios, el botón flotante y el botón de abajo de la página.
   (Si algún día quieres agregar otro, ponlo en otro renglón: el PRIMERO
   sigue siendo el principal y todos salen abajo como botones.) */
const WHATSAPP = [
  "52 614 363 8161",
];

/* ---------- 2. SERVICIOS Y PRECIOS (página principal) ----------
   Cada renglón es un servicio. La página se arma sola con esta lista.
   - categoria: Autos, Casa o Mascotas (si pones una nueva, aparece sola)
   - servicio:  el nombre (también va en el mensaje de WhatsApp)
   - precio:    solo el número, sin $ ni comas (si lo quitas, sale "Cotiza")
   - desde:     true si el precio puede subir (se muestra "desde")
   - hasta:     opcional, el precio más alto si es un rango (se muestra "de $1,200 a $1,600")
   - unidad:    opcional, por ejemplo "por hora", "por día", "por m²"
   - nota:      opcional, un detalle que sale debajo del nombre
   - foto:      opcional, una foto de la carpeta "fotos" para su historia en perfil.html
   Para quitar un servicio, borra su renglón completo. */
const SERVICIOS = [
  { categoria: "Autos",    servicio: "Lavado de auto chico",             precio: 200,  foto: "trabajo-2.jpg" },
  { categoria: "Autos",    servicio: "Lavado de auto mediano",           precio: 250,  foto: "trabajo-28.jpg" },
  { categoria: "Autos",    servicio: "Lavado de auto grande",            precio: 350,  foto: "trabajo-8.jpg" },
  { categoria: "Autos",    servicio: "Detallado de auto",                precio: 1200, hasta: 1600, foto: "trabajo-11.jpg" },

  { categoria: "Casa",     servicio: "Limpieza de patio",                precio: 10,  unidad: "por m²" },
  { categoria: "Casa",     servicio: "Limpieza de cochera",              precio: 200, desde: true },
  { categoria: "Casa",     servicio: "Limpieza de ventanas",             precio: 20,  unidad: "por m² o ventana" },
  { categoria: "Casa",     servicio: "Lavado de muebles y sillones" },
  { categoria: "Casa",     servicio: "Pintar rejas o bardas",            precio: 45,  unidad: "por m²", nota: "Sin la pintura" },
  { categoria: "Casa",     servicio: "Armar muebles",                    precio: 150, desde: true },
  { categoria: "Casa",     servicio: "Ayuda en mudanzas",                precio: 100, unidad: "por hora", nota: "Por persona" },
  { categoria: "Casa",     servicio: "Limpiar botes de basura",          precio: 150, unidad: "por bote" },

  { categoria: "Mascotas", servicio: "Paseo de perros",                  precio: 90,  unidad: "por hora" },
  { categoria: "Mascotas", servicio: "Alimentar mascotas en vacaciones", precio: 100, unidad: "por día" },
];

/* ---------- 3. SERVICIOS PARA NEGOCIOS (página digital.html) ----------
   Funciona igual que la lista de arriba.
   Para poner precio, agrega por ejemplo   precio: 300,   o   precio: 300, desde: true,
   Sin precio, la fila dice "Cotiza". */
const SERVICIOS_DIGITAL = [
  { categoria: "Diseño", servicio: "Flyer",                       nota: "Promociones, eventos o menú",              foto: "digital-1.jpg" },
  { categoria: "Diseño", servicio: "Logo",                        nota: "Letrero, tarjetas y redes",                foto: "digital-2.jpg" },
  { categoria: "Diseño", servicio: "Imágenes para redes sociales", nota: "Publicaciones, foto de perfil y portada", foto: "digital-3.jpg" },
];

/* ---------- 4. FOTOS DE TRABAJOS ----------
   Salen en la galería de la página principal y en la cuadrícula de perfil.html.
   CÓMO AGREGAR UNA FOTO NUEVA
   1. Súbela a la carpeta "fotos" (JPG vertical, 600 x 800 px, sin placas ni caras visibles).
   2. Copia un renglón de abajo y pégalo HASTA ARRIBA de la lista (lo más nuevo sale primero).
   3. Cambia el archivo (foto), el título corto (texto) y la descripción para quien no ve la foto (alt). */
const FOTOS = [
  { foto: "trabajo-32.jpg", texto: "Lavado de Jetta",       alt: "Jetta gris recién lavado en la cochera" },
  { foto: "trabajo-33.jpg", texto: "Lavado de Sportage",    alt: "Camioneta blanca recién lavada, vista de frente" },
  { foto: "trabajo-34.jpg", texto: "Espuma activa",         alt: "Camioneta blanca cubierta de espuma durante el lavado" },
  { foto: "trabajo-35.jpg", texto: "Sportage reluciente",   alt: "Costado de camioneta blanca brillando después del lavado" },
  { foto: "trabajo-36.jpg", texto: "Jetta reluciente",      alt: "Parte trasera de Jetta gris limpio y brillante" },
  { foto: "trabajo-37.jpg", texto: "Antes: pelo de mascota", alt: "Asiento trasero lleno de pelo de perro antes de la limpieza" },
  { foto: "trabajo-38.jpg", texto: "Después: sin un pelo",  alt: "Asiento trasero limpio, sin pelo de mascota" },
  { foto: "trabajo-39.jpg", texto: "Interior de Jetta",     alt: "Interior de Jetta aspirado y limpio" },
  { foto: "trabajo-40.jpg", texto: "Interior de Sportage",  alt: "Tablero e interior de camioneta limpios" },
  { foto: "trabajo-41.jpg", texto: "Tablero impecable",     alt: "Tablero de Jetta limpio después del detallado" },
  { foto: "trabajo-19.jpg", texto: "Lavado de pickup",      alt: "Costado de pickup roja brillando después del lavado" },
  { foto: "trabajo-20.jpg", texto: "Lavado de pickup",      alt: "Frente de pickup roja recién lavada" },
  { foto: "trabajo-21.jpg", texto: "Espuma activa",         alt: "Pickup roja cubierta de espuma durante el lavado" },
  { foto: "trabajo-22.jpg", texto: "Parrilla sin bichos",   alt: "Parrilla de pickup limpia, sin bichos" },
  { foto: "trabajo-23.jpg", texto: "Lavado de pickup",      alt: "Puerta de pickup roja limpia y brillando" },
  { foto: "trabajo-24.jpg", texto: "Interior de pickup",    alt: "Tablero y volante de pickup recién limpiados" },
  { foto: "trabajo-25.jpg", texto: "Lavado de Tacoma",      alt: "Pickup plateada recién lavada frente a la casa" },
  { foto: "trabajo-26.jpg", texto: "Lavado de Tacoma",      alt: "Costado de pickup plateada recién lavada" },
  { foto: "trabajo-27.jpg", texto: "Interior de Tacoma",    alt: "Asientos y tablero de pickup recién limpiados" },
  { foto: "trabajo-28.jpg", texto: "Lavado de camioneta",   alt: "Camioneta roja recién lavada en la cochera" },
  { foto: "trabajo-29.jpg", texto: "Lavado de camioneta",   alt: "Parte trasera de camioneta roja brillando" },
  { foto: "trabajo-30.jpg", texto: "Lavado de noche",       alt: "Auto cubierto de espuma, lavado de noche" },
  { foto: "trabajo-31.jpg", texto: "Lavado de noche",       alt: "Camioneta gris con espuma en la cochera, de noche" },
  { foto: "trabajo-11.jpg", texto: "Detallado de interior", alt: "Asientos traseros de piel recién limpiados" },
  { foto: "trabajo-12.jpg", texto: "Asientos de piel",      alt: "Asientos de piel limpios vistos desde atrás" },
  { foto: "trabajo-13.jpg", texto: "Puerta por dentro",     alt: "Panel de piel de la puerta del conductor recién limpiado" },
  { foto: "trabajo-14.jpg", texto: "Puerta trasera",        alt: "Panel de la puerta trasera limpio y brillando" },
  { foto: "trabajo-15.jpg", texto: "Consola",               alt: "Consola central y palanca de cambios recién limpiadas" },
  { foto: "trabajo-16.jpg", texto: "Tablero",               alt: "Tablero y pantalla recién limpiados" },
  { foto: "trabajo-17.jpg", texto: "Guantera y tapete",     alt: "Guantera y tapete del copiloto aspirados" },
  { foto: "trabajo-18.jpg", texto: "Volante",               alt: "Volante y tablero recién limpiados" },
  { foto: "trabajo-6.jpg",  texto: "Lavado con espuma",     alt: "Auto cubierto de espuma durante el lavado" },
  { foto: "trabajo-7.jpg",  texto: "Lavado de auto",        alt: "Auto negro brillando después del lavado" },
  { foto: "trabajo-8.jpg",  texto: "Lavado de camioneta",   alt: "Camioneta blanca limpia en la cochera" },
  { foto: "trabajo-9.jpg",  texto: "Lavado de camioneta",   alt: "Pickup blanca recién lavada en la cochera" },
  { foto: "trabajo-10.jpg", texto: "Lavado de camioneta",   alt: "Costado de una pickup negra recién lavada" },
  { foto: "trabajo-1.jpg",  texto: "Lavado de razer",       alt: "Razer limpio y brillando después del lavado" },
  { foto: "trabajo-2.jpg",  texto: "Lavado de auto",        alt: "Auto gris en la cochera durante el lavado" },
  { foto: "trabajo-3.jpg",  texto: "Asientos de razer",     alt: "Asientos de un razer recién lavados" },
  { foto: "trabajo-4.jpg",  texto: "Lavado de auto",        alt: "Costado de un auto gris recién lavado" },
  { foto: "trabajo-5.jpg",  texto: "Tablero de razer",      alt: "Tablero y volante de un razer recién limpiados" },
];

/* ---------- 5. HORAS DE TRABAJO (agenda del equipo) ----------
   Las horas que salen sugeridas al apuntar una cita
   (formato 24 h: "13:00" es la 1 de la tarde). */
const HORARIO = {
  horas: ["8:00", "9:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00", "18:00", "19:00"],
};

/* Mensaje de los botones generales de WhatsApp */
const MENSAJE_GENERAL = "Hola, vi su página. Quiero cotizar un servicio.";

/* Ícono de cada categoría (si agregas una categoría nueva, usa la llave) */
const ICONOS = { Autos: "i-carro", Casa: "i-casa", Mascotas: "i-mascota", "Diseño": "i-paleta" };


/* =============================================================
   De aquí para abajo no necesitas cambiar nada.
   ============================================================= */
{
  const numeros = [].concat(WHATSAPP).map((n) => String(n).replace(/\D/g, "")).filter(Boolean);
  const numero = numeros[0] || "";

  /* "526143638161" → "614 363 8161" */
  const bonito = (n) => {
    const d = n.replace(/^52/, "");
    return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : d;
  };

  const linkWhatsApp = (texto, a = numero) =>
    `https://wa.me/${a}?text=${encodeURIComponent(texto)}`;

  const pesos = (n) => "$" + Number(n).toLocaleString("es-MX");

  const esc = (t) =>
    String(t).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const slug = (t) =>
    String(t).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase()
      .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const icono = (id) => `<svg class="icono" aria-hidden="true"><use href="#${id}"></use></svg>`;

  const minuscula = (t) => t.charAt(0).toLowerCase() + t.slice(1);

  const tienePrecio = (s) => s.precio !== undefined && s.precio !== null && s.precio !== "" && Number.isFinite(Number(s.precio));

  /* Agrupa los servicios por categoría, en el orden en que aparecen */
  const agrupar = (lista) => {
    const grupos = new Map();
    for (const s of lista) {
      if (!grupos.has(s.categoria)) grupos.set(s.categoria, []);
      grupos.get(s.categoria).push(s);
    }
    return [...grupos.entries()];
  };

  const fila = (s) => {
    const mensaje = `Hola, quiero cotizar: ${s.servicio}${s.nota ? ` (${minuscula(s.nota)})` : ""}`;
    return `
      <li>
        <a class="precio-fila" href="${esc(linkWhatsApp(mensaje))}" target="_blank" rel="noopener">
          <span class="precio-fila__info">
            <span class="precio-fila__nombre">${esc(s.servicio)}</span>
            ${s.nota ? `<span class="precio-fila__nota">${esc(s.nota)}</span>` : ""}
          </span>
          <span class="precio-fila__precio">
            ${tienePrecio(s) ? `
              ${s.desde ? `<span class="precio-fila__desde">desde</span>` : s.hasta ? `<span class="precio-fila__desde">de</span>` : ""}
              <span class="precio-fila__monto">${pesos(s.precio)}</span>
              ${s.hasta ? `<span class="precio-fila__hasta">a ${pesos(s.hasta)}</span>` : ""}
              ${s.unidad ? `<span class="precio-fila__unidad">${esc(s.unidad)}</span>` : ""}`
            : `<span class="precio-fila__cotiza">Cotiza</span>`}
          </span>
          <span class="precio-fila__ir">${icono("i-wa")}</span>
          <span class="sr-only">Cotizar por WhatsApp</span>
        </a>
      </li>`;
  };

  const categoria = (nombre, lista) => {
    const id = slug(nombre);
    const cuantos = lista.length === 1 ? "1 servicio" : `${lista.length} servicios`;
    return `
      <div class="categoria" id="${id}">
        <div class="categoria__cabeza">
          ${icono(ICONOS[nombre] || "i-llave")}
          <h3 class="categoria__titulo">${esc(nombre)}</h3>
          <span class="categoria__cuenta">${cuantos}</span>
        </div>
        <ul class="precios" role="list">${lista.map(fila).join("")}</ul>
      </div>`;
  };

  /* Texto corto del precio: "$200", "desde $200", "de $1,200 a $1,600 por m²" o "Cotiza" */
  const textoPrecio = (s) => {
    if (!tienePrecio(s)) return "Cotiza";
    const base = s.hasta ? `de ${pesos(s.precio)} a ${pesos(s.hasta)}` : `${s.desde ? "desde " : ""}${pesos(s.precio)}`;
    return s.unidad ? `${base} ${s.unidad}` : base;
  };

  /* Galería de trabajos: donde la página tenga data-galeria salen las FOTOS */
  for (const lugar of document.querySelectorAll("[data-galeria]")) {
    lugar.innerHTML = FOTOS.map((f) => `
      <figure class="foto">
        <img src="fotos/${esc(f.foto)}" alt="${esc(f.alt || f.texto)}" width="600" height="800" loading="lazy" decoding="async">
        <figcaption>${esc(f.texto)}</figcaption>
      </figure>`).join("");
  }

  /* Cada lista se dibuja solo si la página tiene su lugar */
  const LISTAS = { "lista-servicios": SERVICIOS, "lista-digital": SERVICIOS_DIGITAL };
  for (const [id, datos] of Object.entries(LISTAS)) {
    const lugar = document.getElementById(id);
    if (lugar) lugar.innerHTML = agrupar(datos).map(([nombre, lista]) => categoria(nombre, lista)).join("");
  }

  /* Botones generales: cualquier enlace con data-wa="mensaje" abre WhatsApp */
  for (const enlace of document.querySelectorAll("[data-wa]")) {
    enlace.href = linkWhatsApp(enlace.dataset.wa || MENSAJE_GENERAL);
  }

  /* Donde la página tenga data-numeros, salen los números de WHATSAPP como botones */
  for (const lugar of document.querySelectorAll("[data-numeros]")) {
    const texto = lugar.dataset.numeros || MENSAJE_GENERAL;
    lugar.innerHTML = numeros.map((n) => `
      <a class="btn btn--wa numero" href="${esc(linkWhatsApp(texto, n))}" target="_blank" rel="noopener" aria-label="WhatsApp ${bonito(n)}">
        ${icono("i-wa")}<span>${bonito(n)}</span>
      </a>`).join("");
  }

  const anio = document.getElementById("anio");
  if (anio) anio.textContent = new Date().getFullYear();

  /* Fechas y horas en español (las usan perfil.html y agenda.html) */
  const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
  const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  const dos = (n) => String(n).padStart(2, "0");
  /* Date → "2026-12-19" (con la hora del celular, no la de Londres) */
  const fechaISO = (d) => `${d.getFullYear()}-${dos(d.getMonth() + 1)}-${dos(d.getDate())}`;
  /* "2026-12-19" → Date a medianoche */
  const leerFecha = (iso) => { const [a, m, d] = iso.split("-").map(Number); return new Date(a, m - 1, d); };
  /* "2026-12-19" → "viernes 19 de diciembre" */
  const fechaLarga = (iso) => { const d = leerFecha(iso); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`; };
  /* "13:00" → "1:00 pm" */
  const hora12 = (h) => {
    const [hh, mm = "00"] = String(h).split(":");
    const n = Number(hh);
    return `${n % 12 || 12}:${dos(mm)} ${n < 12 ? "am" : "pm"}`;
  };
  /* "9:00" → "09:00" (para ordenar y para los campos de hora) */
  const hora24 = (h) => { const [hh, mm = "00"] = String(h).split(":"); return `${dos(Number(hh))}:${dos(mm)}`; };
  const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);

  /* Todo lo que necesitan perfil.js y agenda.js */
  window.LC = {
    numero, numeros, bonito, linkWhatsApp, pesos, esc, slug, icono, minuscula, mayuscula,
    tienePrecio, textoPrecio, agrupar, categoria,
    DIAS, MESES, fechaISO, leerFecha, fechaLarga, hora12, hora24,
  };

  if (!numeros.length || numeros.some((n) => n.length !== 12)) {
    console.warn("La Cuadrilla: revisa los números en WHATSAPP (script.js). Cada uno debe ser 52 + 10 dígitos.");
  }
}
