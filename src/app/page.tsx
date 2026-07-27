"use client";

import { useUser } from "@clerk/nextjs";
import Link from "next/link";
import { motion } from "framer-motion";
import { ShieldCheck, AlertTriangle, Fingerprint, ArrowRight, Play, Cpu } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function LandingPage() {
  const { isSignedIn } = useUser();

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.15,
      },
    },
  };

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: "easeOut" as const } },
  };

  return (
    <div className="relative min-h-screen bg-background text-foreground flex flex-col justify-between overflow-hidden">
      {/* Background Decorative Grid & Glows */}
      <div className="control-grid pointer-events-none absolute inset-x-0 top-0 h-[600px] opacity-25" />
      <div className="absolute top-[20%] left-[10%] w-[350px] h-[350px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[20%] right-[10%] w-[350px] h-[350px] bg-success/5 rounded-full blur-[120px] pointer-events-none" />

      {/* Navigation */}
      <header className="relative z-10 w-full max-w-7xl mx-auto px-6 h-20 flex items-center justify-between border-b border-border/40">
        <div className="flex items-center gap-3">
          <div className="grid size-8 place-items-center rounded-lg bg-primary text-primary-foreground font-bold shadow-[0_0_24px_hsl(var(--primary)/.25)]">
            V
          </div>
          <span className="text-base font-bold tracking-tight">VeriOS</span>
        </div>

        <div className="flex items-center gap-4">
          {isSignedIn ? (
            <Button size="sm" asChild className="text-xs font-semibold h-8 bg-primary hover:bg-primary/90">
              <Link href="/dashboard">
                Enter Control Tower <ArrowRight className="size-3.5 ml-1.5" />
              </Link>
            </Button>
          ) : (
            <>
              <Button variant="ghost" size="sm" asChild className="text-xs font-medium text-muted-foreground hover:text-foreground">
                <Link href="/sign-in">Sign In</Link>
              </Button>
              <Button size="sm" asChild className="text-xs font-semibold h-8 bg-primary hover:bg-primary/90">
                <Link href="/sign-up">Get Started</Link>
              </Button>
            </>
          )}
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 w-full max-w-5xl mx-auto px-6 py-20 flex-1 flex flex-col items-center justify-center text-center">
        <motion.div
          variants={containerVariants}
          initial="hidden"
          animate="visible"
          className="space-y-8"
        >
          {/* Badge */}
          <motion.div variants={itemVariants} className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-primary/20 bg-primary/5 text-primary text-[10px] uppercase font-bold tracking-wider">
            <Cpu className="size-3" /> Enterprise AI Decision Control Tower
          </motion.div>

          {/* Heading */}
          <motion.h1 variants={itemVariants} className="text-4xl md:text-6xl font-extrabold tracking-tight max-w-4xl leading-tight">
            Every AI Decision. <br className="hidden md:inline" />
            <span className="bg-gradient-to-r from-primary via-primary/80 to-success bg-clip-text text-transparent">
              Verified. Explainable. Accountable.
            </span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p variants={itemVariants} className="text-sm md:text-base text-muted-foreground max-w-2xl mx-auto leading-relaxed">
            Configure automated policy guardrails, test consensus scores, and monitor algorithmic risk parameters in real-time before executing LLM-generated operations.
          </motion.p>

          {/* CTA Buttons */}
          <motion.div variants={itemVariants} className="flex flex-wrap items-center justify-center gap-3 pt-4">
            {isSignedIn ? (
              <Button size="lg" asChild className="font-semibold bg-primary hover:bg-primary/95 text-sm h-11 px-6 shadow-lg shadow-primary/10">
                <Link href="/dashboard">
                  Enter Control Tower <ArrowRight className="size-4 ml-2" />
                </Link>
              </Button>
            ) : (
              <>
                <Button size="lg" asChild className="font-semibold bg-primary hover:bg-primary/95 text-sm h-11 px-6 shadow-lg shadow-primary/10">
                  <Link href="/sign-up">
                    Get Started <ArrowRight className="size-4 ml-2" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild className="font-semibold border-border hover:bg-accent/40 text-sm h-11 px-6">
                  <Link href="/sign-in">
                    <Play className="size-3.5 mr-2 fill-current" /> Live Demo
                  </Link>
                </Button>
              </>
            )}
          </motion.div>

          {/* Features Grid */}
          <motion.div variants={itemVariants} className="grid gap-6 md:grid-cols-3 pt-12 text-left max-w-4xl mx-auto">
            {/* Feature 1 */}
            <div className="border border-border/80 bg-card/40 rounded-xl p-5 backdrop-blur-sm transition-all hover:border-primary/30">
              <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-4">
                <ShieldCheck className="size-4" />
              </div>
              <h3 className="text-sm font-semibold mb-1 text-foreground">AI Trust Verification</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Measure reliability, completeness, and reasoning consistency of model responses before taking actions.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="border border-border/80 bg-card/40 rounded-xl p-5 backdrop-blur-sm transition-all hover:border-primary/30">
              <div className="size-8 rounded-lg bg-warning/10 text-warning flex items-center justify-center mb-4">
                <AlertTriangle className="size-4" />
              </div>
              <h3 className="text-sm font-semibold mb-1 text-foreground">Risk Intelligence</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Detect hallucinations, demographic biases, compliance breaches, and security jailbreaks automatically.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="border border-border/80 bg-card/40 rounded-xl p-5 backdrop-blur-sm transition-all hover:border-primary/30">
              <div className="size-8 rounded-lg bg-info/10 text-info flex items-center justify-center mb-4">
                <Fingerprint className="size-4" />
              </div>
              <h3 className="text-sm font-semibold mb-1 text-foreground">Decision Analytics</h3>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Track every consensus scoring matrix and policy violation trigger in a secure, immutable audit trail.
              </p>
            </div>
          </motion.div>
        </motion.div>
      </main>

      {/* Footer */}
      <footer className="relative z-10 w-full max-w-7xl mx-auto px-6 h-16 flex items-center justify-between border-t border-border/40 text-[10px] uppercase tracking-wider text-muted-foreground">
        <span>Trusted by Enterprise Teams</span>
        <span>VeriOS © {new Date().getFullYear()} · All rights reserved</span>
      </footer>
    </div>
  );
}

export const dynamic = "force-dynamic";
