import sharp from "sharp";
import { mkdir } from "node:fs/promises";
await mkdir("public/images/moonlight", { recursive: true });
await sharp("design-assets/moonlight-map-original.jpeg")
  .resize({ width: 1491 })
  .webp({ quality: 90 })
  .toFile("public/images/moonlight/map.webp");
