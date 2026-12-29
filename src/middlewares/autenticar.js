// autenticar.js — Middleware que exige una sesión válida (etapa 7, SDD §2.3).
//
// Va antes de cualquier ruta privada: si la cookie trae un JWT válido de una
// cuenta activa, deja el usuario en req.usuario y sigue; si no, responde 401
// y la ruta nunca se ejecuta.
//
// Comparación con PHP: es el "if (!isset($_SESSION['usuario_id'])) { header('Location: login.php'); exit; }"
// que se pone al inicio de cada página privada, pero escrito una sola vez.

import { responderError } from "../helpers/respuestas.js";
import { cerrarSesion, leerSesion, renovarSesion } from "../helpers/sesion.js";
import * as Usuario from "../models/usuario.model.js";
import * as LogAcceso from "../models/log-acceso.model.js";

const MENSAJES = {
    sin_sesion: "Inicia sesión para continuar.",
    expirada: "Tu sesión terminó por inactividad. Inicia sesión de nuevo.",
    expiradaTope: "Tu sesión llegó a su tiempo máximo. Inicia sesión de nuevo.",
    invalida: "Tu sesión no es válida. Inicia sesión de nuevo.",
    demoVencida: "La demo terminó. Puedes empezar otra desde la página de inicio.",
};

export async function autenticar(req, res, next) {
    const sesion = leerSesion(req);
    if (sesion.error) {
        // Una cookie vencida o alterada no sirve: se borra para que el navegador no la siga enviando.
        if (sesion.error !== "sin_sesion") cerrarSesion(res);
        if (sesion.error === "expirada") {
            // RNF-19: la sesión venció. Se registra una vez: la cookie se borró arriba,
            // así que la siguiente petición llega "sin_sesion" y ya no se repite.
            const vencido = sesion.uuid ? await Usuario.buscarPorUuid(sesion.uuid) : null;
            await LogAcceso.registrar(req, { evento: LogAcceso.EVENTOS.sesionExpirada, usuarioId: vencido?.id ?? null, detalle: sesion.tope ? "tiempo máximo" : null });
            if (sesion.tope) return responderError(res, 401, MENSAJES.expiradaTope);
        }
        return responderError(res, 401, MENSAJES[sesion.error]);
    }

    // Se consulta la cuenta en cada petición: si se desactiva, la sesión deja de servir
    // de inmediato, sin esperar a que el token venza.
    const usuario = await Usuario.buscarPorUuid(sesion.uuid);
    if (!usuario) {
        cerrarSesion(res);
        return responderError(res, 401, MENSAJES.invalida);
    }

    // Iteración 9: una demo vencida no entra, aunque su JWT siga vigente y la limpieza todavía no
    // la haya borrado. El JWT de la demo vence a la misma hora; esto cubre el reloj de la base.
    if (usuario.demo_vencida) {
        cerrarSesion(res);
        await LogAcceso.registrar(req, { evento: LogAcceso.EVENTOS.sesionExpirada, usuarioId: usuario.id, detalle: "demo vencida" });
        return responderError(res, 401, MENSAJES.demoVencida);
    }
    // { id, uuid, nombre, correo, es_demo, vence_en }: id solo para las consultas, nunca se envía.
    const { demo_vencida: _, ...datos } = usuario;
    req.usuario = datos;
    // ADR-024: cada petición válida renueva la sesión (2 h más, hasta 12 h desde el inicio).
    // La demo no: vence con su cuenta. req.sesion dice hasta cuándo vale, para /auth/me.
    req.sesion = renovarSesion(req, res, datos, sesion);
    next();
}
