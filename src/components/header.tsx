"use client";

import { useState, useEffect } from "react";
import { Bell, Command, Menu, Search, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { UserButton, useUser } from "@clerk/nextjs";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { motion, AnimatePresence } from "framer-motion";
import { SPRING_TRANSITION } from "./motion-reusable";

export function Header({ onMobileMenu }: { onMobileMenu: () => void }) {
  const { user } = useUser();
  const [mounted, setMounted] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    setMounted(true);
    const handleScroll = () => {
      setScrolled(window.scrollY > 12);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Queries & Mutations
  const unread = useQuery(api.notifications.listUnread);
  const markRead = useMutation(api.notifications.markRead);

  return (
    <header className={cn(
      "flex h-[72px] shrink-0 items-center justify-between border-b px-4 backdrop-blur md:px-7 sticky top-0 z-40 transition-all duration-300",
      scrolled 
        ? "border-border bg-background/95 shadow-md shadow-black/5" 
        : "border-border/50 bg-background/60"
    )}>
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="lg:hidden" onClick={onMobileMenu}>
          <Menu className="size-5" />
        </Button>
        <div className="hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
          <span>Workspace</span>
          <span>/</span>
          <span className="text-foreground font-semibold">Control tower</span>
        </div>
        <motion.div 
          className="flex items-center gap-2 sm:hidden cursor-pointer"
          whileHover={{ scale: 1.03 }}
          transition={SPRING_TRANSITION}
        >
          <div className="grid size-7 place-items-center rounded-md bg-primary text-primary-foreground">
            <span className="text-xs font-bold">V</span>
          </div>
          <span className="text-sm font-semibold">VeriOS</span>
        </motion.div>
      </div>
      <div className="flex items-center gap-2">
        <motion.button 
          whileHover={{ scale: 1.015, width: 220 }}
          transition={SPRING_TRANSITION}
          className="hidden h-9 items-center justify-between rounded-md border border-border bg-card px-3 text-xs text-muted-foreground hover:text-foreground md:flex w-[160px]"
        >
          <div className="flex items-center gap-2">
            <Search className="size-3.5" />
            <span>Search</span>
          </div>
          <span className="flex items-center gap-0.5 text-[10px]">
            <Command className="size-3" />K
          </span>
        </motion.button>
        <Button variant="ghost" size="icon" className="size-8 md:hidden">
          <Search className="size-4" />
        </Button>

        {/* Notifications Popover */}
        <Popover>
          <PopoverTrigger asChild>
            <Button variant="ghost" size="icon" className="relative size-9 hover:bg-card/85">
              <motion.div
                whileHover={{ rotate: 12 }}
                transition={SPRING_TRANSITION}
              >
                <Bell className="size-4 text-muted-foreground hover:text-foreground" />
              </motion.div>
              {unread && unread.length > 0 && (
                <span className="absolute right-2 top-2 size-2 rounded-full bg-primary ring-2 ring-background animate-pulse" />
              )}
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-85 border-border bg-card/95 backdrop-blur-md p-4 text-foreground mr-4 panel-shadow rounded-xl">
            <div className="space-y-3.5">
              <div className="flex items-center justify-between pb-2.5 border-b border-border/60">
                <span className="text-xs font-extrabold uppercase tracking-widest text-foreground flex items-center gap-1.5">
                  <Bell className="size-3.5 text-primary" /> Active Alerts
                </span>
                {unread && unread.length > 0 && (
                  <Badge className="text-[10px] px-2 py-0 bg-primary/10 border-primary/20 text-primary font-bold">
                    {unread.length} new
                  </Badge>
                )}
              </div>
              <div className="max-h-[280px] overflow-y-auto divide-y divide-border/40 scrollbar-thin">
                {unread && unread.length > 0 ? (
                  unread.map((notif) => {
                    const isHighRisk = notif.type === "high_risk" || notif.type === "policy_violation";
                    const isApproval = notif.type === "approval_required";
                    
                    return (
                      <div
                        key={notif._id}
                        onClick={async () => {
                          await markRead({ id: notif._id });
                        }}
                        className="py-3 hover:bg-card/45 cursor-pointer transition-colors flex items-start gap-2.5 group"
                      >
                        <span className={cn(
                          "size-2 rounded-full shrink-0 mt-1.5",
                          isHighRisk ? "bg-destructive shadow-[0_0_8px_rgba(239,68,68,0.5)]" :
                          isApproval ? "bg-warning shadow-[0_0_8px_rgba(245,158,11,0.5)]" :
                          "bg-success shadow-[0_0_8px_rgba(16,185,129,0.5)]"
                        )} />
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-semibold text-foreground group-hover:text-primary transition-colors flex items-center justify-between">
                            {notif.title}
                            <span className="text-[8px] text-muted-foreground uppercase font-mono font-bold tracking-wider">
                              {notif.type.replace("_", " ")}
                            </span>
                          </div>
                          <p className="text-[10px] text-muted-foreground mt-0.5 leading-normal">
                            {notif.message}
                          </p>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-8 text-center text-xs text-muted-foreground/75 flex flex-col items-center gap-1.5">
                    <Check className="size-5 text-success/75" />
                    <span>All policy checkpoints cleared.</span>
                  </div>
                )}
              </div>

              {unread && unread.length > 0 && (
                <div className="pt-2 border-t border-border/40">
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      for (const notif of unread) {
                        await markRead({ id: notif._id });
                      }
                    }}
                    className="w-full text-[10px] font-bold uppercase tracking-wider text-muted-foreground hover:text-foreground h-7"
                  >
                    Mark all as read
                  </Button>
                </div>
              )}
            </div>
          </PopoverContent>
        </Popover>

        <Separator orientation="vertical" className="mx-1 h-5" />
        <div className="flex items-center gap-2">
          {mounted && user ? (
            <UserButton />
          ) : (
            <div className="grid size-8 place-items-center rounded-full border border-primary/25 bg-primary/10 text-[11px] font-semibold text-primary">
              MC
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

