import sharp from "sharp";
import { readdir, mkdir } from "node:fs/promises";
import { join } from "node:path";
const source = process.argv[2] || "design-assets/moonlight-drive";
const target = "public/images/moonlight";
await mkdir(target, { recursive: true });
for (const name of await readdir(source)) {
  if (!/\.(png|jpg|jpeg)$/i.test(name)) continue;
  if (name.startsWith("file_") || name.startsWith("Moon Light")) continue;
  if (/-day\.(png|jpe?g)$/i.test(name) && !/^(map|rainbow)-day\./.test(name))
    continue;
  const output = name.replace(/\.(png|jpg|jpeg)$/i, ".webp");
  await sharp(join(source, name))
    .resize({
      width: name.startsWith("map-") ? 1800 : 1000,
      withoutEnlargement: true,
    })
    .webp({ quality: 84 })
    .toFile(join(target, output));
}
await sharp(join(source, "Moon Light Garden Logo (Develop)_Ori Colour.png"))
  .resize({ width: 700, withoutEnlargement: true })
  .png()
  .toFile(join(target, "moonlight-logo.png"));
for (const [file, output] of [
  ["file_0000000006188211b9f63dc98ebc317b.png", "astrobani-hello"],
  ["file_0000000067b48211a18515b2b2d050bb.png", "astrobani-wonder"],
  ["file_00000000ef04821190457f546db92f99.png", "astrobani-love"],
]) {
  await sharp(join(source, file))
    .resize({ width: 620, withoutEnlargement: true })
    .webp({ quality: 88 })
    .toFile(join(target, `${output}.webp`));
}
console.log("Prepared supplied maps, logo, mascot and landmark artwork.");
