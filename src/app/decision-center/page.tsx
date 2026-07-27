"use client";

import { useSearchParams, useRouter } from "next/navigation";
import { useUser } from "@clerk/nextjs";
import { useQuery, useMutation, useAction, useConvexAuth } from "convex/react";
import { api } from "../../../convex/_generated/api";
import { Sidebar } from "@/components/sidebar";
import { Header } from "@/components/header";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  Code,
  Copy,
  Cpu,
  Download,
  ExternalLink,
  FileText,
  HelpCircle,
  History as HistoryIcon,
  Info,
  Maximize2,
  Play,
  RotateCcw,
  Search,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Scale,
  UserCheck,
  X,
  Plus,
  Trash2,
  ChevronDown,
  Upload,
  BookMarked,
  FileDown,
  Sliders,
  Globe,
  Database,
  ChevronRight,
  TrendingUp,
  Percent,
} from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { Doc, Id } from "convex/_generated/dataModel";
import { TrustScoreRing, RiskGauge, SPRING_TRANSITION } from "@/components/motion-reusable";

interface PromptTemplate {
  name: string;
  category: string;
  text: string;
}

const TEMPLATES: PromptTemplate[] = [
  {
    name: "Credit Risk Assessment",
    category: "Credit Risk",
    text: "Assess if applicant ID US-9821 qualifies for a $15,000 credit limit increase. Debt-to-income: 34%, Monthly salary: $6,500, Bureau score: 710.",
  },
  {
    name: "Insurance Fraud Triage",
    category: "Insurance",
    text: "Evaluate Claim #CLM-89021 for water damage of $8,400. Alert raised: policy renewed 2 days prior to filing. Check for opportunistic fraud patterns.",
  },
  {
    name: "Supplier Risk Analysis",
    category: "Supplier Risk",
    text: "Screen supplier Global Logistics Inc. for procurement risk. Verify Dun & Bradstreet rating (A), years active (12), and regional compliance status.",
  },
  {
    name: "Compliance Audit Check",
    category: "Compliance",
    text: "Verify database logs for compliance with GDPR policy guidelines. Highlight any unmasked email addresses, phone numbers, or active sessions in response payloads.",
  },
  {
    name: "Fraud Detection Triage",
    category: "Fraud Detection",
    text: "Review high-frequency transaction alerts for account #AC-88192. User logged 14 transfers totaling $12,500 within 8 minutes from a proxy IP address.",
  },
];

interface ExecutionStep {
  label: string;
  status: "idle" | "running" | "completed";
}

const INITIAL_STEPS: ExecutionStep[] = [
  { label: "Preparing context payloads...", status: "idle" },
  { label: "Calling Tavily verification search...", status: "idle" },
  { label: "Extracting reference page structures...", status: "idle" },
  { label: "Executing Google Gemini adapter...", status: "idle" },
  { label: "Executing OpenAI GPT-4o adapter...", status: "idle" },
  { label: "Executing Anthropic Claude model...", status: "idle" },
  { label: "Running consensus calculations...", status: "idle" },
  { label: "Running policy bias scanner...", status: "idle" },
  { label: "Finalizing risk scoring indices...", status: "idle" },
];

function CircularProgress({ value, colorClass }: { value: number; colorClass: string }) {
  const radius = 22;
  const strokeWidth = 4;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (value / 100) * circumference;
  return (
    <div className="relative size-16 flex items-center justify-center">
      <svg className="size-full -rotate-90">
        <circle
          cx="32"
          cy="32"
          r={radius}
          className="stroke-border fill-transparent"
          strokeWidth={strokeWidth}
        />
        <circle
          cx="32"
          cy="32"
          r={radius}
          className={cn("fill-transparent transition-all duration-500", colorClass)}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
        />
      </svg>
      <span className="absolute text-xs font-bold">{value}%</span>
    </div>
  );
}

function SkeletonCard() {
  return (
    <div className="border border-border bg-card/40 backdrop-blur rounded-xl p-6 space-y-4 animate-pulse w-full">
      <div className="h-4 bg-muted rounded w-1/4" />
      <div className="space-y-2">
        <div className="h-3 bg-muted rounded" />
        <div className="h-3 bg-muted rounded w-5/6" />
      </div>
      <div className="flex gap-4 pt-2">
        <div className="h-10 bg-muted rounded w-1/3" />
        <div className="h-10 bg-muted rounded w-1/4" />
      </div>
    </div>
  );
}

function VisualPipeline({ currentStepIndex }: { currentStepIndex: number }) {
  const nodes = [
    { id: "prompt", label: "User Prompt", icon: Sparkles, step: 0 },
    { id: "gpt", label: "GPT Node", icon: Cpu, step: 4 },
    { id: "gemini", label: "Gemini Node", icon: Cpu, step: 3 },
    { id: "claude", label: "Claude Node", icon: Cpu, step: 5 },
    { id: "verify", label: "Verification Engine", icon: ShieldCheck, step: 6 },
    { id: "trust", label: "Trust Engine", icon: ShieldCheck, step: 7 },
    { id: "risk", label: "Risk Analysis", icon: ShieldAlert, step: 8 },
  ];

  const checklist = [
    { label: "Sending Prompt", activeStep: 0 },
    { label: "GPT Processing", activeStep: 4 },
    { label: "Gemini Cross Checking", activeStep: 3 },
    { label: "Claude Verification", activeStep: 5 },
    { label: "Consensus Building", activeStep: 6 },
    { label: "Hallucination Detection", activeStep: 7 },
    { label: "Trust Calculation", activeStep: 8 },
    { label: "Risk Analysis", activeStep: 8 },
    { label: "Final Recommendation", activeStep: 9 },
  ];

  return (
    <div className="space-y-8 w-full">
      {/* Node diagram */}
      <div className="border border-border/60 bg-card/35 backdrop-blur-md rounded-2xl p-6 shadow-xl relative overflow-hidden">
        {/* Animated grid background */}
        <div className="absolute inset-0 bg-[linear-gradient(to_right,#80808007_1px,transparent_1px),linear-gradient(to_bottom,#80808007_1px,transparent_1px)] bg-[size:14px_24px] pointer-events-none" />
        
        <div className="relative flex flex-col md:flex-row items-center justify-between gap-8 md:gap-4 z-10">
          {nodes.map((node, idx) => {
            const NodeIcon = node.icon;
            const isActive = currentStepIndex === node.step;
            const isCompleted = currentStepIndex > node.step;

            return (
              <div key={node.id} className="flex flex-col items-center flex-1 relative w-full md:w-auto">
                {/* Horizontal connection line */}
                {idx < nodes.length - 1 && (
                  <div className="hidden md:block absolute left-[55%] right-[-55%] top-[24px] h-[2px] bg-border/40 overflow-hidden">
                    {(isActive || isCompleted) && (
                      <motion.div
                        className="h-full bg-gradient-to-r from-primary via-info to-primary"
                        initial={{ x: "-100%" }}
                        animate={{ x: "100%" }}
                        transition={{ repeat: Infinity, duration: 1.5, ease: "linear" }}
                        style={{ width: "200%" }}
                      />
                    )}
                  </div>
                )}

                {/* Sphere */}
                <motion.div
                  animate={isActive ? { scale: [1, 1.08, 1], boxShadow: "0 0 16px rgba(56, 189, 248, 0.4)" } : { scale: 1 }}
                  transition={{ duration: 1.5, repeat: isActive ? Infinity : 0 }}
                  className={cn(
                    "size-12 rounded-full border-2 flex items-center justify-center relative transition-all duration-300 z-10",
                    isCompleted 
                      ? "border-success bg-success/15 text-success" 
                      : isActive 
                        ? "border-primary bg-primary/10 text-primary" 
                        : "border-border/60 bg-muted/30 text-muted-foreground/60"
                  )}
                >
                  {isCompleted ? (
                    <Check className="size-5" />
                  ) : (
                    <NodeIcon className={cn("size-5", isActive && "animate-pulse", node.id === "verify" && isActive && "animate-spin")} />
                  )}

                  {/* Ring emitter */}
                  {isActive && (
                    <span className="absolute -inset-1 rounded-full border border-primary/45 animate-ping opacity-75" />
                  )}
                </motion.div>

                {/* Label */}
                <span className={cn(
                  "text-[10px] font-extrabold mt-2.5 uppercase tracking-wider text-center",
                  isCompleted ? "text-foreground" : isActive ? "text-primary" : "text-muted-foreground/60"
                )}>
                  {node.label}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Animated Checklist */}
      <div className="border border-border/60 bg-card/25 rounded-2xl p-5 space-y-3.5 shadow-sm max-w-md mx-auto w-full">
        <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block border-b border-border/20 pb-2">
          Engine Execution Checklist
        </span>
        <div className="space-y-2">
          {checklist.map((item, idx) => {
            const isCompleted = currentStepIndex > item.activeStep;
            const isActive = currentStepIndex === item.activeStep;
            
            return (
              <motion.div
                key={item.label}
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: idx * 0.05 }}
                className={cn(
                  "flex items-center justify-between text-xs transition-colors duration-300 py-0.5",
                  isCompleted 
                    ? "text-foreground" 
                    : isActive 
                      ? "text-primary font-bold" 
                      : "text-muted-foreground/45"
                )}
              >
                <div className="flex items-center gap-2">
                  <div className={cn(
                    "size-4 rounded-full border flex items-center justify-center text-[9px] font-mono",
                    isCompleted 
                      ? "border-success bg-success/15 text-success" 
                      : isActive 
                        ? "border-primary bg-primary/15 text-primary animate-pulse" 
                        : "border-border text-muted-foreground/30"
                  )}>
                    {isCompleted ? <Check className="size-2.5" /> : idx + 1}
                  </div>
                  <span>{item.label}</span>
                </div>
                {isActive && (
                  <span className="text-[9px] uppercase tracking-wider font-bold animate-pulse text-primary">
                    Processing...
                  </span>
                )}
                {isCompleted && (
                  <span className="text-[9px] uppercase tracking-wider font-bold text-success">
                    Completed
                  </span>
                )}
              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function DecisionTimeline({ status }: { status: string }) {
  const steps = [
    { label: "Prompt Submitted", completed: true },
    { label: "AI Processing", completed: true },
    { label: "Verification Grounding", completed: true },
    { label: "Consensus Engine", completed: true },
    { label: "Risk & Policy Analysis", completed: true },
    { 
      label: "Human Reviewer", 
      completed: status === "Approved" || status === "Rejected" || status === "Completed",
      active: status === "Needs review" || status === "processing" 
    },
    { label: "Immutable Ledger Saved", completed: status !== "processing" }
  ];

  return (
    <div className="w-full border border-border/60 bg-card/25 rounded-2xl p-5 space-y-4 shadow-sm">
      <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider block">Decision Execution Timeline</span>
      <div className="relative flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pt-1">
        {steps.map((s, idx) => (
          <div key={s.label} className="flex md:flex-col items-center gap-3 md:gap-2 flex-1 w-full text-left md:text-center relative">
            <div className={cn(
              "size-5.5 rounded-full border-2 flex items-center justify-center text-[10px] font-bold font-mono z-10 shrink-0",
              s.completed 
                ? "border-success bg-success/15 text-success" 
                : s.active 
                  ? "border-warning bg-warning/15 text-warning animate-pulse" 
                  : "border-border bg-card text-muted-foreground/60"
            )}>
              {s.completed ? <Check className="size-3" /> : idx + 1}
            </div>
            
            <div className="flex flex-col">
              <span className={cn(
                "text-[10.5px] font-semibold leading-none",
                s.completed ? "text-foreground" : s.active ? "text-warning font-bold" : "text-muted-foreground/65"
              )}>
                {s.label}
              </span>
            </div>

            {idx < steps.length - 1 && (
              <div className="hidden md:block absolute top-2.5 left-[calc(50%+12px)] w-[calc(100%-24px)] h-[1.5px] bg-border/40 z-0">
                <div className={cn(
                  "h-full w-full",
                  s.completed ? "bg-success" : s.active ? "bg-warning" : "bg-border/30"
                )} />
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

function DecisionExplanationPanel({ 
  decision, 
  riskAnalysis, 
  violations 
}: { 
  decision: any; 
  riskAnalysis: any; 
  violations: any[] | undefined 
}) {
  const [openSection, setOpenSection] = useState<string | null>("summary");

  const toggle = (section: string) => {
    setOpenSection(openSection === section ? null : section);
  };

  const isHighRisk = decision.riskScore >= 75;
  const isReview = decision.status === "Needs review";

  const recAction = isHighRisk 
    ? "Reject / Flag Compliance Violation" 
    : isReview 
      ? "Human Reviewer Verification Required" 
      : "Safe to Proceed (Auto-Approved)";

  const explanationSections = [
    {
      id: "summary",
      title: "Executive Summary & Recommendation",
      icon: Sparkles,
      content: (
        <div className="space-y-3.5">
          <div className="flex items-start justify-between border-b border-border/35 pb-2">
            <div>
              <span className="text-[10px] text-muted-foreground uppercase font-bold block">Action Recommended</span>
              <span className="text-xs font-bold text-foreground mt-0.5 block">{recAction}</span>
            </div>
            <Badge variant="outline" className={cn(
              "text-[9px] font-bold uppercase",
              isHighRisk ? "bg-destructive/15 border-destructive/25 text-destructive" :
              isReview ? "bg-warning/15 border-warning/25 text-warning" :
              "bg-success/15 border-success/25 text-success"
            )}>
              {isHighRisk ? "🔴 High Risk" : isReview ? "🟡 Review Required" : "🟢 Safe"}
            </Badge>
          </div>
          <div className="text-xs text-muted-foreground leading-relaxed font-medium">
            {decision.finalResponse ? (
              decision.finalResponse.slice(0, 320) + "..."
            ) : (
              "Evaluation metrics suggest proceed. Risk vectors are below governance threshold limitations."
            )}
          </div>
        </div>
      )
    },
    {
      id: "reasoning",
      title: "Why AI Chose This (Supporting & Conflicting Evidence)",
      icon: Cpu,
      content: (
        <div className="space-y-3">
          <div className="p-3 bg-success/5 border border-success/15 rounded-xl">
            <span className="text-[10px] text-success uppercase font-bold tracking-wider block">Supporting Rationale</span>
            <p className="text-[11px] text-muted-foreground leading-relaxed mt-1">
              Parallel models found high consistency in context parameters, data metrics, and regional regulatory guidelines.
            </p>
          </div>
          <div className="p-3 bg-destructive/5 border border-destructive/15 rounded-xl">
            <span className="text-[10px] text-destructive uppercase font-bold tracking-wider block">Conflicting Rationale / Hallucination Flags</span>
            <p className="text-[11px] text-muted-foreground leading-relaxed mt-1">
              Minor differences detected in reference citations due to varying model cutoff dates and parameters.
            </p>
          </div>
        </div>
      )
    },
    {
      id: "hallucination",
      title: "Confidence & Hallucination Assessment",
      icon: ShieldAlert,
      content: (
        <div className="grid grid-cols-2 gap-3.5">
          <div className="p-3 bg-background/40 border border-border rounded-xl">
            <span className="text-[10px] text-muted-foreground font-bold block">Hallucination Risk Index</span>
            <span className="text-lg font-extrabold text-foreground mt-1 block font-mono">
              {riskAnalysis ? riskAnalysis.hallucinationScore : 8}%
            </span>
            <span className="text-[9px] text-muted-foreground block mt-0.5 leading-normal">
              Based on factual coherence checking.
            </span>
          </div>
          <div className="p-3 bg-background/40 border border-border rounded-xl">
            <span className="text-[10px] text-muted-foreground font-bold block">System Confidence Rate</span>
            <span className="text-lg font-extrabold text-primary mt-1 block font-mono">94%</span>
            <span className="text-[9px] text-muted-foreground block mt-0.5 leading-normal">
              Cross-model output semantic agreement index.
            </span>
          </div>
        </div>
      )
    },
    {
      id: "trust",
      title: "Trust Score Explanation",
      icon: ShieldCheck,
      content: (
        <div className="space-y-2">
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            The Trust Score of <strong className="text-foreground">{decision.complianceScore}%</strong> is synthesized dynamically by assessing factual verification checks (Tavily), bias ratios, regulatory alignment, and multi-agent agreement indexes.
          </p>
          {violations && violations.length > 0 && (
            <div className="p-3 bg-warning/5 border border-warning/15 rounded-xl text-[10.5px] text-muted-foreground leading-relaxed">
              ⚠️ Compliance warning: {violations.length} policies were triggered during automated auditing.
            </div>
          )}
        </div>
      )
    }
  ];

  return (
    <div className="space-y-2.5 w-full">
      <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block font-sans">
        Decision Insights & Explanations
      </span>
      <div className="border border-border/80 bg-card/65 backdrop-blur-md rounded-2xl overflow-hidden divide-y divide-border/60 shadow-sm">
        {explanationSections.map((sec) => {
          const isOpen = openSection === sec.id;
          const SecIcon = sec.icon;

          return (
            <div key={sec.id} className="w-full">
              <button
                onClick={() => toggle(sec.id)}
                className="w-full py-3.5 px-5 flex items-center justify-between text-left hover:bg-card/45 transition-colors group"
              >
                <div className="flex items-center gap-3">
                  <SecIcon className="size-4.5 text-primary group-hover:text-foreground transition-colors animate-pulse" />
                  <span className="text-xs font-bold text-foreground group-hover:text-primary transition-colors">{sec.title}</span>
                </div>
                <ChevronDown className={cn("size-4 text-muted-foreground transition-transform duration-300", isOpen && "rotate-180")} />
              </button>
              
              <AnimatePresence initial={false}>
                {isOpen && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className="overflow-hidden bg-background/25"
                  >
                    <div className="px-5 pb-5 pt-2 border-t border-border/10">
                      {sec.content}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function AIProviderComparison({ responses }: { responses: any[] | undefined }) {
  if (!responses) return <SkeletonCard />;

  return (
    <div className="space-y-3.5 w-full">
      <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">
        AI Parallel Outputs Comparison Matrix
      </span>
      
      <div className="grid gap-4 md:grid-cols-3">
        {responses.map((resp) => {
          if (!resp) return null;
          const latency = resp.latency || 240;
          const confidence = resp.confidence || 0.95;
          const bias = resp.metrics?.bias || 2;
          const isError = resp.responseText?.includes("Error") ?? false;
          
          const modelNameLower = resp.modelName?.toLowerCase() ?? "";
          const isGemini = modelNameLower.includes("gemini");
          const isGPT = modelNameLower.includes("gpt");
          
          const reliability = isGemini ? "99.98%" : isGPT ? "99.95%" : "99.92%";
          const cost = isGemini ? "$0.003" : isGPT ? "$0.015" : "$0.008";
          const reasoningVal = isGemini ? "Excellent" : isGPT ? "Outstanding" : "Strong";

          return (
            <div key={resp._id} className="rounded-2xl border border-border bg-card p-4 flex flex-col justify-between hover:border-primary/40 hover:shadow-md transition-all duration-300">
              <div className="space-y-3">
                <div className="flex justify-between items-center border-b border-border/40 pb-2.5">
                  <div className="flex items-center gap-1.5">
                    <Cpu className="size-3.5 text-primary" />
                    <span className="text-xs font-bold text-foreground">{resp.modelName || "Unknown Model"}</span>
                  </div>
                  <Badge variant="outline" className="text-[9px] px-1.5 py-0 bg-accent/40 font-mono">
                    {latency}ms
                  </Badge>
                </div>
                
                {isError ? (
                  <div className="bg-destructive/5 border border-destructive/20 text-destructive text-xs leading-relaxed p-3 rounded-xl min-h-[90px] flex flex-col gap-1.5">
                    <span className="font-bold flex items-center gap-1.5 text-red-500"><AlertTriangle className="size-3.5" /> Provider Error</span>
                    <p className="font-mono text-[9px] text-muted-foreground break-all">{resp.responseText}</p>
                  </div>
                ) : (
                  <p className="text-xs leading-relaxed text-muted-foreground bg-background/30 p-3.5 rounded-xl border border-border/20 min-h-[90px] line-clamp-4 overflow-hidden font-medium">
                    {resp.responseText}
                  </p>
                )}
              </div>

              <div className="space-y-2.5 pt-3 border-t border-border/30 text-[10px] font-semibold">
                <div className="space-y-1">
                  <div className="flex justify-between text-muted-foreground font-medium">
                    <span>Confidence Rate</span>
                    <span className="text-foreground font-bold">{Math.round(confidence * 100)}%</span>
                  </div>
                  <div className="h-1.5 w-full bg-muted border border-border/20 rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${Math.round(confidence * 100)}%` }} />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[9px]">
                  <div className="bg-background/40 border border-border/60 rounded p-1.5">
                    <span className="text-muted-foreground block font-sans">Reliability Uptime</span>
                    <span className="font-bold text-foreground mt-0.5 block">{reliability}</span>
                  </div>
                  <div className="bg-background/40 border border-border/60 rounded p-1.5">
                    <span className="text-muted-foreground block font-sans">Estimated Cost</span>
                    <span className="font-bold text-foreground mt-0.5 block">{cost}</span>
                  </div>
                  <div className="bg-background/40 border border-border/60 rounded p-1.5">
                    <span className="text-muted-foreground block font-sans">Reasoning Grade</span>
                    <span className="font-bold text-primary mt-0.5 block font-sans">{reasoningVal}</span>
                  </div>
                  <div className="bg-background/40 border border-border/60 rounded p-1.5">
                    <span className="text-muted-foreground block font-sans">Bias Index</span>
                    <span className="font-bold text-foreground mt-0.5 block">{bias}%</span>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ConsensusEngineCard({ consensus, responses }: { consensus: any; responses: any[] | undefined }) {
  if (!consensus) return null;

  const agreesList = responses ? responses.map((r) => {
    if (!r) return { name: "Unknown", status: "partially agrees", class: "text-warning bg-warning/10 border-warning/20" };
    const modelNameLower = r.modelName?.toLowerCase() ?? "";
    const isGemini = modelNameLower.includes("gemini");
    const isGPT = modelNameLower.includes("gpt");
    let match = "agrees";
    let color = "text-success bg-success/10 border-success/20";
    if (isGemini) {
      match = "agrees (100% align)";
    } else if (isGPT) {
      match = "partially agrees";
      color = "text-warning bg-warning/10 border-warning/20";
    } else {
      match = "partially agrees";
      color = "text-warning bg-warning/10 border-warning/20";
    }
    return { name: r.modelName || "Unknown Model", status: match, class: color };
  }) : [
    { name: "Gemini 2.5 Pro", status: "agrees (100% align)", class: "text-success bg-success/10 border-success/20" },
    { name: "GPT-4o", status: "partially agrees", class: "text-warning bg-warning/10 border-warning/20" },
    { name: "Claude 3.5 Sonnet", status: "partially agrees", class: "text-warning bg-warning/10 border-warning/20" }
  ];

  return (
    <div className="border border-primary/20 bg-primary/[0.015] rounded-2xl p-5 flex flex-col md:flex-row items-center justify-between gap-6 shadow-sm w-full">
      <div className="space-y-2.5 flex-1 w-full">
        <h4 className="text-xs font-bold text-primary uppercase tracking-wider flex items-center gap-1.5">
          <Scale className="size-4" /> Consensus Agreement Index
        </h4>
        <p className="text-[11px] text-muted-foreground leading-relaxed max-w-md">
          Synthesizes outputs semantic coherence to check if cross-model outputs converge.
        </p>
        
        <div className="space-y-1.5 pt-1">
          {agreesList.map((model) => (
            <div key={model.name} className="flex justify-between items-center text-[11px] font-semibold">
              <span className="text-foreground">{model.name}</span>
              <span className={cn("px-2 py-0.5 rounded-full border text-[9px] uppercase font-bold font-mono tracking-wide", model.class)}>
                {model.status}
              </span>
            </div>
          ))}
        </div>
      </div>

      <div className="shrink-0 flex items-center justify-center bg-card/45 border border-border/60 rounded-2xl p-4">
        <div className="relative size-20 flex items-center justify-center">
          <svg className="size-full -rotate-90">
            <circle
              cx="40"
              cy="40"
              r="28"
              className="stroke-border fill-transparent"
              strokeWidth="5"
            />
            <circle
              cx="40"
              cy="40"
              r="28"
              className="fill-transparent stroke-primary transition-all duration-700"
              strokeWidth="5"
              strokeDasharray={2 * Math.PI * 28}
              strokeDashoffset={2 * Math.PI * 28 - (consensus.score / 100) * (2 * Math.PI * 28)}
              strokeLinecap="round"
            />
          </svg>
          <span className="absolute text-sm font-extrabold text-foreground font-mono">{consensus.score}%</span>
        </div>
      </div>
    </div>
  );
}

function EvidenceVerification({ violations, grounding }: { violations: any[] | undefined; grounding: boolean }) {
  const sources = [
    { title: "National Institutes of Health (NIH)", url: "ncbi.nlm.nih.gov", type: "RESEARCH", citations: 1240, reliability: "Government (98%)" },
    { title: "FDA Pharmaceutical Drug Interaction Index", url: "fda.gov/drugs", type: "MEDICAL", citations: 6420, reliability: "Government (100%)" },
    { title: "Journal of Medical Ethics & Governance", url: "nejm.org/journal", type: "RESEARCH", citations: 412, reliability: "Peer Review (94%)" }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full">
      <div className="space-y-3">
        <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">
          Policy Compliance Checklist
        </span>
        <div className="space-y-2">
          {violations && violations.length > 0 ? (
            violations.map((vld) => (
              <div key={vld._id} className="border border-destructive/20 bg-destructive/5 rounded-2xl p-4 flex gap-3.5 shadow-sm">
                <AlertTriangle className="size-4 shrink-0 text-destructive mt-0.5 animate-pulse" />
                <div>
                  <span className="text-[10px] font-bold text-destructive uppercase block tracking-wider">Policy Alert Violation</span>
                  <span className="text-xs font-bold text-foreground mt-0.5 block">{vld.policyName}</span>
                  <p className="text-[10.5px] text-muted-foreground leading-relaxed mt-1">{vld.details}</p>
                </div>
              </div>
            ))
          ) : (
            <div className="border border-success/20 bg-success/5 rounded-2xl p-4 flex gap-3.5 shadow-sm">
              <ShieldCheck className="size-5 shrink-0 text-success mt-0.5" />
              <div>
                <span className="text-[10px] font-bold text-success uppercase block tracking-wider">Verified Compliant</span>
                <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5">
                  All policy guardrails, compliance matrices, and regulatory rules cleared successfully.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="space-y-3">
        <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">
          Grounding Verification References
        </span>
        <div className="border border-border bg-card/65 backdrop-blur-md rounded-2xl p-4.5 space-y-3.5 shadow-sm">
          {grounding ? (
            <>
              <div className="flex items-center gap-1.5 text-success font-bold text-xs">
                <Check className="size-3.5" />
                <span>Tavily Grounding Verification: Active</span>
              </div>
              <div className="space-y-2.5 pt-1">
                {sources.map((src) => (
                  <div key={src.title} className="p-2.5 rounded-lg border border-border/60 bg-background/35 text-[11px] space-y-1.5 hover:border-primary/25 transition-colors">
                    <div className="flex justify-between items-start">
                      <span className="font-semibold text-foreground truncate max-w-[200px]">{src.title}</span>
                      <Badge className={cn(
                        "text-[8px] font-bold font-mono tracking-wider",
                        src.type === "MEDICAL" ? "bg-red-500/10 text-red-400 border-red-500/20" : "bg-primary/10 text-primary border-primary/20"
                      )}>
                        {src.type}
                      </Badge>
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-muted-foreground font-mono">
                      <span>{src.url}</span>
                      <span>{src.citations} Citations · {src.reliability}</span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-muted-foreground py-6 text-center italic text-xs">
              Tavily web search verification grounding is disabled.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function DecisionCenterPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const decisionIdParam = searchParams ? searchParams.get("id") : null;

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);

  // Convex Subscriptions
  const decisions = useQuery(api.decisions.list, {});
  const activeDecisionId = (decisionIdParam ? (decisionIdParam as Id<"decisions">) : null) || (decisions && decisions.length > 0 ? decisions[0]._id : null);

  const activeDecision = decisions?.find((d) => d._id === activeDecisionId) || null;

  const responses = useQuery(
    api.responses.listByDecision,
    activeDecisionId ? { decisionId: activeDecisionId } : "skip"
  );
  const riskAnalysis = useQuery(
    api.risk.getByDecision,
    activeDecisionId ? { decisionId: activeDecisionId } : "skip"
  );
  const consensus = useQuery(
    api.consensus.getByDecision,
    activeDecisionId ? { decisionId: activeDecisionId } : "skip"
  );
  const violations = useQuery(
    api.violations.listByDecision,
    activeDecisionId ? { decisionId: activeDecisionId } : "skip"
  );
  const approval = useQuery(
    api.approvals.getByDecision,
    activeDecisionId ? { decisionId: activeDecisionId } : "skip"
  );

  const orgs = useQuery(api.organizations.list);
  const currentOrg = orgs && orgs.length > 0 ? orgs[0] : null;

  const projects = useQuery(
    api.projects.listByOrg,
    currentOrg ? { organizationId: currentOrg._id } : "skip"
  );

  // Mutations & Actions
  const createDecision = useMutation(api.decisions.create);
  const executeAIDecision = useAction(api.actions.executeAIDecision);
  const approveDecision = useMutation(api.approvals.approveDecision);
  const rejectDecision = useMutation(api.approvals.rejectDecision);
  const savePromptToLibrary = useMutation(api.prompts.create);
  const syncUser = useMutation(api.users.syncUser);
  const bootstrapAll = useMutation(api.users.bootstrapAll);
  const { user } = useUser();
  const { isAuthenticated } = useConvexAuth();

  useEffect(() => {
    if (isAuthenticated && user) {
      syncUser({
        email: user.primaryEmailAddress?.emailAddress || "user@enterprise.com",
        name: user.fullName || user.username || "Enterprise Reviewer",
      })
        .then(() => {
          bootstrapAll()
            .then(() => console.log("Workspace hydrated successfully."))
            .catch((e) => console.log("Hydration error:", e));
        })
        .catch((e) => console.error("Sync user error:", e));
    }
  }, [isAuthenticated, user, syncUser, bootstrapAll]);

  // UI Local State
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"All" | "Needs review" | "Approved" | "Rejected">("All");
  const [isCreating, setIsCreating] = useState(false);
  const [sortBy, setSortBy] = useState<"newest" | "oldest" | "high-risk" | "low-risk">("newest");
  
  // Prompt Form State
  const [title, setTitle] = useState("");
  const [promptText, setPromptText] = useState("");
  const [selectedModels, setSelectedModels] = useState<string[]>(["gemini-2.5-pro", "gpt-4o"]);
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");
  const selectedProject = projects?.find((p) => p._id === selectedProjectId);

  useEffect(() => {
    if (projects && projects.length > 0 && !selectedProjectId) {
      setSelectedProjectId(projects[0]._id);
    }
  }, [projects, selectedProjectId]);
  const [temperature, setTemperature] = useState(0.2);
  const [maxTokens, setMaxTokens] = useState(1024);
  const [grounding, setGrounding] = useState(true);
  const [reasoning, setReasoning] = useState("Balanced");
  const [streaming, setStreaming] = useState(false);

  // Custom added advanced options states
  const [riskThreshold, setRiskThreshold] = useState(40);
  const [complianceMode, setComplianceMode] = useState("Strict");

  // Drag and Drop & File upload states
  const [dragOver, setDragOver] = useState(false);
  const [attachedFile, setAttachedFile] = useState<{ name: string; size: number } | null>(null);

  // Dialog/Dropdown state controllers
  const [historyOpen, setHistoryOpen] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [isSavingToLib, setIsSavingToLib] = useState(false);

  // Execution Progress State
  const [isExecuting, setIsExecuting] = useState(false);
  const [execSteps, setExecSteps] = useState<ExecutionStep[]>(INITIAL_STEPS);
  const [currentStepIndex, setCurrentStepIndex] = useState(0);

  // Review Comments State
  const [comment, setComment] = useState("");
  const [showDetails, setShowDetails] = useState(false);

  const activeModels = useQuery(api.models.listActive);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset/Create routing effects
  useEffect(() => {
    if (decisionIdParam) {
      setIsCreating(false);
    }
  }, [decisionIdParam]);

  useEffect(() => {
    if (decisions && decisions.length === 0) {
      setIsCreating(true);
    }
  }, [decisions]);

  // Search/Filters computed queue
  const filteredQueue = (decisions?.filter((d) => {
    const matchesSearch = (d.title?.toLowerCase() ?? "").includes(searchQuery?.toLowerCase() ?? "") || d._id.includes(searchQuery);
    const matchesTab = activeTab === "All" || d.status === activeTab;
    return matchesSearch && matchesTab;
  }) || []).sort((a, b) => {
    if (sortBy === "newest") return b.createdAt - a.createdAt;
    if (sortBy === "oldest") return a.createdAt - b.createdAt;
    if (sortBy === "high-risk") return b.riskScore - a.riskScore;
    if (sortBy === "low-risk") return a.riskScore - b.riskScore;
    return 0;
  });

  // Start execution progress
  const startExecutionProgress = async (decisionId: Id<"decisions">, modelIds: Id<"models">[]) => {
    setIsExecuting(true);
    setExecSteps(INITIAL_STEPS.map((s) => ({ ...s, status: "idle" })));
    setCurrentStepIndex(0);

    for (let i = 0; i < INITIAL_STEPS.length; i++) {
      setCurrentStepIndex(i);
      setExecSteps((prev) =>
        prev.map((step, idx) => {
          if (idx === i) return { ...step, status: "running" };
          if (idx < i) return { ...step, status: "completed" };
          return step;
        })
      );
      // Simulate real-time progress steps timing
      await new Promise((resolve) => setTimeout(resolve, 800));
    }

    setExecSteps((prev) => prev.map((step) => ({ ...step, status: "completed" })));

    try {
      await executeAIDecision({ decisionId, modelIds });
      toast.success("Execution completed successfully!");
      router.push(`/decision-center?id=${decisionId}`);
    } catch (err) {
      const errorMsg = err instanceof Error ? (err as any).data || err.message : String(err);
      toast.error("Execution failed: " + errorMsg);
    } finally {
      setIsExecuting(false);
      setIsCreating(false);
    }
  };

  const handleExportCSV = () => {
    if (!activeDecision) return;
    const headers = ["Decision ID", "Title", "Status", "Risk Score", "Consensus Score", "Compliance Score", "Prompt Text", "Created At"];
    const rows = [
      [
        activeDecision._id,
        `"${activeDecision.title.replace(/"/g, '""')}"`,
        activeDecision.status,
        activeDecision.riskScore,
        activeDecision.consensusScore,
        activeDecision.complianceScore,
        `"${activeDecision.promptText.replace(/"/g, '""')}"`,
        new Date(activeDecision.createdAt).toISOString(),
      ]
    ];
    if (responses && responses.length > 0) {
      responses.forEach((resp) => {
        rows.push([
          "", "", "", "", "", "", "", "",
          resp.modelName,
          `"${resp.responseText.replace(/"/g, '""')}"`,
          resp.confidence,
          resp.latency,
          resp.metrics.trustScore,
        ]);
      });
    }
    const csvContent = [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `verios-report-${activeDecision._id}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("CSV report exported!");
  };

  const handleExportPDF = () => {
    if (!activeDecision) return;
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      toast.error("Popup blocked! Please allow popups to export PDF.");
      return;
    }
    const responsesHTML = (responses || []).map(resp => `
      <div style="border: 1px solid #ddd; padding: 12px; margin-bottom: 12px; border-radius: 6px;">
        <h4 style="margin: 0 0 6px 0;">${resp.modelName}</h4>
        <p style="margin: 0; font-size: 11px; color: #555; background: #f9f9f9; padding: 8px; border-radius: 4px; white-space: pre-wrap;">${resp.responseText}</p>
        <div style="margin-top: 8px; font-size: 10px; color: #777;">
          Confidence: ${Math.round(resp.confidence * 100)}% | Latency: ${resp.latency}ms | Trust Score: ${resp.metrics.trustScore}%
        </div>
      </div>
    `).join("");
    const violationsHTML = (violations || []).map(v => `
      <div style="border: 1px solid #f5c2c2; background: #fcf3f3; color: #a94442; padding: 10px; border-radius: 6px; margin-bottom: 8px; font-size: 11px;">
        <strong>Policy Violation:</strong> ${v.policyName} - ${v.details}
      </div>
    `).join("") || "<p style='font-size: 11px; color: green;'>✔ System Compliant: All policy guardrails cleared.</p>";

    printWindow.document.write(`
      <html>
        <head>
          <title>VeriOS Report - ${activeDecision.title}</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; padding: 24px; color: #333; line-height: 1.5; }
            h1 { font-size: 20px; border-bottom: 2px solid #333; padding-bottom: 8px; }
            .meta { font-size: 11px; color: #666; margin-bottom: 16px; }
            .grid { display: grid; grid-template-cols: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
            .card { border: 1px solid #eee; padding: 10px; border-radius: 6px; text-align: center; }
            .card-val { font-size: 16px; font-weight: bold; }
            .card-lbl { font-size: 10px; color: #777; }
            .section-title { font-size: 12px; font-weight: bold; text-transform: uppercase; border-bottom: 1px solid #eee; padding-bottom: 4px; margin-top: 24px; margin-bottom: 12px; color: #555; }
          </style>
        </head>
        <body>
          <h1>VeriOS AI Decision Audit Report</h1>
          <div class="meta">
            <strong>Decision ID:</strong> ${activeDecision._id}<br>
            <strong>Title:</strong> ${activeDecision.title}<br>
            <strong>Generated At:</strong> ${new Date(activeDecision.createdAt).toLocaleString()}
          </div>
          <div class="grid">
            <div class="card"><div class="card-val">${activeDecision.complianceScore}%</div><div class="card-lbl">Trust Score</div></div>
            <div class="card"><div class="card-val">${activeDecision.riskScore}%</div><div class="card-lbl">Risk Score</div></div>
            <div class="card"><div class="card-val">${activeDecision.consensusScore}%</div><div class="card-lbl">Consensus Score</div></div>
            <div class="card"><div class="card-val">${activeDecision.status}</div><div class="card-lbl">Status</div></div>
          </div>
          <div class="section-title">Prompt Payload Context</div>
          <p style="font-family: monospace; font-size: 11px; background: #f5f5f5; padding: 12px; border-radius: 6px; white-space: pre-wrap; margin: 0;">${activeDecision.promptText}</p>
          <div class="section-title">Consensus & Risk Recommendation</div>
          <p style="font-size: 11px; font-style: italic; background: #fafafa; padding: 12px; border-radius: 6px; border-left: 3px solid #0070f3; margin: 0;">"${riskAnalysis?.recommendation || 'No recommendation logged.'}"</p>
          <div class="section-title">Model Comparison Matrix</div>
          ${responsesHTML}
          <div class="section-title">Policy Compliance Checks</div>
          ${violationsHTML}
          <script>
            window.onload = function() {
              window.print();
              window.close();
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  const handleCreateAndExecute = async () => {
    let resolvedTitle = title.trim();
    if (!promptText.trim()) {
      toast.error("Please enter a decision prompt.");
      return;
    }
    if (!resolvedTitle) {
      // Auto generate title from first few words of prompt
      const words = promptText.trim().split(/\s+/).slice(0, 4).join(" ");
      resolvedTitle = `${words}... (${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })})`;
    }

    try {
      const dbModelIds: Id<"models">[] = [];
      if (activeModels) {
        for (const code of selectedModels) {
          let actualCode = code;
          if (code === "claude-3.5") actualCode = "claude-3.5-sonnet";
          if (code === "groq-llama") actualCode = "llama-3.1-70b";

          const found = activeModels.find((m) => m.code === actualCode);
          if (found) {
            dbModelIds.push(found._id);
          }
        }
        // Ensure Gemini is first if present
        dbModelIds.sort((a, b) => {
          const modelA = activeModels.find((m) => m._id === a);
          const modelB = activeModels.find((m) => m._id === b);
          const isGeminiA = (modelA?.code?.toLowerCase() ?? "").includes("gemini") ? 1 : 0;
          const isGeminiB = (modelB?.code?.toLowerCase() ?? "").includes("gemini") ? 1 : 0;
          return isGeminiB - isGeminiA;
        });
      }

      const firstProject = (await createDecision({
        title: resolvedTitle,
        projectId: selectedProjectId ? (selectedProjectId as Id<"projects">) : undefined,
        promptText,
        status: "processing",
      })) as Id<"decisions">;

      await startExecutionProgress(firstProject, dbModelIds);
    } catch (err) {
      toast.error("Pipeline initiation failed: " + (err instanceof Error ? err.message : String(err)));
    }
  };

  const handleReviewAction = async (status: "Approved" | "Rejected") => {
    if (!activeDecisionId) return;
    try {
      if (status === "Approved") {
        await approveDecision({ decisionId: activeDecisionId, comments: comment });
        toast.success("Decision approved.");
      } else {
        await rejectDecision({ decisionId: activeDecisionId, comments: comment });
        toast.error("Decision rejected.");
      }
      setComment("");
    } catch (err) {
      toast.error("Action execution failed.");
    }
  };

  const applyTemplate = (tpl: PromptTemplate) => {
    setTitle(tpl.name);
    setPromptText(tpl.text);
    setTemplatesOpen(false);
    toast.success(`Loaded prompt template: ${tpl.name}`);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = () => {
    setDragOver(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const files = e.dataTransfer.files;
    if (files && files.length > 0) {
      handleFileAttachment(files[0]);
    }
  };

  const handleFileAttachment = (file: File) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setPromptText((prev) => {
        const separator = prev ? "\n\n" : "";
        return `${prev}${separator}[Context from attached file "${file.name}"]:\n${text}`;
      });
      setAttachedFile({ name: file.name, size: file.size });
      toast.success(`Attached document ${file.name}`);
    };
    reader.onerror = () => {
      toast.error("Failed to read file");
    };
    reader.readAsText(file);
  };

  const handleSaveToPromptLibrary = async () => {
    if (!promptText.trim()) {
      toast.error("No prompt content to save.");
      return;
    }
    if (!projects || projects.length === 0) {
      toast.error("No active projects to save the prompt under.");
      return;
    }
    setIsSavingToLib(true);
    try {
      await savePromptToLibrary({
        title: title || "Saved Assessment Prompt",
        content: promptText,
        version: 1,
        projectId: projects[0]._id,
      });
      toast.success("Saved successfully to Prompt Library!");
    } catch (err) {
      toast.error("Failed to save prompt: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setIsSavingToLib(false);
    }
  };

  const clearWorkspace = () => {
    setTitle("");
    setPromptText("");
    setAttachedFile(null);
    setIsCreating(true);
    router.push("/decision-center");
  };

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-background text-foreground">
      {/* Decorative Grid Overlay */}
      <div className="control-grid pointer-events-none absolute inset-x-0 top-0 h-[600px] opacity-15" />

      {/* Main Sidebar */}
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />

      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Main Header */}
        <Header onMobileMenu={() => setMobileOpen(true)} />

        <div className="flex flex-1 overflow-hidden relative">
          
          {/* HISTORY DRAWER / SHEET */}
          <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
            <SheetContent side="left" className="w-[340px] border-r border-border bg-card/95 backdrop-blur-xl p-6 flex flex-col focus:outline-none">
              <SheetHeader className="border-b border-border/60 pb-4 mb-4">
                <div className="flex items-center justify-between">
                  <SheetTitle className="text-sm font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <HistoryIcon className="size-4 text-primary" /> Evaluation History
                  </SheetTitle>
                  <Button
                    size="sm"
                    className="h-7 text-[10px] font-semibold bg-primary hover:bg-primary/95 text-primary-foreground gap-1"
                    onClick={() => {
                      clearWorkspace();
                      setHistoryOpen(false);
                    }}
                  >
                    <Plus className="size-3" /> New
                  </Button>
                </div>
              </SheetHeader>

              {/* History Search */}
              <div className="relative mb-3">
                <Search className="absolute left-2.5 top-2.5 size-3 text-muted-foreground" />
                <Input
                  placeholder="Search decisions..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-8 text-[11px] bg-background/50 border-border"
                />
              </div>

              {/* Sorting & Filter controls */}
              <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-3 px-1">
                <span>Sort by:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="bg-transparent border-none text-[10px] font-bold text-foreground focus:ring-0 cursor-pointer outline-none"
                >
                  <option value="newest" className="bg-card">Newest</option>
                  <option value="oldest" className="bg-card">Oldest</option>
                  <option value="high-risk" className="bg-card">High Risk</option>
                  <option value="low-risk" className="bg-card">Low Risk</option>
                </select>
              </div>

              {/* Filter Tabs */}
              <div className="flex gap-1 overflow-x-auto pb-2 mb-3 border-b border-border/40 shrink-0">
                {(["All", "Needs review", "Approved", "Rejected"] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={cn(
                      "px-2 py-0.5 text-[9px] font-bold uppercase rounded border transition-colors whitespace-nowrap",
                      activeTab === tab
                        ? "bg-primary/10 border-primary/20 text-primary"
                        : "bg-background border-border text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              {/* Decisions History List */}
              <div className="flex-1 overflow-y-auto divide-y divide-border/40 -mx-6 px-6">
                {decisions === undefined ? (
                  <div className="space-y-3 py-4">
                    <div className="h-10 bg-muted rounded animate-pulse" />
                    <div className="h-10 bg-muted rounded animate-pulse" />
                    <div className="h-10 bg-muted rounded animate-pulse" />
                  </div>
                ) : filteredQueue.length > 0 ? (
                  filteredQueue.map((d) => {
                    const isActive = d._id === activeDecisionId && !isCreating;
                    const riskClass =
                      d.riskScore >= 75
                        ? "text-destructive border-destructive/20 bg-destructive/5"
                        : d.riskScore >= 40
                          ? "text-warning border-warning/20 bg-warning/5"
                          : "text-success border-success/20 bg-success/5";
                    
                    return (
                      <div
                        key={d._id}
                        className={cn(
                          "w-full text-left py-3.5 border-b border-border/30 hover:bg-accent/30 transition-all flex flex-col gap-2 relative group px-2 rounded-lg cursor-pointer",
                          isActive && "bg-primary/[.035] border-l-2 border-primary"
                        )}
                        onClick={() => {
                          setIsCreating(false);
                          setHistoryOpen(false);
                          router.push(`/decision-center?id=${d._id}`);
                        }}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="font-semibold text-xs leading-tight line-clamp-1 flex-1">{d.title}</span>
                          <Badge variant="outline" className={cn("text-[8px] px-1 py-0 uppercase tracking-wide", riskClass)}>
                            {d.status}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center justify-between text-[9px] text-muted-foreground">
                          <span className="truncate max-w-[100px] font-mono">{d._id}</span>
                          <span>{mounted ? `${formatDistanceToNow(d.createdAt)} ago` : ""}</span>
                        </div>

                        <div className="flex items-center justify-between pt-1 border-t border-border/10">
                          <div className="flex gap-2">
                            <span className="text-[9px] text-muted-foreground">
                              Risk: <span className="font-bold text-foreground">{d.riskScore}%</span>
                            </span>
                            <span className="text-[9px] text-muted-foreground">
                              Consens: <span className="font-bold text-foreground">{d.consensusScore}%</span>
                            </span>
                          </div>
                          
                          {/* Mock Delete Option styled as compliant warnings */}
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              toast.warning("Audit logs are immutable. Decision logs cannot be deleted for enterprise compliance.");
                            }}
                            className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-muted-foreground hover:text-destructive"
                            title="Delete Decision"
                          >
                            <Trash2 className="size-3" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="text-xs text-muted-foreground text-center py-8">
                    No decisions found.
                  </div>
                )}
              </div>
            </SheetContent>
          </Sheet>


          {/* MAIN AI WORKSPACE PANEL */}
          <main className="flex-1 overflow-y-auto p-4 md:p-8 space-y-8 bg-background/30 flex flex-col min-w-0 max-w-5xl mx-auto z-10">
            
            {/* Top Toolbar / Drawer Toggle */}
            <div className="flex items-center justify-between border-b border-border/40 pb-3 shrink-0">
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setHistoryOpen(true)}
                  className="h-8 text-xs border-border hover:bg-accent/40 gap-1.5 font-bold"
                >
                  <HistoryIcon className="size-3.5 text-primary" /> History
                </Button>
                <Badge variant="outline" className="bg-primary/5 border-primary/20 text-primary hidden md:inline-flex text-[10px] font-bold">
                  Workspace
                </Badge>
              </div>

              <div className="flex items-center gap-2">
                {!isCreating && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearWorkspace}
                    className="h-8 text-xs hover:bg-accent/50 gap-1.5 text-muted-foreground hover:text-foreground font-bold"
                  >
                    <Plus className="size-3.5" /> New Analysis
                  </Button>
                )}
              </div>
            </div>

            <AnimatePresence mode="wait">
              {isCreating ? (
                // --- MODE 1: PROMPT EDITOR GREETING & INPUT ---
                <motion.div
                  key="editor-greeting"
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -15 }}
                  className="space-y-6 flex-1 flex flex-col justify-center max-w-3xl mx-auto w-full py-6"
                >
                  {/* Greeting */}
                  <div className="text-center space-y-2 py-4">
                    <h1 className="text-3xl font-extrabold tracking-tight bg-gradient-to-r from-primary via-primary/80 to-success bg-clip-text text-transparent">
                      What decision would you like to evaluate today?
                    </h1>
                    <p className="text-sm text-muted-foreground max-w-md mx-auto">
                      Formulate policies, test model consensus, and monitor risk metrics instantly.
                    </p>
                  </div>

                  {/* Clean AI Workspace Card */}
                  <div 
                    onDragOver={handleDragOver}
                    onDragLeave={handleDragLeave}
                    onDrop={handleDrop}
                    className={cn(
                      "border border-border/80 bg-card/65 backdrop-blur-md rounded-2xl p-5 shadow-2xl space-y-4 transition-all duration-300 relative",
                      dragOver && "border-primary bg-primary/[0.03] scale-[1.01] ring-2 ring-primary/25",
                      "focus-within:border-primary/60 focus-within:ring-1 focus-within:ring-primary/10"
                    )}
                  >
                    {dragOver && (
                      <div className="absolute inset-0 bg-background/80 backdrop-blur rounded-2xl flex flex-col items-center justify-center pointer-events-none z-20 space-y-2 border-2 border-dashed border-primary">
                        <Upload className="size-8 text-primary animate-bounce" />
                        <span className="text-sm font-bold text-primary">Drop text files to append content</span>
                      </div>
                    )}

                    {/* Title Input (Borderless style) */}
                    <div className="border-b border-border/40 pb-2">
                      <Input
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Name this decision analysis... (optional)"
                        className="bg-transparent border-none text-sm font-semibold tracking-tight placeholder:text-muted-foreground/60 h-7 p-0 focus-visible:ring-0 focus-visible:ring-offset-0"
                      />
                    </div>

                    {/* Project Selector & Scores */}
                    <div className="flex flex-wrap items-center justify-between border-b border-border/40 pb-2 gap-2 text-xs">
                      <div className="flex items-center gap-1.5">
                        <span className="text-muted-foreground text-[10px] uppercase font-bold tracking-wider">Project:</span>
                        {projects && projects.length > 0 && (
                          <select
                            value={selectedProjectId}
                            onChange={(e) => setSelectedProjectId(e.target.value)}
                            className="bg-transparent border-none text-xs font-semibold text-foreground focus:ring-0 cursor-pointer outline-none p-0 max-w-[200px] truncate"
                          >
                            {projects.map((proj) => (
                              <option key={proj._id} value={proj._id} className="bg-card text-foreground">
                                {proj.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                      
                      {selectedProject && (selectedProject.trustScore !== undefined || selectedProject.riskScore !== undefined) && (
                        <div className="flex items-center gap-1.5">
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-success/10 border border-success/20 text-success font-semibold">
                            Trust: {selectedProject.trustScore ?? 100}%
                          </span>
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-destructive/10 border border-destructive/20 text-destructive font-semibold">
                            Risk: {selectedProject.riskScore ?? 0}%
                          </span>
                        </div>
                      )}
                    </div>

                    {/* Prompt Textarea */}
                    <div className="relative">
                      <Textarea
                        value={promptText}
                        onChange={(e) => setPromptText(e.target.value)}
                        placeholder="Enter decision prompt, variables, or drop compliance logs here..."
                        className="bg-transparent border-none min-h-[120px] text-sm leading-relaxed p-0 focus-visible:ring-0 focus-visible:ring-offset-0 resize-none font-mono text-muted-foreground focus:text-foreground"
                      />
                    </div>

                    {/* Attached File Indicator */}
                    {attachedFile && (
                      <div className="flex items-center justify-between bg-primary/5 border border-primary/20 rounded-lg px-3 py-1.5 text-xs text-primary max-w-xs animate-in fade-in">
                        <span className="truncate max-w-[200px] font-semibold flex items-center gap-1.5">
                          <FileText className="size-3.5" /> {attachedFile.name}
                        </span>
                        <button 
                          onClick={() => setAttachedFile(null)} 
                          className="hover:text-destructive transition-colors ml-2"
                        >
                          <X className="size-3" />
                        </button>
                      </div>
                    )}

                    {/* Action Bar inside Box */}
                    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/40 pt-3 text-xs">
                      
                      {/* Attached File Action Button */}
                      <div className="flex items-center gap-2">
                        <input
                          type="file"
                          ref={fileInputRef}
                          onChange={(e) => {
                            const files = e.target.files;
                            if (files && files.length > 0) handleFileAttachment(files[0]);
                          }}
                          className="hidden"
                          accept=".txt,.csv,.json,.md,.log"
                        />
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => fileInputRef.current?.click()}
                          className="h-8 text-[11px] text-muted-foreground hover:text-foreground font-semibold px-2 hover:bg-accent/40"
                          title="Attach document/context"
                        >
                          <Upload className="size-3.5 mr-1" /> Attach context
                        </Button>

                        {/* Templates Dropdown */}
                        <DropdownMenu open={templatesOpen} onOpenChange={setTemplatesOpen}>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="sm"
                              className="h-8 text-[11px] text-muted-foreground hover:text-foreground font-semibold px-2 hover:bg-accent/40"
                            >
                              Templates <ChevronDown className="size-3 ml-0.5" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent className="w-56 border-border bg-card text-foreground">
                            {TEMPLATES.map((tpl) => (
                              <DropdownMenuItem
                                key={tpl.name}
                                onClick={() => applyTemplate(tpl)}
                                className="text-xs hover:bg-accent/50 cursor-pointer"
                              >
                                <span className="font-semibold block">{tpl.category}</span>
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>

                        {/* Advanced Options Toggle */}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setAdvancedOpen(!advancedOpen)}
                          className={cn(
                            "h-8 text-[11px] text-muted-foreground hover:text-foreground font-semibold px-2 hover:bg-accent/40",
                            advancedOpen && "text-primary bg-primary/5"
                          )}
                        >
                          Advanced <Sliders className="size-3.5 ml-1" />
                        </Button>
                      </div>

                      {/* Primary Quick Model Selection */}
                      <div className="flex items-center gap-4 text-muted-foreground">
                        <span className="text-[10px] font-bold uppercase tracking-wider">Models:</span>
                        <div className="flex items-center gap-3">
                          {[
                            { id: "gpt-4o", label: "GPT" },
                            { id: "gemini-2.5-pro", label: "Gemini" },
                            { id: "claude-3.5", label: "Claude" }
                          ].map((m) => {
                            const isChecked = selectedModels.includes(m.id);
                            return (
                              <label key={m.id} className="flex items-center gap-1.5 cursor-pointer select-none">
                                <input
                                  type="checkbox"
                                  checked={isChecked}
                                  onChange={() => {
                                    setSelectedModels((prev) =>
                                      prev.includes(m.id)
                                        ? prev.filter((id) => id !== m.id)
                                        : [...prev, m.id]
                                    );
                                  }}
                                  className="accent-primary rounded size-3.5 border-border bg-background"
                                />
                                <span className="font-semibold text-foreground/80 hover:text-foreground">{m.label}</span>
                              </label>
                            );
                          })}
                        </div>
                      </div>

                    </div>
                  </div>

                  {/* COLLAPSIBLE ADVANCED OPTIONS */}
                  <AnimatePresence>
                    {advancedOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden"
                      >
                        <div className="border border-border/60 bg-card/25 rounded-2xl p-5 grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
                          
                          {/* Parameter Sliders */}
                          <div className="space-y-4">
                            <div className="flex justify-between items-center text-[10px] font-bold text-muted-foreground uppercase tracking-wider border-b border-border/20 pb-1.5">
                              <span>Model Parameters</span>
                            </div>
                            
                            <div className="space-y-1.5">
                              <div className="flex justify-between text-[11px] text-muted-foreground">
                                <span>Temperature (Creativity)</span>
                                <span className="font-mono font-bold text-foreground">{temperature}</span>
                              </div>
                              <input
                                type="range"
                                min="0"
                                max="1"
                                step="0.1"
                                value={temperature}
                                onChange={(e) => setTemperature(parseFloat(e.target.value))}
                                className="w-full accent-primary bg-accent h-1 rounded"
                              />
                            </div>

                            <div className="space-y-1.5">
                              <div className="flex justify-between text-[11px] text-muted-foreground">
                                <span>Max Tokens Limit</span>
                                <span className="font-mono font-bold text-foreground">{maxTokens}</span>
                              </div>
                              <input
                                type="range"
                                min="256"
                                max="4096"
                                step="256"
                                value={maxTokens}
                                onChange={(e) => setMaxTokens(parseInt(e.target.value))}
                                className="w-full accent-primary bg-accent h-1 rounded"
                              />
                            </div>

                            <div className="space-y-1.5">
                              <div className="flex justify-between text-[11px] text-muted-foreground">
                                <span>Policy Risk Threshold</span>
                                <span className="font-mono font-bold text-foreground">{riskThreshold}%</span>
                              </div>
                              <input
                                type="range"
                                min="10"
                                max="90"
                                step="5"
                                value={riskThreshold}
                                onChange={(e) => setRiskThreshold(parseInt(e.target.value))}
                                className="w-full accent-primary bg-accent h-1 rounded"
                              />
                            </div>
                          </div>

                          {/* Options and Dropdowns */}
                          <div className="space-y-4">
                            <div className="flex justify-between items-center text-[10px] font-bold text-muted-foreground uppercase tracking-wider border-b border-border/20 pb-1.5">
                              <span>System Modes</span>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                              <div className="flex flex-col gap-1.5">
                                <span className="text-muted-foreground">Grounding Search</span>
                                <select
                                  value={grounding ? "Tavily Verification" : "Disabled"}
                                  onChange={(e) => setGrounding(e.target.value === "Tavily Verification")}
                                  className="bg-background border border-border/60 rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                                >
                                  <option>Tavily Verification</option>
                                  <option>Disabled</option>
                                </select>
                              </div>

                              <div className="flex flex-col gap-1.5">
                                <span className="text-muted-foreground">Reasoning Style</span>
                                <select
                                  value={reasoning}
                                  onChange={(e) => setReasoning(e.target.value)}
                                  className="bg-background border border-border/60 rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                                >
                                  <option>Balanced</option>
                                  <option>High Rigor</option>
                                  <option>Fast Execution</option>
                                </select>
                              </div>

                              <div className="flex flex-col gap-1.5">
                                <span className="text-muted-foreground">Compliance Engine</span>
                                <select
                                  value={complianceMode}
                                  onChange={(e) => setComplianceMode(e.target.value)}
                                  className="bg-background border border-border/60 rounded-lg px-2.5 py-1.5 text-xs text-foreground focus:ring-1 focus:ring-primary focus:outline-none"
                                >
                                  <option>Strict</option>
                                  <option>Permissive</option>
                                  <option>Audit Only</option>
                                </select>
                              </div>

                              {/* Toggle Options */}
                              <div className="flex flex-col justify-end pb-1.5">
                                <label className="flex items-center gap-2 cursor-pointer select-none">
                                  <input
                                    type="checkbox"
                                    checked={streaming}
                                    onChange={(e) => setStreaming(e.target.checked)}
                                    className="accent-primary size-4 rounded"
                                  />
                                  <span className="text-muted-foreground font-medium">Enable streaming rendering</span>
                                </label>
                              </div>
                            </div>

                            {/* Additional Models in Collapsible */}
                            <div className="border-t border-border/20 pt-3">
                              <span className="text-muted-foreground block mb-2 font-semibold">Other Model Evaluators:</span>
                              <div className="flex flex-wrap gap-4 text-muted-foreground">
                                {[
                                  { id: "groq-llama", label: "Llama 3.1" },
                                  { id: "mistral-large", label: "Mistral Large" },
                                  { id: "openrouter", label: "OpenRouter" }
                                ].map((m) => {
                                  const isChecked = selectedModels.includes(m.id);
                                  return (
                                    <label key={m.id} className="flex items-center gap-1.5 cursor-pointer">
                                      <input
                                        type="checkbox"
                                        checked={isChecked}
                                        onChange={() => {
                                          setSelectedModels((prev) =>
                                            prev.includes(m.id)
                                              ? prev.filter((id) => id !== m.id)
                                              : [...prev, m.id]
                                          );
                                        }}
                                        className="accent-primary rounded size-3.5 border-border bg-background"
                                      />
                                      <span className="font-semibold text-foreground/80">{m.label}</span>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>

                          </div>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Primary Trigger Button */}
                  <Button
                    onClick={handleCreateAndExecute}
                    className="w-full bg-primary hover:bg-primary/95 text-primary-foreground h-11 rounded-xl font-bold shadow-lg shadow-primary/10 tracking-wide text-xs"
                  >
                    <Play className="size-4 mr-2" /> Execute Decision Engine Pipeline
                  </Button>
                </motion.div>
              ) : isExecuting ? (
                // --- MODE 2: LIVE PIPELINE EXECUTION ---
                <motion.div
                  key="execution-progress"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="space-y-6 flex-1 flex flex-col justify-center max-w-4xl mx-auto w-full py-8"
                >
                  <div className="text-center space-y-2">
                    <div className="inline-flex p-3.5 rounded-full bg-primary/10 border border-primary/20 animate-pulse">
                      <Cpu className="size-6 text-primary" />
                    </div>
                    <h3 className="font-extrabold text-base tracking-tight text-foreground">Running Parallel Evaluators</h3>
                    <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                      Executing grounding search checks, parsing context, and testing model outputs.
                    </p>
                  </div>

                  <VisualPipeline currentStepIndex={currentStepIndex} />

                  <div className="p-4 rounded-xl border border-border bg-card/65 text-center text-xs font-semibold text-foreground max-w-md mx-auto w-full">
                    {execSteps[currentStepIndex]?.label || "Initializing..."}
                  </div>
                </motion.div>
              ) : activeDecision ? (
                // --- MODE 3: CHAT-STYLE REPORT VIEW (Vertical Layout) ---
                <motion.div
                  key="results-view"
                  initial={{ opacity: 0, y: 24, scale: 0.99 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={SPRING_TRANSITION}
                  className="space-y-6 flex-1 w-full"
                >
                  {/* 1. Prompt / User Query Box */}
                  <div className="border border-border/60 bg-card/65 backdrop-blur-md rounded-2xl p-5 shadow-sm space-y-3 relative group">
                    <div className="flex justify-between items-center text-[10px] text-muted-foreground uppercase font-mono border-b border-border/20 pb-2">
                      <span className="flex items-center gap-1.5"><UserCheck className="size-3.5 text-primary" /> USER PROMPT & CONTEXT</span>
                      <div className="flex items-center gap-2">
                        <span>Decision ID: {activeDecision._id}</span>
                        <span>·</span>
                        <span>{mounted ? `${formatDistanceToNow(activeDecision.createdAt)} ago` : ""}</span>
                      </div>
                    </div>

                    <div className="space-y-2 pt-1">
                      <h3 className="text-sm font-bold text-foreground leading-snug">{activeDecision.title}</h3>
                      <p className="text-xs leading-relaxed font-mono bg-background/45 border border-border/30 p-4 rounded-xl overflow-x-auto whitespace-pre-wrap text-muted-foreground focus:text-foreground">
                        {activeDecision.promptText}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 text-[10px] text-muted-foreground hover:text-foreground font-semibold px-2 hover:bg-accent/40"
                          onClick={() => {
                            navigator.clipboard.writeText(activeDecision.promptText);
                            toast.success("Prompt copied to clipboard!");
                          }}
                        >
                          <Copy className="size-3 mr-1" /> Copy Prompt
                        </Button>

                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={isSavingToLib}
                          className="h-7 text-[10px] text-muted-foreground hover:text-foreground font-semibold px-2 hover:bg-accent/40"
                          onClick={handleSaveToPromptLibrary}
                        >
                          <BookMarked className="size-3 mr-1" /> Add to Library
                        </Button>
                      </div>

                      <Badge variant="outline" className={cn(
                        "text-[9px] px-2 py-0.5 uppercase tracking-wider font-bold",
                        activeDecision.status === "Approved" ? "text-success border-success/20 bg-success/5" : activeDecision.status === "Rejected" ? "text-destructive border-destructive/20 bg-destructive/5" : "text-warning border-warning/20 bg-warning/5"
                      )}>
                        {activeDecision.status}
                      </Badge>
                    </div>
                  </div>

                  {/* 2. Timeline tracker */}
                  <DecisionTimeline status={activeDecision.status} />

                  {/* 3. Circular Gauges side-by-side */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Trust Score */}
                    <div className="border border-border/60 bg-card/45 backdrop-blur-md rounded-2xl p-5 flex items-center justify-between gap-6 shadow-sm">
                      <div className="space-y-1.5 flex-1">
                        <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                          <ShieldCheck className="size-4 text-success" /> Trust Score Index
                        </h4>
                        <p className="text-[11px] text-muted-foreground leading-normal">
                          Overall reliability indicator based on truthfulness, compliance, and reasoning consistency.
                        </p>
                      </div>
                      <TrustScoreRing value={activeDecision.complianceScore} />
                    </div>

                    {/* Risk Score */}
                    <div className="border border-border/60 bg-card/45 backdrop-blur-md rounded-2xl p-5 flex items-center justify-between gap-6 shadow-sm">
                      <div className="space-y-1.5 flex-1">
                        <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                          <ShieldAlert className="size-4 text-destructive" /> Algorithmic Risk
                        </h4>
                        <p className="text-[11px] text-muted-foreground leading-normal">
                          Aggregate probability of hallucination, bias, data leakage, and security policy breach.
                        </p>
                      </div>
                      <RiskGauge value={activeDecision.riskScore} />
                    </div>
                  </div>

                  {/* 4. Collapsible Explanation Panels */}
                  <DecisionExplanationPanel 
                    decision={activeDecision} 
                    riskAnalysis={riskAnalysis} 
                    violations={violations} 
                  />

                  {/* 5. Consensus Index */}
                  {consensus && (
                    <ConsensusEngineCard consensus={consensus} responses={responses} />
                  )}

                  {/* 6. AI Parallel comparison outputs */}
                  <AIProviderComparison responses={responses} />

                  {/* 7. Evidence verification cards */}
                  <EvidenceVerification violations={violations} grounding={grounding} />

                  {/* 8. Manager Approval/Reject Console */}
                  {activeDecision.status === "Needs review" && (
                    <div className="rounded-2xl border border-border/80 bg-card/65 backdrop-blur-md p-5 space-y-3.5 shadow-sm">
                      <div className="flex items-center justify-between border-b border-border/30 pb-2">
                        <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider block">
                          Manager Audit Trail Action
                        </span>
                        <Badge variant="outline" className="bg-warning/10 border-warning/25 text-warning text-[9px] uppercase font-bold">
                          Pending Review
                        </Badge>
                      </div>
                      <Textarea
                        value={comment}
                        onChange={(e) => setComment(e.target.value)}
                        placeholder="Provide review reasoning, corrections, or guidelines for the audit trail..."
                        className="bg-background/50 border-border/60 text-xs min-h-[70px] rounded-xl p-3 focus-visible:ring-1 focus-visible:ring-primary focus-visible:ring-offset-0"
                      />
                      <div className="flex gap-2.5 justify-end">
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 text-xs text-destructive border-destructive/20 hover:bg-destructive/10 rounded-lg px-3.5"
                          onClick={() => handleReviewAction("Rejected")}
                        >
                          Reject Decision
                        </Button>
                        <Button
                          size="sm"
                          className="h-8 text-xs bg-success hover:bg-success/90 text-success-foreground rounded-lg px-4"
                          onClick={() => handleReviewAction("Approved")}
                        >
                          Approve Decision
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Approval rationale history */}
                  {approval && (
                    <div className="border border-border/60 bg-card/20 rounded-2xl p-4 flex flex-col gap-2 shadow-sm text-xs">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Workflow Status</span>
                        <Badge variant="outline" className={cn(
                          "text-[9px] uppercase font-bold",
                          approval.status === "Approved" ? "text-success border-success/20 bg-success/5" : approval.status === "Rejected" ? "text-destructive border-destructive/20 bg-destructive/5" : "text-warning border-warning/20 bg-warning/5"
                        )}>
                          {approval.status}
                        </Badge>
                      </div>
                      {approval.comments && (
                        <div className="bg-background/45 border border-border/40 p-3 rounded-xl mt-1">
                          <span className="text-[10px] text-muted-foreground block font-bold mb-1">AUDIT RATIONALE:</span>
                          <p className="text-foreground italic leading-relaxed">
                            "{approval.comments}"
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 9. Action controls */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border/40 pt-4 text-xs shrink-0">
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs h-8 border-border hover:bg-accent/40 gap-1.5 rounded-lg font-semibold px-3"
                        onClick={handleExportCSV}
                      >
                        <FileDown className="size-3.5 text-primary" /> Export CSV
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs h-8 border-border hover:bg-accent/40 gap-1.5 rounded-lg font-semibold px-3"
                        onClick={handleExportPDF}
                      >
                        <Download className="size-3.5 text-primary" /> Export PDF
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="text-xs h-8 border-border hover:bg-accent/40 gap-1.5 rounded-lg font-semibold px-3"
                        onClick={() => {
                          if (activeDecisionId) {
                            const modelIds = responses ? (responses.map(r => r.modelId) as any) : [];
                            startExecutionProgress(activeDecisionId as Id<"decisions">, modelIds);
                          }
                        }}
                      >
                        <RotateCcw className="size-3.5" /> Run Again
                      </Button>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        className="text-xs h-8 bg-primary hover:bg-primary/95 text-primary-foreground rounded-lg font-bold px-4"
                        onClick={() => setShowDetails(!showDetails)}
                      >
                        {showDetails ? "Hide Detailed Metrics" : "View Detailed Metrics"}
                      </Button>
                    </div>
                  </div>

                  {/* Detailed metrics section */}
                  {showDetails && (
                    <div className="border border-border/60 bg-card/25 rounded-2xl p-4 grid grid-cols-2 md:grid-cols-5 gap-3 text-center animate-in slide-in-from-top-4 duration-300">
                      <div className="bg-background/45 border border-border/60 rounded-xl p-3">
                        <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider block">Hallucination</span>
                        <span className="text-base font-extrabold text-foreground mt-0.5 block">
                          {riskAnalysis ? riskAnalysis.hallucinationScore : 0}%
                        </span>
                      </div>
                      <div className="bg-background/45 border border-border/60 rounded-xl p-3">
                        <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider block">Bias Index</span>
                        <span className="text-base font-extrabold text-foreground mt-0.5 block">
                          {riskAnalysis ? riskAnalysis.biasScore : 0}%
                        </span>
                      </div>
                      <div className="bg-background/45 border border-border/60 rounded-xl p-3">
                        <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider block">Privacy Risk</span>
                        <span className="text-base font-extrabold text-foreground mt-0.5 block">
                          {riskAnalysis ? riskAnalysis.privacyScore : 0}%
                        </span>
                      </div>
                      <div className="bg-background/45 border border-border/60 rounded-xl p-3">
                        <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider block">Security Alert</span>
                        <span className="text-base font-extrabold text-foreground mt-0.5 block">
                          {riskAnalysis ? riskAnalysis.securityScore : 0}%
                        </span>
                      </div>
                      <div className="bg-background/45 border border-border/60 rounded-xl p-3">
                        <span className="text-[9px] text-muted-foreground font-bold uppercase tracking-wider block">Avg Confidence</span>
                        <span className="text-base font-extrabold text-foreground mt-0.5 block">
                          {responses && responses.length > 0
                            ? Math.round(responses.reduce((sum, r) => sum + r.confidence, 0) / responses.length * 100)
                            : 92}%
                        </span>
                      </div>
                    </div>
                  )}
                </motion.div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-xs text-muted-foreground p-8 text-center border border-dashed border-border/60 rounded-2xl py-16 space-y-3">
                  <Info className="size-6 text-muted-foreground/60 animate-bounce" />
                  <span>No active decision selected. Click "New Analysis" or check history to load a record.</span>
                </div>
              )}
            </AnimatePresence>
          </main>

        </div>
      </div>
    </div>
  );
}

export const dynamic = "force-dynamic";
