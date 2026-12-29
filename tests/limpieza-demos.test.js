// limpieza-demos.test.js — Borrado de las cuentas demo vencidas (iteración 9, paso 4, ADR-022).
//
// Con la demo ENCENDIDA (como demo.test.js, la variable va antes de importar preparar.js): así se
// comprueba que ni siquiera con DEMO_ACTIVA=true la limpieza corre sola al cargar la app.
// La prueba con peticiones de la demo al mismo tiempo está en concurrencia.test.js.
import { describe, it, before, after, mock } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFile, readdir } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { tmpdir } from "node:os";
import path from "node:path";
import mysql from "mysql2/promise";

process.env.DEMO_ACTIVA = "true";
const { pool, env, limpiarBase, crearUsuario } = await import("./ayudas/preparar.js");
const Usuario = await import("../src/models/usuario.model.js");
const Tarea = await import("../src/models/tarea.model.js");
const Sesiones = await import("../src/models/sesion-pomodoro.model.js");
const Demo = await import("../src/models/demo.model.js");
const { limpiarDemosVencidas, programarLimpiezaDemos, CADA_MS } = await import("../src/helpers/limpieza-demos.js");
const { correoDemo, NOMBRE_DEMO, TAREAS_DE_EJEMPLO } = await import("../src/config/demo.js");
const { hoyColombia } = await import("../src/helpers/fechas.js");

after(() => pool.end());

const RAIZ = path.join(import.meta.dirname, "..");
const n = async (sql, params = []) => Number((await pool.query(sql, params))[0][0].n);

/** Una demo con los datos de ejemplo (8 tareas, 5 pomodoros) que venció hace `segundos` (negativo = aún vigente). */
async function demoVencidaHace(segundos, { correo = correoDemo() } = {}) {
    const demo = await Usuario.crearDemo({ nombre: NOMBRE_DEMO, correo, passwordHash: "x", segundos: 7200, tareas: TAREAS_DE_EJEMPLO });
    await pool.query("UPDATE usuarios SET vence_en = NOW() - INTERVAL ? SECOND WHERE id = ?", [segundos, demo.id]);
    return demo;
}

/** Una cuenta real con una tarea y un pomodoro completado; `inactiva` la deja con estado inactivo. */
async function cuentaReal({ inactiva = false } = {}) {
    const usuario = await crearUsuario();
    const tareaId = await Tarea.crearDeEjemplo(pool, usuario.id, { titulo: "Tarea real", prioridad: "alta", inicioEnDias: -1, finEnDias: 2 });
    await Sesiones.crearDeEjemplo(pool, usuario.id, tareaId, { haceDias: 1, hora: "09:00:00" });
    if (inactiva) await pool.query("UPDATE usuarios SET estado = 'inactivo' WHERE id = ?", [usuario.id]);
    return usuario;
}

/** Lo que tiene cada usuario en la base: { usuarios, tareas, sesiones, logs }. */
const loQueTiene = async (id) => ({
    usuarios: await n("SELECT COUNT(*) AS n FROM usuarios WHERE id = ?", [id]),
    tareas: await n("SELECT COUNT(*) AS n FROM tareas WHERE usuario_id = ?", [id]),
    sesiones: await n("SELECT COUNT(*) AS n FROM sesiones_pomodoro WHERE usuario_id = ?", [id]),
    logs: await n("SELECT COUNT(*) AS n FROM log_accesos WHERE usuario_id = ?", [id]),
});

/** Las entradas de la limpieza en el log de errores de hoy (storage/logs/errores-AAAA-MM-DD.log). */
async function erroresDeLimpieza() {
    const texto = await readFile(path.join(RAIZ, "storage", "logs", `errores-${hoyColombia()}.log`), "utf8").catch(() => "");
    return texto.split("\n").filter(Boolean).map((linea) => JSON.parse(linea)).filter((e) => e.metodo === "LIMPIEZA");
}

/** Un error como los de mysql2. */
const errorDeLaBase = (code, errno, mensaje) => Object.assign(new Error(mensaje), { code, errno });

/**
 * Una base simulada que falla en el DELETE número `fallaEn` con `error`, y anota cada paso.
 * Sirve para los fallos que no se pueden provocar sin cambiar permisos (sin DELETE) o sin suerte (1213).
 */
function baseQueFalla(fallaEn, error) {
    const pasos = [];
    let deletes = 0;
    const conexion = {
        beginTransaction: async () => { pasos.push("begin"); },
        query: async () => { pasos.push("corte"); return [[{ corte: new Date() }]]; },
        execute: async () => {
            deletes += 1;
            pasos.push(`delete ${deletes}`);
            if (deletes === fallaEn) throw error;
            return [{ affectedRows: 1 }];
        },
        commit: async () => { pasos.push("commit"); },
        rollback: async () => { pasos.push("rollback"); },
        release: () => { pasos.push("release"); },
    };
    return { pasos, base: { getConnection: async () => conexion } };
}

describe("Qué borra la limpieza (ADR-022)", () => {
    let real, inactiva, vigente, reciente, otroCorreo, vencida, muyVencida, antes, resultado;

    before(async () => {
        await limpiarBase();
        real = await cuentaReal();
        inactiva = await cuentaReal({ inactiva: true });
        vigente = await demoVencidaHace(-3600); // vence dentro de una hora
        reciente = await demoVencidaHace(4 * 60 + 50); // venció hace 4 min 50 s: dentro del margen
        // Trampa: una «demo» vencida hace un día pero sin el correo demo-…@demo.invalid. No la crea
        // ningún código; está para probar que el correo también se exige.
        otroCorreo = await demoVencidaHace(86400, { correo: `visitante-${randomBytes(4).toString("hex")}@demo.invalid` });
        vencida = await demoVencidaHace(5 * 60 + 10); // hace 5 min 10 s: fuera del margen
        muyVencida = await demoVencidaHace(3 * 3600);
        // La demo vencida con un pomodoro EN CURSO, una tarea eliminada y sus entradas en log_accesos.
        const [[{ id: tareaId }]] = await pool.query("SELECT id FROM tareas WHERE usuario_id = ? LIMIT 1", [muyVencida.id]);
        await pool.query("INSERT INTO sesiones_pomodoro (uuid, usuario_id, tarea_id) VALUES (UUID(), ?, ?)", [muyVencida.id, tareaId]);
        await pool.query("UPDATE tareas SET estado = 'inactivo' WHERE id <> ? AND usuario_id = ? LIMIT 1", [tareaId, muyVencida.id]);
        for (const u of [vencida, muyVencida, real]) {
            await pool.query("INSERT INTO log_accesos (usuario_id, evento, ip) VALUES (?, 'demo_creada', '127.0.0.1')", [u.id]);
        }

        antes = {};
        for (const u of [real, inactiva, vigente, reciente, otroCorreo, vencida, muyVencida]) antes[u.id] = await loQueTiene(u.id);
        resultado = await Demo.borrarVencidas();
    });

    it("borra las dos demos que vencieron hace más de 5 minutos, con sus 16 tareas y 11 pomodoros", () => {
        assert.deepEqual({ ...resultado, corte: undefined }, { corte: undefined, usuarios: 2, tareas: 16, sesiones: 11 });
        assert.ok(resultado.corte instanceof Date);
    });

    it("de las demos vencidas no queda la cuenta, ni sus tareas (también la eliminada), ni sus pomodoros (también el en curso)", async () => {
        for (const u of [vencida, muyVencida]) {
            const { logs, ...resto } = await loQueTiene(u.id);
            assert.deepEqual(resto, { usuarios: 0, tareas: 0, sesiones: 0 }, u.correo);
            assert.equal(logs, 1, "log_accesos no se borra");
        }
    });

    it("quedan intactas la cuenta real, la inactiva, la demo vigente, la vencida hace menos de 5 min y la de otro correo", async () => {
        const nombres = new Map([[real, "real"], [inactiva, "inactiva"], [vigente, "vigente"], [reciente, "reciente"], [otroCorreo, "otro correo"]]);
        for (const [u, nombre] of nombres) {
            assert.deepEqual(await loQueTiene(u.id), antes[u.id], nombre);
        }
        assert.deepEqual(antes[real.id], { usuarios: 1, tareas: 1, sesiones: 1, logs: 1 });
        assert.deepEqual(antes[inactiva.id], { usuarios: 1, tareas: 1, sesiones: 1, logs: 0 });
        assert.deepEqual(antes[vigente.id], { usuarios: 1, tareas: 8, sesiones: 5, logs: 0 });
        const [[f]] = await pool.query("SELECT estado FROM usuarios WHERE id = ?", [inactiva.id]);
        assert.equal(f.estado, "inactivo");
    });

    it("la hora de corte es la de la base menos 5 minutos", async () => {
        const [[{ diferencia }]] = await pool.query("SELECT TIMESTAMPDIFF(SECOND, ?, NOW()) AS diferencia", [resultado.corte]);
        assert.ok(diferencia >= 300 && diferencia < 330, `diferencia ${diferencia} s`);
    });

    it("una segunda vuelta no borra nada más", async () => {
        const otra = await Demo.borrarVencidas();
        assert.deepEqual([otra.usuarios, otra.tareas, otra.sesiones], [0, 0, 0]);
        assert.equal(await n("SELECT COUNT(*) AS n FROM usuarios WHERE id = ?", [reciente.id]), 1);
    });
});

describe("Si la limpieza falla, deshace todo, lo registra y el servidor sigue", () => {
    before(limpiarBase);

    it("falla a mitad de camino (una tarea de la demo con tiempos de otra cuenta) → se deshace todo, también lo ya borrado", async () => {
        const demo = await demoVencidaHace(3600);
        const real = await crearUsuario();
        // Un pomodoro de otra cuenta en una tarea de la demo: la app nunca lo hace, pero así el
        // segundo DELETE (tareas) falla por la llave foránea DESPUÉS de que el primero ya borró.
        const [[{ id: tareaId }]] = await pool.query("SELECT id FROM tareas WHERE usuario_id = ? LIMIT 1", [demo.id]);
        await Sesiones.crearDeEjemplo(pool, real.id, tareaId, { haceDias: 1, hora: "08:00:00" });
        const antes = await loQueTiene(demo.id);
        const errores = (await erroresDeLimpieza()).length;

        const r = await limpiarDemosVencidas();
        assert.deepEqual(r, { error: "ER_ROW_IS_REFERENCED_2" });
        assert.deepEqual(await loQueTiene(demo.id), antes, "los 5 pomodoros de la demo siguen: el rollback los devolvió");
        const nuevos = (await erroresDeLimpieza()).slice(errores);
        assert.equal(nuevos.length, 1);
        assert.equal(nuevos[0].ruta, "cuentas demo vencidas");
        assert.match(nuevos[0].mensaje, /foreign key constraint fails/i);

        // Sin la fila que estorbaba, la siguiente vuelta sí borra.
        await pool.query("DELETE FROM sesiones_pomodoro WHERE usuario_id = ?", [real.id]);
        assert.equal((await limpiarDemosVencidas()).usuarios, 1);
        assert.equal((await loQueTiene(demo.id)).usuarios, 0);
    });

    const casos = [
        ["interbloqueo (1213) en el segundo DELETE", 2, errorDeLaBase("ER_LOCK_DEADLOCK", 1213, "Deadlock found when trying to get lock; try restarting transaction")],
        ["sin permiso de DELETE (1142) en el primero", 1, errorDeLaBase("ER_TABLEACCESS_DENIED_ERROR", 1142, "DELETE command denied to user 'task_manager'@'localhost' for table `sesiones_pomodoro`")],
    ];
    for (const [nombre, fallaEn, error] of casos) {
        it(`${nombre} → rollback sin commit, lo registra y no lanza el error`, async () => {
            const { pasos, base } = baseQueFalla(fallaEn, error);
            const errores = (await erroresDeLimpieza()).length;
            const r = await limpiarDemosVencidas(() => Demo.borrarVencidas(base));
            assert.deepEqual(r, { error: error.code });
            const deletes = Array.from({ length: fallaEn }, (_, i) => `delete ${i + 1}`);
            assert.deepEqual(pasos, ["begin", "corte", ...deletes, "rollback", "release"]);
            const nuevos = (await erroresDeLimpieza()).slice(errores);
            assert.equal(nuevos.length, 1);
            assert.equal(nuevos[0].mensaje, error.message);
        });
    }

    it("con la base apagada (nadie escucha en el puerto) → lo registra y la siguiente vuelta funciona", async () => {
        const apagada = mysql.createPool({ ...env.db, port: 1, connectTimeout: 5000 });
        try {
            const errores = (await erroresDeLimpieza()).length;
            const r = await limpiarDemosVencidas(() => Demo.borrarVencidas(apagada));
            // Linux responde «conexión rechazada» al instante; Windows a veces reintenta y se vence el tiempo.
            assert.match(r.error, /^(ECONNREFUSED|ETIMEDOUT)$/);
            assert.equal((await erroresDeLimpieza()).length, errores + 1);
        } finally {
            await apagada.end();
        }
        const siguiente = await limpiarDemosVencidas();
        assert.equal(siguiente.error, undefined);
        assert.ok(siguiente.corte instanceof Date);
    });
});

describe("Cuándo corre la limpieza", () => {
    it("no se cruza consigo misma: mientras una vuelta sigue, la siguiente se salta", async () => {
        let terminar;
        const borrar = mock.fn(() => new Promise((listo) => { terminar = listo; }));
        const primera = limpiarDemosVencidas(borrar);
        assert.deepEqual(await limpiarDemosVencidas(borrar), { omitida: true });
        assert.equal(borrar.mock.callCount(), 1);
        terminar({ corte: new Date(), usuarios: 0, tareas: 0, sesiones: 0 });
        assert.equal((await primera).usuarios, 0);
        // Terminada la primera, la siguiente sí corre (también después de un error).
        await limpiarDemosVencidas(async () => { throw new Error("falla de prueba"); });
        assert.equal((await limpiarDemosVencidas(async () => ({ corte: new Date(), usuarios: 0 }))).usuarios, 0);
    });

    it("con DEMO_ACTIVA=false no se programa ni corre", () => {
        const limpiar = mock.fn();
        assert.equal(programarLimpiezaDemos({ activa: false, limpiar }), null);
        assert.equal(limpiar.mock.callCount(), 0);
    });

    it("con DEMO_ACTIVA=true corre al arrancar y después cada 15 minutos, hasta que se detiene", (t) => {
        t.mock.timers.enable({ apis: ["setInterval"] });
        const limpiar = mock.fn();
        const detener = programarLimpiezaDemos({ activa: true, limpiar });
        assert.equal(CADA_MS, 15 * 60 * 1000);
        assert.equal(limpiar.mock.callCount(), 1, "al arrancar");
        t.mock.timers.tick(CADA_MS - 1);
        assert.equal(limpiar.mock.callCount(), 1);
        t.mock.timers.tick(1);
        assert.equal(limpiar.mock.callCount(), 2, "a los 15 minutos");
        t.mock.timers.tick(CADA_MS);
        assert.equal(limpiar.mock.callCount(), 3, "a los 30 minutos");
        detener();
        t.mock.timers.tick(CADA_MS * 4);
        assert.equal(limpiar.mock.callCount(), 3);
    });

    it("no impide que el proceso se cierre: un proceso que solo la programó termina solo", async () => {
        const URL_LIMPIEZA = new URL("../src/helpers/limpieza-demos.js", import.meta.url).href;
        const secreto = () => randomBytes(48).toString("base64url");
        const variables = { PATH: process.env.PATH, SystemRoot: process.env.SystemRoot, NODE_ENV: "test",
            DB_USER: "task_manager", DB_NAME: "task_manager_test", JWT_SECRET: secreto(), CSRF_SECRET: secreto() };
        const codigo = `const { programarLimpiezaDemos } = await import(${JSON.stringify(URL_LIMPIEZA)});
            programarLimpiezaDemos({ activa: true, limpiar: () => {} }); console.log("programada");`;
        const r = await new Promise((listo) => {
            execFile(process.execPath, ["--input-type=module", "-e", codigo], { cwd: tmpdir(), env: variables, timeout: 10000 },
                (error, salida) => listo({ error, salida: salida.trim() }));
        });
        assert.equal(r.error, null, r.error?.killed ? "el proceso no terminó en 10 s: el reloj lo mantiene vivo" : String(r.error));
        assert.equal(r.salida, "programada");
    });

    it("no corre sola en las pruebas: con la app cargada y DEMO_ACTIVA=true, una demo vencida sigue ahí", async () => {
        assert.equal(env.demo.activa, true);
        await limpiarBase();
        const demo = await demoVencidaHace(3600);
        await new Promise((listo) => setTimeout(listo, 300));
        assert.equal((await loQueTiene(demo.id)).usuarios, 1);
    });

    it("con MANTENIMIENTO=true el servidor no la programa: se está migrando la base", async () => {
        // src/server.js de verdad, contra task_manager_test; se cierra con SIGTERM (process.emit, como en cierre.test.js).
        const arrancar = async (mantenimiento) => {
            const puerto = 43000 + Math.floor(Math.random() * 2000);
            const codigo = `
                await import(${JSON.stringify(new URL("../src/server.js", import.meta.url).href)});
                for (let i = 0; i < 50; i++) {
                    try { await fetch("http://127.0.0.1:${puerto}/api/v1/salud"); break; } catch {}
                    await new Promise((l) => setTimeout(l, 100));
                }
                await new Promise((l) => setTimeout(l, 300));
                process.emit("SIGTERM");`;
            const variables = { ...process.env, PORT: String(puerto), NODE_ENV: "test", DB_NAME: "task_manager_test", DEMO_ACTIVA: "true", MANTENIMIENTO: String(mantenimiento) };
            return new Promise((listo) => {
                execFile(process.execPath, ["--input-type=module", "-e", codigo], { cwd: RAIZ, env: variables, timeout: 20000 },
                    (error, salida) => listo({ codigo: error?.code ?? 0, salida }));
            });
        };
        const enMantenimiento = await arrancar(true);
        assert.equal(enMantenimiento.codigo, 0);
        assert.match(enMantenimiento.salida, /Limpieza de cuentas demo en pausa mientras dure el mantenimiento\./);
        assert.doesNotMatch(enMantenimiento.salida, /al arrancar y cada 15 minutos/);
        const normal = await arrancar(false);
        assert.equal(normal.codigo, 0);
        assert.match(normal.salida, /Limpieza de cuentas demo vencidas: al arrancar y cada 15 minutos\./);
    });

    it("solo server.js la programa (app.js, que cargan las pruebas, no)", async () => {
        const llamadas = [];
        for (const archivo of await archivosDeSrc()) {
            const texto = await readFile(path.join(RAIZ, "src", archivo), "utf8");
            if (/programarLimpiezaDemos\(\s*[^)]*\)/.test(texto.replace(/export function programarLimpiezaDemos/, ""))) llamadas.push(archivo);
        }
        assert.deepEqual(llamadas, ["server.js"]);
    });
});

/** Los .js de src/, con su ruta relativa en formato de Linux («models/demo.model.js»). */
async function archivosDeSrc() {
    const todos = await readdir(path.join(RAIZ, "src"), { recursive: true });
    return todos.filter((a) => a.endsWith(".js")).map((a) => a.split(path.sep).join("/")).sort();
}

// Un DELETE (o TRUNCATE, que también vacía) en SQL: «DELETE FROM x» o «DELETE t FROM x». No confunde
// router.delete(), la lista de métodos ["GET", "DELETE"] ni un comentario que diga «no es un DELETE».
const SQL_QUE_BORRA = /\b(?:DELETE\s+(?:\w+\s+)?FROM|TRUNCATE)\b/i;
const MODELO_DE_LA_DEMO = "models/demo.model.js";

describe("Ningún DELETE fuera del modelo de la demo (ADR-022)", () => {
    it("la búsqueda reconoce un DELETE de verdad y no confunde lo que no lo es", () => {
        for (const sql of ["DELETE FROM tareas WHERE id = ?", "delete t from tareas t", "`DELETE s FROM usuarios u STRAIGHT_JOIN", "TRUNCATE TABLE tareas"]) {
            assert.match(sql, SQL_QUE_BORRA, sql);
        }
        for (const texto of ["router.delete(", 'metodoNoPermitido(["GET", "PATCH", "DELETE"])', "No es un DELETE: el usuario de la base", "// DELETE /api/v1/tareas/:uuid — Eliminar"]) {
            assert.doesNotMatch(texto, SQL_QUE_BORRA, texto);
        }
    });

    it("ningún archivo de src/ borra filas, salvo models/demo.model.js", async () => {
        const archivos = await archivosDeSrc();
        assert.ok(archivos.includes(MODELO_DE_LA_DEMO) && archivos.includes("server.js"), "la búsqueda no encontró los archivos");
        const encontrados = [];
        for (const archivo of archivos.filter((a) => a !== MODELO_DE_LA_DEMO)) {
            const lineas = (await readFile(path.join(RAIZ, "src", archivo), "utf8")).split("\n");
            lineas.forEach((linea, i) => { if (SQL_QUE_BORRA.test(linea)) encontrados.push(`src/${archivo}:${i + 1}: ${linea.trim()}`); });
        }
        assert.deepEqual(encontrados, [], `DELETE fuera del modelo de la demo:\n${encontrados.join("\n")}`);
    });

    it("en el modelo de la demo, cada DELETE exige es_demo = 1, vence_en < corte y el correo demo-%@demo.invalid, y ninguno toca log_accesos", async () => {
        const texto = await readFile(path.join(RAIZ, "src", MODELO_DE_LA_DEMO), "utf8");
        const deletes = [...texto.matchAll(/`(DELETE[\s\S]*?)`/g)].map((m) => m[1]);
        assert.equal(deletes.length, 3);
        assert.deepEqual(deletes.map((sql) => /sesiones_pomodoro|tareas|usuarios/.exec(sql.replace(/^DELETE \w+ FROM usuarios u STRAIGHT_JOIN /, ""))[0]),
            ["sesiones_pomodoro", "tareas", "usuarios"], "en ese orden");
        for (const sql of deletes) {
            assert.match(sql, /es_demo = 1 AND (u\.)?vence_en < \? AND (u\.)?correo LIKE \?/, sql);
            assert.doesNotMatch(sql, /log_accesos/);
        }
        assert.equal(Demo.PATRON_CORREO, "demo-%@demo.invalid");
        assert.equal(Demo.MARGEN_MINUTOS, 5);
    });
});
