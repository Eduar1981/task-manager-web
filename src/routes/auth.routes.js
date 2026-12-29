// auth.routes.js — RUTAS de cuentas (etapa 7, SDD §5).
// Registro y login son públicos, con límite de intentos (RNF-06).
// Logout exige sesión y token CSRF (cambia el estado); me solo exige sesión (es GET).

import { Router } from "express";
import { validar } from "../middlewares/validar.js";
import { autenticar } from "../middlewares/autenticar.js";
import { verificarCsrf } from "../middlewares/verificar-csrf.js";
import { limitarDemo, limitarLogin, limitarRegistro } from "../middlewares/limitar-intentos.js";
import { exigirRegistroAbierto } from "../middlewares/exigir-registro-abierto.js";
import { exigirDemoActiva } from "../middlewares/exigir-demo-activa.js";
import { exigirTipoJson } from "../middlewares/exigir-json.js";
import { metodoNoPermitido } from "../middlewares/no-encontrado.js";
import { validarLogin, validarRegistro } from "../validators/auth.validator.js";
import * as auth from "../controllers/auth.controller.js";

const router = Router();

// El límite va ANTES de validar: en el login, un intento con datos mal formados
// también cuenta como fallido; en el registro solo cuentan las cuentas creadas.
// Con el registro cerrado (ADR-023) responde 403 antes del límite y del validador.
router.route("/registro")
    .post(exigirRegistroAbierto, limitarRegistro, validar(validarRegistro), auth.registrar)
    .all(metodoNoPermitido(["POST"]));

router.route("/login")
    .post(limitarLogin, validar(validarLogin), auth.iniciar)
    .all(metodoNoPermitido(["POST"]));

// Demo (iteración 9): apagada → 403 antes de todo; sin Content-Type JSON → 415 (protege de que
// otro sitio cree una demo en el navegador del visitante); después el límite de demos por IP.
router.route("/demo")
    .post(exigirDemoActiva, exigirTipoJson, limitarDemo, auth.demo)
    .all(metodoNoPermitido(["POST"]));

router.route("/logout")
    .post(autenticar, verificarCsrf, auth.salir)
    .all(metodoNoPermitido(["POST"]));

router.route("/me")
    .get(autenticar, auth.yo)
    .all(metodoNoPermitido(["GET"]));

export default router;
