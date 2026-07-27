"use client";

import { useState } from "react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { SettingsDialog } from "./settings-dialog";
import {
  BookOpen,
  Bot,
  ChevronDown,
  CircleHelp,
  FileCheck2,
  Fingerprint,
  LayoutDashboard,
  PanelLeftClose,
  PanelLeftOpen,
  Settings2,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { motion } from "framer-motion";
import { SPRING_TRANSITION } from "./motion-reusable";

export function Sidebar({ collapsed, onToggle }: { collapsed: boolean; onToggle: () => void }) {
  const pathname = usePathname();
  const orgs = useQuery(api.organizations.list);
  const currentOrg = orgs && orgs.length > 0 ? orgs[0] : null;
  const [settingsOpen, setSettingsOpen] = useState(false);

  const navItems = [
    { label: "Control tower", icon: LayoutDashboard, href: "/dashboard" },
    { label: "Decision center", icon: FileCheck2, href: "/decision-center" },
    { label: "Prompt library", icon: BookOpen, href: "/dashboard/prompt-library" },
    { label: "Models & providers", icon: Bot, href: "/dashboard/models-providers" },
    { label: "Policies", icon: ShieldCheck, href: "/dashboard/policies" },
    { label: "Audit logs", icon: Fingerprint, href: "/dashboard/audit-logs" },
  ];

  return (
    <aside className={cn("hidden shrink-0 border-r border-sidebar-border bg-sidebar transition-all lg:flex lg:flex-col", collapsed ? "w-[76px]" : "w-[248px]")}>
      <div className="flex h-[72px] items-center justify-between px-5">
        <div className={cn("flex items-center gap-3 overflow-hidden", collapsed && "justify-center w-full")}>
          <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-[0_0_24px_hsl(var(--primary)/.2)]">
            <span className="text-sm font-bold">V</span>
          </div>
          {!collapsed && (
            <div>
              <div className="text-[15px] font-semibold tracking-tight">VeriOS</div>
              <div className="text-[10px] uppercase tracking-[.18em] text-muted-foreground">Decision control</div>
            </div>
          )}
        </div>
        {!collapsed && (
          <Button variant="ghost" size="icon" className="size-8 text-muted-foreground hover:text-foreground" onClick={onToggle}>
            <PanelLeftClose className="size-4" />
          </Button>
        )}
      </div>
      {collapsed && (
        <Button variant="ghost" size="icon" className="mx-auto mb-4 size-8 text-muted-foreground" onClick={onToggle}>
          <PanelLeftOpen className="size-4" />
        </Button>
      )}
      {!collapsed && (
        <div className="mx-3 mb-5 rounded-lg border border-border bg-card/70 p-3">
          <div className="flex items-center gap-2">
            <div className="grid size-7 place-items-center rounded-md bg-primary/10 text-primary">
              <span className="text-xs font-semibold">AC</span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="truncate text-xs font-medium">{currentOrg?.name || "Acme Corporation"}</div>
              <div className="text-[11px] text-muted-foreground">Enterprise workspace</div>
            </div>
            <ChevronDown className="size-3.5 text-muted-foreground" />
          </div>
        </div>
      )}
      <nav className="flex-1 space-y-1 px-3">
        {!collapsed && <div className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[.16em] text-muted-foreground">Workspace</div>}
        {navItems.map(({ label, icon: Icon, href }) => {
          const active = pathname === href;
          return (
            <Link
              key={label}
              href={href}
              className={cn(
                "group flex w-full items-center gap-3 rounded-md px-2.5 py-2.5 text-left text-[13px] relative transition-all duration-300",
                active ? "text-foreground font-semibold" : "text-sidebar-foreground hover:text-foreground",
                collapsed && "justify-center px-0"
              )}
              title={collapsed ? label : undefined}
            >
              {active && (
                <motion.div
                  layoutId="activeSidebarIndicator"
                  className="absolute inset-0 bg-sidebar-accent rounded-md border-l-2 border-primary z-0 shadow-sm"
                  transition={SPRING_TRANSITION}
                />
              )}
              <motion.div
                className="relative z-10 flex items-center gap-3 w-full"
                whileHover={{ x: collapsed ? 0 : 4 }}
                transition={SPRING_TRANSITION}
              >
                <motion.div
                  whileHover={{ rotate: 3 }}
                  transition={SPRING_TRANSITION}
                >
                  <Icon className={cn("size-4 shrink-0", active ? "text-primary" : "text-muted-foreground group-hover:text-foreground")} />
                </motion.div>
                {!collapsed && (
                  <span className="flex-1 whitespace-nowrap">{label}</span>
                )}
              </motion.div>
            </Link>
          );
        })}
      </nav>
      <div className="space-y-1 border-t border-sidebar-border p-3">
        <button
          onClick={() => setSettingsOpen(true)}
          className={cn("flex w-full items-center gap-3 rounded-md px-2.5 py-2.5 text-left text-[13px] text-sidebar-foreground hover:bg-sidebar-accent hover:text-foreground transition-all duration-300", collapsed && "justify-center px-0")}
        >
          <motion.div
            className="flex items-center gap-3 w-full"
            whileHover={{ x: collapsed ? 0 : 4 }}
            transition={SPRING_TRANSITION}
          >
            <motion.div
              whileHover={{ rotate: 15 }}
              transition={SPRING_TRANSITION}
            >
              <Settings2 className="size-4 text-muted-foreground" />
            </motion.div>
            {!collapsed && "Settings"}
          </motion.div>
        </button>
        <button className={cn("flex w-full items-center gap-3 rounded-md px-2.5 py-2.5 text-left text-[13px] text-sidebar-foreground hover:bg-sidebar-accent hover:text-foreground transition-all duration-300", collapsed && "justify-center px-0")}>
          <motion.div
            className="flex items-center gap-3 w-full"
            whileHover={{ x: collapsed ? 0 : 4 }}
            transition={SPRING_TRANSITION}
          >
            <motion.div
              whileHover={{ rotate: 10 }}
              transition={SPRING_TRANSITION}
            >
              <CircleHelp className="size-4 text-muted-foreground" />
            </motion.div>
            {!collapsed && "Help center"}
          </motion.div>
        </button>
      </div>
      <SettingsDialog open={settingsOpen} onOpenChange={setSettingsOpen} />
    </aside>
  );
}
