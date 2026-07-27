"use client";

import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence, useSpring, useTransform, useMotionValue } from "framer-motion";
import { cn } from "@/lib/utils";
import { Check, Cpu, ShieldCheck, ShieldAlert, Sparkles, Loader2 } from "lucide-react";

// Standard Spring Settings
export const SPRING_TRANSITION = {
  type: "spring",
  stiffness: 220,
  damping: 24,
  mass: 0.8,
} as const;

// 1. Premium Animated Background
export function AnimatedBackground() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  return (
    <div className="fixed inset-0 -z-50 overflow-hidden bg-[#0a0c10] pointer-events-none select-none">
      {/* Aurora gradients */}
      <motion.div
        animate={{
          x: [0, 40, -20, 0],
          y: [0, -30, 20, 0],
        }}
        transition={{
          duration: 25,
          repeat: Infinity,
          ease: "linear",
        }}
        className="absolute -top-[20%] -left-[10%] w-[500px] h-[500px] rounded-full bg-primary/5 blur-[120px]"
      />
      <motion.div
        animate={{
          x: [0, -30, 30, 0],
          y: [0, 40, -20, 0],
        }}
        transition={{
          duration: 30,
          repeat: Infinity,
          ease: "linear",
        }}
        className="absolute -bottom-[20%] -right-[10%] w-[600px] h-[600px] rounded-full bg-success/[0.03] blur-[150px]"
      />
      <motion.div
        animate={{
          x: [0, 20, -30, 0],
          y: [0, 30, 40, 0],
        }}
        transition={{
          duration: 28,
          repeat: Infinity,
          ease: "linear",
        }}
        className="absolute top-[40%] left-[30%] w-[400px] h-[400px] rounded-full bg-[#3b82f6]/[0.02] blur-[100px]"
      />

      {/* Moving Grid */}
      <div 
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage: `
            linear-gradient(to right, rgba(255, 255, 255, 0.1) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(255, 255, 255, 0.1) 1px, transparent 1px)
          `,
          backgroundSize: "44px 44px",
        }}
      />

      {/* Noise Texture */}
      <div
        className="absolute inset-0 opacity-[0.02] mix-blend-overlay"
        style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3E%3C/svg%3E")`,
        }}
      />

      {/* Floating particles */}
      <div className="absolute inset-0">
        {Array.from({ length: 15 }).map((_, idx) => {
          const delay = idx * 1.5;
          const size = Math.random() * 2 + 1;
          const left = Math.random() * 100;
          return (
            <motion.div
              key={idx}
              className="absolute rounded-full bg-primary/20"
              style={{
                width: size,
                height: size,
                left: `${left}%`,
                bottom: "-10px",
              }}
              animate={{
                y: ["0vh", "-110vh"],
                opacity: [0, 0.8, 0],
              }}
              transition={{
                duration: 20 + Math.random() * 10,
                repeat: Infinity,
                delay: delay,
                ease: "easeInOut",
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

// 2. GlassCard with dynamic scaling & glowing borders
export function GlassCard({
  children,
  className,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <motion.div
      onClick={onClick}
      whileHover={{
        y: -6,
        scale: 1.015,
        boxShadow: "0 20px 40px rgba(0, 0, 0, 0.3)",
      }}
      transition={SPRING_TRANSITION}
      className={cn(
        "relative rounded-2xl border border-border/80 bg-card/65 backdrop-blur-md p-5 transition-colors duration-300 hover:border-primary/40 hover:bg-card/85",
        onClick && "cursor-pointer",
        className
      )}
    >
      {children}
    </motion.div>
  );
}

// 3. AnimatedButton that supports loader & scale spring
export function AnimatedButton({
  children,
  onClick,
  className,
  loading = false,
  success = false,
  type = "button",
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
        "relative inline-flex items-center justify-center rounded-xl px-4 py-2 text-xs font-bold transition-all shadow-md focus:outline-none focus:ring-1 focus:ring-primary focus:ring-offset-0 disabled:opacity-50",
        success 
          ? "bg-success text-success-foreground" 
          : "bg-primary text-primary-foreground hover:bg-primary/95",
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
            <Loader2 className="size-3.5 animate-spin" /> Vetting...
          </motion.span>
        ) : success ? (
          <motion.span
            key="success"
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            className="flex items-center gap-1.5"
          >
            <Check className="size-3.5" /> Checked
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

// 4. Reveal component for slide-up reveal
export function Reveal({
  children,
  className,
  delay = 0,
}: {
  children: React.ReactNode;
  className?: string;
  delay?: number;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 24, scale: 0.99 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, margin: "-80px" }}
      transition={{
        ...SPRING_TRANSITION,
        delay,
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// 5. StaggerContainer
export function StaggerContainer({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, margin: "-60px" }}
      variants={{
        hidden: {},
        show: {
          transition: {
            staggerChildren: 0.08,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

// 6. AnimatedCounter (smoothly transitions numbers)
export function AnimatedCounter({ value }: { value: number }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start = 0;
    const duration = 1200; // ms
    const increment = value / (duration / 16);
    
    const timer = setInterval(() => {
      start += increment;
      if (start >= value) {
        setCount(value);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, 16);

    return () => clearInterval(timer);
  }, [value]);

  return <span>{count}</span>;
}

const TRUST_RING_STROKE_DASH = 2 * Math.PI * 34; // r=34, circumference=213.6

// 7. TrustScoreRing
export function TrustScoreRing({ value }: { value: number }) {
  const [offset, setOffset] = useState(TRUST_RING_STROKE_DASH);

  useEffect(() => {
    const timer = setTimeout(() => {
      const percentage = value / 100;
      setOffset(TRUST_RING_STROKE_DASH - percentage * TRUST_RING_STROKE_DASH);
    }, 150);
    return () => clearTimeout(timer);
  }, [value]);

  const scoreColor = 
    value >= 85 
      ? "text-success stroke-success" 
      : value >= 60 
        ? "text-primary stroke-primary" 
        : "text-destructive stroke-destructive";

  return (
    <div className="relative flex size-24 items-center justify-center select-none">
      <svg className="size-full -rotate-90">
        <circle
          cx="48"
          cy="48"
          r="34"
          className="stroke-muted fill-transparent"
          strokeWidth="6"
        />
        <motion.circle
          cx="48"
          cy="48"
          r="34"
          className={cn("fill-transparent transition-all duration-1000 ease-out", scoreColor)}
          strokeWidth="6"
          strokeDasharray={TRUST_RING_STROKE_DASH}
          strokeDashoffset={offset}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute flex flex-col items-center justify-center">
        <motion.span
          initial={{ scale: 0.5, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={SPRING_TRANSITION}
          className="text-base font-extrabold text-foreground"
        >
          <AnimatedCounter value={value} />%
        </motion.span>
        {value >= 85 && (
          <motion.span 
            initial={{ opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="text-[8px] font-extrabold tracking-widest text-success mt-0.5 uppercase"
          >
            Verified
          </motion.span>
        )}
      </div>
    </div>
  );
}

// 8. RiskGauge needle rotator
export function RiskGauge({ value }: { value: number }) {
  const needleRotation = -90 + (value / 100) * 180; // maps 0-100 to -90 to +90 degrees

  const gaugeColor =
    value <= 25
      ? "text-success stroke-success fill-success/10"
      : value <= 55
        ? "text-warning stroke-warning fill-warning/10"
        : "text-destructive stroke-destructive fill-destructive/10";

  return (
    <div className="relative flex size-24 items-center justify-center select-none">
      <svg className="size-full" viewBox="0 0 96 96">
        {/* Track */}
        <path
          d="M 18,72 A 34,34 0 0,1 78,72"
          className="stroke-muted fill-transparent"
          strokeWidth="6"
          strokeLinecap="round"
        />
        {/* Fill */}
        <path
          d="M 18,72 A 34,34 0 0,1 78,72"
          className={cn("fill-transparent transition-all duration-1000 ease-out", gaugeColor)}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray="106.8"
          strokeDashoffset={106.8 - (value / 100) * 106.8}
        />
        
        {/* Needle Hub */}
        <circle cx="48" cy="72" r="3" className="fill-foreground" />
      </svg>

      {/* Rotating Pointer Needle */}
      <motion.div
        className="absolute top-18 left-1/2 w-0.5 h-10 bg-foreground origin-bottom -translate-x-1/2"
        style={{ transformOrigin: "50% 100%" }}
        animate={{ rotate: needleRotation }}
        transition={SPRING_TRANSITION}
      />

      <div className="absolute bottom-1.5 flex flex-col items-center">
        <span className="text-[14px] font-extrabold text-foreground">
          <AnimatedCounter value={value} />%
        </span>
        <span className="text-[8px] font-bold text-muted-foreground uppercase tracking-widest">
          Risk Score
        </span>
      </div>
    </div>
  );
}

// 9. TypingAnimation
export function TypingAnimation({ text, className }: { text: string; className?: string }) {
  const [displayedText, setDisplayedText] = useState("");

  useEffect(() => {
    let index = 0;
    const interval = setInterval(() => {
      setDisplayedText((prev) => prev + text.charAt(index));
      index++;
      if (index >= text.length) {
        clearInterval(interval);
      }
    }, 12); // fast typewriter style

    return () => clearInterval(interval);
  }, [text]);

  return <span className={className}>{displayedText}</span>;
}

// 10. VerificationPipeline
export function VerificationPipeline({ currentStepIndex }: { currentStepIndex: number }) {
  const steps = [
    { id: "prompt", label: "User Prompt", icon: Sparkles },
    { id: "gpt", label: "GPT Node", icon: Cpu },
    { id: "gemini", label: "Gemini Node", icon: Cpu },
    { id: "claude", label: "Claude Node", icon: Cpu },
    { id: "verify", label: "Verification Engine", icon: ShieldCheck },
    { id: "trust", label: "Trust Engine", icon: ShieldCheck },
    { id: "risk", label: "Risk Analysis", icon: ShieldAlert },
  ];

  return (
    <div className="w-full py-8 px-4 border border-border/80 bg-card/35 backdrop-blur-md rounded-2xl relative overflow-hidden shadow-2xl">
      {/* Cinematic grid overlay */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,#8080800a_1px,transparent_1px),linear-gradient(to_bottom,#8080800a_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none" />
      
      {/* Node connectors container */}
      <div className="relative flex flex-col md:flex-row items-center justify-between gap-8 md:gap-4 z-10">
        {steps.map((step, idx) => {
          const StepIcon = step.icon;
          const isActive = idx === currentStepIndex;
          const isCompleted = idx < currentStepIndex;
          const isPending = idx > currentStepIndex;

          return (
            <div key={step.id} className="flex flex-col items-center flex-1 relative">
              {/* Animated connector path between nodes */}
              {idx < steps.length - 1 && (
                <div className="hidden md:block absolute left-[55%] right-[-55%] top-[24px] h-[2px] bg-border overflow-hidden">
                  <motion.div
                    className="h-full bg-gradient-to-r from-primary to-[#3b82f6]"
                    initial={{ x: "-100%" }}
                    animate={
                      isCompleted 
                        ? { x: "100%" } 
                        : isActive 
                          ? { x: ["-100%", "100%"] } 
                          : { x: "-100%" }
                    }
                    transition={
                      isActive 
                        ? { repeat: Infinity, duration: 1.5, ease: "linear" } 
                        : { duration: 0.5 }
                    }
                  />
                </div>
              )}

              {/* Node Sphere */}
              <motion.div
                animate={
                  isActive 
                    ? { scale: [1, 1.08, 1], boxShadow: "0 0 16px rgba(56, 189, 248, 0.4)" } 
                    : { scale: 1 }
                }
                transition={{ duration: 1.5, repeat: isActive ? Infinity : 0 }}
                className={cn(
                  "size-12 rounded-full border-2 flex items-center justify-center relative transition-all duration-300 z-10",
                  isCompleted 
                    ? "border-success bg-success/15 text-success" 
                    : isActive 
                      ? "border-primary bg-primary/10 text-primary" 
                      : "border-border bg-muted/30 text-muted-foreground"
                )}
              >
                {isCompleted ? (
                  <Check className="size-5" />
                ) : (
                  <StepIcon className={cn("size-5", isActive && "animate-pulse", step.id === "verify" && isActive && "animate-spin")} />
                )}

                {/* Packet pulse emitter */}
                {isActive && (
                  <span className="absolute -inset-1 rounded-full border border-primary/45 animate-ping opacity-75" />
                )}
              </motion.div>

              {/* Label */}
              <span
                className={cn(
                  "text-[10px] font-bold mt-2.5 uppercase tracking-wider text-center",
                  isCompleted 
                    ? "text-foreground" 
                    : isActive 
                      ? "text-primary" 
                      : "text-muted-foreground"
                )}
              >
                {step.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// 11. LoadingSkeleton
export function LoadingSkeleton({ className }: { className?: string }) {
  return (
    <div className={cn("rounded-xl bg-muted/40 animate-pulse border border-border/40", className)}>
      <div className="h-full w-full bg-gradient-to-r from-transparent via-card/10 to-transparent animate-shimmer" />
    </div>
  );
}

// 12. SuccessAnimation
export function SuccessAnimation({
  className,
  title = "Vetting Complete",
  description = "Decision has been successfully routed and logged.",
}: {
  className?: string;
  title?: string;
  description?: string;
}) {
  return (
    <motion.div
      initial={{ scale: 0.96, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={SPRING_TRANSITION}
      className={cn(
        "rounded-2xl border border-success/20 bg-success/[0.02] p-6 text-center space-y-4 max-w-sm mx-auto shadow-xl shadow-success/[0.02]",
        className
      )}
    >
      <div className="inline-flex size-14 items-center justify-center rounded-full bg-success/15 border-2 border-success relative">
        <motion.div
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 0.6, delay: 0.1 }}
        >
          <Check className="size-6 text-success" />
        </motion.div>
        <span className="absolute inset-0 rounded-full border border-success animate-ping opacity-45" />
      </div>

      <div className="space-y-1">
        <h4 className="text-sm font-extrabold text-foreground">{title}</h4>
        <p className="text-xs text-muted-foreground leading-relaxed">{description}</p>
      </div>
    </motion.div>
  );
}
