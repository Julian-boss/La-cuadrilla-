/* =============================================================
   LA CUADRILLA · perfil.js  (solo para perfil.html)
   Los servicios y las fotos se cambian en script.js.
   Aquí no necesitas cambiar nada.
   ============================================================= */
{
  const { esc, icono, linkWhatsApp, pesos, tienePrecio, agrupar } = window.LC;
  const $ = (sel) => document.querySelector(sel);

  /* ---------- Avisito que sale abajo unos segundos ---------- */
  const avisar = (texto) => {
    let t = $(".toast");
    if (!t) {
      t = document.createElement("div");
      t.className = "toast";
      t.setAttribute("role", "status");
      document.body.append(t);
    }
    t.textContent = texto;
    t.classList.add("toast--ver");
    clearTimeout(avisar.reloj);
    avisar.reloj = setTimeout(() => t.classList.remove("toast--ver"), 2600);
  };

  /* ---------- Números de la cabeza ---------- */
  const cuentas = { fotos: FOTOS.length, servicios: SERVICIOS.length };
  for (const el of document.querySelectorAll("[data-cuenta]")) {
    if (el.dataset.cuenta in cuentas) el.textContent = cuentas[el.dataset.cuenta];
  }

  /* ---------- Compartir la página ---------- */
  const urlPerfil = location.origin + location.pathname;
  for (const b of document.querySelectorAll("[data-compartir]")) {
    b.addEventListener("click", async () => {
      const datos = { title: "La Cuadrilla", text: "Lavamos, cuidamos y arreglamos. Agenda tu cita aquí:", url: urlPerfil };
      if (navigator.share) {
        try { await navigator.share(datos); } catch { /* lo cerró, no pasa nada */ }
        return;
      }
      try {
        await navigator.clipboard.writeText(urlPerfil);
        avisar("Link copiado. Pégalo donde quieras.");
      } catch {
        window.open(`https://wa.me/?text=${encodeURIComponent(`${datos.text} ${urlPerfil}`)}`, "_blank", "noopener");
      }
    });
  }

  /* =============================================================
     PESTAÑAS: Trabajos · Precios
     ============================================================= */
  const PANELES = ["trabajos", "precios"];

  const mostrar = (id, { mover = true } = {}) => {
    if (!PANELES.includes(id)) return;
    for (const p of PANELES) {
      const activo = p === id;
      document.getElementById(p).hidden = !activo;
      const tab = document.getElementById(`tab-${p}`);
      tab.setAttribute("aria-selected", activo);
      tab.tabIndex = activo ? 0 : -1;
    }
    if (location.hash !== `#${id}`) history.replaceState(null, "", `#${id}`);
    if (mover) {
      const tabs = $(".pf-tabs");
      const arriba = tabs.getBoundingClientRect().top + scrollY - $(".pf-barra").offsetHeight;
      if (scrollY > arriba) scrollTo({ top: arriba, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  };

  /* Cualquier enlace a #trabajos o #precios cambia de pestaña */
  document.addEventListener("click", (e) => {
    const cerrar = e.target.closest("[data-cerrar]");
    if (cerrar) cerrar.closest("dialog")?.close();
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute("href").slice(1);
    if (PANELES.includes(id)) {
      e.preventDefault();
      mostrar(id);
    }
  });

  /* Flechas del teclado entre pestañas */
  $(".pf-tabs").addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const actual = PANELES.findIndex((p) => !document.getElementById(p).hidden);
    const sig = (actual + (e.key === "ArrowRight" ? 1 : -1) + PANELES.length) % PANELES.length;
    mostrar(PANELES[sig], { mover: false });
    document.getElementById(`tab-${PANELES[sig]}`).focus();
  });

  /* =============================================================
     CUADRÍCULA DE TRABAJOS + VISOR DE FOTOS
     ============================================================= */
  const cuadricula = $("#cuadricula");
  cuadricula.innerHTML = FOTOS.map((f, i) => `
    <li>
      <button class="cuadro" type="button" data-foto="${i}" aria-label="Ver foto: ${esc(f.texto)}">
        <img src="fotos/${esc(f.foto)}" alt="${esc(f.alt || f.texto)}" width="600" height="800" loading="${i < 9 ? "eager" : "lazy"}" decoding="async">
      </button>
    </li>`).join("");

  const visor = $("#visor");
  const tira = $("#visor-tira");
  tira.innerHTML = FOTOS.map((f) => `
    <figure class="visor__foto">
      <img src="fotos/${esc(f.foto)}" alt="${esc(f.alt || f.texto)}" width="600" height="800" loading="lazy" decoding="async">
      <figcaption><strong>La Cuadrilla</strong> ${esc(f.texto)}</figcaption>
    </figure>`).join("");

  const fotoActual = () => Math.round(tira.scrollLeft / (tira.clientWidth || 1));
  const pintarVisor = () => {
    const i = Math.min(FOTOS.length - 1, Math.max(0, fotoActual()));
    $("#visor-cuenta").textContent = `${i + 1} de ${FOTOS.length}`;
    $("#visor-cotizar").href = linkWhatsApp(`Hola, vi su página. Quiero algo así: ${FOTOS[i].texto}`);
  };
  tira.addEventListener("scroll", () => requestAnimationFrame(pintarVisor), { passive: true });

  cuadricula.addEventListener("click", (e) => {
    const b = e.target.closest("[data-foto]");
    if (!b) return;
    visor.showModal();
    tira.scrollLeft = Number(b.dataset.foto) * tira.clientWidth;
    pintarVisor();
    tira.focus({ preventScroll: true });
  });
  const moverVisor = (paso) => tira.scrollBy({ left: paso * tira.clientWidth, behavior: "smooth" });
  for (const b of visor.querySelectorAll("[data-mover]")) b.addEventListener("click", () => moverVisor(Number(b.dataset.mover)));
  tira.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); moverVisor(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); moverVisor(-1); }
  });

  /* =============================================================
     HISTORIAS DESTACADAS
     Una por categoría de SERVICIOS, una de negocios y "Así de fácil".
     ============================================================= */
  const precioGrande = (s) => {
    if (!tienePrecio(s)) return "Cotiza";
    if (s.hasta) return `${pesos(s.precio)} a ${pesos(s.hasta)}`;
    return `${s.desde ? "desde " : ""}${pesos(s.precio)}`;
  };

  const GRUPOS = [
    ...agrupar(SERVICIOS).map(([nombre, lista]) => ({
      nombre,
      icono: ICONOS[nombre] || "i-llave",
      slides: lista.map((s) => ({
        tipo: "servicio", servicio: s.servicio, fondo: s.foto, etiqueta: nombre, icono: ICONOS[nombre] || "i-llave",
        titulo: s.servicio, precio: precioGrande(s), detalle: [s.unidad, s.nota].filter(Boolean).join(" · "),
      })),
    })),
    {
      nombre: "Negocios",
      icono: "i-paleta",
      slides: SERVICIOS_DIGITAL.map((s) => ({
        tipo: "digital", servicio: s.servicio, fondo: s.foto, etiqueta: "Para negocios", icono: "i-paleta",
        titulo: s.servicio, precio: precioGrande(s), detalle: s.nota || "",
      })),
    },
    {
      nombre: "Así de fácil",
      icono: "i-palomita",
      slides: [
        { tipo: "paso", numero: 1, etiqueta: "Así de fácil", titulo: "Escoge el servicio", detalle: "Ve los precios en la pestaña Precios." },
        { tipo: "paso", numero: 2, etiqueta: "Así de fácil", titulo: "Escríbenos por WhatsApp", detalle: "Mándanos foto si quieres y te decimos precio, día y hora." },
        { tipo: "paso", numero: 3, etiqueta: "Así de fácil", titulo: "Pagas al terminar", detalle: "Sin anticipos. Precios claros desde el principio." },
      ],
    },
  ].filter((g) => g.slides.length);

  $("#destacadas").innerHTML = GRUPOS.map((g, i) => `
    <li>
      <button class="destacada" type="button" data-grupo="${i}">
        <span class="destacada__aro">${icono(g.icono)}</span>
        <span class="destacada__nombre">${esc(g.nombre)}</span>
      </button>
    </li>`).join("");

  const historia = $("#historia");
  const barras = $("#historia-barras");
  const slideEl = $("#historia-slide");
  const acciones = $("#historia-acciones");
  let grupo = 0;
  let paso = 0;

  const accionesDe = (s) => {
    if (s.tipo === "digital") {
      return `
        <a class="btn btn--wa" href="${esc(linkWhatsApp(`Hola, vi su página. Quiero cotizar: ${s.servicio} para mi negocio`))}" target="_blank" rel="noopener">${icono("i-wa")}Cotizar</a>
        <a class="btn historia__btn-claro" href="digital.html">Ver más</a>`;
    }
    if (s.servicio) {
      return `
        <a class="btn btn--wa" href="${esc(linkWhatsApp(`Hola, quiero cotizar: ${s.servicio}`))}" target="_blank" rel="noopener">${icono("i-wa")}Cotizar</a>
        <a class="btn historia__btn-claro" href="#precios" data-cerrar>Ver precios</a>`;
    }
    return `<a class="btn btn--wa" href="${esc(linkWhatsApp(MENSAJE_GENERAL))}" target="_blank" rel="noopener">${icono("i-wa")}Escríbenos</a>`;
  };

  const pintarHistoria = () => {
    const g = GRUPOS[grupo];
    const s = g.slides[paso];
    $("#historia-titulo").textContent = g.nombre;
    barras.innerHTML = g.slides.map((_, i) =>
      `<span class="historia__barra${i < paso ? " vista" : ""}${i === paso ? " actual" : ""}"><i></i></span>`).join("");
    slideEl.className = `historia__slide historia__slide--${s.tipo}${s.fondo ? " historia__slide--foto" : ""}`;
    slideEl.style.backgroundImage = s.fondo ? `url("fotos/${s.fondo}")` : "";
    slideEl.innerHTML = `
      ${!s.fondo && s.icono ? `<svg class="historia__icono" aria-hidden="true"><use href="#${s.icono}"></use></svg>` : ""}
      <div class="historia__texto">
        ${s.numero ? `<span class="historia__numero">${s.numero}</span>` : ""}
        <span class="historia__etiqueta">${esc(s.etiqueta)}</span>
        <h2 class="historia__nombre">${esc(s.titulo)}</h2>
        ${s.precio ? `<p class="historia__precio">${esc(s.precio)}</p>` : ""}
        ${s.detalle ? `<p class="historia__detalle">${esc(s.detalle)}</p>` : ""}
      </div>`;
    acciones.innerHTML = accionesDe(s);
  };

  const irHistoria = (cambio) => {
    paso += cambio;
    if (paso < 0) {
      if (grupo === 0) { paso = 0; } else { grupo -= 1; paso = GRUPOS[grupo].slides.length - 1; }
    } else if (paso >= GRUPOS[grupo].slides.length) {
      if (grupo === GRUPOS.length - 1) { historia.close(); return; }
      grupo += 1;
      paso = 0;
    }
    pintarHistoria();
  };

  $("#destacadas").addEventListener("click", (e) => {
    const b = e.target.closest("[data-grupo]");
    if (!b) return;
    grupo = Number(b.dataset.grupo);
    paso = 0;
    pintarHistoria();
    historia.showModal();
  });

  /* La barra de arriba se llena en 5 segundos y pasa sola a la siguiente */
  barras.addEventListener("animationend", () => { if (historia.open) irHistoria(1); });

  /* Dejar el dedo encima pausa la historia; tocar a la izquierda o derecha cambia */
  let apretado = 0;
  const pausar = (si) => historia.classList.toggle("historia--pausa", si);
  for (const zona of historia.querySelectorAll("[data-paso]")) {
    zona.addEventListener("pointerdown", () => { apretado = Date.now(); pausar(true); });
    zona.addEventListener("pointerup", () => pausar(false));
    zona.addEventListener("pointerleave", () => pausar(false));
    zona.addEventListener("click", () => {
      if (apretado && Date.now() - apretado > 350) { apretado = 0; return; }
      irHistoria(Number(zona.dataset.paso));
    });
  }
  historia.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") irHistoria(1);
    if (e.key === "ArrowLeft") irHistoria(-1);
  });
  historia.addEventListener("close", () => { barras.innerHTML = ""; pausar(false); });

  /* ---------- Al abrir: la pestaña que diga el enlace (#precios) ---------- */
  const inicial = location.hash.slice(1);
  if (PANELES.includes(inicial) && inicial !== "trabajos") {
    mostrar(inicial, { mover: false });
    /* Bajamos hasta las pestañas cuando ya cargaron las letras (si no, la página se mueve después) */
    const bajar = () => {
      const arriba = $(".pf-tabs").getBoundingClientRect().top + scrollY - $(".pf-barra").offsetHeight;
      scrollTo({ top: arriba, behavior: "auto" });
    };
    (document.fonts?.ready || Promise.resolve()).then(() => requestAnimationFrame(bajar));
  }
}
