// frontend-marca.test.js — Nombre «Enfoque» y logo del anillo (guía 1.20).
//
// La app se llama Enfoque; lo que habla de tareas («Mis tareas», «Nueva tarea») sigue igual,
// y también el repositorio, las rutas, las cookies y las claves de localStorage.
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const leer = (ruta) => readFileSync(new URL(`../public/${ruta}`, import.meta.url), "utf8");

const PAGINAS = [
    "index.html", "login.html", "registro.html",
    "errores/401.html", "errores/403.html", "errores/404.html",
    "errores/500.html", "errores/503.html", "errores/sin-conexion.html",
];
const ANILLO = 'd="M12 4a8 8 0 1 1-8 8"';
const PUNTO = /<circle cx="12" cy="12" r="3\.1"/;

describe("Nombre de la app en las páginas", () => {
    for (const pagina of PAGINAS) {
        it(`${pagina}: «Enfoque» en el título y ningún «Tareas» como nombre`, () => {
            const html = leer(pagina);
            assert.match(html, /<title>[^<]+ · Enfoque<\/title>/);
            // «Tareas» con mayúscula solo puede aparecer dentro de un nombre de variable (hayTareas).
            const sueltas = html.match(/(?<![A-Za-z])Tareas(?![A-Za-z])/g) ?? [];
            assert.deepEqual(sueltas, []);
        });
        it(`${pagina}: favicon del anillo`, () => {
            assert.match(leer(pagina), /<link rel="icon" href="\/?img\/favicon\.svg" type="image\/svg\+xml">/);
        });
    }

    it("cabecera, pie y lector de pantalla con el nombre nuevo", () => {
        for (const pagina of ["index.html", ...PAGINAS.filter((p) => p.startsWith("errores/"))]) {
            const html = leer(pagina);
            assert.match(html, /aria-label="Enfoque, ir al inicio"/, pagina);
            assert.match(html, /<footer class="pie">Enfoque · por Shonna Tech<\/footer>/, pagina);
        }
        for (const pagina of ["login.html", "registro.html"]) {
            const html = leer(pagina);
            assert.match(html, /aria-label="Enfoque por Shonna Tech"/, pagina);
            assert.match(html, /cuenta__panel-nombre">Enfoque</, pagina);
            assert.match(html, /cuenta__logo-nombre">Enfoque</, pagina);
        }
        assert.match(leer("registro.html"), /Prueba Enfoque sin crear una cuenta\./);
    });

    it("con la marca más ancha, «Cerrar sesión» va sin icono en el celular para caber a 360 px", () => {
        assert.match(leer("index.html"), /<button type="button" class="boton boton--secundario usuario__salir"/);
        const css = leer("css/estilos.css");
        const movil = css.indexOf(".usuario__salir .icono { display: none; }");
        const tableta = css.indexOf("@media (min-width: 640px)");
        assert.ok(movil > 0 && movil < tableta, "se oculta antes de la media query de 640 px");
        assert.ok(css.indexOf(".usuario__salir .icono { display: block; }") > tableta, "y vuelve desde 640 px");
    });

    it("el panel del login habla de tareas y de tiempo (guía 1.21)", () => {
        const html = leer("login.html");
        assert.match(html, /<p class="cuenta__lema">Tus tareas y tu tiempo, en un solo lugar\.<\/p>/);
        assert.match(html, /<p class="cuenta__lema-texto">Organiza lo que tienes que hacer y mide cuánto te toma, con pomodoros\.<\/p>/);
        assert.doesNotMatch(html, /Lo que tienes que hacer, en un solo lugar/);
    });

    it("lo que habla de tareas no cambia", () => {
        const html = leer("index.html");
        assert.match(html, /<title>Mis tareas · Enfoque<\/title>/);
        assert.match(html, />Mis tareas</);
        assert.match(html, /Nueva tarea/);
        assert.match(leer("login.html"), /Entra para ver y organizar tus tareas\./);
    });

    it("las claves, cookies y la caché del Service Worker no se renombran", () => {
        const codigo = ["js/api.js", "js/utilidades/volver.js", "js/utilidades/alertas.js", "sw.js"]
            .map(leer).join("\n");
        assert.doesNotMatch(codigo, /["'`][^"'`]*enfoque[^"'`]*["'`]/, "ningún texto en minúsculas con «enfoque» (clave, ruta o cookie)");
        assert.match(leer("sw.js"), /const VERSION = "tareas-sin-conexion-v\d+"/);
        assert.match(leer("js/utilidades/volver.js"), /"tareas:volver"/);
    });
});

describe("Logo del anillo de enfoque", () => {
    it("logo.svg y favicon.svg: anillo y punto blancos sobre el cuadrado terracota", () => {
        for (const archivo of ["img/logo.svg", "img/favicon.svg"]) {
            const svg = leer(archivo);
            assert.match(svg, /<rect width="32" height="32" rx="8" fill="#B23A1E"\/>/, archivo);
            assert.ok(svg.includes(ANILLO), archivo);
            assert.match(svg, PUNTO, archivo);
            assert.match(svg, /aria-label="Logo de Enfoque"/, archivo);
            assert.doesNotMatch(svg, /M4 5h11|M9\.5 5v8\.5/, `${archivo}: ya no es la T con visto`);
        }
    });

    it("el favicon dibuja el anillo más grande que el logo, para leerse a 16 px", () => {
        const escala = (svg) => Number(svg.match(/scale\(([\d.]+)\)/)[1]);
        const logo = escala(leer("img/logo.svg"));
        const favicon = escala(leer("img/favicon.svg"));
        assert.ok(favicon > logo * 1.5, `favicon ${favicon} frente a logo ${logo}`);
        // El anillo (radio 8 + medio trazo 1.3) no se sale del cuadrado: margen de al menos 2 px.
        const margen = 16 - 9.3 * favicon;
        assert.ok(margen >= 2, `margen ${margen.toFixed(2)} px`);
    });

    it("el panel de login y registro usa el mismo anillo", () => {
        for (const pagina of ["login.html", "registro.html"]) {
            const html = leer(pagina);
            assert.ok(html.includes(ANILLO), pagina);
            assert.doesNotMatch(html, /M4 5h11/, pagina);
        }
    });

    it("el logo nunca se anima ni sirve de indicador de carga", () => {
        for (const archivo of ["img/logo.svg", "img/favicon.svg"]) {
            assert.doesNotMatch(leer(archivo), /<animate|<set |animation|transition|@keyframes/i, archivo);
        }
        const css = leer("css/estilos.css");
        const reglas = css.match(/[^{}]*(marca__logo|cuenta__logo-img|cuenta__panel-logo)[^{}]*\{[^}]*\}/g) ?? [];
        assert.ok(reglas.length > 0);
        for (const regla of reglas) assert.doesNotMatch(regla, /animation|transition|transform/, regla.trim());
        // El cargador gira, pero es su propio círculo: nunca el logo.
        for (const pagina of PAGINAS) {
            const html = leer(pagina);
            assert.doesNotMatch(html, /class="[^"]*cargador[^"]*"[^>]*>\s*<img[^>]*logo/, pagina);
            assert.doesNotMatch(html, /<img[^>]*(logo|favicon)\.svg[^>]*class="[^"]*cargador/, pagina);
        }
    });
});
