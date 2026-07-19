import { spawn } from "node:child_process";
import { mkdir } from "node:fs/promises";
import { resolve } from "node:path";
import { chromium } from "@playwright/test";

const root = resolve(import.meta.dirname, "..");
const server = spawn(
  "npm",
  ["run", "dev", "--", "--host", "127.0.0.1", "--port", "4198", "--strictPort"],
  { cwd: root, shell: process.platform === "win32", stdio: "ignore" },
);
try {
  await new Promise((resolveReady, rejectReady) => {
    const timer = setTimeout(
      () => rejectReady(new Error("Vite did not start")),
      20_000,
    );
    const interval = setInterval(async () => {
      try {
        const response = await fetch("http://127.0.0.1:4198");
        if (response.ok) {
          clearInterval(interval);
          clearTimeout(timer);
          resolveReady();
        }
      } catch {}
    }, 150);
  });
  await mkdir(resolve(root, "docs/assets"), { recursive: true });
  const browser = await chromium.launch();
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 },
    deviceScaleFactor: 1,
  });
  await page.goto("http://127.0.0.1:4198", { waitUntil: "networkidle" });
  await page.screenshot({
    path: resolve(root, "docs/assets/patchbay-demo.png"),
    fullPage: true,
  });
  await browser.close();
  console.log(
    "Captured docs/assets/patchbay-demo.png from the running application.",
  );
} finally {
  server.kill();
}
