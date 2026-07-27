"use client";

import { motion } from "framer-motion";

export default function Loading() {
  return (
    <div className="fixed inset-0 z-50 bg-background flex flex-col items-center justify-center text-foreground p-6">
      <div className="control-grid pointer-events-none absolute inset-0 opacity-20" />
      
      <div className="relative flex flex-col items-center gap-6 z-10">
        {/* Glowing loading icon */}
        <div className="relative flex items-center justify-center">
          <div className="absolute size-14 bg-primary/10 rounded-xl blur-[12px] animate-pulse" />
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ repeat: Infinity, duration: 1.2, ease: "linear" }}
            className="size-10 border-2 border-primary border-t-transparent rounded-xl shadow-[0_0_24px_rgba(0,112,243,0.15)]"
          />
          <span className="absolute text-xs font-bold text-primary">V</span>
        </div>

        {/* Loading messages */}
        <div className="space-y-1.5 text-center">
          <h3 className="text-xs font-semibold uppercase tracking-[0.2em] text-foreground">
            VeriOS Control Plane
          </h3>
          <p className="text-[10px] text-muted-foreground animate-pulse">
            Hydrating security estate configuration...
          </p>
        </div>
      </div>
    </div>
  );
}
