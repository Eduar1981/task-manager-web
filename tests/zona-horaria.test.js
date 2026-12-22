// zona-horaria.test.js — Toda la app con el proceso de Node en una zona lejana (RNF-23, SDD §4.5).
//
// Asia/Tokyo es UTC+9: 14 horas de diferencia con Colombia. Si algún lugar usara la zona
// del sistema (getHours(), toLocaleString() sin zona…), estas pruebas lo mostrarían.
// La zona se pone ANTES de cargar la app (import dinámico), para que nada arranque en otra.
process.env.TZ = "Asia/Tokyo";

const { describe, it, before, after } = await import("node:test");
const { default: assert } = await import("node:assert/strict");
const { pool, limpiarBase, usuarioConSesion } = await import("./ayudas/preparar.js");
const { fechaHoraColombia } = await import("../src/helpers/fechas.js");

after(() => pool.end());

describe("Con el proceso en Asia/Tokyo, todo sigue en hora de Colombia (RNF-23)", () => {
    let ana, tarea;
    before(async () => {
        await limpiarBase();
        ana = await usuarioConSesion();
        tarea = (await ana.post("/tareas", { titulo: "Pagar arriendo" })).body.datos;
    });

    it("la zona del proceso de verdad es otra (UTC+9)", () => {
        assert.equal(new Date(0).getHours(), 9);
    });

    it("la conexión a la base está en -05:00 y NOW() va 5 h detrás de UTC", async () => {
        const [[{ zona, dif }]] = await pool.query(
            "SELECT @@session.time_zone AS zona, TIMESTAMPDIFF(HOUR, UTC_TIMESTAMP(), NOW()) AS dif");
        assert.equal(zona, "-05:00");
        assert.equal(Number(dif), -5);
    });

    it("iniciar un pomodoro devuelve la hora actual de Colombia, no la de Tokio", async () => {
        const antes = fechaHoraColombia(new Date(Date.now() - 5000));
        const s = (await ana.post(`/tareas/${tarea.id}/pomodoros`)).body.datos;
        const despues = fechaHoraColombia(new Date(Date.now() + 5000));
        assert.match(s.inicio, /-05:00$/);
        assert.ok(s.inicio >= antes && s.inicio <= despues, `${s.inicio} entre ${antes} y ${despues}`);
        assert.ok(Math.abs(Date.parse(s.ahora) - Date.now()) < 5000, "ahora es la hora real");
    });

    it("una sesión de las 23:30 del 21 de diciembre sale como 2026-12-21T23:30:00-05:00", async () => {
        const { id } = (await ana.get("/pomodoros/activo")).body.datos;
        await pool.query("UPDATE sesiones_pomodoro SET inicio = '2026-12-21 23:30:00' WHERE uuid = ?", [id]);
        const r = await ana.post(`/pomodoros/${id}/terminar`);
        assert.equal(r.body.datos.inicio, "2026-12-21T23:30:00-05:00");
        assert.equal(r.body.datos.fin, "2026-12-21T23:55:00-05:00");
    });
});
