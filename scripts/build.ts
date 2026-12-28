import tailwind from "bun-plugin-tailwind";
import { cp, mkdir, rm } from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";

const outdir = path.resolve("dist");

if (existsSync(outdir)) {
  await rm(outdir, { recursive: true, force: true });
}
await mkdir(outdir, { recursive: true });

const result = await Bun.build({
  entrypoints: ["public/index.html"],
  outdir,
  minify: true,
  sourcemap: "linked",
  target: "browser",
  plugins: [tailwind],
});

if (!result.success) {
  console.error("Build failed:");
  for (const log of result.logs) {
    console.error(log);
  }
  process.exit(1);
}

const srcAssets = path.resolve("public/assets");
const destAssets = path.resolve(outdir, "assets");
if (existsSync(srcAssets)) {
  await cp(srcAssets, destAssets, { recursive: true });
}

const srcTextures = path.resolve("public/textures");
const destTextures = path.resolve(outdir, "textures");
if (existsSync(srcTextures)) {
  await cp(srcTextures, destTextures, { recursive: true });
}

const srcModels = path.resolve("public/models");
const destModels = path.resolve(outdir, "models");
if (existsSync(srcModels)) {
  await cp(srcModels, destModels, { recursive: true });
}

await Bun.write(path.resolve(outdir, ".nojekyll"), "");

console.log(`Build succeeded: ${result.outputs.length} output files written to ./dist`);
