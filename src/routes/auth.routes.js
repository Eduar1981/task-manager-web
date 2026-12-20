// auth.routes.js — RUTAS de cuentas (etapa 7, SDD §5): registro y login son públicos;
// logout y me exigen sesión (autenticar).

import { Router } from "express";
import { validar } from "../middlewares/validar.js";
import { autenticar } from "../middlewares/autenticar.js";
import { metodoNoPermitido } from "../middlewares/noEncontrado.js";
import { validarLogin, validarRegistro } from "../validators/auth.validator.js";
import * as auth from "../controllers/auth.controller.js";

const router = Router();

router.route("/registro")
    .post(validar(validarRegistro), auth.registrar)
    .all(metodoNoPermitido(["POST"]));

router.route("/login")
    .post(validar(validarLogin), auth.iniciar)
    .all(metodoNoPermitido(["POST"]));

router.route("/logout")
    .post(autenticar, auth.salir)
    .all(metodoNoPermitido(["POST"]));

router.route("/me")
    .get(autenticar, auth.yo)
    .all(metodoNoPermitido(["GET"]));

export default router;
