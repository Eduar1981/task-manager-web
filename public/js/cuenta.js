// cuenta.js — Punto de entrada de login.html y registro.html (etapa 7).
// Como main.js, pero solo con lo que necesitan estas dos pantallas.

import Alpine from "../vendor/alpine-csp.esm.min.js";
import { login, registro } from "./componentes/auth.js";

Alpine.data("login", login);
Alpine.data("registro", registro);
Alpine.start();
