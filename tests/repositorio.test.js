// repositorio.test.js — Lo que nunca debe llegar al repositorio público (revisión antes de la 1.0.0).
//
// El repositorio es público: si alguien edita usuario-app.sql con su contraseña real, o Git
// empieza a seguir un .env, esta prueba falla antes del commit siguiente.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";

const leer = (ruta) => readFileSync(new URL(`../${ruta}`, import.meta.url), "utf8");
const archivosEnGit = () => execFileSync("git", ["ls-files"], { cwd: new URL("..", import.meta.url), encoding: "utf8" })
    .split("\n").filter(Boolean);

describe("Repositorio público", () => {
    it("usuario-app.sql solo trae el marcador CAMBIA_ESTA_CLAVE, nunca una contraseña", () => {
        const sql = leer("database/usuario-app.sql");
        const claves = [...sql.matchAll(/IDENTIFIED BY '([^']*)'/g)].map((m) => m[1]);
        assert.deepEqual(claves, ["CAMBIA_ESTA_CLAVE"]);
        // Lo mismo que dicen las instrucciones del propio archivo y el README.
        assert.match(sql, /cámbiale CAMBIA_ESTA_CLAVE/);
        assert.match(leer("README.md"), /cambia `CAMBIA_ESTA_CLAVE`/);
    });

    it("Git no sigue el .env, copias *.local.sql ni registros", () => {
        const peligrosos = archivosEnGit().filter((f) =>
            /(^|\/)\.env(\.|$)/.test(f) && f !== ".env.example"
            || /\.local\.sql$/.test(f) || /\.log$/.test(f) || /^storage\/logs\//.test(f) || /\.bak$/.test(f));
        assert.deepEqual(peligrosos, []);
        const ignorados = leer(".gitignore");
        for (const regla of [".env", "*.local.sql", "*.log", "storage/logs/"]) assert.ok(ignorados.includes(regla), regla);
    });

    it("la guía de despliegue y .env.example listan todas las variables que lee env.js, sin valores secretos", () => {
        const codigo = leer("src/config/env.js");
        const leidas = new Set([
            ...[...codigo.matchAll(/process\.env\.([A-Z_]+)/g)].map((m) => m[1]),
            ...[...codigo.matchAll(/leer[A-Za-z]*\("([A-Z_]+)"/g)].map((m) => m[1]),
        ]);
        const guia = leer("docs/despliegue-hostinger.md");
        const enLaTabla = new Set([...guia.matchAll(/^\| `([A-Z_]+)` \|/gm)].map((m) => m[1]));
        const ejemplo = leer(".env.example");
        for (const variable of leidas) {
            assert.ok(enLaTabla.has(variable), `${variable} falta en la tabla de docs/despliegue-hostinger.md`);
            assert.match(ejemplo, new RegExp(`^${variable}=`, "m"), `${variable} falta en .env.example`);
        }
        for (const variable of enLaTabla) assert.ok(leidas.has(variable), `${variable} está en la guía pero env.js no la lee`);
        // La guía no trae secretos: ningún valor largo y aleatorio.
        assert.doesNotMatch(guia, /[A-Za-z0-9_-]{40,}/);
    });

    it("la versión es la misma en package.json, package-lock.json y el CHANGELOG", () => {
        const { version } = JSON.parse(leer("package.json"));
        const lock = JSON.parse(leer("package-lock.json"));
        assert.equal(lock.version, version);
        assert.equal(lock.packages[""].version, version);
        const changelog = leer("CHANGELOG.md");
        const primera = changelog.match(/^## \[(\d+\.\d+\.\d+)\] - \d{4}-\d{2}-\d{2}$/m);
        assert.equal(primera?.[1], version, "la versión más reciente del CHANGELOG es la de package.json");
        assert.ok(changelog.indexOf("## [Sin publicar]") < changelog.indexOf(`## [${version}]`));
    });

    it(".env.example no trae secretos: claves vacías o con un texto de ejemplo", () => {
        const lineas = leer(".env.example").split(/\r?\n/);
        const valor = (variable) => lineas.find((l) => l.startsWith(`${variable}=`))?.slice(variable.length + 1);
        assert.equal(valor("DB_PASSWORD"), "");
        // Un secreto real es aleatorio; el ejemplo son palabras en minúsculas unidas con «_».
        assert.match(valor("JWT_SECRET"), /^cambiar_[a-z_]+$/);
        assert.match(valor("CSRF_SECRET"), /^otra_[a-z_]+$/);
    });
});
