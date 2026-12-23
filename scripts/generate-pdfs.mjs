import { spawn, spawnSync } from "node:child_process";
import { createReadStream, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const rootDir = dirname(dirname(fileURLToPath(import.meta.url)));
const distDir = join(rootDir, "dist");
const chromeCandidates = [
  process.env.CHROME_BIN,
  "google-chrome",
  "chromium",
  "chromium-browser",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
].filter(Boolean);
const chrome = chromeCandidates.find(
  (candidate) => spawnSync(candidate, ["--version"], { stdio: "ignore" }).status === 0,
);

if (!chrome) {
  throw new Error("Chrome/Chromium not found. Set CHROME_BIN to the browser executable.");
}

const pages = [
  ...(process.env.RESUME_STYLE ? ["/"] : []),
  ...readdirSync(join(distDir, "resume"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => `/resume/${entry.name}/`),
];

const mimeTypes = {
  ".css": "text/css",
  ".html": "text/html; charset=utf-8",
  ".ico": "image/x-icon",
  ".js": "text/javascript",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

const server = createServer((request, response) => {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, "http://localhost").pathname);
  } catch {
    response.writeHead(400).end();
    return;
  }

  const file = resolve(distDir, `.${pathname}`, pathname.endsWith("/") ? "index.html" : "");
  if (!file.startsWith(`${distDir}${sep}`) || !existsSync(file) || !statSync(file).isFile()) {
    response.writeHead(404).end();
    return;
  }

  response.setHeader("Content-Type", mimeTypes[extname(file)] ?? "application/octet-stream");
  createReadStream(file).pipe(response);
});

await new Promise((resolveListen) => server.listen(0, "127.0.0.1", resolveListen));
const port = server.address().port;
const chromeProfile = mkdtempSync(join(tmpdir(), "resume-pdf-"));

try {
  for (const page of pages) {
    const output = join(distDir, page, "resume.pdf");
    const args = [
      "--headless",
      "--disable-gpu",
      "--disable-dev-shm-usage",
      "--no-pdf-header-footer",
      "--virtual-time-budget=2000",
      `--user-data-dir=${chromeProfile}`,
      `--print-to-pdf=${output}`,
      `http://127.0.0.1:${port}${page}`,
    ];
    if (process.platform === "linux") args.unshift("--no-sandbox");

    await new Promise((resolveChrome, rejectChrome) => {
      const child = spawn(chrome, args, { stdio: ["ignore", "ignore", "pipe"] });
      let stderr = "";
      child.stderr.on("data", (chunk) => { stderr += chunk; });
      child.on("error", rejectChrome);
      child.on("close", (code) => code === 0 ? resolveChrome() : rejectChrome(new Error(stderr)));
    });

    if (!existsSync(output) || readFileSync(output).subarray(0, 5).toString() !== "%PDF-") {
      throw new Error(`Chrome did not create a valid PDF: ${output}`);
    }
    console.log(`Generated ${output}`);
  }
} finally {
  server.close();
  rmSync(chromeProfile, { recursive: true, force: true });
}
