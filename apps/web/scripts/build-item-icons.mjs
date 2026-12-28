// Images des objets (page « Apprivoiser ») : convertit un dossier de « <Nom anglais>.png » (ou .webp)
// en WebP dans public/items, puis liste ce qui manque encore. Aucun accès au réseau.
//   node apps/web/scripts/build-item-icons.mjs <dossier d'images> [dossier de sortie]
// Les noms de fichiers du wiki passent aussi (« 300px-Cooked_Prime_Meat.png ») : app/lib/item-file-name.ts.
// Les noms connus viennent de app/lib/item-icons.ts (Node lit le TypeScript directement, 22.18 au moins).
// sharp n'est pas une dépendance du projet : il est déjà installé avec les outils de Cloudflare.
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { itemNameFromFile } from "../app/lib/item-file-name.ts";
import { ITEM_ICONS, MISSING_ITEM_ICONS } from "../app/lib/item-icons.ts";

const MAX_SIZE = 96;
const MAX_BYTES = 8 * 1024;
const EXTENSIONS = [".png", ".webp"];

const source = process.argv[2];
const OUT = process.argv[3] ? path.resolve(process.argv[3]) : fileURLToPath(new URL("../public/items/", import.meta.url));
if (!source || !existsSync(source)) {
  console.error("Usage : node apps/web/scripts/build-item-icons.mjs <dossier de « <Nom anglais>.png » ou .webp> [dossier de sortie]");
  process.exit(1);
}

const slugOf = (name) =>
  name
    .toLowerCase()
    .replace(/[()]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
const known = new Set([...Object.keys(ITEM_ICONS), ...MISSING_ITEM_ICONS]);

/** Qualité la plus haute qui tient sous la limite de poids. */
async function toWebp(file) {
  const image = await sharp(readFileSync(file))
    .resize({ width: MAX_SIZE, height: MAX_SIZE, fit: "inside", withoutEnlargement: true })
    .ensureAlpha()
    .png()
    .toBuffer();
  let out;
  for (const quality of [90, 80, 70, 60, 50]) {
    out = await sharp(image).webp({ quality, alphaQuality: 100, effort: 6 }).toBuffer();
    if (out.length < MAX_BYTES) break;
  }
  return out;
}

mkdirSync(OUT, { recursive: true });
const added = [];
const done = new Map();
for (const file of readdirSync(source).sort()) {
  if (!EXTENSIONS.includes(path.extname(file).toLowerCase())) continue;
  const name = itemNameFromFile(path.basename(file, path.extname(file)), known);
  if (!name) {
    console.warn(`Ignoré, nom inconnu : ${file}`);
    continue;
  }
  if (done.has(name)) {
    console.warn(`Ignoré : ${file}, « ${name} » vient déjà de ${done.get(name)}`);
    continue;
  }
  done.set(name, file);
  const slug = ITEM_ICONS[name] ?? slugOf(name);
  const buffer = await toWebp(path.join(source, file));
  writeFileSync(path.join(OUT, `${slug}.webp`), buffer);
  const { width, height, hasAlpha } = await sharp(buffer).metadata();
  console.log(`${slug}.webp  ${width}×${height}  alpha ${hasAlpha ? "oui" : "NON"}  ${buffer.length} o`);
  if (buffer.length >= MAX_BYTES) console.warn(`  au-dessus de 8 Ko : ${slug}.webp`);
  if (!ITEM_ICONS[name]) added.push(`  ${JSON.stringify(name)}: "${slug}",`);
}

const files = readdirSync(OUT).filter((f) => f.endsWith(".webp"));
const sizes = files.map((f) => statSync(path.join(OUT, f)).size);
console.log(`\n${files.length} images dans ${OUT},${sizes.reduce((a, b) => a + b, 0)} o, la plus lourde ${Math.max(0, ...sizes)} o`);

if (added.length) {
  console.log("\nÀ ajouter dans ITEM_ICONS (et à retirer de MISSING_ITEM_ICONS) :");
  console.log(added.join("\n"));
}

const missing = [...known].filter((name) => !existsSync(path.join(OUT, `${ITEM_ICONS[name] ?? slugOf(name)}.webp`))).sort();
console.log(`\nManquants (${missing.length}) :`);
for (const name of missing) console.log(`  ${name}.png`);
