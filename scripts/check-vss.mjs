import { existsSync, readFileSync } from "node:fs";
import { Script } from "node:vm";
import { join, resolve, dirname } from "node:path";

const root = process.cwd();
const pages = ["index.html", "login.html", "membership.html", "admin.html"];
const errors = [];
for (const page of pages) {
  const fullPath = join(root, page);
  if (!existsSync(fullPath)) { errors.push("Missing required page: " + page); continue; }
  const html = readFileSync(fullPath, "utf8");
  const secretPatterns = [
    /SUPABASE_SERVICE_ROLE_KEY/i,
    /SUPABASE_JWT_SECRET/i,
    /RESEND_API_KEY/i,
    /OTP_PEPPER/i,
    /service_role\.[A-Za-z0-9_-]{20,}/i,
  ];
  for (const pattern of secretPatterns) {
    if (pattern.test(html)) errors.push("Possible server secret in " + page + ": " + pattern);
  }
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (/\bsrc\s*=/i.test(match[1])) continue;
    const type = (match[1].match(/\btype\s*=\s*["']([^"']+)["']/i) || [])[1] || "text/javascript";
    if (!/^(?:text|application)\/(?:javascript|ecmascript|x-javascript)$/i.test(type)) continue;
    try { new Script(match[2], { filename: page + " inline script" }); }
    catch (error) { errors.push("JavaScript syntax error in " + page + ": " + error.message); }
  }
  for (const match of html.matchAll(/\b(?:src|href)\s*=\s*["']([^"']+)["']/gi)) {
    const raw = match[1].trim();
    if (!raw || /^(?:#|https?:|mailto:|tel:|javascript:|data:|blob:|\/\/)/i.test(raw)) continue;
    const local = decodeURIComponent(raw.split(/[?#]/, 1)[0]);
    const target = resolve(dirname(fullPath), local);
    if (!target.startsWith(root) || !existsSync(target)) errors.push("Broken local reference in " + page + ": " + raw);
  }
}
if (!existsSync(join(root, "assets"))) errors.push("Missing assets directory.");
if (errors.length) {
  console.error("VSS validation failed:");
  for (const error of errors) console.error(" - " + error);
  process.exit(1);
}
console.log("VSS validation passed: required pages, local references, inline JavaScript and frontend secret scan.");
