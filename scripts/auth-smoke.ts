const BASE = process.env.BASE_URL ?? "http://localhost:4000";

type Session = { user: { id: string; email: string } };

type ApiResponse = {
  user?: { id?: string; email?: string };
  message?: string;
  session?: unknown;
  document?: { id?: string; name?: string };
  documents?: { id?: string }[];
  error?: string;
  ok?: boolean;
  success?: boolean;
};

const email = `smoke-${Date.now()}@docnyx.test`;
const password = "DocnyxSmoke!2026";

const cookieJar = new Map<string, string>();

function storeCookies(response: Response) {
  const raw = response.headers.getSetCookie?.() ?? [];
  for (const cookie of raw) {
    const [pair, ...attributes] = cookie.split(";");
    const index = pair.indexOf("=");
    if (index < 0) continue;
    const name = pair.slice(0, index).trim();
    const value = pair.slice(index + 1).trim();
    const expired = attributes.some((attribute) => {
      const trimmed = attribute.trim().toLowerCase();
      return trimmed === "max-age=0" || trimmed.startsWith("expires=") && new Date(trimmed.slice(8)) < new Date();
    });
    if (!value || expired) {
      cookieJar.delete(name);
      continue;
    }
    cookieJar.set(name, value);
  }
}

function cookieHeader() {
  return [...cookieJar.entries()].map(([name, value]) => `${name}=${value}`).join("; ");
}

async function request(path: string, init: RequestInit = {}) {
  const response = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      Origin: BASE,
      ...(cookieJar.size > 0 ? { Cookie: cookieHeader() } : {}),
      ...(init.headers ?? {}),
    },
  });
  storeCookies(response);
  return { status: response.status, data: (await response.json().catch(() => ({}))) as ApiResponse };
}

async function main() {
  const signUp = await request("/api/auth/sign-up/email", {
    method: "POST",
    body: JSON.stringify({ email, password, name: "Smoke Tester" }),
  });
  console.log("sign-up ->", signUp.status, signUp.data?.user?.email ?? signUp.data?.message);

  const session = await request("/api/auth/get-session");
  if (!session.data?.session) {
    throw new Error("No session after sign-up.");
  }
  const user = session.data as Session;
  console.log("session ->", session.status, user.user.email);

  const unauthenticated = await fetch(`${BASE}/api/documents`);
  console.log("documents without session ->", unauthenticated.status);

  const created = await request("/api/documents", {
    method: "POST",
    body: JSON.stringify({
      name: "smoke.pdf",
      tool: "pdf-to-text",
      toolLabel: "PDF to Text",
      size: 2048,
      pages: 1,
      status: "completed",
    }),
  });
  console.log("create document ->", created.status, created.data?.document?.id ?? created.data?.error);

  const list = await request("/api/documents");
  console.log("list documents ->", list.status, `count=${list.data?.documents?.length ?? 0}`);

  const id = list.data?.documents?.[0]?.id;
  if (id) {
    const renamed = await request(`/api/documents/${id}`, {
      method: "PATCH",
      body: JSON.stringify({ name: "smoke-renamed.pdf" }),
    });
    console.log("rename document ->", renamed.status, renamed.data?.document?.name ?? renamed.data?.error);

    const fetched = await request(`/api/documents/${id}`);
    console.log("get document ->", fetched.status, fetched.data?.document?.name ?? fetched.data?.error);

    const removed = await request(`/api/documents?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    console.log("delete document ->", removed.status, removed.data?.ok ?? removed.data?.error);
  }

  const signOut = await request("/api/auth/sign-out", { method: "POST", body: "{}" });
  console.log("sign-out ->", signOut.status, signOut.data?.success ?? signOut.data?.message);

  const afterSignOut = await request("/api/documents");
  console.log("documents after sign-out ->", afterSignOut.status);
}

main().catch((error) => {
  console.error("FAILED", error);
  process.exit(1);
});
