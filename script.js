/* =============================================================
   LA CUADRILLA · script.js
   Aquí cambias los números de WhatsApp y los servicios y precios.
   ============================================================= */

/* ---------- 1. NÚMEROS DE WHATSAPP ----------
   52 + los 10 dígitos de cada número. El PRIMERO es el principal:
   a ese llegan los mensajes de los servicios y del botón flotante.
   Los tres salen en la parte de abajo de la página para que el cliente escoja. */
const WHATSAPP = [
  "526143638161",
  "52 614 609 5747",
  "52 614 406 5367",
];

/* ---------- 2. SERVICIOS Y PRECIOS (página principal) ----------
   Cada renglón es un servicio. La página se arma sola con esta lista.
   - categoria: Autos, Casa o Mascotas (si pones una nueva, aparece sola)
   - servicio:  el nombre (también va en el mensaje de WhatsApp)
   - precio:    solo el número, sin $ ni comas (si lo quitas, sale "Cotiza")
   - desde:     true si el precio puede subir (se muestra "desde")
   - unidad:    opcional, por ejemplo "por hora", "por día", "por m²"
   - nota:      opcional, un detalle que sale debajo del nombre
   Para quitar un servicio, borra su renglón completo. */
const SERVICIOS = [
  { categoria: "Autos",    servicio: "Lavado de auto chico",             precio: 250 },
  { categoria: "Autos",    servicio: "Lavado de auto mediano",           precio: 200 },
  { categoria: "Autos",    servicio: "Lavado de auto grande",            precio: 350 },

  { categoria: "Casa",     servicio: "Limpieza de patio",                precio: 10,  unidad: "por m²" },
  { categoria: "Casa",     servicio: "Limpieza de cochera",              precio: 200, desde: true },
  { categoria: "Casa",     servicio: "Limpieza de ventanas",             precio: 20,  unidad: "por m² o ventana" },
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
  { categoria: "Diseño", servicio: "Flyer",                       nota: "Promociones, eventos o menú" },
  { categoria: "Diseño", servicio: "Logo",                        nota: "Letrero, tarjetas y redes" },
  { categoria: "Diseño", servicio: "Imágenes para redes sociales", nota: "Publicaciones, foto de perfil y portada" },
];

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

  /* "526146095747" → "614 609 5747" */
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
              ${s.desde ? `<span class="precio-fila__desde">desde</span>` : ""}
              <span class="precio-fila__monto">${pesos(s.precio)}</span>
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

  const atajo = (nombre, lista) => {
    const conPrecio = lista.filter(tienePrecio);
    const sinUnidad = conPrecio.filter((s) => !s.unidad);
    const base = (sinUnidad.length ? sinUnidad : conPrecio).slice().sort((a, b) => a.precio - b.precio)[0];
    const desde = base ? `Desde ${pesos(base.precio)}${base.unidad ? ` ${esc(base.unidad)}` : ""}` : "Cotiza";
    return `
      <a class="atajo" href="#${slug(nombre)}">
        ${icono(ICONOS[nombre] || "i-llave")}
        <span class="atajo__nombre">${esc(nombre)}</span>
        <span class="atajo__desde">${desde}</span>
      </a>`;
  };

  /* Cada lista se dibuja solo si la página tiene su lugar */
  const LISTAS = { "lista-servicios": SERVICIOS, "lista-digital": SERVICIOS_DIGITAL };
  for (const [id, datos] of Object.entries(LISTAS)) {
    const lugar = document.getElementById(id);
    if (lugar) lugar.innerHTML = agrupar(datos).map(([nombre, lista]) => categoria(nombre, lista)).join("");
  }

  const atajos = document.getElementById("atajos");
  if (atajos) {
    atajos.innerHTML = agrupar(SERVICIOS).map(([nombre, lista]) => atajo(nombre, lista)).join("");
  }

  /* Botones generales: cualquier enlace con data-wa="mensaje" abre WhatsApp */
  for (const enlace of document.querySelectorAll("[data-wa]")) {
    enlace.href = linkWhatsApp(enlace.dataset.wa || MENSAJE_GENERAL);
  }

  /* Donde la página tenga data-numeros, salen los 3 números como botones */
  for (const lugar of document.querySelectorAll("[data-numeros]")) {
    const texto = lugar.dataset.numeros || MENSAJE_GENERAL;
    lugar.innerHTML = numeros.map((n) => `
      <a class="btn btn--wa numero" href="${esc(linkWhatsApp(texto, n))}" target="_blank" rel="noopener" aria-label="WhatsApp ${bonito(n)}">
        ${icono("i-wa")}<span>${bonito(n)}</span>
      </a>`).join("");
  }

  const anio = document.getElementById("anio");
  if (anio) anio.textContent = new Date().getFullYear();

  if (!numeros.length || numeros.some((n) => n.length !== 12)) {
    console.warn("La Cuadrilla: revisa los números en WHATSAPP (script.js). Cada uno debe ser 52 + 10 dígitos.");
  }
}
