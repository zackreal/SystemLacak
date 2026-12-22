// Merakit versi statis di .demo-build/ untuk GitHub Pages:
//   komponen asli + pengganti di demo/ (data di browser) -> next build -> .demo-build/out
// Pemakaian: npm run build:demo            (basis /SystemLacak)
//            DEMO_BASE_PATH= npm run build:demo   (untuk domain sendiri)
import { spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(root, ".demo-build");
const base = process.env.DEMO_BASE_PATH ?? "/SystemLacak";

for (const name of existsSync(out) ? readdirSync(out) : []) {
  if (name !== ".next") rmSync(path.join(out, name), { recursive: true, force: true });
}
mkdirSync(out, { recursive: true });

// 1. Salin bagian aplikasi yang tidak butuh server
const copy = (rel) => cpSync(path.join(root, rel), path.join(out, rel), { recursive: true });
["components", "public", "lib/domain", "lib/format.ts", "postcss.config.mjs"].forEach(copy);
["app/globals.css", "app/layout.tsx", "app/error.tsx", "app/login", "app/account", "app/gallery", "app/insights"].forEach(copy);
for (const f of readdirSync(path.join(out, "lib/domain"))) if (f.endsWith(".test.ts")) rmSync(path.join(out, "lib/domain", f));

const edit = (rel, fn) => {
  const file = path.join(out, rel);
  const before = readFileSync(file, "utf8").replaceAll("\r\n", "\n");
  const after = fn(before);
  if (after === before) throw new Error(`Tidak ada yang berubah di ${rel}; sesuaikan scripts/build-demo.mjs`);
  writeFileSync(file, after);
};

// 2. Halaman publik: ganti query Prisma dengan data demo
const cut = (s, from, to) => {
  const a = s.indexOf(from);
  const b = s.indexOf(to, a);
  if (a < 0 || b < 0) throw new Error(`Pola tidak ditemukan: ${from}`);
  return s.slice(0, a) + s.slice(b);
};
const noServer = (s) => s.replace(/import \{ prisma \}.*\n/, "").replace(/export const dynamic = .*\n/, "");
edit("app/gallery/page.tsx", (s) =>
  cut(noServer(s), "  const galleryRaw", "  return (").replace(/import \{ ProjectGallerySection \}.*/, 'import { DemoGallery } from "@/components/demo-public";').replace(/<ProjectGallerySection [^>]*\/>/, "<DemoGallery />"));
edit("app/insights/page.tsx", (s) =>
  cut(noServer(s), "  const articlesRaw", "  return (").replace(/import \{ InsightsDirectoryView \}.*/, 'import { DemoArticles } from "@/components/demo-public";').replace(/<InsightsDirectoryView [^>]*\/>/, "<DemoArticles />"));

const article = noServer(readFileSync(path.join(root, "app/insights/[slug]/page.tsx"), "utf8").replaceAll("\r\n", "\n"));
const body = cut(cut(article, "export default async function", "  const paragraphs"), "import { notFound }", "import { SiteHeader }");
writeFileSync(
  path.join(out, "components/demo-article.tsx"),
  `"use client";\n\nimport { seedState, useDemo } from "@/lib/demo/store";\nimport { publicArticles } from "@/lib/demo/views";\n` +
    body.replace("  const paragraphs", `export function DemoArticle({ slug }: { slug: string }) {
  const all = publicArticles(useDemo() ?? seedState);
  const article = all.find((a) => a.slug === slug) ?? publicArticles(seedState).find((a) => a.slug === slug);
  if (!article) return null;
  const related = all.filter((a) => a.id !== article.id).slice(0, 3);
  const paragraphs`),
);
cpSync(path.join(root, "app/not-found.tsx"), path.join(out, "components/original-not-found.tsx"));

// 3. Timpa dengan berkas demo
cpSync(path.join(root, "demo"), out, { recursive: true });

// 4. Data perusahaan asli tidak ikut ke situs publik; path gambar diberi awalan basePath
for (const n of [1, 2]) rmSync(path.join(out, `public/images/legalitas-pt-${n}.webp`));
const masks = [
  [/\/images\/legalitas-pt-(\d)\.webp/g, "/images/legalitas-sample-$1.svg"],
  [/ NIB 0000000000000, NPWP 0000000000000000\./g, " Portfolio demo with sample data."],
  [/0000000000000/g, "Hidden in demo"],
  [/0000000000000000/g, "Hidden in demo"],
  [/https:\/\/wa\.me\/620000000000/g, "https://wa.me/0"],
  [/\+62 800 0000 0000/g, "(hidden in demo)"],
  [/export@example\.com/g, "export@example.com"],
  [/Alamat disamarkan, (Penggilingan, )?Cakung, Jakarta Timur 13940/g, "Jakarta Timur, Indonesia"],
];
const hits = masks.map(() => 0);
const files = (dir) => readdirSync(dir).flatMap((n) => {
  if (n === ".next") return [];
  const p = path.join(dir, n);
  return statSync(p).isDirectory() ? files(p) : [p];
});
for (const file of files(out).filter((f) => /\.(tsx?|json)$/.test(f))) {
  const before = readFileSync(file, "utf8");
  let s = before;
  masks.forEach(([re, to], i) => { s = s.replace(re, (...a) => { hits[i]++; return to.replace("$1", a[1] ?? ""); }); });
  s = s.replaceAll('"/images/', `"${base}/images/`);
  if (s !== before) writeFileSync(file, s);
}
hits.forEach((n, i) => { if (!n) throw new Error(`Data yang harus disamarkan tidak ditemukan: ${masks[i][0]}`); });

// .demo-build diabaikan Git, jadi Tailwind perlu diberi tahu sumbernya secara eksplisit
edit("app/globals.css", (s) => s.replace(/@import "tailwindcss";/, '@import "tailwindcss" source(none);\n@source "../app";\n@source "../components";'));

writeFileSync(path.join(out, "package.json"), JSON.stringify({ name: "bumi-charcoal-demo", private: true }));
writeFileSync(path.join(out, "tsconfig.json"), JSON.stringify({
  compilerOptions: { target: "ES2022", lib: ["dom", "dom.iterable", "esnext"], allowJs: true, skipLibCheck: true, strict: true, noEmit: true, esModuleInterop: true, module: "esnext", moduleResolution: "bundler", resolveJsonModule: true, isolatedModules: true, jsx: "react-jsx", incremental: true, plugins: [{ name: "next" }], paths: { "@/*": ["./*"], "next-auth/react": ["./lib/demo/next-auth-react.tsx"] } },
  include: ["next-env.d.ts", "**/*.ts", "**/*.tsx", ".next/types/**/*.ts"], exclude: ["node_modules", "out"],
}));
writeFileSync(path.join(out, "next.config.mjs"), `export default ${JSON.stringify({
  output: "export", basePath: base || undefined, trailingSlash: true, images: { unoptimized: true }, turbopack: { root },
  env: { NEXT_PUBLIC_BASE_PATH: base, NEXT_PUBLIC_DEMO_MODE: "true" },
}, null, 2)};\n`);

// 5. Build dan pastikan tidak ada data asli yang lolos
const res = spawnSync(process.execPath, [path.join(root, "node_modules/next/dist/bin/next"), "build"], { cwd: out, stdio: "inherit", env: { ...process.env, NEXT_TELEMETRY_DISABLED: "1" } });
if (res.status !== 0) process.exit(res.status ?? 1);
writeFileSync(path.join(out, "out/.nojekyll"), "");
const leaked = files(path.join(out, "out")).filter((f) => /0000000000000|0000000000000000|620000000000|800 0000 0000|legalitas-pt/.test(readFileSync(f, "latin1")) || /legalitas-pt/.test(f));
if (leaked.length) throw new Error(`Data perusahaan asli masih ada di: ${leaked.join(", ")}`);
console.log(`\nSelesai: ${path.join(out, "out")} (basePath "${base}")`);
