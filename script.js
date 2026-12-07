/* =============================================================
   LA CUADRILLA · script.js
   Aquí cambias tu número de WhatsApp y tus servicios y precios.
   ============================================================= */

/* ---------- 1. TU NÚMERO DE WHATSAPP ----------
   Escribe 52 + tus 10 dígitos, todo junto.
   Ejemplo: si tu número es 33 1234 5678, queda "523312345678". */
const WHATSAPP = "526143638161";

/* ---------- 2. SERVICIOS Y PRECIOS (página principal) ----------
   Cada renglón es un servicio. La página se arma sola con esta lista.
   - categoria: Carros, Casa, Mascotas o Extras (si pones una nueva, aparece sola)
   - servicio:  el nombre (también va en el mensaje de WhatsApp)
   - precio:    solo el número, sin $ ni comas (si lo quitas, sale "Cotiza")
   - desde:     true si el precio puede subir (se muestra "desde")
   - unidad:    opcional, por ejemplo "por hora", "por día", "el par"
   - nota:      opcional, un detalle que sale debajo del nombre
   Para quitar un servicio, borra su renglón completo. */
const SERVICIOS = [
  { categoria: "Carros",   servicio: "Lavado por fuera, a domicilio",        precio: 150 },
  { categoria: "Carros",   servicio: "Lavado completo",                      precio: 250, nota: "Fuera + interiores" },

  { categoria: "Casa",     servicio: "Corte de pasto y limpieza de patio",   precio: 200, desde: true },
  { categoria: "Casa",     servicio: "Limpieza de cochera o bodega",         precio: 250, desde: true },
  { categoria: "Casa",     servicio: "Lavado de ventanas",                   precio: 200, desde: true },
  { categoria: "Casa",     servicio: "Pintar rejas o bardas",                precio: 300, desde: true, nota: "Sin la pintura" },
  { categoria: "Casa",     servicio: "Armar un mueble",                      precio: 150 },
  { categoria: "Casa",     servicio: "Mandados",                             precio: 30 },
  { categoria: "Casa",     servicio: "Ayuda en mudanzas",                    precio: 70,  unidad: "por hora", nota: "Por persona" },

  { categoria: "Mascotas", servicio: "Paseo de perro",                       precio: 50,  nota: "De 30 a 40 min" },
  { categoria: "Mascotas", servicio: "Baño de perro",                        precio: 150, desde: true },
  { categoria: "Mascotas", servicio: "Cuidar casa y mascotas en vacaciones", precio: 150, unidad: "por día" },

  { categoria: "Extras",   servicio: "Lavado de tenis",                      precio: 100, unidad: "el par" },
  { categoria: "Extras",   servicio: "Arreglar ponchadura de bici",          precio: 50 },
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
const ICONOS = { Carros: "i-carro", Casa: "i-casa", Mascotas: "i-mascota", Extras: "i-llave", "Diseño": "i-paleta" };


/* =============================================================
   De aquí para abajo no necesitas cambiar nada.
   ============================================================= */
{
  const numero = WHATSAPP.replace(/\D/g, "");

  const linkWhatsApp = (texto) =>
    `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`;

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
    const precios = lista.filter(tienePrecio).map((s) => Number(s.precio));
    const desde = precios.length ? `Desde ${pesos(Math.min(...precios))}` : "Cotiza";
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

  const anio = document.getElementById("anio");
  if (anio) anio.textContent = new Date().getFullYear();

  if (numero.length !== 12) {
    console.warn("La Cuadrilla: falta poner tu número en WHATSAPP (script.js). Debe ser 52 + 10 dígitos.");
  }
}
