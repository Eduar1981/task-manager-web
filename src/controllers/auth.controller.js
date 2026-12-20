// auth.controller.js — CONTROLADOR de cuentas: registro, login, logout y usuario actual (etapa 7).
//
// Comparación con PHP:
//   password_hash($clave, PASSWORD_BCRYPT, ['cost' => 12])  →  await bcrypt.hash(clave, 12)
//   password_verify($clave, $hash)                          →  await bcrypt.compare(clave, hash)
// La diferencia: en Node son `async`. bcrypt tarda ~200 ms A PROPÓSITO, y mientras
// calcula, el servidor sigue atendiendo a otros usuarios (en PHP cada petición
// tiene su propio proceso, así que no se nota).

import bcrypt from "bcrypt";
import * as Usuario from "../models/usuario.model.js";
import { responderError, responderExito } from "../helpers/respuestas.js";
import { cerrarSesion, iniciarSesion } from "../helpers/sesion.js";

// RNF-01, SDD §6: costo 12 = 2^12 rondas. Cada intento cuesta ~200 ms: nada para
// una persona, muchísimo para quien prueba millones de contraseñas robadas.
const COSTO_BCRYPT = 12;

const CORREO_REPETIDO = "Ya existe una cuenta con este correo. Inicia sesión o usa otro correo.";
// RF-05: el MISMO mensaje si el correo no existe o si la contraseña está mal.
// Si fueran distintos, un atacante sabría qué correos están registrados.
const CREDENCIALES_INCORRECTAS = "Correo o contraseña incorrectos.";

// Hash de una contraseña que nadie tiene. Cuando el correo no existe, se compara
// contra este para que la respuesta tarde lo mismo que con un correo real:
// si tardara 0 ms, el tiempo delataría qué correos existen.
// Se calcula UNA vez al arrancar (es una promesa: no frena el arranque). Si se
// calculara en el primer intento, ese intento tardaría el doble y se notaría.
const hashFicticio = bcrypt.hash("sin-cuenta-" + Math.random(), COSTO_BCRYPT);

/** Vista pública del usuario: nunca el id interno ni el hash. */
const aRespuesta = (usuario) => ({ id: usuario.uuid, nombre: usuario.nombre, correo: usuario.correo });

// POST /api/v1/auth/registro — RF-01 a RF-03
export async function registrar(req, res) {
    const { nombre, correo, password } = req.datosValidados;

    if (await Usuario.existeCorreo(correo)) {
        return responderError(res, 409, "Revisa los datos marcados.", { correo: CORREO_REPETIDO });
    }

    const passwordHash = await bcrypt.hash(password, COSTO_BCRYPT);
    try {
        const usuario = await Usuario.crear({ nombre, correo, passwordHash });
        return responderExito(res, { status: 201, mensaje: "Cuenta creada.", datos: aRespuesta(usuario) });
    } catch (error) {
        // Dos registros con el mismo correo al mismo tiempo: el índice UNIQUE frena el segundo.
        if (error.code === "ER_DUP_ENTRY") {
            return responderError(res, 409, "Revisa los datos marcados.", { correo: CORREO_REPETIDO });
        }
        throw error;
    }
}

// POST /api/v1/auth/login — RF-04 a RF-06
export async function iniciar(req, res) {
    const { correo, password, imposible } = req.datosValidados;

    const usuario = imposible ? null : await Usuario.buscarParaLogin(correo);
    const coincide = await bcrypt.compare(password.slice(0, 72), usuario?.password_hash ?? (await hashFicticio));

    if (!usuario || !coincide) {
        return responderError(res, 401, CREDENCIALES_INCORRECTAS);
    }

    iniciarSesion(res, usuario); // RF-06: el JWT va en la cookie, nunca en el cuerpo
    return responderExito(res, { mensaje: `Hola, ${usuario.nombre}.`, datos: aRespuesta(usuario) });
}

// POST /api/v1/auth/logout — RF-07 (exige sesión: pasa antes por autenticar)
export async function salir(req, res) {
    cerrarSesion(res);
    return responderExito(res, { mensaje: "Sesión cerrada." });
}

// GET /api/v1/auth/me — RF-08
export async function yo(req, res) {
    return responderExito(res, { datos: aRespuesta(req.usuario) });
}
