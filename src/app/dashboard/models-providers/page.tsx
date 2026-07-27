"use client";

import { useState } from "react";
import { Sidebar } from "@/components/sidebar";
import { Header } from "@/components/header";
import { ProvidersConfig } from "@/components/providers-config";

export default function ModelsProvidersPage() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-background">
      <div className="control-grid pointer-events-none absolute inset-x-0 top-0 h-80 opacity-40" />
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />

      <div className="relative flex min-w-0 flex-1 flex-col">
        <Header onMobileMenu={() => setMobileOpen(true)} />
        
        <main className="mx-auto w-full max-w-[1680px] flex-1 px-4 py-6 md:px-7 md:py-8 space-y-6">
          <ProvidersConfig />
        </main>
      </div>
    </div>
  );
}
