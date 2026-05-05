"use client";

import { Header } from "@/components/Layouts/header";
import { Sidebar } from "@/components/Layouts/sidebar";
import { usePathname } from "next/navigation";
import type { PropsWithChildren } from "react";

const AUTH_ONLY_PATHS = ["/auth"];

export function AppShell({ children }: PropsWithChildren) {
  const pathname = usePathname();
  const isAuthOnlyPage = AUTH_ONLY_PATHS.some((path) =>
    pathname.startsWith(path),
  );

  if (isAuthOnlyPage) {
    return (
      <main className="mx-auto min-h-screen w-full max-w-screen-2xl p-4 md:p-6 2xl:p-10">
        {children}
      </main>
    );
  }

  return (
    <div className="flex min-h-screen">
      <Sidebar />

      <div className="w-full bg-gray-2 dark:bg-[#020d1a]">
        <Header />

        <main className="isolate mx-auto w-full max-w-screen-2xl overflow-hidden p-4 md:p-6 2xl:p-10">
          {children}
        </main>
      </div>
    </div>
  );
}
