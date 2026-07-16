import { build } from "esbuild";
import fs from "node:fs/promises";
import path from "node:path";

const root = process.cwd();
const pluginDir = path.join(root, "com.jesses.youtubedial.sdPlugin");
const extensionDir = path.join(root, "dist", "chrome-extension");

await fs.mkdir(pluginDir, { recursive: true });
await fs.mkdir(extensionDir, { recursive: true });

await build({
  entryPoints: [path.join(root, "src", "plugin", "plugin.ts")],
  bundle: true,
  platform: "node",
  target: "node24",
  outfile: path.join(pluginDir, "plugin.js"),
  format: "esm",
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" }
});

await build({
  entryPoints: [path.join(root, "src", "helper", "main.ts")],
  bundle: true,
  platform: "node",
  target: "node24",
  outfile: path.join(pluginDir, "helper.js"),
  format: "esm",
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" }
});

await build({
  entryPoints: [path.join(root, "src", "extension", "background.ts")],
  bundle: true,
  platform: "browser",
  target: "chrome116",
  outfile: path.join(extensionDir, "background.js"),
  format: "esm"
});

await build({
  entryPoints: [path.join(root, "src", "extension", "content.ts")],
  bundle: true,
  platform: "browser",
  target: "chrome116",
  outfile: path.join(extensionDir, "content.js")
});

await fs.copyFile("src/extension/manifest.json", path.join(extensionDir, "manifest.json"));
