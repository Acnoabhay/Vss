import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join, resolve, dirname } from "node:path";

const root = process.cwd();
const pages = ["index.html", "login.html", "membership.html", "admin.html"];
const errors = [];
for (const page of pages) {
  const fullPath = join(root, page);
  if (!existsSync(fullPath)) { errors.push(`Missing required page: ${page}`); continue; }
  const html = readFileSync(fullPath, "utf8");
  const secretPatterns = [
    /SUPABASE_SERVICE_ROLE_KEY/i,
    /SUPABASE_JWT_SECRET/i,
    /RESEND_API_KEY/i,
    /OTP_PEPPER/i,
    /service_role\.[A-Za-z0-9_-]{20,}/i,
  ];
  for (const pattern of secretPatterns) if (pattern.test(html)) errors.push(`Possible server secret in ${page}: ${pattern}`);
  for (const match of html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)) {
    const raw = match[1].trim();
    if (!raw || /^(?:#|https?:|mailto:|tel:|javascript:|data:|blob:|\/\/)/i.test(raw)) continue;
    const local = decodeURIComponent(raw.split(/[?#]/, 1)[0]);
    const target = resolve(dirname(fullPath), local);
    if (!target.startsWith(root) || !existsSync(target)) errors.push(`Broken local reference in ${page}: ${raw}`);
  }
}
if (!existsSync(join(root, "assets"))) errors.push("Missing assets directory.");
if (errors.length) {
  console.error("VSS validation failed:");
  for (const error of errors) console.error(" - " + error);
  process.exit(1);
}
console.log("VSS validation passed: required pages, local references and frontend secret scan.");
