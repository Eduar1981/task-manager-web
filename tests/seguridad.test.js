// seguridad.test.js — Token CSRF (ADR-014), log_accesos (RNF-19), páginas privadas (RF-35) y cabeceras.
import { describe, it, before, after } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import { app, pool, env, request, API, limpiarBase, crearUsuario, entrar, usuarioConSesion, leerCookie, lineaCookie } from "./ayudas/preparar.js";

const NAVEGADOR = "PruebasTareas/1.0";
const http = () => request(app);
const eventos = async (evento) => (await pool.query("SELECT * FROM log_accesos WHERE evento = ? ORDER BY id", [evento]))[0];

/** Petición a mano, eligiendo qué cookies y qué cabecera CSRF lleva. */
function pedir(metodo, ruta, { token, csrfCookie, csrfCabecera } = {}) {
    const peticion = http()[metodo](API + ruta).set("User-Agent", NAVEGADOR);
    const cookies = [token && `token=${token}`, csrfCookie && `csrf_token=${csrfCookie}`].filter(Boolean);
    if (cookies.length) peticion.set("Cookie", cookies.join("; "));
    if (csrfCabecera) peticion.set("X-CSRF-Token", csrfCabecera);
    return peticion;
}

before(limpiarBase);
after(() => pool.end());

describe("Token CSRF (ADR-014)", () => {
    let ana, beto;
    before(async () => {
        const a = await crearUsuario({ correo: "ana.csrf@correo.com" });
        const b = await crearUsuario({ correo: "beto.csrf@correo.com" });
        const login = async (u) => {
            const r = await pedir("post", "/auth/login").send({ correo: u.correo, password: u.password });
            return { r, token: leerCookie(r, "token"), csrf: leerCookie(r, "csrf_token") };
        };
        ana = await login(a);
        beto = await login(b);
        await pool.query("DELETE FROM log_accesos"); // desde aquí solo cuentan los accesos denegados
    });
    const completa = (s) => ({ token: s.token, csrfCookie: s.csrf, csrfCabecera: s.csrf });

    it("el login entrega csrf_token legible por JavaScript (sin HttpOnly), SameSite=Strict y 2 h", () => {
        const linea = lineaCookie(ana.r, "csrf_token");
        assert.match(ana.csrf, /^[\w-]{43}\.[\w-]{43}$/, "formato <aleatorio>.<firma>");
        assert.doesNotMatch(linea, /HttpOnly/i);
        assert.match(linea, /SameSite=Strict/);
        assert.match(linea, /Max-Age=7200/);
        assert.match(lineaCookie(ana.r, "token"), /HttpOnly/, "la cookie de sesión sí es HttpOnly");
    });

    it("leer (GET) no necesita el token CSRF", async () => {
        assert.equal((await pedir("get", "/tareas", { token: ana.token })).status, 200);
    });

    const intentos = [
        ["sin la cabecera X-CSRF-Token", (s) => ({ token: s.token, csrfCookie: s.csrf })],
        ["con la cabecera pero sin la cookie csrf_token", (s) => ({ token: s.token, csrfCabecera: s.csrf })],
        ["con una cabecera distinta de la cookie", (s) => ({ token: s.token, csrfCookie: s.csrf, csrfCabecera: (s.csrf[0] === "A" ? "B" : "A") + s.csrf.slice(1) })],
        ["con cookie y cabecera iguales pero inventadas", (s) => ({ token: s.token, csrfCookie: `${"a".repeat(43)}.${"b".repeat(43)}`, csrfCabecera: `${"a".repeat(43)}.${"b".repeat(43)}` })],
        ["con la sesión de Ana y el token CSRF de Beto (está atado al usuario)", (s) => ({ token: s.token, csrfCookie: beto.csrf, csrfCabecera: beto.csrf })],
    ];
    for (const [nombre, opciones] of intentos) {
        it(`crear una tarea ${nombre} → 403`, async () => {
            const r = await pedir("post", "/tareas", opciones(ana)).send({ titulo: "No debe crearse" });
            assert.equal(r.status, 403);
            assert.equal(r.body.mensaje, "Tu sesión no es válida. Recarga la página.");
        });
    }

    it("ninguno de esos intentos creó una tarea", async () => {
        const [[{ n }]] = await pool.query("SELECT COUNT(*) AS n FROM tareas");
        assert.equal(n, 0);
    });

    it("con el token correcto → 201; editar o eliminar sin él → 403 y la tarea no cambia", async () => {
        const creada = await pedir("post", "/tareas", completa(ana)).send({ titulo: "Con CSRF" });
        assert.equal(creada.status, 201);
        const id = creada.body.datos.id;
        assert.equal((await pedir("patch", `/tareas/${id}`, { token: ana.token }).send({ titulo: "Cambiada" })).status, 403);
        assert.equal((await pedir("delete", `/tareas/${id}`, { token: ana.token })).status, 403);
        assert.equal((await pedir("get", `/tareas/${id}`, { token: ana.token })).body.datos.titulo, "Con CSRF");
        assert.equal((await pedir("patch", `/tareas/${id}`, completa(ana)).send({ completada: true })).status, 200);
    });

    it("sin sesión, el 401 va antes que el 403", async () => {
        assert.equal((await pedir("post", "/tareas").send({ titulo: "x" })).status, 401);
    });

    it("cada rechazo queda en log_accesos como acceso_denegado, con usuario, IP, navegador y motivo", async () => {
        const denegados = await eventos("acceso_denegado");
        assert.equal(denegados.length, 7);
        for (const fila of denegados) {
            assert.ok(fila.usuario_id && fila.ip);
            assert.equal(fila.navegador, NAVEGADOR);
            assert.match(fila.detalle, /^CSRF: /);
        }
    });

    it("GET /auth/me entrega un token nuevo si falta o es de otro usuario, y no lo toca si es válido", async () => {
        assert.ok(leerCookie(await pedir("get", "/auth/me", { token: ana.token }), "csrf_token"));
        assert.equal(leerCookie(await pedir("get", "/auth/me", { token: ana.token, csrfCookie: ana.csrf }), "csrf_token"), undefined);
        assert.ok(leerCookie(await pedir("get", "/auth/me", { token: ana.token, csrfCookie: beto.csrf }), "csrf_token"));
    });

    it("cerrar sesión también exige el token: una página ajena no puede cerrarte la sesión", async () => {
        assert.equal((await pedir("post", "/auth/logout", { token: beto.token })).status, 403);
        assert.equal((await pedir("get", "/auth/me", { token: beto.token })).status, 200, "la sesión sigue viva");
        assert.equal((await pedir("post", "/auth/logout", completa(beto))).status, 200);
    });
});

describe("Registro de accesos (RNF-19, ADR-012)", () => {
    let dora;
    before(async () => {
        await pool.query("DELETE FROM log_accesos");
        dora = await crearUsuario({ correo: "dora.log@correo.com", password: "clave de dora 1" });
    });

    it("login_exitoso y logout con usuario, IP y navegador", async () => {
        const login = await pedir("post", "/auth/login").send({ correo: dora.correo, password: dora.password });
        await pedir("post", "/auth/logout", { token: leerCookie(login, "token"), csrfCookie: leerCookie(login, "csrf_token"), csrfCabecera: leerCookie(login, "csrf_token") });
        const [exito] = await eventos("login_exitoso");
        const [salida] = await eventos("logout");
        assert.equal(exito.usuario_id, dora.id);
        assert.ok(exito.ip);
        assert.equal(exito.navegador, NAVEGADOR);
        assert.equal(salida.usuario_id, dora.id);
    });

    it("login_fallido guarda el correo intentado y el motivo interno, nunca la contraseña", async () => {
        await pedir("post", "/auth/login").send({ correo: dora.correo, password: "equivocada-SECRETA" });
        await pedir("post", "/auth/login").send({ correo: "nadie.log@correo.com", password: "otra-SECRETA" });
        const [conCuenta, sinCuenta] = await eventos("login_fallido");
        assert.equal(conCuenta.usuario_intentado, dora.correo);
        assert.equal(conCuenta.usuario_id, dora.id);
        assert.equal(conCuenta.detalle, "contraseña incorrecta");
        assert.equal(sinCuenta.usuario_intentado, "nadie.log@correo.com");
        assert.equal(sinCuenta.usuario_id, null);
        assert.match(sinCuenta.detalle, /^correo no registrado/);
        const [filas] = await pool.query("SELECT CONCAT_WS('|', usuario_intentado, detalle, navegador) AS t FROM log_accesos");
        assert.ok(!filas.some((f) => /SECRETA|clave de dora/.test(f.t)));
    });

    it("sesion_expirada se registra una vez, con el usuario", async () => {
        const vencido = jwt.sign({ sub: dora.uuid, exp: Math.floor(Date.now() / 1000) - 5 }, env.sesion.secreto);
        await pedir("get", "/tareas", { token: vencido });
        await pedir("get", "/tareas"); // el navegador ya no envía la cookie (el servidor la borró)
        const expiradas = await eventos("sesion_expirada");
        assert.equal(expiradas.length, 1);
        assert.equal(expiradas[0].usuario_id, dora.id);
    });
});

describe("Páginas privadas (RF-35)", () => {
    let sesion;
    before(async () => { sesion = await usuarioConSesion(); });

    it("sin sesión, / y /index.html llevan al login (303) y no se guardan en caché", async () => {
        for (const ruta of ["/", "/index.html"]) {
            const r = await http().get(ruta);
            assert.equal(r.status, 303);
            assert.equal(r.headers.location, "/login.html");
            assert.equal(r.headers["cache-control"], "no-store");
        }
    });

    it("quien nunca entró llega al login y no a «Tu sesión expiró»: con búsqueda en la URL o con solo la cookie CSRF", async () => {
        for (const [ruta, cookie] of [["/?buscar=informe&pagina=2", null], ["/", "csrf_token=abc"], ["/index.html", "otra=1"]]) {
            const pedido = http().get(ruta);
            if (cookie) pedido.set("Cookie", cookie);
            const r = await pedido;
            assert.equal(r.status, 303, `${ruta} ${cookie ?? "sin cookies"}`);
            assert.equal(r.headers.location, "/login.html");
            assert.doesNotMatch(r.text ?? "", /Tu sesión expiró/);
        }
    });

    it("con la sesión vencida o alterada, / muestra la página 401 y borra la cookie", async () => {
        const r = await http().get("/").set("Cookie", "token=abc.def.ghi");
        assert.equal(r.status, 401);
        assert.match(r.headers["content-type"], /text\/html/);
        assert.match(r.text, /Tu sesión expiró/);
        assert.match(lineaCookie(r, "token"), /^token=;/);
    });

    it("con sesión, / entrega la lista", async () => {
        const r = await sesion.agente.get("/");
        assert.equal(r.status, 200);
        assert.match(r.text, /Mis tareas/);
    });

    it("con sesión, login.html y registro.html llevan a / (303)", async () => {
        for (const ruta of ["/login.html", "/registro.html"]) {
            const r = await sesion.agente.get(ruta);
            assert.equal(r.status, 303);
            assert.equal(r.headers.location, "/");
        }
    });

    it("sin sesión, login.html, registro.html y las páginas 401 y 403 se ven", async () => {
        for (const ruta of ["/login.html", "/registro.html", "/errores/401.html", "/errores/403.html"]) {
            assert.equal((await http().get(ruta)).status, 200, ruta);
        }
    });
});

describe("Cabeceras de seguridad (helmet)", () => {
    it("CSP estricta, sin 'unsafe-eval' ni 'unsafe-inline' en los scripts (ADR-015)", async () => {
        const csp = (await http().get("/login.html")).headers["content-security-policy"];
        assert.match(csp, /script-src 'self'/);
        assert.doesNotMatch(csp, /unsafe-eval|script-src[^;]*unsafe-inline/);
    });

    it("nosniff, sin X-Powered-By y con respuestas comprimidas", async () => {
        const r = await http().get("/css/estilos.css").set("Accept-Encoding", "gzip");
        assert.equal(r.headers["x-content-type-options"], "nosniff");
        assert.equal(r.headers["x-powered-by"], undefined);
        assert.equal(r.headers["content-encoding"], "gzip");
    });
});
