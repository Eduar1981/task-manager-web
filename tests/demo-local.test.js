// demo-local.test.js — «npm run demo:local» solo trabaja con task_manager_test (iteración 9, paso 5).
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { readFileSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { BASE_DEMO, prepararEntorno, revisarBaseDemo, VARIABLES_DEMO } from "../scripts/demo-local.js";

const RAIZ = fileURLToPath(new URL("..", import.meta.url));
const SCRIPT = fileURLToPath(new URL("../scripts/demo-local.js", import.meta.url));

describe("npm run demo:local", () => {
    it("está en package.json", () => {
        const { scripts } = JSON.parse(readFileSync(new URL("../package.json", import.meta.url), "utf8"));
        assert.equal(scripts["demo:local"], "node scripts/demo-local.js");
    });

    it("fija puerto 3001, demo encendida, registro cerrado y la base de pruebas, aunque digan otra cosa", () => {
        const entorno = prepararEntorno({ DB_NAME: "task_manager", DEMO_ACTIVA: "false", PORT: "3000", DB_USER: "yo" });
        assert.equal(entorno.PORT, "3001");
        assert.equal(entorno.DEMO_ACTIVA, "true");
        assert.equal(entorno.REGISTRO_ABIERTO, "false");
        assert.equal(entorno.DB_NAME, "task_manager_test");
        assert.equal(entorno.NODE_ENV, "development");
        assert.equal(entorno.DB_USER, "yo", "lo demás sale del .env, sin tocarlo");
        assert.equal(entorno.DEMO_DURACION, undefined);
        assert.equal(prepararEntorno({}, "6m").DEMO_DURACION, "6m");
        assert.ok(Object.isFrozen(VARIABLES_DEMO));
    });

    it("si la base configurada o la conectada es otra, no arranca", () => {
        assert.equal(revisarBaseDemo(BASE_DEMO, BASE_DEMO), null);
        assert.match(revisarBaseDemo("task_manager", BASE_DEMO), /solo usa la base task_manager_test.*«task_manager»\. No arranca/);
        assert.match(revisarBaseDemo(BASE_DEMO, "task_manager"), /MariaDB quedó conectado a «task_manager»\. No arranca/);
        assert.match(revisarBaseDemo(BASE_DEMO, null), /«ninguna»/);
    });

    it("de verdad: con DB_NAME=task_manager en el sistema se conecta igual a task_manager_test y no toca el .env", async () => {
        const archivoEnv = new URL("../.env", import.meta.url);
        const antes = (() => { try { return statSync(archivoEnv).mtimeMs; } catch { return null; } })();
        const { codigo, salida } = await new Promise((resolver) => {
            execFile(process.execPath, [SCRIPT, "--solo-revisar"], { cwd: RAIZ, env: { ...process.env, DB_NAME: "task_manager", NODE_ENV: "test" } },
                (error, stdout, stderr) => resolver({ codigo: error?.code ?? 0, salida: stdout + stderr }));
        });
        assert.equal(codigo, 0, salida);
        assert.match(salida, /Demo local: base task_manager_test, registro cerrado/);
        const despues = (() => { try { return statSync(archivoEnv).mtimeMs; } catch { return null; } })();
        assert.equal(despues, antes);
    });
});
