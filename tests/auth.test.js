// auth.test.js — Cuentas y sesión (RF-01 a RF-08, RN-02, RNF-01, RNF-04).
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { app, pool, env, request, API, limpiarBase, crearUsuario, entrar, usuarioConSesion, leerCookie, lineaCookie } from "./ayudas/preparar.js";

const CREDENCIALES_INCORRECTAS = "Correo o contraseña incorrectos. Revisa los datos e intenta de nuevo.";
const http = () => request(app);

before(limpiarBase);
after(() => pool.end());

describe("Sin sesión", () => {
    it("las tareas responden 401 «Inicia sesión para continuar.»", async () => {
        const r = await http().get(`${API}/tareas`);
        assert.equal(r.status, 401);
        assert.equal(r.body.ok, false);
        assert.equal(r.body.mensaje, "Inicia sesión para continuar.");
    });

    it("crear una tarea sin sesión responde 401 y no la crea", async () => {
        const r = await http().post(`${API}/tareas`).send({ titulo: "x" });
        assert.equal(r.status, 401);
        const [[{ n }]] = await pool.query("SELECT COUNT(*) AS n FROM tareas");
        assert.equal(n, 0);
    });

    it("GET /auth/me y POST /auth/logout responden 401 (RF-08)", async () => {
        assert.equal((await http().get(`${API}/auth/me`)).status, 401);
        assert.equal((await http().post(`${API}/auth/logout`)).status, 401);
    });

    it("GET /auth/login responde 405", async () => {
        assert.equal((await http().get(`${API}/auth/login`)).status, 405);
    });
});

describe("Registro (RF-01 a RF-03)", () => {
    const casos = [
        ["nombre de 1 letra", { nombre: "A", correo: "a@b.co", password: "12345678" }, "nombre"],
        ["nombre con números", { nombre: "Ana123", correo: "a@b.co", password: "12345678" }, "nombre"],
        ["correo sin dominio", { nombre: "Ana", correo: "ana@", password: "12345678" }, "correo"],
        ["contraseña de 7 caracteres", { nombre: "Ana", correo: "a@b.co", password: "1234567" }, "password"],
        ["contraseña de 73 caracteres", { nombre: "Ana", correo: "a@b.co", password: "x".repeat(73) }, "password"],
        ["contraseña de 37 «ñ» (74 bytes)", { nombre: "Ana", correo: "a@b.co", password: "ñ".repeat(37) }, "password"],
        ["sin contraseña", { nombre: "Ana", correo: "a@b.co" }, "password"],
    ];
    for (const [nombre, cuerpo, campo] of casos) {
        it(`${nombre} → 400 con el error en «${campo}»`, async () => {
            const r = await http().post(`${API}/auth/registro`).send(cuerpo);
            assert.equal(r.status, 400);
            assert.ok(r.body.errores?.[campo], JSON.stringify(r.body));
        });
    }

    it("el error de 7 caracteres dice cuántos tiene", async () => {
        const r = await http().post(`${API}/auth/registro`).send(casos[3][1]);
        assert.match(r.body.errores.password, /tiene 7/);
    });

    it("en local y en pruebas el registro está abierto: GET /configuracion → registro_abierto: true (RF-53)", async () => {
        const r = await http().get(`${API}/configuracion`);
        assert.equal(r.status, 200);
        assert.deepEqual(r.body.datos, { registro_abierto: true, demo_activa: false, demo_duracion_segundos: null });
    });

    it("la demo viene apagada: POST /auth/demo → 403 y no crea ninguna cuenta (iteración 9)", async () => {
        const r = await http().post(`${API}/auth/demo`).set("Content-Type", "application/json").send({});
        assert.equal(r.status, 403);
        assert.equal(r.body.mensaje, "La demo no está disponible en esta versión.");
        assert.equal(r.headers["set-cookie"], undefined);
        const [[{ n }]] = await pool.query("SELECT COUNT(*) AS n FROM usuarios WHERE es_demo = 1");
        assert.equal(n, 0);
    });

    it("registro válido → 201 con {id, nombre, correo}, sin contraseña ni hash (RF-01)", async () => {
        const r = await http().post(`${API}/auth/registro`)
            .send({ nombre: "  Ana   María  ", correo: "  Ana@Correo.COM ", password: "clave segura 1" });
        assert.equal(r.status, 201);
        assert.deepEqual(Object.keys(r.body.datos).sort(), ["correo", "id", "nombre"]);
        assert.equal(r.body.datos.nombre, "Ana María", "espacios normalizados");
        assert.equal(r.body.datos.correo, "ana@correo.com", "correo en minúsculas (RN-02)");
        assert.doesNotMatch(r.text, /clave segura|password|\$2b\$/);
        assert.equal(r.headers["set-cookie"], undefined, "registrarse no inicia sesión");
    });

    it("la contraseña se guarda con bcrypt costo 12 (RNF-01)", async () => {
        const [[fila]] = await pool.query("SELECT password_hash FROM usuarios WHERE correo = 'ana@correo.com'");
        assert.match(fila.password_hash, /^\$2b\$12\$/);
    });

    it("el mismo correo con otras mayúsculas → 409 y no crea otra cuenta (RF-02)", async () => {
        const r = await http().post(`${API}/auth/registro`)
            .send({ nombre: "Otra Ana", correo: "ANA@correo.com", password: "otra clave 22" });
        assert.equal(r.status, 409);
        assert.match(r.body.errores.correo, /Ya existe/);
        const [[{ n }]] = await pool.query("SELECT COUNT(*) AS n FROM usuarios WHERE correo = 'ana@correo.com'");
        assert.equal(n, 1);
    });
});

describe("Inicio de sesión (RF-04 a RF-06)", () => {
    let ana;
    before(async () => { ana = await crearUsuario({ nombre: "Ana Login", correo: "ana.login@correo.com", password: "clave de ana 1" }); });

    it("contraseña errónea y correo inexistente → 401 con EL MISMO mensaje (RF-05)", async () => {
        const malaClave = await http().post(`${API}/auth/login`).send({ correo: ana.correo, password: "equivocada" });
        const sinCuenta = await http().post(`${API}/auth/login`).send({ correo: "nadie@correo.com", password: "equivocada" });
        assert.equal(malaClave.status, 401);
        assert.equal(sinCuenta.status, 401);
        assert.equal(malaClave.body.mensaje, CREDENCIALES_INCORRECTAS);
        assert.equal(sinCuenta.body.mensaje, CREDENCIALES_INCORRECTAS);
    });

    it("el correo inexistente tarda lo mismo que la contraseña errónea (no delata qué cuentas existen)", async () => {
        // El hash del usuario de esta prueba es de costo 4; para comparar tiempos hace falta uno real (costo 12).
        await http().post(`${API}/auth/registro`).send({ nombre: "Tiempos", correo: "tiempos@correo.com", password: "clave de tiempos" });
        const medir = async (correo) => {
            const t = performance.now();
            await http().post(`${API}/auth/login`).send({ correo, password: "equivocada" });
            return performance.now() - t;
        };
        // Tres medidas de cada uno, intercaladas, y se toma la MENOR: es la que menos ruido tiene
        // (si el equipo está ocupado, una medida sola puede salir alta por azar).
        // Con la fuga, el correo inexistente tarda unos 5 ms frente a ~250 ms: la diferencia es enorme.
        const con = [], sin = [];
        for (let i = 0; i < 3; i++) {
            con.push(await medir("tiempos@correo.com"));
            sin.push(await medir("otro.inexistente@correo.com"));
        }
        const conCuenta = Math.min(...con), sinCuenta = Math.min(...sin);
        const detalle = `${Math.round(conCuenta)} ms con cuenta frente a ${Math.round(sinCuenta)} ms sin cuenta`;
        assert.ok(sinCuenta > conCuenta * 0.5, `el correo inexistente responde mucho más rápido: ${detalle}`);
        assert.ok(sinCuenta < conCuenta * 2, `el correo inexistente responde mucho más lento: ${detalle}`);
    });

    it("sin contraseña → 400 en «password»", async () => {
        const r = await http().post(`${API}/auth/login`).send({ correo: ana.correo });
        assert.equal(r.status, 400);
        assert.ok(r.body.errores.password);
    });

    it("una contraseña enorme (500 000 caracteres) → 401 sin colgar el servidor", async () => {
        const r = await http().post(`${API}/auth/login`).send({ correo: ana.correo, password: "x".repeat(500_000) });
        assert.equal(r.status, 401);
    });

    it("datos correctos (correo con mayúsculas y espacios) → 200 y saludo con el nombre (RF-04)", async () => {
        const r = await http().post(`${API}/auth/login`).send({ correo: " ANA.LOGIN@Correo.com", password: ana.password });
        assert.equal(r.status, 200);
        assert.equal(r.body.mensaje, "Hola, Ana Login.");
    });

    it("la sesión va en la cookie token: HttpOnly, SameSite=Strict, 2 h, y nunca en el cuerpo (RF-06, RNF-04)", async () => {
        const r = await http().post(`${API}/auth/login`).send({ correo: ana.correo, password: ana.password });
        const token = leerCookie(r, "token");
        const linea = lineaCookie(r, "token");
        assert.ok(token);
        assert.match(linea, /HttpOnly/);
        assert.match(linea, /SameSite=Strict/);
        assert.match(linea, /Max-Age=7200/);
        assert.doesNotMatch(linea, /Secure/, "en desarrollo y pruebas no hay HTTPS");
        assert.ok(!r.text.includes(token), "el JWT no debe ir en el cuerpo");
    });

    it("el JWT lleva solo el uuid (sub) y la hora del inicio (ini, ADR-024), firmado con HS256 y con vencimiento de 2 h", async () => {
        const r = await http().post(`${API}/auth/login`).send({ correo: ana.correo, password: ana.password });
        const { header, payload } = jwt.decode(leerCookie(r, "token"), { complete: true });
        assert.equal(header.alg, "HS256");
        assert.deepEqual(Object.keys(payload).sort(), ["exp", "iat", "ini", "sub"]);
        assert.equal(payload.sub, ana.uuid);
        assert.equal(payload.ini, payload.iat);
        assert.equal(payload.exp - payload.iat, 7200);
    });

    it("GET /auth/me con sesión → 200 con sus datos y sin el hash (RF-08)", async () => {
        const sesion = await entrar(ana.correo, ana.password);
        const r = await sesion.get("/auth/me");
        assert.equal(r.status, 200);
        assert.deepEqual(r.body.datos, { id: ana.uuid, nombre: "Ana Login", correo: ana.correo, es_demo: false, vence_en: null });
    });
});

describe("Tokens alterados, vencidos o falsos → 401", () => {
    let ana, beto, tokenAna;
    before(async () => {
        ana = await crearUsuario({ correo: "ana.token@correo.com" });
        beto = await crearUsuario({ correo: "beto.token@correo.com" });
        const r = await http().post(`${API}/auth/login`).send({ correo: ana.correo, password: ana.password });
        tokenAna = leerCookie(r, "token");
    });
    const conToken = (token) => http().get(`${API}/tareas`).set("Cookie", `token=${token}`);

    it("cambiar el usuario (sub) dentro del token rompe la firma, y la cookie se borra", async () => {
        const [cabecera, carga, firma] = tokenAna.split(".");
        const datos = JSON.parse(Buffer.from(carga, "base64url").toString());
        const cargaBeto = Buffer.from(JSON.stringify({ ...datos, sub: beto.uuid })).toString("base64url");
        const r = await conToken(`${cabecera}.${cargaBeto}.${firma}`);
        assert.equal(r.status, 401);
        assert.match(lineaCookie(r, "token"), /^token=;.*Expires=Thu, 01 Jan 1970/);
    });

    it("un token con alg «none» (sin firma)", async () => {
        const cabecera = Buffer.from('{"alg":"none","typ":"JWT"}').toString("base64url");
        const carga = Buffer.from(JSON.stringify({ sub: beto.uuid })).toString("base64url");
        assert.equal((await conToken(`${cabecera}.${carga}.`)).status, 401);
    });

    it("un token firmado con otro secreto", async () => {
        assert.equal((await conToken(jwt.sign({ sub: beto.uuid }, "otro-secreto-que-no-es-el-de-la-app-123"))).status, 401);
    });

    it("un token basura", async () => {
        assert.equal((await conToken("abc.def.ghi")).status, 401);
    });

    it("un token vencido → «Tu sesión terminó por inactividad…»", async () => {
        const vencido = jwt.sign({ sub: beto.uuid, exp: Math.floor(Date.now() / 1000) - 10 }, env.sesion.secreto);
        const r = await conToken(vencido);
        assert.equal(r.status, 401);
        assert.match(r.body.mensaje, /^Tu sesión terminó/);
    });

    it("un token válido de un usuario que no existe", async () => {
        const token = jwt.sign({ sub: "00000000-0000-4000-8000-00000000dead" }, env.sesion.secreto);
        assert.equal((await conToken(token)).status, 401);
    });
});

describe("Cuenta desactivada", () => {
    it("su sesión deja de servir y no puede volver a entrar (mismo mensaje genérico)", async () => {
        const carla = await usuarioConSesion({ correo: "carla.inactiva@correo.com" });
        await pool.query("UPDATE usuarios SET estado = 'inactivo' WHERE uuid = ?", [carla.usuario.uuid]);
        assert.equal((await carla.get("/tareas")).status, 401);
        const r = await http().post(`${API}/auth/login`).send({ correo: carla.usuario.correo, password: carla.usuario.password });
        assert.equal(r.status, 401);
        assert.equal(r.body.mensaje, CREDENCIALES_INCORRECTAS);
    });
});

describe("Cerrar sesión (RF-07)", () => {
    it("200 «Sesión cerrada.», borra las cookies y la siguiente petición responde 401", async () => {
        const sesion = await usuarioConSesion();
        const r = await sesion.post("/auth/logout");
        assert.equal(r.status, 200);
        assert.equal(r.body.mensaje, "Sesión cerrada.");
        const borrada = lineaCookie(r, "token");
        assert.match(borrada, /^token=;/);
        assert.match(borrada, /HttpOnly/);
        assert.match(borrada, /SameSite=Strict/);
        assert.match(borrada, /Path=\//);
        assert.match(lineaCookie(r, "csrf_token"), /^csrf_token=;/);
        assert.equal((await sesion.get("/tareas")).status, 401);
    });
});
