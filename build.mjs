import { mkdir, readFile, writeFile, copyFile } from "node:fs/promises";
import { build } from "esbuild";

const output = new URL("./dist/", import.meta.url);
await mkdir(new URL("assets/", output), { recursive: true });
const pages = [
  { route: "", source: "overview.html", title: "Branding", current: "overview", crumb: "Overview" },
  { route: "explorations/130public/", source: "130public.html", title: "130public", current: "130public", crumb: "130public" }
];
for (const page of pages) {
  const content = await readFile(new URL(`./pages/${page.source}`, import.meta.url), "utf8");
  const active = name => page.current === name ? ' aria-current="page"' : "";
  const html = `<!doctype html>
<html lang="en" data-palette="grayscale" data-mode="dark">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="OneThirty Public branding explorations. Live identities, one exploration at a time.">
  <title>${page.title} / Branding / OneThirty Public</title>
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml">
  <link rel="stylesheet" href="/assets/site.css">
  ${page.current === "130public" ? '<script type="module" src="/assets/exploration.mjs"></script>' : ""}
</head>
<body>
  <a class="skip-link" href="#main">Skip to content</a>
  <header class="onethirty-header">
    <a aria-label="OneThirty Public branding home" class="onethirty-header__wordmark" href="/"><span>ONETHIRTY</span><span>PUBLIC</span></a>
  </header>
  <div class="docs">
    <aside class="sidebar">
      <h2>Branding</h2>
      <p class="sidebar-description">Identity explorations</p>
      <nav aria-label="Explorations">
        <a href="/"${active("overview")}>Overview</a>
        <a href="/explorations/130public/"${active("130public")}>130public</a>
      </nav>
      <p class="sidebar-note">A shared foundation.<br>Room to explore.</p>
    </aside>
    <main id="main" tabindex="-1">
      <nav class="breadcrumb" aria-label="Breadcrumb"><a href="/">ONETHIRTY / BRANDING</a><span aria-hidden="true">/</span><span aria-current="page">${page.crumb}</span></nav>
      ${content}
      <footer class="document-footer"><span>OneThirty Public / Branding</span><a href="https://github.com/130public/branding">Source on GitHub</a></footer>
    </main>
  </div>
</body>
</html>`;
  const directory = new URL(page.route, output);
  await mkdir(directory, { recursive: true });
  await writeFile(new URL("index.html", directory), html);
}
const css = await Promise.all(["vendor/onethirty.css", "styles.css"].map(path => readFile(new URL(path, import.meta.url), "utf8")));
await writeFile(new URL("assets/site.css", output), css.join("\n"));
await copyFile(new URL("favicon.svg", import.meta.url), new URL("assets/favicon.svg", output));
await copyFile(new URL("vendor/masthead-font-LICENSE.txt", import.meta.url), new URL("assets/masthead-font-LICENSE.txt", output));
await copyFile(new URL("vendor/three-LICENSE.txt", import.meta.url), new URL("assets/three-LICENSE.txt", output));
await build({
  entryPoints: [new URL("./exploration.mjs", import.meta.url).pathname],
  outfile: new URL("assets/exploration.mjs", output).pathname,
  bundle: true, format: "esm", minify: true, legalComments: "eof"
});
console.log("Built branding overview and 130public exploration in dist/");
