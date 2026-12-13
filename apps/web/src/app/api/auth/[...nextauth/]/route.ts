// Placeholder: real auth proxy lives in the NestJS backend.
// Next.js App Router API route to proxy auth-related calls to the backend
// during development. In production, the backend serves /auth/* directly.
import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json(
    { message: "Auth is handled by the backend at /api/auth. Configure API_URL." },
    { status: 200 }
  );
}
