import { NextResponse } from "next/server";

type LoginResponse = {
  message?: string;
  status?: number;
  detail?: string;
  data?: {
    token?: string;
    email?: string;
    role?: string;
    userId?: number;
  };
};

export async function POST(request: Request) {
  try {
    const { email, password, remember } = (await request.json()) as {
      email: string;
      password: string;
      remember?: boolean;
    };

    const apiUrl = process.env.API_URL;
    if (!apiUrl) {
      return NextResponse.json(
        { error: "Missing API_URL in environment." },
        { status: 500 },
      );
    }

    const loginUrl = `${apiUrl.replace(/\/$/, "")}/auth/login`;
    const upstream = await fetch(loginUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
    });

    const rawText = await upstream.text();
    let payload: LoginResponse = {};
    try {
      payload = rawText ? (JSON.parse(rawText) as LoginResponse) : {};
    } catch {
      return NextResponse.json(
        {
          error: upstream.ok
            ? "Invalid response from server."
            : rawText.slice(0, 200) || `Login failed (${upstream.status}).`,
        },
        { status: upstream.ok ? 502 : upstream.status || 502 },
      );
    }

    const token = payload?.data?.token;

    if (!upstream.ok || !token) {
      return NextResponse.json(
        {
          error: payload?.message || payload?.detail || "Login failed.",
        },
        { status: upstream.status || 401 },
      );
    }

    const response = NextResponse.json({
      ok: true,
      user: {
        email: payload?.data?.email || email,
        role: payload?.data?.role || "ADMIN",
      },
    });

    const commonCookie = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/",
    };

    if (remember) {
      response.cookies.set("admin_token", token, {
        ...commonCookie,
        maxAge: 60 * 60 * 24 * 30,
      });
      response.cookies.set("admin_auth", "1", {
        ...commonCookie,
        maxAge: 60 * 60 * 24 * 30,
      });
    } else {
      response.cookies.set("admin_token", token, commonCookie);
      response.cookies.set("admin_auth", "1", commonCookie);
    }

    return response;
  } catch (error) {
    const reason = error instanceof Error ? error.message : "Unknown error";
    return NextResponse.json({ error: reason }, { status: 500 });
  }
}
