/* =============================================================
   LA CUADRILLA · agenda.js  (solo para agenda.html)
   La agenda del equipo. Las citas se guardan en el celular
   (en el navegador), no en internet.
   Los servicios y el horario se cambian en script.js.
   Aquí no necesitas cambiar nada.
   ============================================================= */
{
  const { esc, icono, linkWhatsApp, pesos, tienePrecio, textoPrecio, agrupar, fechaISO, leerFecha, fechaLarga, hora12, hora24, MESES, mayuscula, bonito } = window.LC;
  const $ = (sel) => document.querySelector(sel);

  const CLAVE = "lc-agenda-citas";
  const ESTADOS = {
    pendiente: "Por confirmar",
    confirmada: "Confirmada",
    terminada: "Terminada",
    cancelada: "Cancelada",
  };
  const OTRO = "__otro";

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
    avisar.reloj = setTimeout(() => t.classList.remove("toast--ver"), 2800);
  };

  /* ---------- Guardar y leer las citas del celular ---------- */
  const valida = (c) => c && typeof c === "object" && /^\d{4}-\d{2}-\d{2}$/.test(c.fecha) && /^\d{2}:\d{2}$/.test(c.hora);
  const limpiar = (c) => ({
    id: String(c.id || nuevoId()),
    fecha: c.fecha,
    hora: c.hora,
    servicio: String(c.servicio || "").slice(0, 80) || "Servicio",
    precio: c.precio === null || c.precio === "" || c.precio === undefined || !Number.isFinite(Number(c.precio)) ? null : Math.max(0, Math.round(Number(c.precio))),
    cliente: String(c.cliente || "").slice(0, 60),
    tel: String(c.tel || "").replace(/\D/g, "").slice(0, 13),
    direccion: String(c.direccion || "").slice(0, 140),
    notas: String(c.notas || "").slice(0, 400),
    estado: ESTADOS[c.estado] ? c.estado : "pendiente",
    creada: Number(c.creada) || Date.now(),
  });
  const nuevoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  let hayMemoria = true;
  const cargar = () => {
    try {
      const datos = JSON.parse(localStorage.getItem(CLAVE) || "[]");
      return Array.isArray(datos) ? datos.filter(valida).map(limpiar) : [];
    } catch {
      hayMemoria = false;
      return [];
    }
  };
  const guardar = () => {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(citas));
      return true;
    } catch {
      hayMemoria = false;
      $("#ag-sin-memoria").hidden = false;
      avisar("No se pudo guardar en este celular.");
      return false;
    }
  };

  let citas = cargar();
  try { localStorage.setItem("lc-prueba", "1"); localStorage.removeItem("lc-prueba"); } catch { hayMemoria = false; }
  $("#ag-sin-memoria").hidden = hayMemoria;

  /* Si la agenda está abierta en otra pestaña, que se vea lo mismo */
  addEventListener("storage", (e) => { if (e.key === CLAVE) { citas = cargar(); pintar(); } });

  /* ---------- Fechas ---------- */
  const hoyISO = () => fechaISO(new Date());
  const ordenar = (a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora);
  const delDia = (iso) => citas.filter((c) => c.fecha === iso).sort(ordenar);
  const activas = (lista) => lista.filter((c) => c.estado !== "cancelada");
  const suma = (lista) => lista.reduce((t, c) => t + (c.precio || 0), 0);
  const plural = (n, una, varias) => `${n} ${n === 1 ? una : varias}`;
  const lunesDe = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));

  let diaVisto = hoyISO();
  let mesVisto = leerFecha(diaVisto);
  mesVisto.setDate(1);

  /* ---------- Teléfono del cliente ---------- */
  /* "614 123 4567" → "526141234567" (para WhatsApp y para llamar) */
  const telCompleto = (t) => {
    const d = String(t || "").replace(/\D/g, "");
    if (d.length === 10) return "52" + d;
    if (d.length === 13 && d.startsWith("521")) return "52" + d.slice(3);
    if (d.length === 12 && d.startsWith("52")) return d;
    return d.length >= 8 ? d : "";
  };

  const mensajeCliente = (c) => {
    const nombre = c.cliente ? ` ${c.cliente.split(" ")[0]}` : "";
    if (c.estado === "terminada") {
      return `¡Gracias${nombre} por tu confianza! Si te gustó el trabajo, recomiéndanos con tus vecinos 🙌\n— La Cuadrilla`;
    }
    return [
      `Hola${nombre}, te confirmamos tu cita con La Cuadrilla ✅`,
      `${c.servicio}`,
      `${mayuscula(fechaLarga(c.fecha))} a las ${hora12(c.hora)}`,
      c.direccion ? `📍 ${c.direccion}` : "",
      "Pagas al terminar. ¡Ahí nos vemos!",
    ].filter(Boolean).join("\n");
  };

  /* ---------- Tarjeta de una cita ---------- */
  const tarjeta = (c) => {
    const tel = telCompleto(c.tel);
    const [num, ampm] = hora12(c.hora).split(" ");
    const principal = c.estado === "pendiente" ? `<button class="cita__accion cita__accion--fuerte" type="button" data-estado="confirmada" data-id="${c.id}">${icono("i-palomita")}Confirmar</button>`
      : c.estado === "confirmada" ? `<button class="cita__accion cita__accion--fuerte" type="button" data-estado="terminada" data-id="${c.id}">${icono("i-palomita")}Terminar y cobrar</button>`
      : "";
    return `
      <li class="cita cita--${c.estado}">
        <div class="cita__hora"><span>${num}</span><small>${ampm}</small></div>
        <div class="cita__cuerpo">
          <div class="cita__arriba">
            <p class="cita__servicio">${esc(c.servicio)}</p>
            ${c.precio !== null ? `<p class="cita__precio">${pesos(c.precio)}</p>` : ""}
          </div>
          <p class="cita__estado"><span class="estado estado--${c.estado}">${ESTADOS[c.estado]}</span></p>
          ${c.cliente || c.tel ? `<p class="cita__dato">${esc(c.cliente)}${c.cliente && c.tel ? " · " : ""}${c.tel ? esc(bonito(telCompleto(c.tel) || c.tel)) : ""}</p>` : ""}
          ${c.direccion ? `<p class="cita__dato">${icono("i-pin")}${esc(c.direccion)}</p>` : ""}
          ${c.notas ? `<p class="cita__notas">${esc(c.notas)}</p>` : ""}
          <div class="cita__acciones">
            ${principal}
            ${tel && c.estado !== "cancelada" ? `<a class="cita__accion" href="${esc(linkWhatsApp(mensajeCliente(c), tel))}" target="_blank" rel="noopener" aria-label="WhatsApp a ${esc(c.cliente || "cliente")}">${icono("i-wa")}<span>WhatsApp</span></a>` : ""}
            ${tel ? `<a class="cita__accion" href="tel:+${tel}" aria-label="Llamar a ${esc(c.cliente || "cliente")}">${icono("i-tel")}<span>Llamar</span></a>` : ""}
            ${c.direccion ? `<a class="cita__accion" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.direccion)}" target="_blank" rel="noopener">${icono("i-pin")}<span>Mapa</span></a>` : ""}
            <button class="cita__accion" type="button" data-editar="${c.id}">${icono("i-lapiz")}<span>Editar</span></button>
          </div>
        </div>
      </li>`;
  };

  /* ---------- Resumen de arriba ---------- */
  const pintarResumen = () => {
    const hoy = hoyISO();
    const lunes = lunesDe(new Date());
    const domingo = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + 6);
    const enSemana = activas(citas.filter((c) => c.fecha >= fechaISO(lunes) && c.fecha <= fechaISO(domingo)));
    const deHoy = activas(delDia(hoy));
    const porConfirmar = citas.filter((c) => c.estado === "pendiente" && c.fecha >= hoy).length;
    const cobrado = suma(enSemana.filter((c) => c.estado === "terminada"));
    $("#ag-hoy").textContent = mayuscula(fechaLarga(hoy));
    $("#ag-resumen").innerHTML = `
      <li><strong>${deHoy.length}</strong><span>${deHoy.length === 1 ? "cita hoy" : "citas hoy"}</span></li>
      <li><strong>${enSemana.length}</strong><span>esta semana</span></li>
      <li><strong>${pesos(suma(enSemana))}</strong><span>${cobrado ? `semana · ${pesos(cobrado)} cobrado` : "esta semana"}</span></li>
      <li${porConfirmar ? ` class="ag-resumen__ojo"` : ""}><strong>${porConfirmar}</strong><span>por confirmar</span></li>`;
  };

  /* ---------- Calendario del mes ---------- */
  const pintarCalendario = () => {
    const a = mesVisto.getFullYear();
    const m = mesVisto.getMonth();
    const hoy = hoyISO();
    $("#cal-mes").textContent = `${mayuscula(MESES[m])} ${a}`;
    const huecos = (new Date(a, m, 1).getDay() + 6) % 7;
    const total = new Date(a, m + 1, 0).getDate();
    let html = "<span></span>".repeat(huecos);
    for (let d = 1; d <= total; d++) {
      const iso = fechaISO(new Date(a, m, d));
      const lista = activas(delDia(iso));
      const pendientes = lista.some((c) => c.estado === "pendiente");
      const clases = ["cal__dia", iso === hoy && "cal__dia--hoy", iso === diaVisto && "cal__dia--visto", iso < hoy && "cal__dia--pasado"].filter(Boolean).join(" ");
      html += `
        <button class="${clases}" type="button" data-dia="${iso}" aria-pressed="${iso === diaVisto}"
          aria-label="${esc(fechaLarga(iso))}${lista.length ? `, ${plural(lista.length, "cita", "citas")}` : ""}">
          <span class="cal__num">${d}</span>
          ${lista.length ? `<span class="cal__marca${pendientes ? " cal__marca--pendiente" : ""}">${lista.length}</span>` : ""}
        </button>`;
    }
    $("#cal-dias").innerHTML = html;
  };

  /* ---------- Citas del día escogido ---------- */
  const pintarDia = () => {
    const lista = delDia(diaVisto);
    const vivas = activas(lista);
    const esHoy = diaVisto === hoyISO();
    $("#dia-titulo").textContent = `${esHoy ? "Hoy, " : ""}${esHoy ? fechaLarga(diaVisto) : mayuscula(fechaLarga(diaVisto))}`;
    $("#dia-cuenta").textContent = vivas.length ? `${plural(vivas.length, "cita", "citas")} · ${pesos(suma(vivas))}` : "";
    $("#dia-citas").innerHTML = lista.length ? lista.map(tarjeta).join("")
      : `<li class="vacio"><p><strong>Día libre.</strong> No hay citas.</p></li>`;

    const texto = vivas.length
      ? [`📅 Citas del ${fechaLarga(diaVisto)}`, ...vivas.map((c) => [hora12(c.hora), c.servicio, c.cliente, c.direccion].filter(Boolean).join(" · "))].join("\n")
      : `📅 ${mayuscula(fechaLarga(diaVisto))}: no hay citas.`;
    $("#dia-compartir").href = `https://wa.me/?text=${encodeURIComponent(texto)}`;
  };

  /* ---------- Lista de próximas (y pasadas) ---------- */
  const porDias = (lista, desc = false) => {
    const grupos = new Map();
    for (const c of [...lista].sort(ordenar)) {
      if (!grupos.has(c.fecha)) grupos.set(c.fecha, []);
      grupos.get(c.fecha).push(c);
    }
    const entradas = [...grupos.entries()];
    if (desc) entradas.reverse();
    return entradas.map(([iso, l]) => `
      <section class="grupo-dia">
        <h3 class="grupo-dia__titulo">${iso === hoyISO() ? "Hoy · " : ""}${esc(mayuscula(fechaLarga(iso)))}<span>${plural(activas(l).length, "cita", "citas")}</span></h3>
        <ol class="citas" role="list">${l.map(tarjeta).join("")}</ol>
      </section>`).join("");
  };

  const pintarLista = () => {
    const hoy = hoyISO();
    const proximas = citas.filter((c) => c.fecha >= hoy);
    const pasadas = citas.filter((c) => c.fecha < hoy);
    $("#lista-citas").innerHTML = proximas.length ? porDias(proximas)
      : `<div class="vacio"><p><strong>No hay citas próximas.</strong> Toca "Nueva cita" para apuntar una.</p></div>`;
    $("#ver-pasadas").hidden = !pasadas.length;
    $("#lista-pasadas").innerHTML = porDias(pasadas, true);
  };

  const pintar = () => {
    pintarResumen();
    pintarCalendario();
    pintarDia();
    pintarLista();
  };

  /* ---------- Calendario / Próximas ---------- */
  const vistas = { calendario: $("#vista-calendario"), lista: $("#vista-lista") };
  const verVista = (cual) => {
    for (const [nombre, el] of Object.entries(vistas)) {
      el.hidden = nombre !== cual;
      const tab = $(`#tab-${nombre}`);
      tab.setAttribute("aria-selected", nombre === cual);
      tab.tabIndex = nombre === cual ? 0 : -1;
    }
  };
  $("#tab-calendario").addEventListener("click", () => verVista("calendario"));
  $("#tab-lista").addEventListener("click", () => verVista("lista"));
  $(".segmento").addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    const cual = vistas.calendario.hidden ? "calendario" : "lista";
    verVista(cual);
    $(`#tab-${cual}`).focus();
  });

  $("#ver-pasadas").addEventListener("click", (e) => {
    const caja = $("#lista-pasadas");
    caja.hidden = !caja.hidden;
    e.currentTarget.setAttribute("aria-expanded", !caja.hidden);
    e.currentTarget.textContent = caja.hidden ? "Ver citas pasadas" : "Esconder citas pasadas";
  });

  for (const b of document.querySelectorAll("[data-mes]")) {
    b.addEventListener("click", () => {
      mesVisto = new Date(mesVisto.getFullYear(), mesVisto.getMonth() + Number(b.dataset.mes), 1);
      pintarCalendario();
    });
  }
  $("[data-ir-hoy]").addEventListener("click", () => {
    diaVisto = hoyISO();
    mesVisto = leerFecha(diaVisto);
    mesVisto.setDate(1);
    pintarCalendario();
    pintarDia();
  });
  $("#cal-dias").addEventListener("click", (e) => {
    const b = e.target.closest("[data-dia]");
    if (!b) return;
    diaVisto = b.dataset.dia;
    pintarCalendario();
    pintarDia();
    $(`[data-dia="${diaVisto}"]`)?.focus();
  });

  /* ---------- Botones de las tarjetas ---------- */
  document.addEventListener("click", (e) => {
    const cambio = e.target.closest("[data-estado]");
    if (cambio) {
      const c = citas.find((x) => x.id === cambio.dataset.id);
      if (!c) return;
      c.estado = cambio.dataset.estado;
      guardar();
      pintar();
      avisar(c.estado === "terminada" ? `Terminada${c.precio !== null ? `: ${pesos(c.precio)} cobrado` : ""}. ¡Buen trabajo!` : "Cita confirmada. Avísale al cliente por WhatsApp.");
      return;
    }
    const editar = e.target.closest("[data-editar]");
    if (editar) abrirHoja(citas.find((x) => x.id === editar.dataset.editar));
  });

  /* =============================================================
     HOJA PARA APUNTAR O EDITAR UNA CITA
     ============================================================= */
  const hoja = $("#hoja");
  const form = $("#form-cita");
  const f = {
    servicio: $("#f-servicio"), otro: $("#f-otro"), fecha: $("#f-fecha"), hora: $("#f-hora"),
    precio: $("#f-precio"), cliente: $("#f-cliente"), tel: $("#f-tel"), direccion: $("#f-direccion"), notas: $("#f-notas"),
  };
  let editando = null;

  /* Servicios del menú (los mismos de la página) */
  const todos = [...SERVICIOS, ...SERVICIOS_DIGITAL.map((s) => ({ ...s, categoria: "Para negocios" }))];
  f.servicio.innerHTML = `<option value="">Escoge…</option>` +
    agrupar(todos).map(([nombre, lista]) => `
      <optgroup label="${esc(nombre)}">
        ${lista.map((s) => `<option value="${esc(s.servicio)}">${esc(s.servicio)}${tienePrecio(s) ? ` · ${esc(textoPrecio(s))}` : ""}</option>`).join("")}
      </optgroup>`).join("") +
    `<option value="${OTRO}">Otro…</option>`;
  $("#horas-sugeridas").innerHTML = HORARIO.horas.map((h) => `<option value="${hora24(h)}"></option>`).join("");
  $("#f-estados").innerHTML = Object.entries(ESTADOS).map(([valor, texto]) => `
    <label class="estado-op estado-op--${valor}">
      <input type="radio" name="estado" value="${valor}">
      <span>${texto}</span>
    </label>`).join("");

  const buscarServicio = (nombre) => todos.find((s) => s.servicio.toLowerCase() === String(nombre).trim().toLowerCase());

  const ponerServicio = (nombre) => {
    const s = nombre ? buscarServicio(nombre) : null;
    if (s) { f.servicio.value = s.servicio; f.otro.value = ""; }
    else if (nombre) { f.servicio.value = OTRO; f.otro.value = nombre; }
    else { f.servicio.value = ""; f.otro.value = ""; }
    $("#campo-otro").hidden = f.servicio.value !== OTRO;
  };

  /* Al escoger servicio, el precio se llena solo (si no lo escribiste tú) */
  f.servicio.addEventListener("change", () => {
    $("#campo-otro").hidden = f.servicio.value !== OTRO;
    if (f.servicio.value === OTRO) f.otro.focus();
    const s = buscarServicio(f.servicio.value);
    if (f.precio.value === "" || f.precio.dataset.auto === "1") {
      f.precio.value = s && tienePrecio(s) ? s.precio : "";
      f.precio.dataset.auto = "1";
    }
  });
  f.precio.addEventListener("input", () => { f.precio.dataset.auto = "0"; });

  const abrirHoja = (c = null, fecha = diaVisto) => {
    editando = c;
    form.reset();
    $("#hoja-error").textContent = "";
    $("#pegar-ok").textContent = "";
    $("#pegar").open = false;
    $("#pegar").hidden = !!c;
    $("#hoja-titulo").textContent = c ? "Editar cita" : "Nueva cita";
    $("#btn-borrar").hidden = !c;
    ponerServicio(c?.servicio || "");
    f.fecha.value = c?.fecha || (fecha < hoyISO() ? hoyISO() : fecha);
    f.hora.value = c?.hora || "";
    f.precio.value = c && c.precio !== null ? c.precio : "";
    f.precio.dataset.auto = c ? "0" : "1";
    f.cliente.value = c?.cliente || "";
    f.tel.value = c?.tel ? bonito(telCompleto(c.tel) || c.tel) : "";
    f.direccion.value = c?.direccion || "";
    f.notas.value = c?.notas || "";
    form.querySelector(`input[name="estado"][value="${c?.estado || "pendiente"}"]`).checked = true;
    hoja.showModal();
    hoja.querySelector(".hoja__cuerpo").scrollTop = 0;
  };

  for (const b of document.querySelectorAll("[data-nueva]")) b.addEventListener("click", () => abrirHoja(null, hoyISO()));
  $("[data-nueva-dia]").addEventListener("click", () => abrirHoja(null, diaVisto));
  hoja.addEventListener("click", (e) => {
    if (e.target.closest("[data-cerrar]") || e.target === hoja) hoja.close();
  });

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const servicio = f.servicio.value === OTRO ? f.otro.value.trim() : f.servicio.value;
    const falta = [];
    if (!servicio) falta.push("el servicio");
    if (!f.fecha.value) falta.push("el día");
    if (!f.hora.value) falta.push("la hora");
    if (falta.length) {
      $("#hoja-error").textContent = `Falta ${falta.join(", ")}.`;
      (!servicio ? (f.servicio.value === OTRO ? f.otro : f.servicio) : !f.fecha.value ? f.fecha : f.hora).focus();
      return;
    }
    const datos = limpiar({
      id: editando?.id,
      creada: editando?.creada,
      fecha: f.fecha.value,
      hora: hora24(f.hora.value),
      servicio,
      precio: f.precio.value,
      cliente: f.cliente.value.trim(),
      tel: f.tel.value,
      direccion: f.direccion.value.trim(),
      notas: f.notas.value.trim(),
      estado: form.querySelector('input[name="estado"]:checked')?.value,
    });
    if (editando) citas = citas.map((c) => (c.id === editando.id ? datos : c));
    else citas.push(datos);
    guardar();
    diaVisto = datos.fecha;
    mesVisto = leerFecha(datos.fecha);
    mesVisto.setDate(1);
    hoja.close();
    pintar();
    verVista("calendario");
    avisar(editando ? "Cambios guardados." : `Cita guardada: ${fechaLarga(datos.fecha)}, ${hora12(datos.hora)}.`);
  });

  $("#btn-borrar").addEventListener("click", () => {
    if (!editando || !confirm(`¿Borrar la cita de ${editando.servicio}? No se puede deshacer.`)) return;
    citas = citas.filter((c) => c.id !== editando.id);
    guardar();
    hoja.close();
    pintar();
    avisar("Cita borrada.");
  });

  /* ---------- Pegar el mensaje que mandó el cliente desde perfil.html ---------- */
  const sinAcentos = (t) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const leerMensaje = (texto) => {
    const t = String(texto);
    const linea = (re) => (t.match(re) || [])[1]?.trim() || "";
    const r = {};

    const servicio = linea(/servicio:\s*(.+)/i).replace(/\s*\([^)]*\)\s*$/, "");
    if (servicio) r.servicio = servicio;

    const dia = sinAcentos(t).match(/dia:\s*(?:[a-z]+\s+)?(\d{1,2})\s+de\s+([a-z]+)/);
    if (dia) {
      const mes = MESES.map(sinAcentos).indexOf(dia[2]);
      if (mes >= 0) {
        const hoy = leerFecha(hoyISO());
        let fecha = new Date(hoy.getFullYear(), mes, Number(dia[1]));
        if (fecha < hoy) fecha = new Date(hoy.getFullYear() + 1, mes, Number(dia[1]));
        r.fecha = fechaISO(fecha);
      }
    }

    const hora = sinAcentos(t).match(/hora:\s*(\d{1,2})(?::(\d{2}))?\s*(a\.?\s*m\.?|p\.?\s*m\.?)?/);
    if (hora) {
      let h = Number(hora[1]);
      const tarde = hora[3] && hora[3].startsWith("p");
      const manana = hora[3] && hora[3].startsWith("a");
      if (tarde && h < 12) h += 12;
      if (manana && h === 12) h = 0;
      if (h < 24) r.hora = `${String(h).padStart(2, "0")}:${hora[2] || "00"}`;
    }

    const nombre = linea(/nombre:\s*(.+)/i);
    if (nombre) r.cliente = nombre;
    const lugar = linea(/(?:colonia o direcci[oó]n|direcci[oó]n|colonia):\s*(.+)/i);
    if (lugar) r.direccion = lugar;
    return r;
  };

  const aplicarMensaje = (texto) => {
    const r = leerMensaje(texto);
    const llenos = [];
    if (r.servicio) {
      ponerServicio(r.servicio);
      const s = buscarServicio(r.servicio);
      if (s && tienePrecio(s) && (f.precio.value === "" || f.precio.dataset.auto === "1")) { f.precio.value = s.precio; f.precio.dataset.auto = "1"; }
      llenos.push("servicio");
    }
    if (r.fecha) { f.fecha.value = r.fecha; llenos.push("día"); }
    if (r.hora) { f.hora.value = r.hora; llenos.push("hora"); }
    if (r.cliente) { f.cliente.value = r.cliente; llenos.push("nombre"); }
    if (r.direccion) { f.direccion.value = r.direccion; llenos.push("dirección"); }
    $("#pegar-ok").textContent = llenos.length
      ? `Listo: se llenó ${llenos.join(", ")}. Agrega su WhatsApp y guarda.`
      : texto.trim() ? "No encontré los datos en ese mensaje. Llénalos a mano." : "";
  };

  $("#pegar-texto").addEventListener("input", (e) => aplicarMensaje(e.target.value));
  if (navigator.clipboard?.readText) {
    $("#btn-pegar").hidden = false;
    $("#btn-pegar").addEventListener("click", async () => {
      try {
        const t = await navigator.clipboard.readText();
        $("#pegar-texto").value = t;
        aplicarMensaje(t);
      } catch {
        $("#pegar-ok").textContent = "No se pudo leer lo copiado. Mantén el dedo en el cuadro y escoge Pegar.";
      }
    });
  }

  /* ---------- Guardar y cargar una copia ---------- */
  $("#btn-descargar").addEventListener("click", () => {
    const datos = JSON.stringify({ agenda: "La Cuadrilla", guardada: new Date().toISOString(), citas }, null, 2);
    const url = URL.createObjectURL(new Blob([datos], { type: "application/json" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: `agenda-la-cuadrilla-${hoyISO()}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
    avisar(`Copia guardada con ${plural(citas.length, "cita", "citas")}.`);
  });

  $("#in-cargar").addEventListener("change", async (e) => {
    const archivo = e.target.files[0];
    e.target.value = "";
    if (!archivo) return;
    try {
      const datos = JSON.parse(await archivo.text());
      const lista = (Array.isArray(datos) ? datos : datos.citas || []).filter(valida).map(limpiar);
      if (!lista.length) { avisar("Ese archivo no tiene citas."); return; }
      const porId = new Map(citas.map((c) => [c.id, c]));
      for (const c of lista) porId.set(c.id, c);
      citas = [...porId.values()];
      guardar();
      pintar();
      avisar(`Listo: se cargaron ${plural(lista.length, "cita", "citas")}.`);
    } catch {
      avisar("No se pudo leer ese archivo.");
    }
  });

  /* Si dejas la agenda abierta y regresas otro día, que "hoy" sea hoy */
  let ultimoHoy = hoyISO();
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible" || hoyISO() === ultimoHoy) return;
    if (diaVisto === ultimoHoy) { diaVisto = hoyISO(); mesVisto = leerFecha(diaVisto); mesVisto.setDate(1); }
    ultimoHoy = hoyISO();
    pintar();
  });

  pintar();
}
