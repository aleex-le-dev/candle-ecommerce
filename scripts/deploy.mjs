// Déploiement sur l'hébergement Plesk (PulseHeberg) via FTPS.
//
//   npm run deploy            build + envoi des fichiers modifiés + redémarrage de l'app
//   npm run deploy -- --full  renvoie tout (ignore le manifeste local)
//   npm run deploy -- --skip-build
//
// Identifiants dans .env.deploy (ignoré par git) :
//   FTP_HOST=frweb12.pulseheberg.net   (nom du certificat TLS du serveur)
//   FTP_USER=ecommerce
//   FTP_PASSWORD=...
//   FTP_DIR=app                        (dossier distant = « Application root » Plesk)
//   SITE_URL=https://ecommerce.salutalex.fr
//   CONTACT_EMAIL=...                  (adresse de contact affichée sur le site, intégrée au build)
//
// Les secrets de l'application (MONGODB_URI, AUTH_SECRET, Stripe...) ne sont PAS envoyés :
// ils se règlent dans Plesk > Node.js > variables d'environnement.

import { execSync } from "node:child_process";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { Client } from "basic-ftp";

const ROOT = path.resolve(import.meta.dirname, "..");
const STANDALONE = path.join(ROOT, ".next", "standalone");
const MANIFEST = path.join(ROOT, ".deploy-manifest.json");
const args = new Set(process.argv.slice(2));

function loadEnv(file) {
  if (!fs.existsSync(file)) throw new Error(`${path.basename(file)} introuvable`);
  const env = {};
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z_]+)\s*=\s*(.*)\s*$/);
    if (m) env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return env;
}

const cfg = loadEnv(path.join(ROOT, ".env.deploy"));
for (const k of ["FTP_HOST", "FTP_USER", "FTP_PASSWORD", "FTP_DIR", "SITE_URL"]) {
  if (!cfg[k]) throw new Error(`${k} manquant dans .env.deploy`);
}
const REMOTE = "/" + cfg.FTP_DIR.replace(/^\/+|\/+$/g, "");

// 1. Build
if (!args.has("--skip-build")) {
  console.log("> next build");
  execSync("npx next build", {
    cwd: ROOT,
    stdio: "inherit",
    env: {
      ...process.env,
      NODE_ENV: "production",
      NEXT_PUBLIC_BASE_URL: cfg.SITE_URL,
      // Adresse publique de contact : hors du dépôt (public), injectée au build
      ...(cfg.CONTACT_EMAIL ? { NEXT_PUBLIC_CONTACT_EMAIL: cfg.CONTACT_EMAIL } : {}),
      // Valeur factice : la vraie URI n'est lue qu'à l'exécution (variable Plesk).
      MONGODB_URI: process.env.MONGODB_URI || "mongodb://build-placeholder/none",
    },
  });
}
if (!fs.existsSync(path.join(STANDALONE, "server.js"))) throw new Error("build standalone absent");

// 2. Fichiers statiques servis par server.js ; pas de fichiers .env dans l'envoi.
// public/ est recopié depuis zéro : un fichier supprimé du projet disparaît aussi du serveur.
fs.rmSync(path.join(STANDALONE, "public"), { recursive: true, force: true });
fs.cpSync(path.join(ROOT, "public"), path.join(STANDALONE, "public"), { recursive: true });
fs.cpSync(path.join(ROOT, ".next", "static"), path.join(STANDALONE, ".next", "static"), { recursive: true });
for (const f of [".env", ".env.production", ".env.local", ".env.production.local"]) {
  fs.rmSync(path.join(STANDALONE, f), { force: true });
}

// 3. Inventaire local
function walk(dir, out = []) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, e.name);
    const st = fs.statSync(full); // suit les liens/jonctions Windows
    if (st.isDirectory()) walk(full, out);
    else if (st.isFile()) out.push(full);
  }
  return out;
}
const local = {};
for (const full of walk(STANDALONE)) {
  const rel = path.relative(STANDALONE, full).split(path.sep).join("/");
  local[rel] = createHash("sha1").update(fs.readFileSync(full)).digest("hex");
}

const previous = !args.has("--full") && fs.existsSync(MANIFEST)
  ? JSON.parse(fs.readFileSync(MANIFEST, "utf8"))
  : {};
const toUpload = Object.keys(local).filter((f) => previous[f] !== local[f]);
const toDelete = Object.keys(previous).filter((f) => !(f in local));
console.log(`> ${Object.keys(local).length} fichiers, ${toUpload.length} à envoyer, ${toDelete.length} à supprimer`);

// 4. Envoi FTPS — le serveur coupe parfois la connexion : reconnexion + nouvel essai
const done = { ...previous };
const save = () => fs.writeFileSync(MANIFEST, JSON.stringify(done));

// Une coupure TLS peut remonter hors de la promesse en cours : on la journalise,
// la promesse échoue (ou expire) et la boucle de reprise prend le relais.
process.on("uncaughtException", (err) => {
  if (["ECONNRESET", "EPIPE", "ETIMEDOUT"].includes(err?.code)) console.warn(`  (coupure ${err.code})`);
  else { save(); throw err; }
});

let client = null;
let cwd = null;
async function connect() {
  client?.close();
  client = new Client(60_000);
  cwd = null;
  await client.access({
    host: cfg.FTP_HOST,
    user: cfg.FTP_USER,
    password: cfg.FTP_PASSWORD,
    secure: true,
    secureOptions: { servername: cfg.FTP_HOST },
  });
}
async function cd(dir) {
  if (cwd === dir) return;
  await client.ensureDir(dir);
  cwd = dir;
}
async function withRetry(label, fn) {
  for (let attempt = 1; ; attempt++) {
    try {
      if (!client || client.closed) await connect();
      return await fn();
    } catch (err) {
      if (attempt >= 6) throw new Error(`${label} : ${err?.message ?? err}`);
      console.warn(`  nouvel essai ${attempt} (${label}) : ${err?.code ?? err?.message ?? err}`);
      client?.close();
      client = null;
      await new Promise((r) => setTimeout(r, 2000 * attempt));
    }
  }
}

try {
  let n = 0;
  for (const rel of toUpload) {
    const dir = path.posix.dirname(rel);
    await withRetry(rel, async () => {
      await cd(dir === "." ? REMOTE : `${REMOTE}/${dir}`);
      await client.uploadFrom(path.join(STANDALONE, rel), path.posix.basename(rel));
    });
    done[rel] = local[rel];
    if (++n % 200 === 0) { console.log(`  ${n}/${toUpload.length}`); save(); }
  }
  for (const rel of toDelete) {
    await withRetry(rel, () => client.remove(`${REMOTE}/${rel}`).catch(() => {}));
    delete done[rel];
  }

  // 5. Redémarrage Passenger (Plesk) : toucher tmp/restart.txt
  const stamp = path.join(ROOT, ".next", "restart.txt");
  fs.writeFileSync(stamp, new Date().toISOString());
  await withRetry("restart.txt", async () => {
    await cd(`${REMOTE}/tmp`);
    await client.uploadFrom(stamp, "restart.txt");
  });
  console.log(`> déployé sur ${cfg.SITE_URL}`);
} finally {
  save();
  client?.close();
}
