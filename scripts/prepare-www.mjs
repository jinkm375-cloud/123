import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const out = path.join(root, "www");

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });

fs.copyFileSync(path.join(root, "index.html"), path.join(out, "index.html"));
fs.cpSync(path.join(root, "css"), path.join(out, "css"), { recursive: true });
fs.cpSync(path.join(root, "js"), path.join(out, "js"), { recursive: true });

console.log("Prepared www/ successfully.");
