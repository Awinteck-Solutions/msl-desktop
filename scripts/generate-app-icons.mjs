/**
 * Builds installer/app icons (white background) for macOS (.icns) and Windows (.ico).
 * Source: assets/mslogo.png
 */
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";
import png2icons from "png2icons";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const assetsDir = path.join(root, "assets");
const publicDir = path.join(root, "public");
const sourceLogo = path.join(assetsDir, "mslogo.png");
const masterPng = path.join(assetsDir, "mslogo-icon-1024.png");
const iconBase = path.join(assetsDir, "mslogo");

const BRAND_BLUE = { r: 30, g: 58, b: 138 };

async function logoOnWhiteCanvas(size) {
  const resized = await sharp(sourceLogo)
    .resize(Math.round(size * 0.9), Math.round(size * 0.4), {
      fit: "inside",
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const { data, info } = resized;
  const pixels = new Uint8Array(data);
  for (let i = 0; i < pixels.length; i += 4) {
    const r = pixels[i];
    const g = pixels[i + 1];
    const b = pixels[i + 2];
    const a = pixels[i + 3];
    if (a === 0) continue;

    if (r < 48 && g < 48 && b < 48) {
      pixels[i + 3] = 0;
      continue;
    }

    const lum = (r + g + b) / 3;
    if (lum > 175) {
      pixels[i] = BRAND_BLUE.r;
      pixels[i + 1] = BRAND_BLUE.g;
      pixels[i + 2] = BRAND_BLUE.b;
      pixels[i + 3] = 255;
    }
  }

  const keyed = await sharp(pixels, {
    raw: { width: info.width, height: info.height, channels: 4 },
  })
    .png()
    .toBuffer();

  return sharp({
    create: {
      width: size,
      height: size,
      channels: 3,
      background: { r: 255, g: 255, b: 255 },
    },
  })
    .composite([{ input: keyed, gravity: "center" }])
    .png()
    .toBuffer();
}

async function main() {
  if (!fs.existsSync(sourceLogo)) {
    console.error("Missing", sourceLogo);
    process.exit(1);
  }

  const master = await logoOnWhiteCanvas(1024);
  fs.writeFileSync(masterPng, master);

  const icns = png2icons.createICNS(master, png2icons.BICUBIC, 0);
  const ico = png2icons.createICO(master, png2icons.BICUBIC, 0, false);

  if (!icns || !ico) {
    console.error("png2icons failed to generate icns/ico");
    process.exit(1);
  }

  fs.writeFileSync(`${iconBase}.icns`, icns);
  fs.writeFileSync(`${iconBase}.ico`, ico);

  const windowPng = await logoOnWhiteCanvas(512);
  fs.writeFileSync(path.join(publicDir, "mslogo.png"), windowPng);
  fs.copyFileSync(`${iconBase}.icns`, path.join(publicDir, "mslogo.icns"));

  console.log("Wrote:", `${iconBase}.icns`, `${iconBase}.ico`, masterPng);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});