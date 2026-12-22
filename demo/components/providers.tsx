"use client";

import { DemoShell } from "@/components/demo-shell";
import { installDemoApi } from "@/lib/demo/runtime";

installDemoApi();

export function Providers({ children }: { children: React.ReactNode }) {
  return <DemoShell>{children}</DemoShell>;
}
