import { NextResponse } from "next/server";

function normalizePayload(payload: Record<string, string>): Record<string, unknown> {
  const numericKeys = new Set([
    "id",
    "teacherId",
    "classId",
    "studentId",
    "sessionId",
    "userId",
    "age",
    "ClassId",
    "classid",
    "studentid",
  ]);
  const floatKeys = new Set(["latitude", "longitude", "radius"]);
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (value === "") continue;
    const trimmed = value.trim();

    if (floatKeys.has(key) && /^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(trimmed)) {
      out[key] = Number(trimmed);
      continue;
    }
    if (
      (key === "startTime" || key === "endTime") &&
      /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(trimmed)
    ) {
      out[key] = `${trimmed}:00`;
      continue;
    }
    if (numericKeys.has(key) && /^-?\d+$/.test(trimmed)) {
      out[key] = Number(trimmed);
      continue;
    }
    out[key] = value;
  }
  return out;
}

function stripPathKeysFromBody(
  endpointTemplate: string,
  body: Record<string, unknown>,
) {
  const next = { ...body };
  const re = /\{([^}]+)\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(endpointTemplate)) !== null) {
    delete next[m[1]];
  }
  return next;
}

export async function POST(request: Request) {
  try {
    const { endpoint, method, payload } = (await request.json()) as {
      endpoint: string;
      method: "GET" | "POST" | "PUT" | "DELETE";
      payload: Record<string, string>;
    };

    const apiUrl = process.env.API_URL;
    if (!apiUrl) {
      return NextResponse.json(
        { error: "Missing API_URL in environment." },
        { status: 500 },
      );
    }

    const normalized = normalizePayload(payload || {});
    const resolvedEndpoint = Object.entries(payload || {}).reduce(
      (current, [key, value]) =>
        current.replaceAll(`{${key}}`, encodeURIComponent(value)),
      endpoint,
    );
    const token = request.headers
      .get("cookie")
      ?.match(/(?:^|;\s*)admin_token=([^;]+)/)?.[1];

    const bodyForRequest =
      method === "GET"
        ? undefined
        : JSON.stringify(stripPathKeysFromBody(endpoint, normalized));

    const response = await fetch(
      `${apiUrl.replace(/\/$/, "")}/${resolvedEndpoint.replace(/^\//, "")}`,
      {
        method,
        headers: {
          "Content-Type": "application/json",
          ...(token
            ? { Authorization: `Bearer ${decodeURIComponent(token)}` }
            : {}),
        },
        body: bodyForRequest,
        cache: "no-store",
      },
    );

    const raw = await response.text();
    return NextResponse.json(
      {
        ok: response.ok,
        status: response.status,
        body: raw,
      },
      { status: response.ok ? 200 : response.status },
    );
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: reason }, { status: 500 });
  }
}
