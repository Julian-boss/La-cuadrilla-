/* =============================================================
   LA CUADRILLA · Función de la agenda del equipo (/api/agenda)
   Guarda las citas, el dinero y los clientes de los tres en Netlify Blobs.
   Solo contesta si le mandan la clave del equipo, que vive en
   Netlify como la variable AGENDA_CLAVE (nunca en el código).
   ============================================================= */
import { getStore } from "@netlify/blobs";
import { createHash, timingSafeEqual } from "node:crypto";

const TIENDA = "agenda-cuadrilla";
const MAX_FALLOS = 10;                    // claves mal puestas antes de frenar
const VENTANA_FALLOS = 15 * 60 * 1000;    // …durante 15 minutos
const MAX_MESES = 6;
const MAX_OPS = 50;
const MAX_CUERPO = 200_000;

const MES = /^\d{4}-(0[1-9]|1[0-2])$/;
const FECHA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const HORA = /^([01]\d|2[0-3]):[0-5]\d$/;
const ID = /^[a-z0-9]{6,40}$/;
const esId = (v) => typeof v === "string" && ID.test(v);
const esMes = (v) => typeof v === "string" && MES.test(v);

const ESTADOS_TRABAJO = ["pendiente", "confirmada", "terminada", "cancelada"];
const ESTADOS_PERSONAL = ["pendiente", "terminada"];
const TIPOS_MOV = ["entrada", "gasto", "pase"];

const json = (datos, status = 200) =>
  Response.json(datos, { status, headers: { "cache-control": "no-store" } });

const hash = (t) => createHash("sha256").update(String(t)).digest();
const claveCorrecta = (dada, buena) => timingSafeEqual(hash(dada), hash(buena));

/* ---------- Limpieza: solo se guarda lo que debe ir, del tamaño que debe ---------- */
const texto = (v, max) => String(v ?? "").trim().slice(0, max);
const pesos = (v) => {
  if (v === null || v === undefined || v === "") return null;
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 0 && n <= 10_000_000 ? n : null;
};
const persona = (v) => (Number.isInteger(v) && v >= 0 && v <= 2 ? v : null);
const ahora = () => Date.now();

const limpiarCita = (c) => {
  if (!c || typeof c !== "object" || !esId(c.id) || !FECHA.test(c.fecha)) return null;
  const tipo = c.tipo === "personal" ? "personal" : "trabajo";
  const estados = tipo === "personal" ? ESTADOS_PERSONAL : ESTADOS_TRABAJO;
  const titulo = texto(c.titulo, 80);
  if (!titulo) return null;
  return {
    id: c.id,
    tipo,
    fecha: c.fecha,
    hora: HORA.test(c.hora) ? c.hora : "",
    titulo,
    quienes: [...new Set((Array.isArray(c.quienes) ? c.quienes : []).map(persona).filter((p) => p !== null))].sort(),
    cliente: tipo === "trabajo" ? texto(c.cliente, 60) : "",
    tel: tipo === "trabajo" ? String(c.tel ?? "").replace(/\D/g, "").slice(0, 13) : "",
    direccion: tipo === "trabajo" ? texto(c.direccion, 140) : "",
    zona: tipo === "trabajo" ? texto(c.zona, 40) : "",
    precio: tipo === "trabajo" ? pesos(c.precio) : null,
    notas: texto(c.notas, 400),
    estado: estados.includes(c.estado) ? c.estado : "pendiente",
    cobro: esId(c.cobro) ? c.cobro : null,
    autor: persona(c.autor),
    cambio: ahora(),
  };
};

const limpiarMov = (m) => {
  if (!m || typeof m !== "object" || !esId(m.id) || !FECHA.test(m.fecha)) return null;
  const tipo = TIPOS_MOV.includes(m.tipo) ? m.tipo : null;
  const monto = pesos(m.monto);
  if (!tipo || !monto) return null;
  return {
    id: m.id,
    tipo,
    fecha: m.fecha,
    monto,
    concepto: texto(m.concepto, 80),
    categoria: tipo === "pase" ? "" : texto(m.categoria, 30),
    quien: persona(m.quien),
    para: tipo === "pase" ? persona(m.para) : null,
    citaId: esId(m.citaId) ? m.citaId : null,
    notas: texto(m.notas, 400),
    autor: persona(m.autor),
    cambio: ahora(),
  };
};

/* Un cliente: con nombre o con número (o los dos) */
const limpiarCliente = (c) => {
  if (!c || typeof c !== "object" || !esId(c.id)) return null;
  const nombre = texto(c.nombre, 60);
  const tel = String(c.tel ?? "").replace(/\D/g, "").slice(0, 13);
  if (!nombre && !tel) return null;
  return {
    id: c.id,
    nombre,
    tel,
    zona: texto(c.zona, 40),
    direccion: texto(c.direccion, 140),
    notas: texto(c.notas, 400),
    autor: persona(c.autor),
    cambio: ahora(),
  };
};

const llave = (tipo, mes, id) => `${tipo === "cita" ? "cita" : "mov"}/${mes}/${id}`;

/* Lee todo lo que empieza con un prefijo, de 20 en 20 */
const leerPrefijo = async (store, prefijo) => {
  const { blobs } = await store.list({ prefix: prefijo });
  const salida = [];
  for (let i = 0; i < blobs.length; i += 20) {
    const tanda = await Promise.all(blobs.slice(i, i + 20).map((b) => store.get(b.key, { type: "json" })));
    salida.push(...tanda.filter(Boolean));
  }
  return salida;
};

const leerEquipo = async (store) => {
  const e = await store.get("equipo", { type: "json" });
  return { nombres: Array.isArray(e?.nombres) ? e.nombres.slice(0, 3).map((n) => texto(n, 30)) : ["", "", ""] };
};

/* ---------- La función ---------- */
export const crearManejador = (abrirStore, leerClave) => async (req, context) => {
  const buena = String(leerClave() ?? "").trim();
  if (!buena) return json({ error: "sin-clave" }, 503);

  const store = abrirStore();

  /* Freno: muchas claves mal puestas desde el mismo lugar → esperar */
  const ip = context?.ip || req.headers.get("x-nf-client-connection-ip") || "sin-ip";
  const llaveFallos = `fallos/${hash(ip).toString("hex").slice(0, 32)}`;
  const fallos = await store.get(llaveFallos, { type: "json" });
  const vigente = fallos && ahora() - fallos.desde < VENTANA_FALLOS;
  if (vigente && fallos.n >= MAX_FALLOS) return json({ error: "espera" }, 429);

  /* agenda.js manda la clave codificada (así puede llevar ñ o acentos) */
  let dada = req.headers.get("x-clave") || "";
  try { dada = decodeURIComponent(dada); } catch { /* se compara tal cual */ }
  if (!dada || !claveCorrecta(dada, buena)) {
    await store.setJSON(llaveFallos, vigente ? { n: fallos.n + 1, desde: fallos.desde } : { n: 1, desde: ahora() });
    return json({ error: "clave" }, 401);
  }
  if (fallos) await store.delete(llaveFallos);

  /* ---------- Leer ---------- */
  if (req.method === "GET") {
    const url = new URL(req.url);
    const equipo = await leerEquipo(store);

    if (url.searchParams.get("todo") === "1") {
      const [citas, movimientos, clientes] = await Promise.all([leerPrefijo(store, "cita/"), leerPrefijo(store, "mov/"), leerPrefijo(store, "cliente/")]);
      return json({ equipo, citas, movimientos, clientes });
    }

    const meses = [...new Set((url.searchParams.get("meses") || "").split(",").filter(esMes))].slice(0, MAX_MESES);
    const conClientes = url.searchParams.get("clientes") === "1";
    const [porMes, clientes] = await Promise.all([
      Promise.all(meses.map(async (mes) => {
        const [citas, movimientos] = await Promise.all([leerPrefijo(store, `cita/${mes}/`), leerPrefijo(store, `mov/${mes}/`)]);
        return { mes, citas, movimientos };
      })),
      conClientes ? leerPrefijo(store, "cliente/") : null,
    ]);
    return json({ equipo, meses: porMes, ...(clientes ? { clientes } : {}) });
  }

  /* ---------- Guardar y borrar ---------- */
  if (req.method === "POST") {
    const cuerpo = await req.text();
    if (cuerpo.length > MAX_CUERPO) return json({ error: "muy-grande" }, 413);
    let ops;
    try {
      ops = JSON.parse(cuerpo).ops;
    } catch {
      return json({ error: "mal-formado" }, 400);
    }
    if (!Array.isArray(ops) || !ops.length || ops.length > MAX_OPS) return json({ error: "mal-formado" }, 400);

    /* Primero se revisan todas; si una está mal no se guarda ninguna */
    const tareas = [];
    for (const op of ops) {
      if (op?.accion === "guardar" && (op.tipo === "cita" || op.tipo === "mov")) {
        const item = op.tipo === "cita" ? limpiarCita(op.item) : limpiarMov(op.item);
        if (!item) return json({ error: "datos", tipo: op.tipo }, 400);
        const mes = item.fecha.slice(0, 7);
        tareas.push(() => store.setJSON(llave(op.tipo, mes, item.id), item));
        if (esMes(op.mesAntes) && op.mesAntes !== mes) tareas.push(() => store.delete(llave(op.tipo, op.mesAntes, item.id)));
      } else if (op?.accion === "guardar" && op.tipo === "cliente") {
        const item = limpiarCliente(op.item);
        if (!item) return json({ error: "datos", tipo: "cliente" }, 400);
        tareas.push(() => store.setJSON(`cliente/${item.id}`, item));
      } else if (op?.accion === "borrar" && op.tipo === "cliente" && esId(op.id)) {
        tareas.push(() => store.delete(`cliente/${op.id}`));
      } else if (op?.accion === "borrar" && (op.tipo === "cita" || op.tipo === "mov") && esId(op.id) && esMes(op.mes)) {
        tareas.push(() => store.delete(llave(op.tipo, op.mes, op.id)));
      } else if (op?.accion === "equipo" && Array.isArray(op.nombres) && op.nombres.length === 3) {
        const nombres = op.nombres.map((n) => texto(n, 30));
        tareas.push(() => store.setJSON("equipo", { nombres, cambio: ahora() }));
      } else {
        return json({ error: "mal-formado" }, 400);
      }
    }
    for (const t of tareas) await t();
    return json({ ok: true, equipo: await leerEquipo(store) });
  }

  return json({ error: "metodo" }, 405);
};

export default crearManejador(
  () => getStore({ name: TIENDA, consistency: "strong" }),
  () => globalThis.Netlify?.env?.get("AGENDA_CLAVE") ?? process.env.AGENDA_CLAVE,
);

export const config = { path: "/api/agenda" };
