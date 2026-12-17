// Copies the website into www/, so the app and the site are always the same screens.
import { cpSync, rmSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
const site = fileURLToPath(new URL("../../", import.meta.url)), www = fileURLToPath(new URL("../www/", import.meta.url));
rmSync(www, { recursive: true, force: true });
mkdirSync(www + "media", { recursive: true });
for (const f of ["index.html", "hub.css", "hub.js", "hub-data.js", "hub-globe.js", "hub-land.js", "hub-icons.js", "api.js", "fonts", "icons", "img", "media/reel.mp4", "media/reel-poster.webp"]) cpSync(site + f, www + f, { recursive: true });
console.log("Copied the site into native/www");
