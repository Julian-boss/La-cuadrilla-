/* =============================================================
   LA CUADRILLA · agenda.js  (solo para agenda.html)
   Agenda privada de los tres: citas (de trabajo y personales),
   dinero (entradas, gastos y pases entre ustedes) y clientes por zona.
   Los datos viven en Netlify (netlify/functions/agenda.mjs);
   aquí solo se piden, se dibujan y se mandan a guardar.
   Para entrar se necesita la clave del equipo (AGENDA_CLAVE en Netlify).
   ============================================================= */
(() => {
  const { esc, icono, linkWhatsApp, pesos, tienePrecio, agrupar, slug, fechaISO, leerFecha, fechaLarga, hora12, hora24, MESES, mayuscula } = window.LC;
  const $ = (s, raiz = document) => raiz.querySelector(s);
  const $$ = (s, raiz = document) => [...raiz.querySelectorAll(s)];

  const API = "/api/agenda";
  const GUARDA = { clave: "lc-equipo-clave", yo: "lc-equipo-yo", copia: "lc-equipo-copia" };
  const CADA = 60 * 1000;   // cada cuánto se revisa si los otros apuntaron algo

  const ESTADOS = {
    trabajo: { pendiente: "Por confirmar", confirmada: "Confirmada", terminada: "Terminada", cancelada: "Cancelada" },
    personal: { pendiente: "Pendiente", terminada: "Hecho" },
  };
  const CATEGORIAS = {
    entrada: ["Servicio", "Venta", "Otro"],
    gasto: ["Material", "Gasolina", "Herramienta", "Comida", "Publicidad", "Otro"],
  };
  const OTRO = "__otro";

  /* ---------- Ayudas ---------- */
  const dos = (n) => String(n).padStart(2, "0");
  const hoyISO = () => fechaISO(new Date());
  const mesDe = (iso) => iso.slice(0, 7);
  const sumarMes = (mes, n) => { const [a, m] = mes.split("-").map(Number); const d = new Date(a, m - 1 + n, 1); return `${d.getFullYear()}-${dos(d.getMonth() + 1)}`; };
  const sumarDias = (iso, n) => { const d = leerFecha(iso); d.setDate(d.getDate() + n); return fechaISO(d); };
  const ultimoDia = (mes) => { const [a, m] = mes.split("-").map(Number); return `${mes}-${dos(new Date(a, m, 0).getDate())}`; };
  const nombreMes = (mes) => { const [a, m] = mes.split("-").map(Number); return `${MESES[m - 1]} ${a}`; };
  const nuevoId = () => (Date.now().toString(36) + Math.random().toString(36).slice(2, 10)).slice(0, 16);
  const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
  /* Pesos con signo: −$300 */
  const dinero = (n) => (Math.round(n) < 0 ? "−" : "") + pesos(Math.abs(Math.round(n)));
  const suma = (lista, campo = "monto") => lista.reduce((t, x) => t + (Number(x[campo]) || 0), 0);
  /* "Ana", "Ana y Beto", "Ana, Beto y Caro" */
  const unir = (lista) => (lista.length < 2 ? lista.join("") : `${lista.slice(0, -1).join(", ")} y ${lista.at(-1)}`);

  /* "614 123 4567" → "526141234567" (para WhatsApp y para llamar) */
  const telCompleto = (t) => {
    const d = String(t || "").replace(/\D/g, "");
    if (d.length === 10) return "52" + d;
    if (d.length === 13 && d.startsWith("521")) return "52" + d.slice(3);
    if (d.length === 12 && d.startsWith("52")) return d;
    return d.length >= 8 ? d : "";
  };

  /* "526141234567" → "614 123 4567" */
  const telBonito = (t) => {
    const d = telCompleto(t).replace(/^52(?=\d{10}$)/, "");
    return d.length === 10 ? `${d.slice(0, 3)} ${d.slice(3, 6)} ${d.slice(6)}` : String(t || "");
  };
  const mismoTel = (a, b) => !!telCompleto(a) && telCompleto(a) === telCompleto(b);
  /* Para buscar sin fijarse en acentos ni mayúsculas */
  const normal = (t) => String(t || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\s+/g, " ").trim();
  const porNombre = (a, b) => (a.nombre || "~").localeCompare(b.nombre || "~", "es");

  const leerGuardado = (llave) => { try { return localStorage.getItem(llave); } catch { return null; } };
  const guardar = (llave, valor) => {
    try { valor === null ? localStorage.removeItem(llave) : localStorage.setItem(llave, valor); } catch { /* sin espacio: no pasa nada */ }
  };

  /* ---------- Avisito que sale abajo unos segundos ---------- */
  const avisar = (texto) => {
    let t = $(".toast");
    if (!t) {
      t = document.createElement("div");
      t.className = "toast";
      t.setAttribute("role", "status");
    }
    /* Si hay una hoja abierta, el aviso va dentro de ella para que no quede tapado */
    const lugar = $("dialog[open]") || document.body;
    if (t.parentElement !== lugar) lugar.append(t);
    t.textContent = texto;
    t.classList.add("toast--ver");
    clearTimeout(avisar.reloj);
    avisar.reloj = setTimeout(() => t.classList.remove("toast--ver"), 3200);
  };

  /* ---------- Lo que se sabe en este momento ---------- */
  let clave = leerGuardado(GUARDA.clave) || "";
  let yo = ["0", "1", "2"].includes(leerGuardado(GUARDA.yo)) ? Number(leerGuardado(GUARDA.yo)) : null;
  let equipo = ["", "", ""];
  /* mes ("2026-12") → { citas: [], movimientos: [], cargado: true/false } */
  const meses = new Map();
  let cambiosLocales = 0;   // sube cada vez que se guarda algo aquí (para no pisarlo con datos viejos)

  const hoy0 = hoyISO();
  let tab = "citas";
  let filtro = "todos";            // "todos" o 0, 1, 2
  let vistaCitas = "calendario";
  let mesCal = mesDe(hoy0);
  let diaVisto = hoy0;
  let mesDinero = mesDe(hoy0);
  let verPasadas = false;
  let clientes = [];
  let clientesCargados = false;
  let busqueda = "";
  let zonaFiltro = "todas";        // "todas", "" (sin zona) o la zona en minúsculas

  const nombre = (i) => (Number.isInteger(i) ? equipo[i] || `Socio ${i + 1}` : "Alguien");
  const nombresCompletos = () => equipo.length === 3 && equipo.every((n) => n && n.trim());

  /* ---------- Hablar con Netlify ---------- */
  class Fallo extends Error {
    constructor(tipo) { super(tipo); this.tipo = tipo; }
  }

  const llamar = async (metodo, params = "", cuerpo = null, claveUsar = clave) => {
    let r;
    try {
      r = await fetch(API + params, {
        method: metodo,
        cache: "no-store",
        headers: { "x-clave": encodeURIComponent(claveUsar), ...(cuerpo ? { "content-type": "application/json" } : {}) },
        body: cuerpo ? JSON.stringify(cuerpo) : undefined,
      });
    } catch {
      throw new Fallo("red");
    }
    let datos = null;
    try { datos = await r.json(); } catch { /* sin cuerpo */ }
    if (!r.ok) throw new Fallo({ 401: "clave", 404: "falta", 429: "espera", 503: "sin-clave", 400: "datos" }[r.status] || "servidor");
    return datos;
  };

  const TEXTO_FALLO = {
    clave: "La clave no es correcta.",
    espera: "Muchos intentos con la clave mal. Espera 15 minutos y vuelve a probar.",
    "sin-clave": "Falta poner la clave del equipo en Netlify (variable AGENDA_CLAVE).",
    red: "Sin internet. Revisa la señal y vuelve a intentar.",
    datos: "Algo quedó mal escrito. Revisa los datos.",
    falta: "No se encontró la agenda en Netlify: hay que volver a publicar la página. No se guardó.",
    servidor: "Algo falló en Netlify. Intenta otra vez en un ratito.",
  };

  /* Si la clave dejó de servir (la cambiaron en Netlify), se pide otra vez */
  const claveVencida = () => {
    clave = "";
    guardar(GUARDA.clave, null);
    guardar(GUARDA.copia, null);
    meses.clear();
    for (const h of $$(".hoja[open]")) h.close();
    mostrarVista("entrar");
    $("#entrar-error").textContent = "La clave cambió. Escribe la nueva.";
  };

  /* ---------- Indicador de "al día" ---------- */
  const sync = $("#sync");
  let horaSync = null;
  const pintarSync = (estado) => {
    sync.dataset.estado = estado;
    sync.textContent = estado === "cargando" ? "Actualizando…"
      : estado === "error" ? "Sin conexión · reintentar"
      : horaSync ? `Al día · ${hora12(`${horaSync.getHours()}:${horaSync.getMinutes()}`)}` : "Al día";
  };

  /* ---------- Copia en el celular (para abrir rápido y sin señal) ---------- */
  const guardarCopia = () => {
    const lista = [...meses.entries()].filter(([, d]) => d.cargado).map(([mes, d]) => [mes, { citas: d.citas, movimientos: d.movimientos }]);
    guardar(GUARDA.copia, JSON.stringify({ equipo, meses: lista, ...(clientesCargados ? { clientes } : {}) }));
  };
  const leerCopia = () => {
    try {
      const c = JSON.parse(leerGuardado(GUARDA.copia) || "null");
      if (!c) return false;
      if (Array.isArray(c.equipo)) equipo = c.equipo;
      for (const [mes, d] of c.meses || []) meses.set(mes, { citas: d.citas || [], movimientos: d.movimientos || [], cargado: true });
      if (Array.isArray(c.clientes)) { clientes = c.clientes; clientesCargados = true; }
      return true;
    } catch {
      return false;
    }
  };

  /* ---------- Qué meses hacen falta ---------- */
  const mesesNecesarios = () => {
    const actual = mesDe(hoyISO());
    const lista = [mesCal, mesDinero, actual, sumarMes(actual, 1), sumarMes(actual, -1), sumarMes(actual, 2)];
    if (verPasadas) lista.push(sumarMes(actual, -2));
    return [...new Set(lista)];
  };

  const recibirMeses = (datos) => {
    if (Array.isArray(datos?.equipo?.nombres)) equipo = datos.equipo.nombres;
    for (const m of datos?.meses || []) meses.set(m.mes, { citas: m.citas || [], movimientos: m.movimientos || [], cargado: true });
    if (Array.isArray(datos?.clientes)) { clientes = datos.clientes; clientesCargados = true; }
  };

  /* Los clientes se piden al abrir, en la pestaña Clientes y si aún no se tienen */
  const quiereClientes = () => !clientesCargados || tab === "clientes";

  /* Trae de Netlify los meses que se piden (de 6 en 6) y, si hace falta, los clientes */
  let cargando = 0;
  const traer = async (lista = mesesNecesarios(), { callado = false, conClientes = quiereClientes() } = {}) => {
    const antes = cambiosLocales;
    cargando++;
    pintarSync("cargando");
    try {
      const tandas = [];
      for (let i = 0; i < lista.length; i += 6) tandas.push(lista.slice(i, i + 6));
      if (!tandas.length) tandas.push([]);
      const respuestas = await Promise.all(tandas.map((t, i) => llamar("GET", `?meses=${t.join(",")}${i === 0 && conClientes ? "&clientes=1" : ""}`)));
      cargando--;
      /* Si mientras tanto se guardó algo aquí, estos datos ya están viejos: se piden de nuevo */
      if (antes !== cambiosLocales) return traer(lista, { callado, conClientes });
      for (const r of respuestas) recibirMeses(r);
      horaSync = new Date();
      guardarCopia();
      pintarSync("ok");
      return true;
    } catch (e) {
      cargando--;
      pintarSync("error");
      if (e.tipo === "clave") { claveVencida(); return false; }
      if (!callado) avisar(TEXTO_FALLO[e.tipo] || TEXTO_FALLO.servidor);
      return false;
    }
  };

  /* Trae solo lo que falta (al moverse en el calendario, en Dinero o al abrir Clientes) */
  const asegurar = async () => {
    const faltan = mesesNecesarios().filter((m) => !meses.get(m)?.cargado);
    if ((faltan.length || !clientesCargados) && (await traer(faltan, { conClientes: !clientesCargados }))) pintar();
  };

  const refrescar = async ({ callado = true } = {}) => {
    if (!clave || cargando) return;
    if (await traer(mesesNecesarios(), { callado })) pintar();
  };

  /* ---------- Guardar: se manda a Netlify y luego se pinta aquí ---------- */
  const aplicar = (ops) => {
    cambiosLocales++;
    for (const op of ops) {
      if (op.accion === "equipo") { equipo = op.nombres; continue; }
      if (op.tipo === "cliente") {
        const id = op.accion === "guardar" ? op.item.id : op.id;
        clientes = clientes.filter((k) => k.id !== id);
        if (op.accion === "guardar") clientes.push({ ...op.item, cambio: Date.now() });
        continue;
      }
      const lista = op.tipo === "cita" ? "citas" : "movimientos";
      const id = op.accion === "guardar" ? op.item.id : op.id;
      for (const d of meses.values()) d[lista] = d[lista].filter((x) => x.id !== id);
      if (op.accion === "guardar") {
        const mes = mesDe(op.item.fecha);
        if (!meses.has(mes)) meses.set(mes, { citas: [], movimientos: [], cargado: false });
        meses.get(mes)[lista].push({ ...op.item, cambio: Date.now() });
      }
    }
    guardarCopia();
  };

  const guardarOps = async (ops) => {
    let r;
    try {
      r = await llamar("POST", "", { ops });
    } catch (e) {
      if (e.tipo === "clave") { claveVencida(); return false; }
      const texto = e.tipo === "red" ? "Sin internet: no se guardó. Intenta otra vez." : TEXTO_FALLO[e.tipo] || TEXTO_FALLO.servidor;
      /* Con una hoja abierta el aviso de abajo queda tapado: el error se escribe dentro de la hoja */
      const caja = $("dialog[open] .hoja__error");
      if (caja) { caja.textContent = texto; caja.scrollIntoView({ block: "nearest" }); } else avisar(texto);
      return false;
    }
    /* Ya quedó guardado en Netlify. Si algo falla al pintar, igual cuenta como guardado
       (si no, al picar otra vez se apuntaría dos veces). */
    try {
      aplicar(ops);
      if (Array.isArray(r?.equipo?.nombres)) equipo = r.equipo.nombres;
      pintar();
    } catch (e) { console.error(e); }
    refrescar();
    return true;
  };

  /* Botón de guardar ocupado mientras se manda */
  const ocupado = async (boton, tarea) => {
    const texto = boton.textContent;
    boton.disabled = true;
    boton.textContent = "Guardando…";
    try { return await tarea(); } finally { boton.disabled = false; boton.textContent = texto; }
  };

  /* ---------- Buscar citas y movimientos ---------- */
  const todasCitas = () => [...meses.values()].flatMap((d) => d.citas);
  const todosMovs = () => [...meses.values()].flatMap((d) => d.movimientos);
  const buscarCita = (id) => todasCitas().find((c) => c.id === id);
  const buscarMov = (id) => todosMovs().find((m) => m.id === id);

  const deFiltro = (c) => filtro === "todos" || !c.quienes?.length || c.quienes.includes(filtro);
  const ordenar = (a, b) => a.fecha.localeCompare(b.fecha) || (a.hora || "99").localeCompare(b.hora || "99") || a.titulo.localeCompare(b.titulo);
  const citasDe = (fn) => todasCitas().filter(deFiltro).filter(fn).sort(ordenar);
  const vivas = (lista) => lista.filter((c) => c.estado !== "cancelada");
  const precioCitas = (lista) => suma(lista.filter((c) => c.tipo === "trabajo"), "precio");

  /* ======================= VISTAS ======================= */
  const VISTAS = ["entrar", "nombres", "quien", "app"];
  const mostrarVista = (v) => {
    for (const n of VISTAS) $(`#v-${n}`).hidden = n !== v;
    document.body.dataset.vista = v;
    if (v === "entrar") setTimeout(() => $("#in-clave").focus(), 50);
    if (v === "nombres") { llenarNombres($("#form-nombres-inicio"), true); setTimeout(() => $("#form-nombres-inicio input")?.focus(), 50); }
    if (v === "quien") pintarQuien();
    if (v === "app") pintar();
    scrollTo({ top: 0 });
  };

  /* Después de entrar: ¿faltan los nombres? ¿quién eres? */
  const siguientePaso = () => {
    if (!nombresCompletos()) return mostrarVista("nombres");
    if (yo === null) return mostrarVista("quien");
    mostrarVista("app");
  };

  /* ---------- Entrar con la clave ---------- */
  $("#form-entrar").addEventListener("submit", async (e) => {
    e.preventDefault();
    const puesta = $("#in-clave").value.trim();
    const error = $("#entrar-error");
    const boton = $("#btn-entrar");
    if (!puesta) { error.textContent = "Escribe la clave del equipo."; return; }
    error.textContent = "";
    boton.disabled = true;
    boton.textContent = "Revisando…";
    try {
      const datos = await llamar("GET", `?meses=${mesesNecesarios().slice(0, 6).join(",")}&clientes=1`, null, puesta);
      clave = puesta;
      guardar(GUARDA.clave, clave);
      recibirMeses(datos);
      horaSync = new Date();
      guardarCopia();
      pintarSync("ok");
      $("#in-clave").value = "";
      siguientePaso();
      asegurar();
    } catch (err) {
      error.textContent = TEXTO_FALLO[err.tipo] || TEXTO_FALLO.servidor;
      $("#in-clave").select();
    } finally {
      boton.disabled = false;
      boton.textContent = "Entrar";
    }
  });

  /* ---------- Nombres del equipo (primera vez y en Equipo) ---------- */
  const llenarNombres = (form, forzar = false) => {
    if (!forzar && form.dataset.sucio) return;   // no borrar lo que están escribiendo
    delete form.dataset.sucio;
    $("[data-nombres]", form).innerHTML = [0, 1, 2].map((i) => `
      <label class="campo">
        <span class="campo__nombre">${["Primero", "Segundo", "Tercero"][i]}</span>
        <input type="text" name="nombre" maxlength="30" autocomplete="off" autocapitalize="words" value="${esc(equipo[i] || "")}" placeholder="Nombre o apodo">
      </label>`).join("");
  };

  const guardarNombres = async (form) => {
    const nombres = $$("input[name=nombre]", form).map((i) => i.value.trim().replace(/\s+/g, " "));
    const error = $(".entrar__error", form);
    if (nombres.some((n) => !n)) { error.textContent = "Escribe los tres nombres."; return false; }
    if (new Set(nombres.map((n) => n.toLowerCase())).size < 3) { error.textContent = "Los nombres se repiten. Usen un apodo o la inicial del apellido."; return false; }
    error.textContent = "";
    const ok = await ocupado($("button[type=submit]", form), () => guardarOps([{ accion: "equipo", nombres }]));
    if (ok) delete form.dataset.sucio;
    return ok;
  };

  for (const form of [$("#form-nombres-inicio"), $("#form-nombres")]) {
    form.addEventListener("input", () => { form.dataset.sucio = "1"; });
  }
  $("#form-nombres-inicio").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (await guardarNombres(e.currentTarget)) siguientePaso();
  });
  $("#form-nombres").addEventListener("submit", async (e) => {
    e.preventDefault();
    if (await guardarNombres(e.currentTarget)) avisar("Nombres guardados ✅");
  });

  /* ---------- ¿Quién eres? ---------- */
  const pintarQuien = () => {
    $("#quien-botones").innerHTML = [0, 1, 2].map((i) => `
      <button class="quien" type="button" data-yo="${i}">
        <span class="quien__inicial" aria-hidden="true">${esc(nombre(i).charAt(0).toUpperCase())}</span>${esc(nombre(i))}
      </button>`).join("");
  };
  $("#quien-botones").addEventListener("click", (e) => {
    const b = e.target.closest("[data-yo]");
    if (!b) return;
    yo = Number(b.dataset.yo);
    guardar(GUARDA.yo, String(yo));
    mostrarVista("app");
  });

  /* ======================= LA AGENDA ======================= */
  const TITULOS = { citas: "Citas", dinero: "Dinero", clientes: "Clientes", equipo: "Equipo" };

  const marcarNav = () => {
    for (const b of $$(".ag-nav__btn")) {
      if (b.dataset.tab === tab) b.setAttribute("aria-current", "page");
      else b.removeAttribute("aria-current");
    }
  };

  const cambiarTab = (nuevo) => {
    tab = TITULOS[nuevo] ? nuevo : "citas";
    history.replaceState(null, "", tab === "citas" ? location.pathname : `#${tab}`);
    marcarNav();
    pintar();
    asegurar();
    /* Al abrir Clientes se revisa si los otros guardaron alguno */
    if (tab === "clientes" && clientesCargados && !cargando) traer([], { callado: true, conClientes: true }).then((ok) => { if (ok) pintar(); });
    scrollTo({ top: 0 });
  };
  $(".ag-nav").addEventListener("click", (e) => {
    const b = e.target.closest("[data-tab]");
    if (b) cambiarTab(b.dataset.tab);
  });

  /* ---------- Dibujar todo lo que se ve ---------- */
  const pintar = () => {
    if ($("#v-app").hidden) return;
    $("#saludo").textContent = yo === null ? "" : `Hola, ${nombre(yo)}`;
    $("#ag-titulo").textContent = TITULOS[tab];
    $("#ag-hoy").textContent = fechaLarga(hoyISO());
    for (const id of Object.keys(TITULOS)) $(`#t-${id}`).hidden = id !== tab;
    pintarAcciones();
    if (tab === "citas") pintarCitas();
    if (tab === "dinero") pintarDinero();
    if (tab === "clientes") pintarClientes();
    if (tab === "equipo") pintarEquipo();
  };

  const pintarAcciones = () => {
    $("#ag-acciones").innerHTML = tab === "citas"
      ? `<button class="btn btn--wa ag-nueva" type="button" data-nueva-cita>${icono("i-mas")}Cita</button>`
      : tab === "clientes"
        ? `<button class="btn btn--wa ag-nueva" type="button" data-nuevo-cliente>${icono("i-mas")}Cliente</button>`
      : tab === "dinero"
        ? `<button class="btn btn--wa ag-nueva" type="button" data-nuevo-mov="entrada">${icono("i-mas")}Entró</button>
           <button class="btn ag-nueva ag-nueva--gasto" type="button" data-nuevo-mov="gasto">${icono("i-menos")}Gasto</button>`
        : "";
  };

  /* Cuadritos de resumen: nombre, número y una nota chiquita */
  const tiles = (lista) => {
    const ul = $("#ag-resumen");
    ul.hidden = !lista.length;
    ul.innerHTML = lista.map((t) => `
      <li${t.ojo ? ` class="ag-resumen__ojo"` : ""}><span>${esc(t.nombre)}</span><strong>${esc(t.valor)}</strong>${t.nota ? `<small>${esc(t.nota)}</small>` : ""}</li>`).join("");
  };

  /* ======================= CITAS ======================= */
  const pintarFiltro = () => {
    const ops = [["todos", "Todos"], ...[0, 1, 2].map((i) => [i, nombre(i)])];
    $("#filtro").innerHTML = ops.map(([v, texto]) => `
      <button class="chip" type="button" data-filtro="${v}" aria-pressed="${filtro === v}">${esc(texto)}${v === yo ? ` <small>(tú)</small>` : ""}</button>`).join("");
  };
  $("#filtro").addEventListener("click", (e) => {
    const b = e.target.closest("[data-filtro]");
    if (!b) return;
    filtro = b.dataset.filtro === "todos" ? "todos" : Number(b.dataset.filtro);
    pintar();
  });

  const pintarCitas = () => {
    const hoy = hoyISO();
    const en7 = sumarDias(hoy, 6);
    const deHoy = vivas(citasDe((c) => c.fecha === hoy));
    const semana = vivas(citasDe((c) => c.fecha >= hoy && c.fecha <= en7));
    const porConfirmar = citasDe((c) => c.tipo === "trabajo" && c.estado === "pendiente" && c.fecha >= hoy);
    const porCobrar = semana.filter((c) => c.tipo === "trabajo" && c.estado !== "terminada");
    tiles([
      { nombre: "Hoy", valor: String(deHoy.length), nota: deHoy.length === 1 ? "cita" : "citas" },
      { nombre: "Próximos 7 días", valor: String(semana.length), nota: semana.length === 1 ? "cita" : "citas" },
      { nombre: "Por confirmar", valor: String(porConfirmar.length), nota: porConfirmar.length === 1 ? "trabajo" : "trabajos", ojo: porConfirmar.length > 0 },
      { nombre: "Por cobrar", valor: pesos(precioCitas(porCobrar)), nota: "en 7 días" },
    ]);
    pintarFiltro();
    for (const b of $$(".segmento__btn")) {
      const activo = b.id === `tab-${vistaCitas}`;
      b.setAttribute("aria-selected", activo);
      b.tabIndex = activo ? 0 : -1;
    }
    $("#vista-calendario").hidden = vistaCitas !== "calendario";
    $("#vista-lista").hidden = vistaCitas !== "lista";
    if (vistaCitas === "calendario") { pintarCalendario(); pintarDia(); }
    else pintarLista();
  };

  /* ---------- Calendario / Próximas ---------- */
  const elegirVista = (v) => { vistaCitas = v; pintar(); };
  $("#tab-calendario").addEventListener("click", () => elegirVista("calendario"));
  $("#tab-lista").addEventListener("click", () => elegirVista("lista"));
  $(".segmento").addEventListener("keydown", (e) => {
    if (!["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    elegirVista(vistaCitas === "calendario" ? "lista" : "calendario");
    $(`#tab-${vistaCitas}`).focus();
  });

  /* ---------- Calendario del mes ---------- */
  const pintarCalendario = () => {
    const [a, m] = mesCal.split("-").map(Number);
    const hueco = (new Date(a, m - 1, 1).getDay() + 6) % 7;   // la semana empieza en lunes
    const diasMes = new Date(a, m, 0).getDate();
    const hoy = hoyISO();
    $("#cal-mes").textContent = nombreMes(mesCal);
    let html = "<span></span>".repeat(hueco);
    for (let d = 1; d <= diasMes; d++) {
      const iso = `${mesCal}-${dos(d)}`;
      const lista = vivas(citasDe((c) => c.fecha === iso));
      const porConfirmar = lista.some((c) => c.tipo === "trabajo" && c.estado === "pendiente");
      const clases = ["cal__dia", iso < hoy && "cal__dia--pasado", iso === hoy && "cal__dia--hoy", iso === diaVisto && "cal__dia--visto"].filter(Boolean).join(" ");
      html += `
        <button class="${clases}" type="button" data-dia="${iso}" aria-pressed="${iso === diaVisto}"
          aria-label="${esc(fechaLarga(iso))}${lista.length ? `, ${plural(lista.length, "cita", "citas")}` : ""}">
          <span class="cal__num">${d}</span>
          ${lista.length ? `<span class="cal__marca${porConfirmar ? " cal__marca--pendiente" : ""}">${lista.length}</span>` : ""}
        </button>`;
    }
    const dias = $("#cal-dias");
    dias.innerHTML = html;
    dias.classList.toggle("cal__dias--cargando", !meses.get(mesCal)?.cargado);
  };

  $(".cal").addEventListener("click", (e) => {
    const flecha = e.target.closest("[data-mes]");
    if (flecha) {
      mesCal = sumarMes(mesCal, Number(flecha.dataset.mes));
      diaVisto = mesCal === mesDe(hoyISO()) ? hoyISO() : `${mesCal}-01`;
      pintar();
      asegurar();
      return;
    }
    if (e.target.closest("[data-ir-hoy]")) {
      diaVisto = hoyISO();
      mesCal = mesDe(diaVisto);
      pintar();
      asegurar();
      return;
    }
    const dia = e.target.closest("[data-dia]");
    if (dia) {
      diaVisto = dia.dataset.dia;
      pintar();
      /* En el celular, si la lista del día quedó muy abajo, se baja hasta ella */
      const caja = $(".dia");
      if (caja.getBoundingClientRect().top > innerHeight - 140) caja.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  });

  /* ---------- Tarjeta de una cita ---------- */
  const mensajeCliente = (c) => {
    const quien = c.cliente ? ` ${c.cliente.split(" ")[0]}` : "";
    if (c.estado === "terminada") return `¡Gracias${quien} por tu confianza! Si te gustó el trabajo, recomiéndanos con tus vecinos 🙌\n— La Cuadrilla`;
    return [
      `Hola${quien}, te confirmamos tu cita con La Cuadrilla ✅`,
      c.titulo,
      `${mayuscula(fechaLarga(c.fecha))}${c.hora ? ` a las ${hora12(c.hora)}` : ""}`,
      c.direccion ? `📍 ${c.direccion}` : "",
      "Pagas al terminar. ¡Ahí nos vemos!",
    ].filter(Boolean).join("\n");
  };

  const quienesTexto = (c) => (c.quienes?.length ? unir(c.quienes.map(nombre)) : "Sin asignar");

  const tarjeta = (c) => {
    const trabajo = c.tipo === "trabajo";
    const tel = trabajo ? telCompleto(c.tel) : "";
    const cobro = c.cobro ? buscarMov(c.cobro) : null;
    const [num, ampm] = c.hora ? hora12(c.hora).split(" ") : ["", ""];
    const boton = (accion, texto, ico = "i-palomita") =>
      `<button class="cita__accion cita__accion--fuerte" type="button" data-accion="${accion}" data-id="${c.id}">${icono(ico)}${texto}</button>`;
    const principal = trabajo
      ? c.estado === "pendiente" ? boton("confirmar", "Confirmar")
        : c.estado === "confirmada" ? boton("cobrar", "Terminar y cobrar", "i-dinero")
        : c.estado === "terminada" && !c.cobro ? boton("cobrar", "Apuntar cobro", "i-dinero") : ""
      : c.estado === "pendiente" ? boton("hecho", "Hecho") : "";
    const estado = ESTADOS[c.tipo]?.[c.estado] || c.estado;
    return `
      <li class="cita cita--${c.estado} cita--${c.tipo}">
        <div class="cita__hora">
          ${c.hora ? `<span>${num}</span><small>${ampm}</small>` : trabajo ? `<small>Sin<br>hora</small>` : icono("i-nota")}
        </div>
        <div class="cita__cuerpo">
          <div class="cita__arriba">
            <h3 class="cita__servicio">${esc(c.titulo)}</h3>
            ${trabajo && c.precio ? `<span class="cita__precio">${pesos(c.precio)}</span>` : ""}
          </div>
          <p class="cita__meta">
            <span class="estado estado--${c.estado}">${esc(estado)}</span>
            ${trabajo ? "" : `<span class="estado estado--personal">Personal</span>`}
            <span class="cita__quienes">${icono("i-equipo")}${esc(quienesTexto(c))}</span>
          </p>
          ${trabajo && c.cliente ? `<p class="cita__dato"><strong>${esc(c.cliente)}</strong></p>` : ""}
          ${trabajo && (c.zona || c.direccion) ? `<p class="cita__dato">${icono("i-pin")}<span>${c.zona ? `<strong>${esc(c.zona)}</strong>${c.direccion ? " · " : ""}` : ""}${esc(c.direccion || "")}</span></p>` : ""}
          ${c.notas ? `<p class="cita__notas">${esc(c.notas)}</p>` : ""}
          ${cobro ? `<p class="cita__cobro">${icono("i-palomita")}Cobrado ${pesos(cobro.monto)} · lo tiene ${esc(nombre(cobro.quien))}</p>` : ""}
          <div class="cita__acciones">
            ${principal}
            ${tel && c.estado !== "cancelada" ? `<a class="cita__accion" href="${esc(linkWhatsApp(mensajeCliente(c), tel))}" target="_blank" rel="noopener" aria-label="WhatsApp a ${esc(c.cliente || "cliente")}">${icono("i-wa")}<span>WhatsApp</span></a>` : ""}
            ${tel ? `<a class="cita__accion" href="tel:+${tel}" aria-label="Llamar a ${esc(c.cliente || "cliente")}">${icono("i-tel")}<span>Llamar</span></a>` : ""}
            ${trabajo && c.direccion ? `<a class="cita__accion" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([c.direccion, c.zona].filter(Boolean).join(", "))}" target="_blank" rel="noopener">${icono("i-pin")}<span>Mapa</span></a>` : ""}
            <button class="cita__accion" type="button" data-accion="editar" data-id="${c.id}" aria-label="Editar ${esc(c.titulo)}">${icono("i-lapiz")}<span>Editar</span></button>
          </div>
        </div>
      </li>`;
  };

  /* ---------- Citas del día escogido ---------- */
  const pintarDia = () => {
    const lista = citasDe((c) => c.fecha === diaVisto);
    const activas = vivas(lista);
    const esHoy = diaVisto === hoyISO();
    const cargado = meses.get(mesDe(diaVisto))?.cargado;
    $("#dia-titulo").textContent = esHoy ? `Hoy, ${fechaLarga(diaVisto)}` : mayuscula(fechaLarga(diaVisto));
    const dineroDia = precioCitas(activas);
    $("#dia-cuenta").textContent = activas.length ? `${plural(activas.length, "cita", "citas")}${dineroDia ? ` · ${pesos(dineroDia)}` : ""}` : "";
    $("#dia-citas").innerHTML = lista.length ? lista.map(tarjeta).join("")
      : `<li class="vacio"><p>${!cargado ? "Cargando…" : `<strong>Día libre.</strong> No hay nada apuntado${filtro === "todos" ? "" : ` para ${esc(nombre(filtro))}`}.`}</p></li>`;

    const texto = activas.length
      ? [`📅 ${mayuscula(fechaLarga(diaVisto))}`, "", ...activas.map((c) => [
        c.hora ? hora12(c.hora) : "", c.titulo, c.cliente, c.zona, c.direccion,
        c.tipo === "trabajo" && c.precio ? pesos(c.precio) : "",
        c.quienes?.length ? `van ${quienesTexto(c)}` : "",
      ].filter(Boolean).join(" · "))].join("\n")
      : `📅 ${mayuscula(fechaLarga(diaVisto))}: no hay nada apuntado.`;
    $("#dia-compartir").href = `https://wa.me/?text=${encodeURIComponent(texto)}`;
  };

  /* ---------- Lista de próximas (y pasadas) ---------- */
  const porDias = (lista, nuevasPrimero = false) => {
    const ordenada = [...lista].sort(ordenar);
    if (nuevasPrimero) ordenada.reverse();
    const grupos = new Map();
    for (const c of ordenada) {
      if (!grupos.has(c.fecha)) grupos.set(c.fecha, []);
      grupos.get(c.fecha).push(c);
    }
    const hoy = hoyISO();
    const manana = sumarDias(hoy, 1);
    return [...grupos.entries()].map(([iso, citas]) => {
      const titulo = iso === hoy ? `Hoy · ${fechaLarga(iso)}` : iso === manana ? `Mañana · ${fechaLarga(iso)}` : mayuscula(fechaLarga(iso));
      const dineroDia = precioCitas(vivas(citas));
      return `
        <section class="grupo-dia">
          <h3 class="grupo-dia__titulo">${esc(titulo)}${dineroDia ? `<span>${pesos(dineroDia)}</span>` : ""}</h3>
          <ol class="citas" role="list">${citas.map(tarjeta).join("")}</ol>
        </section>`;
    }).join("");
  };

  const pintarLista = () => {
    const hoy = hoyISO();
    const proximas = vivas(citasDe((c) => c.fecha >= hoy));
    $("#lista-citas").innerHTML = proximas.length ? porDias(proximas)
      : `<p class="vacio"><strong>No hay nada apuntado</strong> de hoy en adelante${filtro === "todos" ? "" : ` para ${esc(nombre(filtro))}`}.</p>`;
    const boton = $("#ver-pasadas");
    boton.setAttribute("aria-expanded", verPasadas);
    boton.textContent = verPasadas ? "Ocultar lo pasado" : "Ver lo de los últimos 2 meses";
    const caja = $("#lista-pasadas");
    caja.hidden = !verPasadas;
    if (verPasadas) {
      const desde = `${sumarMes(mesDe(hoy), -2)}-01`;
      const pasadas = citasDe((c) => c.fecha < hoy && c.fecha >= desde);
      caja.innerHTML = `<h2 class="dia__titulo">Lo pasado</h2>` + (pasadas.length ? porDias(pasadas, true) : `<p class="vacio">No hay nada en los últimos 2 meses.</p>`);
    }
  };
  $("#ver-pasadas").addEventListener("click", () => {
    verPasadas = !verPasadas;
    pintar();
    asegurar();
  });

  /* ---------- Botones de las tarjetas y de "nuevo" ---------- */
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-nueva-cita]")) { abrirCita(null, vistaCitas === "calendario" ? diaVisto : hoyISO()); return; }
    if (e.target.closest("[data-nuevo-cliente]")) { abrirCliente(null); return; }
    const mov = e.target.closest("[data-nuevo-mov]");
    if (mov) { abrirMov(null, { tipo: mov.dataset.nuevoMov }); return; }
    const b = e.target.closest("[data-accion][data-id]");
    if (!b) return;
    const c = buscarCita(b.dataset.id);
    if (!c) return;
    const accion = b.dataset.accion;
    if (accion === "editar") abrirCita(c);
    else if (accion === "cobrar") abrirCobro(c);
    else if (accion === "confirmar") cambiarEstado(c, "confirmada", "Cita confirmada ✅");
    else if (accion === "hecho") cambiarEstado(c, "terminada", "¡Listo! ✅");
  });

  const cambiarEstado = async (c, estado, aviso) => {
    if (await guardarOps([{ accion: "guardar", tipo: "cita", item: { ...c, estado } }])) avisar(aviso);
  };

  /* ======================= HOJA: CITA ======================= */
  const hojaCita = $("#hoja-cita");
  const fc = {
    servicio: $("#c-servicio"), titulo: $("#c-titulo"), campoTitulo: $("#c-campo-titulo"), nombreTitulo: $("#c-titulo-nombre"),
    fecha: $("#c-fecha"), hora: $("#c-hora"), precio: $("#c-precio"), cliente: $("#c-cliente"), tel: $("#c-tel"),
    direccion: $("#c-direccion"), notas: $("#c-notas"), error: $("#cita-error"), borrar: $("#cita-borrar"),
    zona: $("#c-zona"), guardarCliente: $("#c-guardar-cliente"), campoGuardar: $("#c-campo-guardar"),
  };
  let citaEditada = null;

  /* Servicios de la lista de precios (script.js) para escoger rápido */
  const servicios = [...SERVICIOS, ...SERVICIOS_DIGITAL];
  fc.servicio.innerHTML = `<option value="">Escoge el servicio…</option>`
    + agrupar(servicios).map(([cat, lista]) => `<optgroup label="${esc(cat)}">${lista.map((s) =>
      `<option value="${esc(s.servicio)}">${esc(s.servicio)}</option>`).join("")}</optgroup>`).join("")
    + `<option value="${OTRO}">Otro (escribirlo)</option>`;
  $("#horas-sugeridas").innerHTML = HORARIO.horas.map((h) => `<option value="${hora24(h)}">${hora12(h)}</option>`).join("");

  const tipoCita = () => $("input[name=c-tipo]:checked", hojaCita)?.value || "trabajo";

  const casillasPersonas = (lugar, nombreCampo, tipo, marcadas) => {
    lugar.innerHTML = [0, 1, 2].map((i) => `
      <label class="opcion"><input type="${tipo}" name="${nombreCampo}" value="${i}"${marcadas.includes(i) ? " checked" : ""}><span>${esc(nombre(i))}</span></label>`).join("");
  };

  const pintarEstados = (actual) => {
    const tipo = tipoCita();
    /* "Terminada" de un trabajo se pone con "Terminar y cobrar"; aquí solo sale si ya lo estaba */
    const lista = Object.entries(ESTADOS[tipo]).filter(([v]) => tipo === "personal" || v !== "terminada" || citaEditada?.estado === "terminada");
    $("#c-estados").innerHTML = lista.map(([v, texto]) => `
      <label class="opcion opcion--${v}"><input type="radio" name="c-estado" value="${v}"${v === actual ? " checked" : ""}><span>${esc(texto)}</span></label>`).join("");
    if (!$("input[name=c-estado]:checked", hojaCita)) $("input[name=c-estado]", hojaCita).checked = true;
  };

  const ajustarCita = () => {
    const tipo = tipoCita();
    for (const el of $$("[data-solo=trabajo]", hojaCita)) el.hidden = tipo !== "trabajo";
    fc.campoTitulo.hidden = tipo === "trabajo" && fc.servicio.value !== OTRO;
    fc.nombreTitulo.textContent = tipo === "trabajo" ? "¿Qué servicio?" : "¿Qué hay que hacer?";
    fc.titulo.placeholder = tipo === "trabajo" ? "Ej. lavar tinaco" : "Ej. dentista, comprar material, pagar la luz";
    $("#c-quienes-nombre").textContent = tipo === "trabajo" ? "¿Quién va?" : "¿De quién es?";
    const estado = $("input[name=c-estado]:checked", hojaCita)?.value;
    pintarEstados(ESTADOS[tipo][estado] ? estado : "pendiente");
    revisarClienteNuevo();
  };

  /* Cliente guardado: al escoger su nombre (o escribir su número) se llena lo demás */
  const llenarDesdeCliente = (k) => {
    if (!fc.cliente.value.trim()) fc.cliente.value = k.nombre;
    if (!fc.tel.value.trim()) fc.tel.value = telBonito(k.tel);
    if (!fc.zona.value.trim()) fc.zona.value = k.zona;
    if (!fc.direccion.value.trim()) fc.direccion.value = k.direccion;
    marcarZonas();
  };
  /* Número nuevo → se ofrece guardarlo en Clientes */
  const revisarClienteNuevo = () => {
    const tel = fc.tel.value.replace(/\D/g, "");
    fc.campoGuardar.hidden = !clientesCargados || tipoCita() !== "trabajo" || tel.length < 10 || clientes.some((k) => mismoTel(k.tel, tel));
  };
  const buscarPorNombre = () => {
    const k = fc.cliente.value.trim() && clientes.find((x) => x.nombre && normal(x.nombre) === normal(fc.cliente.value));
    if (k) llenarDesdeCliente(k);
    revisarClienteNuevo();
  };
  fc.cliente.addEventListener("change", buscarPorNombre);
  /* Escogido de la lista de sugerencias (no mientras se escribe letra por letra) */
  fc.cliente.addEventListener("input", (e) => { if (!e.inputType || e.inputType === "insertReplacementText") buscarPorNombre(); });
  fc.tel.addEventListener("input", revisarClienteNuevo);
  fc.tel.addEventListener("change", () => {
    const k = clientes.find((x) => mismoTel(x.tel, fc.tel.value));
    if (k) llenarDesdeCliente(k);
    revisarClienteNuevo();
  });

  for (const r of $$("input[name=c-tipo]", hojaCita)) r.addEventListener("change", ajustarCita);
  fc.servicio.addEventListener("change", () => {
    const s = servicios.find((x) => x.servicio === fc.servicio.value);
    if (s && tienePrecio(s) && !fc.precio.value) fc.precio.value = s.precio;
    ajustarCita();
    if (fc.servicio.value === OTRO) fc.titulo.focus();
  });
  /* Si una terminada pasa a otro estado, se avisa que se quita su cobro */
  $("#c-estados").addEventListener("change", () => {
    const estado = $("input[name=c-estado]:checked", hojaCita)?.value;
    const cobro = citaEditada?.cobro && buscarMov(citaEditada.cobro);
    fc.error.textContent = citaEditada?.estado === "terminada" && estado !== "terminada" && cobro
      ? `Ojo: al guardar se quita el cobro de ${pesos(cobro.monto)} de Dinero.` : "";
  });

  const abrirCita = (c, fecha = null, cliente = null) => {
    citaEditada = c;
    $("#cita-titulo").textContent = c ? "Editar" : "Nueva cita";
    const tipo = c?.tipo || "trabajo";
    $(`input[name=c-tipo][value=${tipo}]`, hojaCita).checked = true;
    const s = c && tipo === "trabajo" ? servicios.find((x) => x.servicio === c.titulo) : null;
    fc.servicio.value = !c ? "" : s ? s.servicio : tipo === "trabajo" ? OTRO : "";
    fc.titulo.value = c && !s ? c.titulo : "";
    fc.fecha.value = c?.fecha || fecha || hoyISO();
    fc.hora.value = c?.hora || "";
    fc.precio.value = c?.precio ?? "";
    fc.cliente.value = c?.cliente || "";
    fc.tel.value = c?.tel || "";
    fc.direccion.value = c?.direccion || "";
    fc.zona.value = c?.zona || "";
    fc.notas.value = c?.notas || "";
    fc.guardarCliente.checked = true;
    if (cliente) llenarDesdeCliente(cliente);
    pintarSugerencias();
    casillasPersonas($("#c-quienes"), "c-quien", "checkbox", c ? c.quienes || [] : yo === null ? [] : [yo]);
    pintarEstados(c?.estado || "pendiente");
    ajustarCita();
    fc.error.textContent = "";
    fc.borrar.hidden = !c;
    hojaCita.showModal();
    $(".hoja__cuerpo", hojaCita).scrollTop = 0;
  };

  $("#form-cita").addEventListener("submit", async (e) => {
    e.preventDefault();
    const tipo = tipoCita();
    const escrito = tipo === "personal" || fc.servicio.value === OTRO;
    const titulo = (escrito ? fc.titulo.value : fc.servicio.value).trim();
    if (!titulo) {
      fc.error.textContent = tipo === "trabajo" ? "Escoge el servicio (o escríbelo en Otro)." : "Escribe qué hay que hacer.";
      (escrito ? fc.titulo : fc.servicio).focus();
      return;
    }
    if (!fc.fecha.value) { fc.error.textContent = "Escoge el día."; fc.fecha.focus(); return; }
    const precio = fc.precio.value === "" ? null : Math.round(Number(fc.precio.value));
    if (tipo === "trabajo" && precio !== null && !(precio >= 0)) { fc.error.textContent = "El precio debe ser un número."; fc.precio.focus(); return; }

    const estado = $("input[name=c-estado]:checked", hojaCita)?.value || "pendiente";
    const item = {
      id: citaEditada?.id || nuevoId(),
      tipo,
      fecha: fc.fecha.value,
      hora: fc.hora.value ? hora24(fc.hora.value) : "",
      titulo,
      quienes: $$("input[name=c-quien]:checked", hojaCita).map((i) => Number(i.value)),
      cliente: tipo === "trabajo" ? fc.cliente.value.trim() : "",
      tel: tipo === "trabajo" ? fc.tel.value.replace(/\D/g, "") : "",
      direccion: tipo === "trabajo" ? fc.direccion.value.trim() : "",
      zona: tipo === "trabajo" ? normalizarZona(fc.zona.value) : "",
      precio: tipo === "trabajo" ? precio : null,
      notas: fc.notas.value.trim(),
      estado,
      cobro: citaEditada?.cobro || null,
      autor: citaEditada?.autor ?? yo,
    };
    const ops = [{ accion: "guardar", tipo: "cita", item, ...(citaEditada ? { mesAntes: mesDe(citaEditada.fecha) } : {}) }];
    /* Ya no está terminada: se quita su cobro de Dinero */
    if (item.cobro && estado !== "terminada") {
      const cobro = buscarMov(item.cobro);
      if (cobro) ops.push({ accion: "borrar", tipo: "mov", id: cobro.id, mes: mesDe(cobro.fecha) });
      item.cobro = null;
    }
    /* Número nuevo: también se guarda en Clientes */
    revisarClienteNuevo();
    const clienteNuevo = tipo === "trabajo" && !fc.campoGuardar.hidden && fc.guardarCliente.checked
      ? { id: nuevoId(), nombre: item.cliente, tel: item.tel, zona: item.zona, direccion: item.direccion, notas: "", autor: yo } : null;
    if (clienteNuevo) ops.push({ accion: "guardar", tipo: "cliente", item: clienteNuevo });
    const nueva = !citaEditada;
    if (!(await ocupado($(".hoja__guardar", hojaCita), () => guardarOps(ops)))) return;
    hojaCita.close();
    /* Que se vea donde quedó */
    diaVisto = item.fecha;
    mesCal = mesDe(item.fecha);
    vistaCitas = "calendario";
    if (tab !== "citas") cambiarTab("citas");
    pintar();
    asegurar();
    avisar(!nueva ? "Cambios guardados ✅" : clienteNuevo ? "Apuntada ✅ y cliente guardado" : "Apuntada ✅");
  });

  fc.borrar.addEventListener("click", async () => {
    const c = citaEditada;
    if (!c) return;
    const cobro = c.cobro && buscarMov(c.cobro);
    if (!confirm(`¿Borrar "${c.titulo}" del ${fechaLarga(c.fecha)}?${cobro ? `\nTambién se borra su cobro de ${pesos(cobro.monto)} en Dinero.` : ""}`)) return;
    const ops = [{ accion: "borrar", tipo: "cita", id: c.id, mes: mesDe(c.fecha) }];
    if (cobro) ops.push({ accion: "borrar", tipo: "mov", id: cobro.id, mes: mesDe(cobro.fecha) });
    if (await guardarOps(ops)) { hojaCita.close(); avisar("Borrada"); }
  });

  /* ======================= HOJA: TERMINAR Y COBRAR ======================= */
  const hojaCobro = $("#hoja-cobro");
  let citaCobro = null;

  const abrirCobro = (c) => {
    citaCobro = c;
    const anterior = c.cobro && buscarMov(c.cobro);
    $("#cobro-cita").textContent = [c.titulo, c.cliente, mayuscula(fechaLarga(c.fecha))].filter(Boolean).join(" · ");
    $("#cobro-monto").value = anterior ? anterior.monto : c.precio ?? "";
    const quien = anterior ? anterior.quien : yo ?? c.quienes?.[0] ?? 0;
    casillasPersonas($("#cobro-quien"), "cobro-quien", "radio", [quien]);
    $("#cobro-error").textContent = "";
    hojaCobro.showModal();
  };

  $("#form-cobro").addEventListener("submit", async (e) => {
    e.preventDefault();
    const c = citaCobro;
    if (!c) return;
    const valor = $("#cobro-monto").value;
    const monto = valor === "" ? 0 : Math.round(Number(valor));
    if (!(monto >= 0)) { $("#cobro-error").textContent = "Escribe cuánto se cobró (solo números)."; return; }
    const quien = Number($("input[name=cobro-quien]:checked", hojaCobro)?.value ?? yo ?? 0);
    const anterior = c.cobro && buscarMov(c.cobro);
    const ops = [];
    let cobro = null;
    if (monto > 0) {
      const hoy = hoyISO();
      const mov = {
        id: anterior?.id || nuevoId(),
        tipo: "entrada",
        fecha: anterior?.fecha || (c.fecha > hoy ? hoy : c.fecha),
        monto,
        concepto: [c.titulo, c.cliente].filter(Boolean).join(" · ").slice(0, 80),
        categoria: "Servicio",
        quien,
        para: null,
        citaId: c.id,
        notas: anterior?.notas || "",
        autor: anterior?.autor ?? yo,
      };
      ops.push({ accion: "guardar", tipo: "mov", item: mov });
      cobro = mov.id;
    } else if (anterior) {
      ops.push({ accion: "borrar", tipo: "mov", id: anterior.id, mes: mesDe(anterior.fecha) });
    }
    ops.push({ accion: "guardar", tipo: "cita", item: { ...c, estado: "terminada", cobro } });
    if (!(await ocupado($(".hoja__guardar", hojaCobro), () => guardarOps(ops)))) return;
    hojaCobro.close();
    avisar(monto > 0 ? `Terminada · ${pesos(monto)} apuntado en Dinero ✅` : "Terminada ✅");
  });

  /* ======================= DINERO ======================= */
  const movsDelMes = () => (meses.get(mesDinero)?.movimientos || []).slice()
    .sort((a, b) => b.fecha.localeCompare(a.fecha) || (b.cambio || 0) - (a.cambio || 0));

  /* Cuentas entre los tres (si lo que quedó del mes se reparte parejo):
     - "tiene" = lo que cobró − lo que pagó de gastos − lo que pasó a otro + lo que le pasaron
     - a cada uno le toca la tercera parte de lo que quedó (entradas − gastos)
     - si tiene más de lo que le toca, entrega la diferencia; si tiene menos, le toca recibir */
  const cuentas = (movs) => {
    const entradas = movs.filter((m) => m.tipo === "entrada");
    const gastos = movs.filter((m) => m.tipo === "gasto");
    const pases = movs.filter((m) => m.tipo === "pase");
    const quedo = suma(entradas) - suma(gastos);
    const parte = quedo / 3;
    const personas = [0, 1, 2].map((i) => {
      const tiene = suma(entradas.filter((m) => m.quien === i)) - suma(gastos.filter((m) => m.quien === i))
        - suma(pases.filter((m) => m.quien === i)) + suma(pases.filter((m) => m.para === i));
      return { i, tiene, saldo: tiene - parte };
    });
    /* Quién le pasa a quién para quedar parejos (con tres, máximo 2 pases) */
    const entregan = personas.filter((p) => p.saldo >= 1).map((p) => ({ ...p, resta: p.saldo }));
    const reciben = personas.filter((p) => p.saldo <= -1).map((p) => ({ ...p, resta: -p.saldo }));
    const sugeridos = [];
    for (const r of reciben) {
      for (const d of entregan) {
        const monto = Math.min(r.resta, d.resta);
        if (monto < 1) continue;
        sugeridos.push({ de: d.i, para: r.i, monto: Math.round(monto) });
        r.resta -= monto;
        d.resta -= monto;
      }
    }
    return { entradas: suma(entradas), gastos: suma(gastos), quedo, parte, personas, sugeridos };
  };

  const pintarDinero = () => {
    const movs = movsDelMes();
    const cargado = meses.get(mesDinero)?.cargado;
    const cu = cuentas(movs);
    const citasMes = (meses.get(mesDinero)?.citas || []).filter((c) => c.tipo === "trabajo" && ["pendiente", "confirmada"].includes(c.estado) && c.precio);
    tiles([
      { nombre: "Entró", valor: pesos(cu.entradas) },
      { nombre: "Salió", valor: pesos(cu.gastos) },
      { nombre: "Quedó", valor: dinero(cu.quedo), ojo: true },
      { nombre: "Falta cobrar", valor: pesos(suma(citasMes, "precio")), nota: plural(citasMes.length, "cita", "citas") + " del mes" },
    ]);
    $("#dinero-mes").textContent = nombreMes(mesDinero);
    $("[data-mes-dinero='0']").hidden = mesDinero === mesDe(hoyISO());

    if (!cargado) {
      for (const id of ["#cuentas", "#categorias", "#lista-movs"]) $(id).innerHTML = `<p class="vacio">Cargando…</p>`;
      return;
    }

    /* Cuentas entre los tres */
    $("#cuentas").innerHTML = !movs.length ? `<p class="vacio">Sin movimientos en ${esc(nombreMes(mesDinero))}.</p>` : `
      <p class="caja__texto">Quedó <strong>${dinero(cu.quedo)}</strong> → <strong>${dinero(cu.parte)} para cada uno</strong> si se reparte parejo.</p>
      <ul class="cuentas" role="list">
        ${cu.personas.map((p) => {
          const estado = p.saldo >= 1 ? `<span class="cuenta__estado cuenta__estado--entrega">Entrega ${pesos(Math.round(p.saldo))}</span>`
            : p.saldo <= -1 ? `<span class="cuenta__estado cuenta__estado--recibe">Le toca ${pesos(Math.round(-p.saldo))}</span>`
            : `<span class="cuenta__estado cuenta__estado--ok">${icono("i-palomita")}Al corriente</span>`;
          return `
          <li class="cuenta">
            <span class="cuenta__nombre">${esc(nombre(p.i))}${p.i === yo ? ` <small>(tú)</small>` : ""}</span>
            <span class="cuenta__tiene">${p.tiene < 0 ? `Puso ${pesos(Math.round(-p.tiene))}` : `Tiene ${pesos(Math.round(p.tiene))}`}</span>
            ${estado}
          </li>`;
        }).join("")}
      </ul>
      ${cu.sugeridos.length ? `
        <p class="caja__sub">Para quedar parejos:</p>
        <ul class="pases" role="list">
          ${cu.sugeridos.map((p) => `
            <li class="pase">
              <span><strong>${esc(nombre(p.de))}</strong> le pasa <strong>${pesos(p.monto)}</strong> a <strong>${esc(nombre(p.para))}</strong></span>
              <button class="cita__accion" type="button" data-pase="${p.de},${p.para},${p.monto}">${icono("i-palomita")}Ya se pasó</button>
            </li>`).join("")}
        </ul>` : ""}
      <p class="nota-pie">"Tiene" es lo que cobró menos lo que pagó de gastos, contando los pases entre ustedes.</p>`;

    /* ¿En qué se fue? Gastos por tipo, del mayor al menor */
    const porCategoria = new Map();
    for (const m of movs.filter((x) => x.tipo === "gasto")) porCategoria.set(m.categoria || "Otro", (porCategoria.get(m.categoria || "Otro") || 0) + m.monto);
    const cats = [...porCategoria.entries()].sort((a, b) => b[1] - a[1]);
    const mayor = cats[0]?.[1] || 1;
    $("#categorias").innerHTML = !cats.length ? `<p class="vacio">Sin gastos en ${esc(nombreMes(mesDinero))}.</p>` : `
      <ul class="barras" role="list">
        ${cats.map(([cat, total]) => `
          <li class="barra">
            <span class="barra__nombre">${esc(cat)}</span>
            <span class="barra__valor">${pesos(total)} <small>${Math.round((total / cu.gastos) * 100)}%</small></span>
            <span class="barra__pista" aria-hidden="true"><span class="barra__relleno" style="width:${Math.max(2, (total / mayor) * 100).toFixed(1)}%"></span></span>
          </li>`).join("")}
      </ul>`;

    /* Movimientos por día, lo más nuevo arriba */
    const grupos = new Map();
    for (const m of movs) {
      if (!grupos.has(m.fecha)) grupos.set(m.fecha, []);
      grupos.get(m.fecha).push(m);
    }
    $("#lista-movs").innerHTML = !movs.length
      ? `<p class="vacio"><strong>Nada apuntado</strong> en ${esc(nombreMes(mesDinero))}. Usa <strong>Entró</strong> o <strong>Gasto</strong> arriba.</p>`
      : [...grupos.entries()].map(([iso, lista]) => {
        const entro = suma(lista.filter((m) => m.tipo === "entrada"));
        const salio = suma(lista.filter((m) => m.tipo === "gasto"));
        return `
          <section class="grupo-dia">
            <h3 class="grupo-dia__titulo">${esc(iso === hoyISO() ? `Hoy · ${fechaLarga(iso)}` : mayuscula(fechaLarga(iso)))}<span>${[entro ? `+${pesos(entro)}` : "", salio ? `−${pesos(salio)}` : ""].filter(Boolean).join(" · ")}</span></h3>
            <ul class="movs__lista" role="list">${lista.map(filaMov).join("")}</ul>
          </section>`;
      }).join("");
  };

  const filaMov = (m) => {
    const signo = m.tipo === "entrada" ? "+" : m.tipo === "gasto" ? "−" : "";
    const ico = m.tipo === "entrada" ? "i-mas" : m.tipo === "gasto" ? "i-menos" : "i-pase";
    const detalle = m.tipo === "pase"
      ? `${nombre(m.quien)} le pasó a ${nombre(m.para)}`
      : [m.concepto ? m.categoria : "", `${m.tipo === "entrada" ? "lo recibió" : "pagó"} ${nombre(m.quien)}`].filter(Boolean).join(" · ");
    const titulo = m.concepto || (m.tipo === "pase" ? "Pase de dinero" : m.categoria || (m.tipo === "entrada" ? "Entrada" : "Gasto"));
    return `
      <li>
        <button class="mov mov--${m.tipo}" type="button" data-mov="${m.id}">
          <span class="mov__icono" aria-hidden="true">${icono(ico)}</span>
          <span class="mov__info">
            <span class="mov__concepto">${esc(titulo)}</span>
            <span class="mov__detalle">${esc(detalle)}${m.citaId ? " · de una cita" : ""}</span>
          </span>
          <span class="mov__monto"><span class="sr-only">${m.tipo === "entrada" ? "Entró" : m.tipo === "gasto" ? "Gasto" : "Pase"} </span>${signo}${pesos(m.monto)}</span>
        </button>
      </li>`;
  };

  $("#t-dinero").addEventListener("click", (e) => {
    const nav = e.target.closest("[data-mes-dinero]");
    if (nav) {
      const n = Number(nav.dataset.mesDinero);
      mesDinero = n === 0 ? mesDe(hoyISO()) : sumarMes(mesDinero, n);
      pintar();
      asegurar();
      return;
    }
    const fila = e.target.closest("[data-mov]");
    if (fila) { const m = buscarMov(fila.dataset.mov); if (m) abrirMov(m); return; }
    const pase = e.target.closest("[data-pase]");
    if (pase) {
      const [de, para, monto] = pase.dataset.pase.split(",").map(Number);
      abrirMov(null, { tipo: "pase", quien: de, para, monto, concepto: `Reparto de ${MESES[Number(mesDinero.slice(5)) - 1]}` });
    }
  });

  /* ---------- Bajar archivos (Excel y copia) ---------- */
  const bajarArchivo = (nombreArchivo, contenido, tipo) => {
    const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
    const a = document.createElement("a");
    a.href = url;
    a.download = nombreArchivo;
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  };

  /* Celda de Excel (CSV). Texto que empieza con = + - @ se protege para que Excel no lo tome como fórmula */
  const celda = (v) => typeof v === "number" ? String(v) : `"${String(v ?? "").replace(/^([=+\-@])/, "'$1").replace(/"/g, '""')}"`;
  const csv = (filas) => "\uFEFF" + filas.map((f) => f.map(celda).join(",")).join("\r\n");

  $("#btn-csv").addEventListener("click", () => {
    const movs = movsDelMes().reverse();
    if (!movs.length) { avisar("No hay movimientos este mes."); return; }
    const TIPO = { entrada: "Entrada", gasto: "Gasto", pase: "Pase" };
    const filas = [
      ["Fecha", "Tipo", "Concepto", "Categoría", "Quién", "Para", "Monto", "Notas"],
      ...movs.map((m) => [m.fecha, TIPO[m.tipo], m.concepto, m.categoria, nombre(m.quien), m.tipo === "pase" ? nombre(m.para) : "", m.tipo === "gasto" ? -m.monto : m.monto, m.notas]),
    ];
    bajarArchivo(`cuadrilla-dinero-${mesDinero}.csv`, csv(filas), "text/csv;charset=utf-8");
  });

  /* ======================= HOJA: MOVIMIENTO ======================= */
  const hojaMov = $("#hoja-mov");
  const fm = { monto: $("#m-monto"), concepto: $("#m-concepto"), fecha: $("#m-fecha"), notas: $("#m-notas"), error: $("#mov-error"), borrar: $("#mov-borrar") };
  let movEditado = null;

  const tipoMov = () => $("input[name=m-tipo]:checked", hojaMov)?.value || "gasto";

  const ajustarMov = (categoria = null) => {
    const tipo = tipoMov();
    $("#mov-titulo").textContent = movEditado ? "Editar" : { entrada: "Entró dinero", gasto: "Gasto", pase: "Pase de dinero" }[tipo];
    $("#m-campo-categoria").hidden = tipo === "pase";
    $("#m-campo-para").hidden = tipo !== "pase";
    $("#m-quien-nombre").textContent = { entrada: "¿Quién lo recibió?", gasto: "¿Quién pagó?", pase: "¿Quién dio el dinero?" }[tipo];
    fm.concepto.placeholder = { entrada: "Ej. lavado de la camioneta de Juan", gasto: "Ej. jabón y ceras", pase: "Ej. lo de la semana" }[tipo];
    if (tipo === "pase") return;
    $("#m-campo-categoria legend").textContent = tipo === "entrada" ? "Tipo de entrada" : "Tipo de gasto";
    const lista = [...CATEGORIAS[tipo]];
    const actual = categoria ?? $("input[name=m-categoria]:checked", hojaMov)?.value;
    if (categoria && !lista.includes(categoria)) lista.splice(lista.length - 1, 0, categoria);
    const marcada = lista.includes(actual) ? actual : lista[0];
    $("#m-categorias").innerHTML = lista.map((c) => `
      <label class="opcion"><input type="radio" name="m-categoria" value="${esc(c)}"${c === marcada ? " checked" : ""}><span>${esc(c)}</span></label>`).join("");
  };
  for (const r of $$("input[name=m-tipo]", hojaMov)) r.addEventListener("change", () => ajustarMov());

  const abrirMov = (m, datos = {}) => {
    movEditado = m;
    const tipo = m?.tipo || datos.tipo || "gasto";
    $(`input[name=m-tipo][value=${tipo}]`, hojaMov).checked = true;
    fm.monto.value = m?.monto ?? datos.monto ?? "";
    fm.concepto.value = m?.concepto ?? datos.concepto ?? "";
    /* Día: hoy, o si estás viendo otro mes, un día de ese mes */
    const actual = mesDe(hoyISO());
    fm.fecha.value = m?.fecha || (mesDinero === actual ? hoyISO() : mesDinero < actual ? ultimoDia(mesDinero) : `${mesDinero}-01`);
    fm.notas.value = m?.notas || "";
    const quien = m?.quien ?? datos.quien ?? yo ?? 0;
    casillasPersonas($("#m-quien"), "m-quien", "radio", [quien]);
    const para = m?.para ?? datos.para ?? [0, 1, 2].find((i) => i !== quien);
    casillasPersonas($("#m-para"), "m-para", "radio", [para]);
    $("#m-categorias").innerHTML = "";
    ajustarMov(m?.categoria || null);
    const cita = m?.citaId && buscarCita(m.citaId);
    $("#mov-cita").hidden = !m?.citaId;
    $("#mov-cita").textContent = cita ? `Cobro de la cita: ${cita.titulo} · ${fechaLarga(cita.fecha)}` : "Cobro de una cita";
    fm.error.textContent = "";
    fm.borrar.hidden = !m;
    hojaMov.showModal();
    $(".hoja__cuerpo", hojaMov).scrollTop = 0;
  };

  $("#form-mov").addEventListener("submit", async (e) => {
    e.preventDefault();
    const tipo = tipoMov();
    const monto = Math.round(Number(fm.monto.value));
    if (!fm.monto.value || !(monto >= 1)) { fm.error.textContent = "Escribe cuánto (un número mayor a 0)."; fm.monto.focus(); return; }
    if (!fm.fecha.value) { fm.error.textContent = "Escoge el día."; fm.fecha.focus(); return; }
    const quien = Number($("input[name=m-quien]:checked", hojaMov)?.value);
    const para = tipo === "pase" ? Number($("input[name=m-para]:checked", hojaMov)?.value) : null;
    if (!Number.isInteger(quien)) { fm.error.textContent = "Escoge quién."; return; }
    if (tipo === "pase" && (!Number.isInteger(para) || para === quien)) { fm.error.textContent = "Escoge a quién se lo dio (tiene que ser otra persona)."; return; }
    const item = {
      id: movEditado?.id || nuevoId(),
      tipo,
      fecha: fm.fecha.value,
      monto,
      concepto: fm.concepto.value.trim(),
      categoria: tipo === "pase" ? "" : $("input[name=m-categoria]:checked", hojaMov)?.value || "Otro",
      quien,
      para,
      citaId: movEditado?.citaId || null,
      notas: fm.notas.value.trim(),
      autor: movEditado?.autor ?? yo,
    };
    const nuevo = !movEditado;
    const ops = [{ accion: "guardar", tipo: "mov", item, ...(movEditado ? { mesAntes: mesDe(movEditado.fecha) } : {}) }];
    if (!(await ocupado($(".hoja__guardar", hojaMov), () => guardarOps(ops)))) return;
    hojaMov.close();
    if (mesDe(item.fecha) !== mesDinero && tab === "dinero") { mesDinero = mesDe(item.fecha); pintar(); asegurar(); }
    avisar(nuevo ? `${{ entrada: "Entrada", gasto: "Gasto", pase: "Pase" }[tipo]} de ${pesos(monto)} apuntado ✅` : "Cambios guardados ✅");
  });

  fm.borrar.addEventListener("click", async () => {
    const m = movEditado;
    if (!m) return;
    const cita = m.citaId && buscarCita(m.citaId);
    if (!confirm(`¿Borrar ${m.concepto ? `"${m.concepto}"` : "este movimiento"} de ${pesos(m.monto)}?${cita ? "\nLa cita sigue terminada, pero sin cobro." : ""}`)) return;
    const ops = [{ accion: "borrar", tipo: "mov", id: m.id, mes: mesDe(m.fecha) }];
    if (cita && cita.cobro === m.id) ops.push({ accion: "guardar", tipo: "cita", item: { ...cita, cobro: null } });
    if (await guardarOps(ops)) { hojaMov.close(); avisar("Borrado"); }
  });

  /* ======================= CLIENTES ======================= */
  /* Zonas con cuántos hay en cada una, de la más usada a la menos */
  const contarZonas = (items) => {
    const mapa = new Map();
    for (const x of items) {
      if (!x.zona) continue;
      const llave = normal(x.zona);
      if (mapa.has(llave)) mapa.get(llave).n++;
      else mapa.set(llave, { llave, nombre: x.zona, n: 1 });
    }
    return [...mapa.values()].sort((a, b) => b.n - a.n || a.nombre.localeCompare(b.nombre, "es"));
  };
  const todasZonas = () => contarZonas([...clientes, ...todasCitas()]);

  /* "la cantera" → "La Cantera" (o como ya esté escrita si ya existe) */
  const CHICAS = ["de", "del", "la", "las", "los", "el", "y"];
  const normalizarZona = (z) => {
    const limpia = String(z || "").trim().replace(/\s+/g, " ");
    if (!limpia) return "";
    const igual = todasZonas().find((x) => x.llave === normal(limpia));
    if (igual) return igual.nombre;
    return limpia.split(" ").map((w, i) => (i > 0 && CHICAS.includes(w.toLowerCase()) ? w.toLowerCase() : w.charAt(0).toUpperCase() + w.slice(1))).join(" ");
  };

  /* Sugerencias para los campos de zona y de cliente */
  const marcarZonas = () => {
    for (const lugar of $$("[data-zonas-para]")) {
      const valor = normal($(`#${lugar.dataset.zonasPara}`).value);
      for (const b of lugar.children) b.setAttribute("aria-pressed", String(!!valor && normal(b.dataset.zonaRapida) === valor));
    }
  };
  const pintarSugerencias = () => {
    const zonas = todasZonas();
    $("#zonas-sugeridas").innerHTML = zonas.map((z) => `<option value="${esc(z.nombre)}"></option>`).join("");
    for (const lugar of $$("[data-zonas-para]")) {
      lugar.innerHTML = zonas.slice(0, 8).map((z) => `<button class="zona-rapida" type="button" data-zona-rapida="${esc(z.nombre)}">${esc(z.nombre)}</button>`).join("");
    }
    $("#lista-clientes-sugeridos").innerHTML = clientes.filter((k) => k.nombre).sort(porNombre)
      .map((k) => `<option value="${esc(k.nombre)}">${esc([telBonito(k.tel), k.zona].filter(Boolean).join(" · "))}</option>`).join("");
    marcarZonas();
  };
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-zona-rapida]");
    if (!b) return;
    $(`#${b.closest("[data-zonas-para]").dataset.zonasPara}`).value = b.dataset.zonaRapida;
    marcarZonas();
  });
  for (const id of ["c-zona", "k-zona"]) $(`#${id}`).addEventListener("input", marcarZonas);

  /* Los que se ven con la búsqueda y la zona escogida */
  const clientesVisibles = () => {
    const q = normal(busqueda);
    const qTel = busqueda.replace(/\D/g, "");
    return clientes.filter((k) => (zonaFiltro === "todas" || normal(k.zona) === zonaFiltro)
      && (!q || normal([k.nombre, k.zona, k.direccion, k.notas].join(" ")).includes(q) || (qTel.length >= 3 && k.tel.includes(qTel))));
  };

  const tarjetaCliente = (k) => {
    const tel = telCompleto(k.tel);
    const nombreK = k.nombre || "Sin nombre";
    const saludo = `Hola${k.nombre ? ` ${k.nombre.split(" ")[0]}` : ""}, te saluda La Cuadrilla 👋`;
    return `
      <li class="cliente">
        <span class="cliente__inicial" aria-hidden="true">${esc((k.nombre || "#").charAt(0).toUpperCase())}</span>
        <div class="cliente__info">
          <h4 class="cliente__nombre">${esc(nombreK)}</h4>
          ${k.tel ? `<p class="cliente__tel">${esc(telBonito(k.tel))}</p>` : ""}
          ${k.direccion ? `<p class="cita__dato">${icono("i-pin")}${esc(k.direccion)}</p>` : ""}
          ${k.notas ? `<p class="cita__notas">${esc(k.notas)}</p>` : ""}
        </div>
        <div class="cita__acciones">
            ${tel ? `<a class="cita__accion" href="${esc(linkWhatsApp(saludo, tel))}" target="_blank" rel="noopener" aria-label="WhatsApp a ${esc(nombreK)}">${icono("i-wa")}<span>WhatsApp</span></a>
            <a class="cita__accion" href="tel:+${tel}" aria-label="Llamar a ${esc(nombreK)}">${icono("i-tel")}<span>Llamar</span></a>` : ""}
            <button class="cita__accion" type="button" data-cliente-accion="cita" data-cliente-id="${k.id}" aria-label="Apuntar cita para ${esc(nombreK)}">${icono("i-calendario")}<span>Cita</span></button>
            ${tel ? `<button class="cita__accion" type="button" data-cliente-accion="contacto" data-cliente-id="${k.id}" aria-label="Guardar a ${esc(nombreK)} en los contactos del celular">${icono("i-contacto")}<span>Al celular</span></button>` : ""}
            <button class="cita__accion" type="button" data-cliente-accion="editar" data-cliente-id="${k.id}" aria-label="Editar a ${esc(nombreK)}">${icono("i-lapiz")}<span>Editar</span></button>
        </div>
      </li>`;
  };

  const pintarClientes = () => {
    const zonas = contarZonas(clientes);
    const sinZona = clientes.filter((k) => !k.zona).length;
    tiles([
      { nombre: "Clientes", valor: String(clientes.length), nota: "guardados" },
      { nombre: "Zonas", valor: String(zonas.length), nota: zonas[0] ? `más en ${zonas[0].nombre}` : "" },
    ]);
    if (zonaFiltro !== "todas" && !(zonaFiltro === "" ? sinZona : zonas.some((z) => z.llave === zonaFiltro))) zonaFiltro = "todas";
    const chips = [{ llave: "todas", nombre: "Todas", n: clientes.length }, ...zonas, ...(sinZona ? [{ llave: "", nombre: "Sin zona", n: sinZona }] : [])];
    const filtroZonas = $("#filtro-zonas");
    filtroZonas.hidden = !clientes.length;
    filtroZonas.innerHTML = chips.map((z) => `
      <button class="chip" type="button" data-zona="${esc(z.llave)}" aria-pressed="${zonaFiltro === z.llave}">${esc(z.nombre)} <small>${z.n}</small></button>`).join("");

    const visibles = clientesVisibles();
    const grupos = new Map([...zonas, { llave: "", nombre: "Sin zona" }].map((z) => [z.llave, { nombre: z.nombre, lista: [] }]));
    for (const k of visibles) grupos.get(normal(k.zona))?.lista.push(k);
    const caja = $("#lista-clientes");
    caja.innerHTML = !clientesCargados ? `<p class="vacio">Cargando…</p>`
      : !clientes.length ? `<div class="vacio"><p><strong>Aún no hay clientes.</strong> Toca <strong>+ Cliente</strong> arriba. También se guardan solos cuando apuntas una cita con un número nuevo.</p></div>`
      : !visibles.length ? `<p class="vacio">Nadie con "<strong>${esc(busqueda)}</strong>"${zonaFiltro === "todas" ? "" : " en esta zona"}.</p>`
      : [...grupos.values()].filter((g) => g.lista.length).map((g) => `
        <section class="grupo-dia">
          <h3 class="grupo-dia__titulo">${esc(g.nombre)}<span>${plural(g.lista.length, "cliente", "clientes")}</span></h3>
          <ul class="clientes" role="list">${g.lista.sort(porNombre).map(tarjetaCliente).join("")}</ul>
        </section>`).join("");

    const conTel = visibles.filter((k) => telCompleto(k.tel)).length;
    $("#clientes-botones").hidden = !visibles.length;
    $("#btn-vcf").hidden = !conTel;
    $("#btn-vcf-texto").textContent = conTel === 1 ? "Guardar 1 en el celular" : `Guardar estos ${conTel} en el celular`;
  };

  $("#buscar-cliente").addEventListener("input", (e) => { busqueda = e.target.value; pintar(); });
  $("#t-clientes").addEventListener("click", (e) => {
    const chip = e.target.closest("[data-zona]");
    if (chip) { zonaFiltro = chip.dataset.zona; pintar(); return; }
    const b = e.target.closest("[data-cliente-accion]");
    if (!b) return;
    const k = clientes.find((x) => x.id === b.dataset.clienteId);
    if (!k) return;
    const accion = b.dataset.clienteAccion;
    if (accion === "editar") abrirCliente(k);
    else if (accion === "cita") abrirCita(null, hoyISO(), k);
    else if (accion === "contacto") bajarContactos([k]);
  });

  /* ---------- Guardar en los contactos del celular (archivo .vcf) ---------- */
  const vc = (t) => String(t).replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/([,;])/g, "\\$1");
  const bajarContactos = (lista) => {
    const conTel = lista.filter((k) => telCompleto(k.tel));
    if (!conTel.length) { avisar("Ninguno tiene número."); return; }
    const tarjetas = conTel.map((k) => {
      const d = telCompleto(k.tel);
      const nombreC = `${k.nombre || "Cliente"}${k.zona ? ` (${k.zona})` : ""}`;
      const nota = ["Cliente de La Cuadrilla", k.zona && `Zona ${k.zona}`, k.direccion, k.notas].filter(Boolean).join(" · ");
      return ["BEGIN:VCARD", "VERSION:3.0", `N:;${vc(nombreC)};;;`, `FN:${vc(nombreC)}`,
        `TEL;TYPE=CELL:${/^52\d{10}$/.test(d) ? "+" + d : d}`, `NOTE:${vc(nota)}`, "END:VCARD"].join("\r\n");
    });
    const zona = zonaFiltro !== "todas" && zonaFiltro ? `-${slug(zonaFiltro)}` : "";
    const archivo = conTel.length === 1 ? `${slug(conTel[0].nombre || "cliente") || "cliente"}.vcf` : `clientes-cuadrilla${zona}.vcf`;
    bajarArchivo(archivo, tarjetas.join("\r\n") + "\r\n", "text/vcard;charset=utf-8");
    avisar(conTel.length === 1 ? "Abre el archivo para guardarlo en tus contactos" : `${conTel.length} contactos listos: abre el archivo para guardarlos`);
  };
  $("#btn-vcf").addEventListener("click", () => bajarContactos(clientesVisibles()));

  $("#btn-csv-clientes").addEventListener("click", () => {
    const lista = clientesVisibles().sort((a, b) => normal(a.zona).localeCompare(normal(b.zona), "es") || porNombre(a, b));
    if (!lista.length) { avisar("No hay clientes para bajar."); return; }
    const filas = [["Nombre", "Teléfono", "Zona", "Dirección", "Notas"], ...lista.map((k) => [k.nombre, telBonito(k.tel), k.zona, k.direccion, k.notas])];
    bajarArchivo("clientes-cuadrilla.csv", csv(filas), "text/csv;charset=utf-8");
  });

  /* ======================= HOJA: CLIENTE ======================= */
  const hojaCliente = $("#hoja-cliente");
  const fk = { nombre: $("#k-nombre"), tel: $("#k-tel"), zona: $("#k-zona"), direccion: $("#k-direccion"), notas: $("#k-notas"), error: $("#cliente-error"), borrar: $("#cliente-borrar") };
  let clienteEditado = null;

  const abrirCliente = (k) => {
    clienteEditado = k;
    $("#cliente-titulo").textContent = k ? "Editar cliente" : "Nuevo cliente";
    fk.nombre.value = k?.nombre || "";
    fk.tel.value = k?.tel ? telBonito(k.tel) : "";
    /* Si estás viendo una zona, el cliente nuevo ya sale con esa zona */
    const zonaVista = zonaFiltro !== "todas" && zonaFiltro ? contarZonas(clientes).find((z) => z.llave === zonaFiltro)?.nombre || "" : "";
    fk.zona.value = k ? k.zona || "" : zonaVista;
    fk.direccion.value = k?.direccion || "";
    fk.notas.value = k?.notas || "";
    fk.error.textContent = "";
    fk.borrar.hidden = !k;
    pintarSugerencias();
    hojaCliente.showModal();
    $(".hoja__cuerpo", hojaCliente).scrollTop = 0;
  };

  $("#form-cliente").addEventListener("submit", async (e) => {
    e.preventDefault();
    const nombreK = fk.nombre.value.trim().replace(/\s+/g, " ");
    const tel = fk.tel.value.replace(/\D/g, "");
    if (!nombreK && !tel) { fk.error.textContent = "Escribe el nombre o el número."; fk.nombre.focus(); return; }
    if (tel && tel.length < 10) { fk.error.textContent = "El número lleva 10 dígitos (ej. 614 123 4567)."; fk.tel.focus(); return; }
    const repetido = tel && clientes.find((x) => x.id !== clienteEditado?.id && mismoTel(x.tel, tel));
    if (repetido) {
      fk.error.textContent = `Ese número ya está guardado: ${repetido.nombre || "sin nombre"}${repetido.zona ? ` (${repetido.zona})` : ""}.`;
      fk.tel.focus();
      return;
    }
    const item = {
      id: clienteEditado?.id || nuevoId(),
      nombre: nombreK,
      tel,
      zona: normalizarZona(fk.zona.value),
      direccion: fk.direccion.value.trim(),
      notas: fk.notas.value.trim(),
      autor: clienteEditado?.autor ?? yo,
    };
    const nuevo = !clienteEditado;
    if (!(await ocupado($(".hoja__guardar", hojaCliente), () => guardarOps([{ accion: "guardar", tipo: "cliente", item }])))) return;
    hojaCliente.close();
    avisar(nuevo ? `${item.nombre || "Cliente"} guardado ✅` : "Cambios guardados ✅");
  });

  fk.borrar.addEventListener("click", async () => {
    const k = clienteEditado;
    if (!k) return;
    if (!confirm(`¿Borrar a ${k.nombre || telBonito(k.tel)} de Clientes? Sus citas no se borran.`)) return;
    if (await guardarOps([{ accion: "borrar", tipo: "cliente", id: k.id }])) { hojaCliente.close(); avisar("Cliente borrado"); }
  });

  /* ======================= EQUIPO ======================= */
  const pintarEquipo = () => {
    tiles([]);
    $("#yo-nombre").textContent = nombre(yo);
    llenarNombres($("#form-nombres"));
  };

  $("#btn-cambiar-yo").addEventListener("click", () => mostrarVista("quien"));

  $("#btn-copia").addEventListener("click", async (e) => {
    const boton = e.currentTarget;
    boton.disabled = true;
    try {
      const datos = await llamar("GET", "?todo=1");
      bajarArchivo(`cuadrilla-copia-${hoyISO()}.json`, JSON.stringify({ hecho: new Date().toISOString(), ...datos }, null, 2), "application/json");
      avisar(`Copia lista: ${plural(datos.citas.length, "cita", "citas")}, ${plural(datos.movimientos.length, "movimiento", "movimientos")} y ${plural(datos.clientes?.length || 0, "cliente", "clientes")}`);
    } catch (err) {
      if (err.tipo === "clave") claveVencida();
      else avisar(TEXTO_FALLO[err.tipo] || TEXTO_FALLO.servidor);
    } finally {
      boton.disabled = false;
    }
  });

  $("#btn-salir").addEventListener("click", () => {
    if (!confirm("¿Salir de la agenda en este celular? Para volver a entrar se necesita la clave.")) return;
    clave = "";
    yo = null;
    for (const llave of Object.values(GUARDA)) guardar(llave, null);
    meses.clear();
    equipo = ["", "", ""];
    $("#entrar-error").textContent = "";
    mostrarVista("entrar");
  });

  /* ---------- Hojas: cerrar con la X ---------- */
  for (const hoja of $$(".hoja")) {
    hoja.addEventListener("click", (e) => { if (e.target.closest("[data-cerrar]")) hoja.close(); });
  }

  /* ---------- Revisar seguido si los otros apuntaron algo ---------- */
  sync.addEventListener("click", () => refrescar({ callado: false }));
  setInterval(() => { if (document.visibilityState === "visible" && !$(".hoja[open]")) refrescar(); }, CADA);
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") refrescar(); });
  addEventListener("online", () => refrescar());

  /* ======================= AL ABRIR ======================= */
  if (TITULOS[location.hash.slice(1)]) tab = location.hash.slice(1);
  marcarNav();

  if (!clave) {
    mostrarVista("entrar");
  } else {
    /* Se abre con lo que había guardado en el celular y luego se actualiza */
    const habia = leerCopia();
    if (habia) siguientePaso();
    traer(mesesNecesarios(), { callado: !habia, conClientes: true }).then((ok) => {
      if (ok) {
        if (!habia || $("#v-app").hidden) siguientePaso();
        else pintar();
      } else if (!habia && clave) {
        mostrarVista("entrar");
        $("#entrar-error").textContent = "No se pudo conectar. Revisa el internet y vuelve a entrar.";
      }
    });
  }
})();
