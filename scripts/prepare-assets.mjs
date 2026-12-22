import sharp from "sharp";
import { mkdir } from "node:fs/promises";

await mkdir("public/images", { recursive: true });
await Promise.all([
  sharp("design-assets/park-clean.png")
    .resize({ width: 1536 })
    .webp({ quality: 88 })
    .toFile("public/images/park-hero.webp"),
  sharp("design-assets/park-clean.png")
    .resize({ width: 900 })
    .webp({ quality: 85 })
    .toFile("public/images/park-mobile.webp"),
  sharp("design-assets/park-overview-original.png")
    .resize({ width: 2048 })
    .webp({ quality: 87 })
    .toFile("public/images/park-overview.webp"),
]);
