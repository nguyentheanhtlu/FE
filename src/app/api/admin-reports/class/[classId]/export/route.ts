import { cookies } from "next/headers";
import { NextResponse } from "next/server";

type RouteParams = { params: Promise<{ classId: string }> };

export async function GET(_request: Request, context: RouteParams) {
  const { classId } = await context.params;
  const apiUrl = process.env.API_URL;
  if (!apiUrl) {
    return NextResponse.json({ error: "Missing API_URL in environment." }, { status: 500 });
  }

  const tokenRaw = (await cookies()).get("admin_token")?.value ?? null;
  const token = tokenRaw
    ? /%[0-9A-Fa-f]{2}/.test(tokenRaw)
      ? decodeURIComponent(tokenRaw)
      : tokenRaw
    : null;

  const base = apiUrl.replace(/\/$/, "");
  const path = `admin/reports/class/${encodeURIComponent(classId)}/export`;

  const upstream = await fetch(`${base}/${path}`, {
    method: "GET",
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    cache: "no-store",
  });

  if (!upstream.ok) {
    const text = await upstream.text();
    let message = text?.slice(0, 500) || upstream.statusText;
    try {
      const j = JSON.parse(text) as { message?: string; error?: string; detail?: string };
      message = j.message ?? j.error ?? j.detail ?? message;
    } catch {
      /* plain text */
    }
    return NextResponse.json(
      { error: message || `Export failed (${upstream.status})` },
      { status: upstream.status },
    );
  }

  const buffer = await upstream.arrayBuffer();
  const contentType =
    upstream.headers.get("content-type") || "application/octet-stream";
  const dispositionIn = upstream.headers.get("content-disposition");

  const headers = new Headers();
  headers.set("Content-Type", contentType);
  if (dispositionIn) {
    headers.set("Content-Disposition", dispositionIn);
  } else {
    headers.set(
      "Content-Disposition",
      `attachment; filename="thong-ke-lop-${encodeURIComponent(classId)}.xlsx"`,
    );
  }

  const cacheControl = upstream.headers.get("cache-control");
  if (cacheControl) {
    headers.set("Cache-Control", cacheControl);
  }

  return new NextResponse(buffer, { status: 200, headers });
}
