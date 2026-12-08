const GATEWAY_URL = "https://connector-gateway.lovable.dev/google_mail/gmail/v1";

const b64 = (s: string) =>
  btoa(Array.from(new TextEncoder().encode(s), (b) => String.fromCharCode(b)).join(""));
const header = (v: string) => (/^[\x00-\x7F]*$/.test(v) ? v : `=?UTF-8?B?${b64(v)}?=`);

function gmailKeys() {
  const lovable = process.env["LOVABLE_API_KEY"];
  const gmail = process.env["GOOGLE_MAIL_API_KEY"];
  return lovable && gmail ? { lovable, gmail } : null;
}

export function gmailConfigured() {
  return gmailKeys() !== null;
}

export async function gmailProfile(): Promise<string | null> {
  const k = gmailKeys();
  if (!k) return null;
  const r = await fetch(`${GATEWAY_URL}/users/me/profile`, {
    headers: { Authorization: `Bearer ${k.lovable}`, "X-Connection-Api-Key": k.gmail },
  });
  if (!r.ok) return null;
  const j = (await r.json()) as { emailAddress?: string };
  return j.emailAddress ?? null;
}

export async function sendGmail(to: string, subject: string, body: string): Promise<string> {
  const k = gmailKeys();
  if (!k) throw new Error("Gmail is not connected");
  const raw = b64(
    [`To: ${to}`, `Subject: ${header(subject)}`, "MIME-Version: 1.0", 'Content-Type: text/plain; charset="UTF-8"', "", body].join("\r\n"),
  ).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  const r = await fetch(`${GATEWAY_URL}/users/me/messages/send`, {
    method: "POST",
    headers: { Authorization: `Bearer ${k.lovable}`, "X-Connection-Api-Key": k.gmail, "Content-Type": "application/json" },
    body: JSON.stringify({ raw }),
  });
  if (!r.ok) {
    const t = await r.text();
    console.error(`Gmail send failed [${r.status}]: ${t}`);
    throw new Error(`Gmail rejected the message (${r.status})`);
  }
  const j = (await r.json()) as { id?: string };
  return j.id ?? "";
}

export async function linkedinProfile(): Promise<{ name: string; email: string | null } | null> {
  const lovable = process.env["LOVABLE_API_KEY"];
  const li = process.env["LINKEDIN_API_KEY"];
  if (!lovable || !li) return null;
  const r = await fetch("https://connector-gateway.lovable.dev/linkedin/v2/userinfo", {
    headers: { Authorization: `Bearer ${lovable}`, "X-Connection-Api-Key": li },
  });
  if (!r.ok) {
    console.error(`LinkedIn userinfo failed [${r.status}]: ${await r.text()}`);
    return null;
  }
  const j = (await r.json()) as { name?: string; email?: string };
  return { name: j.name ?? "LinkedIn member", email: j.email ?? null };
}
