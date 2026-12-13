// Server-side proxy from the browser to the Spized API.
//
// Why it exists: the API is a separate NestJS app. The browser calls this route
// and this route calls the API, so there is no CORS problem and no API origin in
// the client bundle. The backend URL comes from API_URL at request time, so a
// production deployment never falls back to localhost unless API_URL is unset.
//
// The API uses GET, POST, PUT, PATCH and DELETE. All of them are forwarded here;
// a missing method used to answer 405 and looked like a broken button.
import { NextRequest, NextResponse } from "next/server";

const DEFAULT_API_URL = "http://localhost:4000";
const TIMEOUT_MS = 15_000;

function backendBase(): string {
  return (process.env.API_URL || DEFAULT_API_URL).replace(/\/+$/, "");
}

/** Only allow clean absolute paths so a caller cannot point the proxy at another origin. */
function targetUrl(request: NextRequest): string | null {
  const requested = request.nextUrl.searchParams.get("path") || "/";
  if (!requested.startsWith("/") || requested.startsWith("//")) return null;
  if (/^\/[a-z]+:/i.test(requested)) return null;
  return `${backendBase()}${requested}`;
}

async function forward(request: NextRequest) {
  const target = targetUrl(request);
  if (!target) {
    return NextResponse.json(
      { success: false, message: "Invalid API path." },
      { status: 400 }
    );
  }

  const headers: Record<string, string> = { Accept: "application/json" };
  const contentType = request.headers.get("content-type");
  if (contentType) headers["Content-Type"] = contentType;
  const authorization = request.headers.get("authorization");
  if (authorization) headers["Authorization"] = authorization;
  // Pass the visitor's address so the API's per-client rate limits work behind this proxy.
  // The API only trusts it with the shared secret (server-side env, never sent to browsers).
  const proxyKey = process.env.PROXY_SHARED_SECRET;
  if (proxyKey) {
    // On Vercel, x-forwarded-for is set by the platform edge, not by the client.
    const clientIp = request.ip || request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
    if (clientIp) {
      headers["X-Spized-Client-IP"] = clientIp;
      headers["X-Spized-Proxy-Key"] = proxyKey;
    }
  }

  let body: string | undefined;
  if (request.method !== "GET" && request.method !== "HEAD") {
    // Keep the raw body so multipart and JSON both pass through unchanged.
    body = await request.text();
    if (!body) body = undefined;
  }

  try {
    const res = await fetch(target, {
      method: request.method,
      headers,
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });

    const text = await res.text();
    // Forward the upstream status and body. Never turn a backend failure into a
    // fake success: the client decides what to show from the real status code.
    return new NextResponse(text || "{}", {
      status: res.status,
      headers: {
        "Content-Type": res.headers.get("content-type") || "application/json",
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    const timedOut = /timeout|abort/i.test(reason);
    return NextResponse.json(
      {
        success: false,
        message: timedOut
          ? "The shop service did not answer in time. Please try again."
          : "The shop service is not reachable right now. Please try again shortly.",
        detail: reason,
      },
      { status: timedOut ? 504 : 503 }
    );
  }
}

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  return forward(request);
}

export async function POST(request: NextRequest) {
  return forward(request);
}

export async function PUT(request: NextRequest) {
  return forward(request);
}

export async function PATCH(request: NextRequest) {
  return forward(request);
}

export async function DELETE(request: NextRequest) {
  return forward(request);
}
