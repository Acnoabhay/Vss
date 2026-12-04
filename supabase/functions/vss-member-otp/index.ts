// VSS member portal verification and self-service operations.
// Required secrets: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, RESEND_API_KEY,
// OTP_FROM_EMAIL (verified Resend sender), OTP_PEPPER (long random secret).
const ALLOWED_ORIGIN = "https://acnoabhay.github.io";
const cors = {
  "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Max-Age": "86400",
  "Vary": "Origin",
  "Content-Type": "application/json",
};
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: cors });
const hex = (bytes: Uint8Array) => Array.from(bytes, b => b.toString(16).padStart(2, "0")).join("");
async function digest(value: string) {
  return hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));
}
Deno.serve(async (req) => {
  if (req.headers.get("origin") && req.headers.get("origin") !== ALLOWED_ORIGIN) return json({ error: "Origin not allowed." }, 403);
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return json({ error: "Method not allowed." }, 405);
  try {
    const base = (Deno.env.get("SUPABASE_URL") || "").replace(/\/$/, "");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
    const resendKey = Deno.env.get("RESEND_API_KEY") || "";
    const from = Deno.env.get("OTP_FROM_EMAIL") || "";
    const pepper = Deno.env.get("OTP_PEPPER") || "";
    if (!base || !serviceKey || !resendKey || !from || !pepper) return json({ error: "Email verification is not configured. Please contact VSS." }, 503);
    const headers = { apikey: serviceKey, Authorization: "Bearer " + serviceKey, "Content-Type": "application/json" };
    const db = async (path: string, init: RequestInit = {}) => {
      const r = await fetch(base + "/rest/v1/" + path, { ...init, headers: { ...headers, ...(init.headers || {}) } });
      const data = await r.json().catch(() => null);
      if (!r.ok) throw new Error(data?.message || "Database request failed.");
      return data;
    };
    const body = await req.json();
    const action = String(body.action || "");
    const membershipNo = String(body.membership_no || "").trim().toUpperCase();
    if (!/^VSS\d{5}$/.test(membershipNo)) return json({ error: "Enter a valid VSS membership ID." }, 400);

    const memberRows = await db("vss_id_cards?select=membership_no,full_name,branch,semester,phone,email,membership_category,photo_url,is_blocked&membership_no=eq." + encodeURIComponent(membershipNo) + "&limit=1");
    const member = memberRows?.[0];
    if (!member || member.is_blocked) return json({ error: "Invalid membership ID or access is blocked." }, 401);

    const requireSession = async () => {
      const token = String(body.session_token || "");
      if (token.length < 32 || token.length > 200) throw new Error("Your secure session has expired. Sign in again.");
      const tokenHash = await digest(token + ":" + pepper);
      const rows = await db("vss_member_email_otps?select=session_token_hash,session_expires_at&membership_no=eq." + encodeURIComponent(membershipNo) + "&limit=1");
      const session = rows?.[0];
      if (!session?.session_token_hash || session.session_token_hash !== tokenHash ||
          !session.session_expires_at || new Date(session.session_expires_at).getTime() <= Date.now()) {
        throw new Error("Your secure session has expired. Sign in again.");
      }
      return member;
    };

    if (action === "request") {
      const email = String(body.email || "").trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || String(member.email).toLowerCase() !== email) {
        return json({ error: "The VSS ID and registered email do not match." }, 400);
      }
      const recent = await db("vss_member_email_otps?select=last_sent_at&membership_no=eq." + encodeURIComponent(membershipNo) + "&limit=1");
      if (recent?.length && Date.now() - new Date(recent[0].last_sent_at).getTime() < 60000) return json({ error: "Please wait 60 seconds before requesting another code." }, 429);
      const otp = String(crypto.getRandomValues(new Uint32Array(1))[0] % 1000000).padStart(6, "0");
      const otpHash = await digest(membershipNo + ":" + email + ":" + otp + ":" + pepper);
      await db("vss_member_email_otps?on_conflict=membership_no", {
        method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ membership_no: membershipNo, email, otp_hash: otpHash, expires_at: new Date(Date.now() + 5 * 60000).toISOString(), attempts: 0, last_sent_at: new Date().toISOString(), session_token_hash: null, session_expires_at: null, verified_at: null })
      });
      const mail = await fetch("https://api.resend.com/emails", {
        method: "POST", headers: { Authorization: "Bearer " + resendKey, "Content-Type": "application/json" },
        body: JSON.stringify({ from, to: [email], subject: "Your VSS Member Portal verification code",
          html: "<div style='font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:24px;color:#17191d'><h2 style='color:#b51220'>VSS Community</h2><p>Your one-time verification code is:</p><div style='font-size:32px;font-weight:800;letter-spacing:8px;padding:16px;background:#f4f5f7;border-radius:10px;text-align:center'>" + otp + "</div><p>This code expires in 5 minutes. Do not share it with anyone.</p><p style='color:#68707b;font-size:12px'>If you did not request this code, ignore this email.</p></div>" })
      });
      if (!mail.ok) {
        await db("vss_member_email_otps?membership_no=eq." + encodeURIComponent(membershipNo), { method: "DELETE" }).catch(() => null);
        return json({ error: "The verification email could not be sent. Please try again later." }, 502);
      }
      return json({ success: true, message: "Verification code sent." });
    }

    if (action === "verify") {
      const email = String(body.email || "").trim().toLowerCase();
      const otp = String(body.otp || "").trim();
      if (String(member.email).toLowerCase() !== email || !/^\d{6}$/.test(otp)) return json({ error: "The verification code is invalid." }, 400);
      const rows = await db("vss_member_email_otps?select=email,otp_hash,expires_at,attempts&membership_no=eq." + encodeURIComponent(membershipNo) + "&limit=1");
      const row = rows?.[0];
      if (!row || String(row.email).toLowerCase() !== email || row.otp_hash === "VERIFIED") return json({ error: "Request a new verification code first." }, 400);
      if (new Date(row.expires_at).getTime() <= Date.now()) {
        await db("vss_member_email_otps?membership_no=eq." + encodeURIComponent(membershipNo), { method: "DELETE" });
        return json({ error: "The code has expired. Request a new one." }, 400);
      }
      if (Number(row.attempts) >= 5) return json({ error: "Too many incorrect attempts. Request a new code." }, 429);
      const candidate = await digest(membershipNo + ":" + email + ":" + otp + ":" + pepper);
      if (candidate !== row.otp_hash) {
        await db("vss_member_email_otps?membership_no=eq." + encodeURIComponent(membershipNo), { method: "PATCH", body: JSON.stringify({ attempts: Number(row.attempts) + 1 }) });
        return json({ error: "Incorrect verification code." }, 400);
      }
      const sessionToken = crypto.randomUUID() + crypto.randomUUID();
      const sessionExpiry = new Date(Date.now() + 30 * 60000).toISOString();
      await db("vss_member_email_otps?membership_no=eq." + encodeURIComponent(membershipNo), {
        method: "PATCH", body: JSON.stringify({ otp_hash: "VERIFIED", verified_at: new Date().toISOString(), attempts: 0, expires_at: sessionExpiry, session_token_hash: await digest(sessionToken + ":" + pepper), session_expires_at: sessionExpiry })
      });
      const { is_blocked: _blocked, email: _email, ...safeMember } = member;
      return json({ success: true, member: safeMember, session_token: sessionToken, expires_at: sessionExpiry });
    }

    if (action === "update") {
      await requireSession();
      const full_name = String(body.full_name || "").trim();
      const branch = String(body.branch || "").trim();
      const semester = String(body.semester || "").trim();
      const phone = String(body.phone || "").trim();
      const digits = phone.replace(/\D/g, "");
      const photoUrl = String(body.photo_url || "").trim();
      if (full_name.length < 2 || full_name.length > 100 || branch.length < 2 || branch.length > 80 ||
          !semester || semester.length > 40 || digits.length < 10 || digits.length > 15) {
        return json({ error: "Please provide valid name, branch, semester and mobile number details." }, 400);
      }
      if (photoUrl && !photoUrl.startsWith(base + "/storage/v1/object/public/vss-member-photos/")) return json({ error: "The selected profile photo URL is not valid." }, 400);
      const updatedRows = await db("vss_id_cards?membership_no=eq." + encodeURIComponent(membershipNo) + "&is_blocked=eq.false", {
        method: "PATCH", headers: { Prefer: "return=representation" },
        body: JSON.stringify({ full_name, branch, semester, phone, ...(photoUrl ? { photo_url: photoUrl } : {}) })
      });
      if (!updatedRows?.length) return json({ error: "The member record could not be updated." }, 404);
      const updated = updatedRows[0];
      const { is_blocked: _blocked, email: _email, ...safeMember } = updated;
      return json({ success: true, member: safeMember });
    }

    if (action === "core-status") {
      await requireSession();
      const requests = await db("vss_core_card_requests?select=membership_no,requested_role,status,approved_role,requested_at,reviewed_at&membership_no=eq." + encodeURIComponent(membershipNo) + "&limit=1");
      const request = requests?.[0] || null;
      let card = null;
      if (request?.status === "approved") card = { membership_no: member.membership_no, full_name: member.full_name, branch: member.branch, semester: member.semester, photo_url: member.photo_url, approved_role: request.approved_role, approved_at: request.reviewed_at };
      return json({ success: true, request, card });
    }

    if (action === "core-request") {
      await requireSession();
      const requestedRole = String(body.requested_role || "").trim();
      const category = String(member.membership_category || "").trim().toLowerCase();
      if (!["core member", "core team", "organizing committee"].includes(category)) return json({ error: "Premium cards are limited to Core Member, Core Team and Organizing Committee categories. Contact VSS administration if your category is incorrect." }, 403);
      if (requestedRole.length < 2 || requestedRole.length > 80) return json({ error: "Enter a valid core team role or designation." }, 400);
      const prior = await db("vss_core_card_requests?select=status,approved_role,requested_role&membership_no=eq." + encodeURIComponent(membershipNo) + "&limit=1");
      if (prior?.[0]?.status === "approved") return json({ success: true, status: "approved" });
      await db("vss_core_card_requests?on_conflict=membership_no", {
        method: "POST", headers: { Prefer: "resolution=merge-duplicates,return=minimal" },
        body: JSON.stringify({ membership_no: membershipNo, requested_role: requestedRole, status: "pending", approved_role: null, requested_at: new Date().toISOString(), reviewed_at: null, admin_note: null })
      });
      return json({ success: true, status: "pending" });
    }

    return json({ error: "Unsupported action." }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected server error.";
    return json({ error: message }, /expired|session/i.test(message) ? 401 : 500);
  }
});
