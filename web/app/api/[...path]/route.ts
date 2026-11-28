import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

function resolveTargetUrl(request: NextRequest, pathSegments: string[]): string {
  const base = (process.env.API_INTERNAL_URL || "http://api:8000").replace(/\/+$/, "");
  const joined = pathSegments.join("/");
  const search = request.nextUrl.search;
  return `${base}/api/${joined}${search}`;
}

const FORWARDED_REQUEST_HEADERS = ["content-type", "accept", "x-staff-pin"];

function forwardHeaders(request: NextRequest): Headers {
  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  return headers;
}

async function relayResponse(upstream: Response): Promise<NextResponse> {
  const responseHeaders = new Headers();
  const upstreamType = upstream.headers.get("content-type");
  if (upstreamType) responseHeaders.set("content-type", upstreamType);

  const payload = await upstream.arrayBuffer();
  return new NextResponse(payload, {
    status: upstream.status,
    headers: responseHeaders,
  });
}

async function proxyRequest(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
): Promise<NextResponse> {
  const { path } = await context.params;
  const targetUrl = resolveTargetUrl(request, path);
  const hasBody = request.method !== "GET" && request.method !== "HEAD";
  const body = hasBody ? await request.arrayBuffer() : undefined;

  try {
    const upstream = await fetch(targetUrl, {
      method: request.method,
      headers: forwardHeaders(request),
      body,
      cache: "no-store",
    });
    return await relayResponse(upstream);
  } catch {
    return NextResponse.json(
      { detail: "Upstream API unreachable" },
      { status: 502 },
    );
  }
}

export const GET = proxyRequest;
export const POST = proxyRequest;
export const PUT = proxyRequest;
export const PATCH = proxyRequest;
export const DELETE = proxyRequest;
