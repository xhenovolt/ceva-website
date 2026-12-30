import { receive } from "@/lib/forms/store";

const MAX_BYTES = 200_000;

const escape = (text) => text.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

/** For the few visitors whose browser runs no scripts. */
const plainPage = (message) => `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>CEVA</title>
<body style="font:1.1rem/1.6 system-ui;max-width:36rem;margin:4rem auto;padding:0 1.25rem"><p>${escape(message)}</p><p><a href="/">Go to the CEVA home page</a></p></body></html>`;

/** Receives a public form. */
export async function POST(request, { params }) {
  const wantsJson = request.headers.get("accept")?.includes("application/json");
  const answer = ({ status, ...body }) => (wantsJson
    ? Response.json(body, { status, headers: { "Cache-Control": "no-store" } })
    : new Response(plainPage(body.message), { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }));

  if (request.headers.get("sec-fetch-site") === "cross-site") return answer({ status: 403, message: "Please send this form from CEVA’s own website." });
  const { slug } = await params;
  let data;
  try {
    const body = await request.arrayBuffer();
    if (body.byteLength > MAX_BYTES) return answer({ status: 413, message: "Your message is too long." });
    data = await new Response(body, { headers: { "Content-Type": request.headers.get("content-type") ?? "" } }).formData();
  } catch {
    return answer({ status: 400, message: "Your message could not be read. Please try again." });
  }
  // The host sets these itself, so a visitor cannot choose their own.
  const address = request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";
  try {
    return answer(await receive(slug, data, address));
  } catch (error) {
    console.error("Form not saved:", error?.name, error?.code ?? "");
    return answer({ status: 500, message: "Your message was not sent. Please try again in a few minutes." });
  }
}
