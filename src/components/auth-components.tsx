"use client";

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence, useMotionValue, useTransform } from "framer-motion";
import { cn } from "@/lib/utils";
import { ShieldCheck, Scale, Fingerprint, Cpu, Loader2, Check } from "lucide-react";
import Link from "next/link";

// Standard Spring Settings
const SPRING_TRANSITION = {
  type: "spring",
  stiffness: 220,
  damping: 24,
  mass: 0.8,
} as const;

// 1. AuroraBackground
export function AuroraBackground() {
  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none select-none">
      <motion.div
        animate={{
          x: [0, 60, -40, 0],
          y: [0, -40, 30, 0],
        }}
        transition={{
          duration: 20,
          repeat: Infinity,
          ease: "linear",
        }}
        className="absolute -top-[30%] -left-[20%] w-[800px] h-[800px] rounded-full bg-primary/5 blur-[150px]"
      />
      <motion.div
        animate={{
          x: [0, -50, 50, 0],
          y: [0, 60, -40, 0],
        }}
        transition={{
          duration: 25,
          repeat: Infinity,
          ease: "linear",
        }}
        className="absolute -bottom-[30%] -right-[20%] w-[900px] h-[900px] rounded-full bg-success/[0.04] blur-[160px]"
      />
    </div>
  );
}

// 2. FloatingGrid
export function FloatingGrid() {
  return (
    <div 
      className="absolute inset-0 opacity-[0.04] pointer-events-none"
      style={{
        backgroundImage: `
          linear-gradient(to right, rgba(255, 255, 255, 0.1) 1px, transparent 1px),
          linear-gradient(to bottom, rgba(255, 255, 255, 0.1) 1px, transparent 1px)
        `,
        backgroundSize: "48px 48px",
      }}
    />
  );
}

// 3. AuthBackground (Main outer background with mouse follow radial glow)
export function AuthBackground() {
  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const handleMouseMove = (e: MouseEvent) => {
      mouseX.set(e.clientX);
      mouseY.set(e.clientY);
    };
    window.addEventListener("mousemove", handleMouseMove);
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [mouseX, mouseY]);

  // radial cursor follow glow path
  const cursorGlow = useTransform(
    [mouseX, mouseY],
    ([x, y]) => `radial-gradient(400px circle at ${x}px ${y}px, rgba(56, 189, 248, 0.08), transparent 80%)`
  );

  return (
    <div className="absolute inset-0 -z-50 bg-[#0a0c10]">
      <AuroraBackground />
      <FloatingGrid />
      
      {/* Noise overlay */}
      <div
        className="absolute inset-0 opacity-[0.02] mix-blend-overlay pointer-events-none"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Mouse Radial Glow Overlay */}
      {mounted && (
        <motion.div 
          className="absolute inset-0 pointer-events-none hidden md:block" 
          style={{ background: cursorGlow }} 
        />
      )}
    </div>
  );
}

// 4. LogoAnimation
export function LogoAnimation() {
  return (
    <motion.div
      initial={{ scale: 0.8, filter: "drop-shadow(0 0 0px rgba(56, 189, 248, 0))" }}
      animate={{ 
        scale: 1, 
        filter: [
          "drop-shadow(0 0 0px rgba(56, 189, 248, 0))", 
          "drop-shadow(0 0 20px rgba(56, 189, 248, 0.6))", 
          "drop-shadow(0 0 4px rgba(56, 189, 248, 0.15))"
        ] 
      }}
      transition={{ duration: 1.5, ease: "easeOut" }}
      className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground font-bold shadow-[0_0_24px_hsl(var(--primary)/.25)]"
    >
      V
    </motion.div>
  );
}

// 5. AuthCard
export function AuthCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.94, y: 40 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      transition={SPRING_TRANSITION}
      className={cn(
        "w-full max-w-[480px] rounded-[28px] border border-border/80 bg-card/60 backdrop-blur-2xl p-8 shadow-2xl shadow-black/40 relative z-10",
        className
      )}
    >
      {children}
    </motion.div>
  );
}

// 6. AuthInput
export function AuthInput({
  label,
  id,
  type = "text",
  required = false,
  value,
  onChange,
  className,
  ...props
}: {
  label: string;
  id: string;
  type?: string;
  required?: boolean;
  value: string;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  className?: string;
  [key: string]: any;
}) {
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  
  const hasValue = value && value.length > 0;
  const isLabelFloated = focused || hasValue;

  return (
    <div className="relative pt-5 pb-1 w-full group">
      {/* Floating Label */}
      <motion.label
        htmlFor={id}
        animate={{
          y: isLabelFloated ? -18 : 6,
          scale: isLabelFloated ? 0.85 : 1,
          color: focused ? "hsl(var(--primary))" : "hsl(var(--muted-foreground))"
        }}
        transition={{ duration: 0.2, ease: "easeInOut" }}
        className="absolute left-3.5 origin-left text-[11px] font-semibold tracking-wide pointer-events-none select-none"
      >
        {label}
      </motion.label>
      
      {/* Custom styled Input field */}
      <input
        id={id}
        type={type}
        ref={inputRef}
        value={value}
        onChange={onChange}
        required={required}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        className={cn(
          "w-full bg-background/40 border border-border/80 rounded-xl px-4 py-2.5 text-xs text-foreground focus:outline-none transition-all duration-300 font-medium placeholder-transparent",
          focused 
            ? "border-primary shadow-[0_0_12px_rgba(56,189,248,0.2)] bg-background/50" 
            : "hover:border-border-hover",
          className
        )}
        {...props}
      />
    </div>
  );
}

// 7. AuthButton
export function AuthButton({
  children,
  onClick,
  className,
  loading = false,
  success = false,
  type = "submit",
  disabled = false,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  className?: string;
  loading?: boolean;
  success?: boolean;
  type?: "button" | "submit" | "reset";
  disabled?: boolean;
}) {
  return (
    <motion.button
      type={type}
      onClick={onClick}
      disabled={disabled || loading || success}
      whileHover={{ scale: disabled ? 1 : 1.02 }}
      whileTap={{ scale: disabled ? 1 : 0.97 }}
      transition={SPRING_TRANSITION}
      className={cn(
        "relative inline-flex items-center justify-center rounded-xl py-3 w-full text-xs font-bold transition-all shadow-lg focus:outline-none focus:ring-1 focus:ring-primary disabled:opacity-50 select-none",
        success 
          ? "bg-success text-success-foreground shadow-success/10" 
          : "bg-primary text-primary-foreground hover:bg-primary/95 shadow-primary/10",
        className
      )}
    >
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.span
            key="loading"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="flex items-center gap-1.5"
          >
            <Loader2 className="size-3.5 animate-spin" /> Verifying...
          </motion.span>
        ) : success ? (
          <motion.span
            key="success"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="flex items-center gap-1.5"
          >
            <Check className="size-4" /> Welcome
          </motion.span>
        ) : (
          <motion.span
            key="content"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="flex items-center gap-1.5"
          >
            {children}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

// 8. AuthTransition
export function AuthTransition({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, filter: "blur(4px)" }}
      animate={{ opacity: 1, filter: "blur(0px)" }}
      exit={{ opacity: 0, filter: "blur(4px)" }}
      transition={{ duration: 0.5 }}
      className="w-full flex justify-center"
    >
      {children}
    </motion.div>
  );
}

// 9. AuthLayout
export function AuthLayout({ children }: { children: React.ReactNode }) {
  const leftFeatures = [
    { title: "AI Verification", desc: "Measure and verify AI response reliability before executing commands.", icon: ShieldCheck },
    { title: "Trust Score Analysis", desc: "Calculate consensus indexes and compile transparent confidence scores.", icon: Scale },
    { title: "Enterprise Security", desc: "Enforce strict policy guardrails and track immutable audit ledgers.", icon: Fingerprint }
  ];

  return (
    <div className="relative min-h-screen bg-background flex text-foreground overflow-hidden w-full">
      {/* Background Systems */}
      <AuthBackground />

      {/* LEFT SIDE: Brand presentation (hidden on mobile/tablet) */}
      <div className="hidden lg:flex lg:w-[45%] flex-col justify-between p-12 xl:p-16 border-r border-border/40 relative z-10 bg-sidebar/10 backdrop-blur-sm select-none">
        
        {/* Branding header */}
        <div className="flex items-center gap-3">
          <LogoAnimation />
          <span className="text-base font-bold tracking-tight">VeriOS</span>
        </div>

        {/* Tagline & Headers */}
        <div className="my-auto space-y-12 max-w-lg">
          <div className="space-y-4">
            <motion.span 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, ...SPRING_TRANSITION }}
              className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/20 bg-primary/5 text-primary text-[10px] uppercase font-bold tracking-wider"
            >
              <Cpu className="size-3 animate-pulse" /> Enterprise AI Decision Control Tower
            </motion.span>
            
            <motion.h2 
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.35, ...SPRING_TRANSITION }}
              className="text-3xl xl:text-4xl font-extrabold tracking-tight leading-tight"
            >
              Every AI Decision.<br />
              <span className="bg-gradient-to-r from-primary via-primary/95 to-success bg-clip-text text-transparent">
                Verified. Explainable. Accountable.
              </span>
            </motion.h2>
          </div>

          {/* Staggered features list */}
          <div className="space-y-4">
            {leftFeatures.map((feat, idx) => {
              const Icon = feat.icon;
              return (
                <motion.div
                  key={feat.title}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 + idx * 0.12, ...SPRING_TRANSITION }}
                  className="flex gap-4 p-4 rounded-xl border border-border bg-card/25 hover:bg-card/40 transition-colors duration-300 backdrop-blur-sm group"
                >
                  <motion.div 
                    whileHover={{ rotate: 12 }}
                    className="size-8 shrink-0 rounded-lg bg-primary/10 text-primary flex items-center justify-center border border-primary/15"
                  >
                    <Icon className="size-4" />
                  </motion.div>
                  <div>
                    <h4 className="text-xs font-semibold text-foreground">{feat.title}</h4>
                    <p className="text-[11px] text-muted-foreground mt-0.5 leading-normal">
                      {feat.desc}
                    </p>
                  </div>
                </motion.div>
              );
            })}
          </div>
        </div>

        {/* Footer info */}
        <div className="text-[10px] uppercase tracking-wider text-muted-foreground font-semibold">
          Trusted by Enterprise Teams
        </div>
      </div>

      {/* RIGHT SIDE: Auth Card hosting */}
      <div className="flex-1 flex flex-col justify-center items-center p-6 md:p-12 relative z-10 lg:w-[55%]">
        <AuthTransition>
          {children}
        </AuthTransition>
      </div>
    </div>
  );
}
