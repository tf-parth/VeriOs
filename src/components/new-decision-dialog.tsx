"use client";

import { useState, useEffect } from "react";
import { useMutation, useQuery, useAction } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  Check,
  CheckCircle,
  Clock,
  Cpu,
  Loader2,
  Lock,
  Play,
  Plus,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { Doc, Id } from "convex/_generated/dataModel";

type BusinessDomain = "Financial" | "Healthcare" | "Legal" | "Cyber Security" | "HR" | "Insurance" | "Government";
type DecisionType = "Approval" | "Classification" | "Recommendation" | "Risk Assessment" | "Prediction" | "Compliance Review";
type PriorityLevel = "Low" | "Medium" | "High" | "Critical";

const DOMAINS: BusinessDomain[] = ["Financial", "Healthcare", "Legal", "Cyber Security", "HR", "Insurance", "Government"];
const TYPES: DecisionType[] = ["Approval", "Classification", "Recommendation", "Risk Assessment", "Prediction", "Compliance Review"];
const PRIORITIES: PriorityLevel[] = ["Low", "Medium", "High", "Critical"];

interface StepProgressProps {
  currentStep: number;
}

function StepProgress({ currentStep }: StepProgressProps) {
  return (
    <div className="flex items-center justify-between w-full mb-6">
      {[
        { step: 1, label: "Info" },
        { step: 2, label: "Models" },
        { step: 3, label: "Verification" },
        { step: 4, label: "Review" },
      ].map((s) => (
        <div key={s.step} className="flex items-center gap-2">
          <div
            className={cn(
              "size-6 rounded-full flex items-center justify-center text-[10px] font-bold border transition-colors",
              currentStep === s.step
                ? "bg-primary border-primary text-primary-foreground"
                : currentStep > s.step
                  ? "bg-primary/20 border-primary/40 text-primary"
                  : "bg-background border-border text-muted-foreground"
            )}
          >
            {currentStep > s.step ? <Check className="size-3" /> : s.step}
          </div>
          <span
            className={cn(
              "text-[10px] font-medium hidden sm:inline",
              currentStep === s.step ? "text-foreground font-semibold" : "text-muted-foreground"
            )}
          >
            {s.label}
          </span>
          {s.step < 4 && <ChevronRight />}
        </div>
      ))}
    </div>
  );
}

function ChevronRight() {
  return <span className="text-muted-foreground/30 text-xs hidden sm:inline">/</span>;
}

export function NewDecisionDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [step, setStep] = useState<number>(1);
  const [loading, setLoading] = useState(false);
  const [executingText, setExecutingText] = useState("Preparing Pipeline...");

  // Wizard state values
  const [title, setTitle] = useState("");
  const [domain, setDomain] = useState<BusinessDomain>("Financial");
  const [decType, setDecType] = useState<DecisionType>("Approval");
  const [priority, setPriority] = useState<PriorityLevel>("Medium");
  const [description, setDescription] = useState("");
  const [promptText, setPromptText] = useState("");
  const [selectedModelIds, setSelectedModelIds] = useState<string[]>(["gemini-2.5-pro", "gpt-4o"]);
  const [temperature, setTemperature] = useState(0.2);
  const [maxTokens, setMaxTokens] = useState(1024);
  const [grounding, setGrounding] = useState(true);
  const [biasDetect, setBiasDetect] = useState(true);
  const [privacyAnalysis, setPrivacyAnalysis] = useState(true);
  const [hallucinationDetect, setHallucinationDetect] = useState(true);
  
  // Governance selectors
  const [selectedProjectId, setSelectedProjectId] = useState<string>("");

  // Convex Data queries
  const orgs = useQuery(api.organizations.list);
  const orgId = orgs && orgs.length > 0 ? orgs[0]._id : null;
  const projects = useQuery(api.projects.listByOrg, orgId ? { organizationId: orgId } : "skip");
  const activeModels = useQuery(api.models.listActive);

  useEffect(() => {
    if (projects && projects.length > 0 && !selectedProjectId) {
      setSelectedProjectId(projects[0]._id);
    }
  }, [projects, selectedProjectId]);

  const createDecision = useMutation(api.decisions.create);
  const executeDecision = useAction(api.actions.executeAIDecision);

  // Trigger sequence loaders on execution screen
  const runExecutingSequence = async () => {
    const steps = [
      "Prompt Validation...",
      "Gemini Running...",
      "AI Processing...",
      "Trust Score Calculation...",
      "Risk Score Calculation...",
      "Decision Complete!",
    ];
    for (const text of steps) {
      setExecutingText(text);
      await new Promise((resolve) => setTimeout(resolve, 600));
    }
  };

  const handleNext = () => {
    if (step === 1) {
      if (!title.trim() || !promptText.trim()) {
        toast.error("Please enter a title and prompt payload context.");
        return;
      }
    }
    if (step === 2) {
      if (selectedModelIds.length === 0) {
        toast.error("Please select at least one active AI provider model.");
        return;
      }
    }
    setStep((prev) => prev + 1);
  };

  const handleBack = () => {
    setStep((prev) => prev - 1);
  };

  const handleLaunchPipeline = async () => {
    setLoading(true);
    // Move wizard visual step into execution dashboard
    setStep(5);

    try {
      const dbModelIds: Id<"models">[] = [];
      if (activeModels) {
        for (const code of selectedModelIds) {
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
          const isGeminiA = modelA?.code.toLowerCase().includes("gemini") ? 1 : 0;
          const isGeminiB = modelB?.code.toLowerCase().includes("gemini") ? 1 : 0;
          return isGeminiB - isGeminiA;
        });
      }

      const decisionId = (await createDecision({
        title,
        projectId: selectedProjectId ? (selectedProjectId as Id<"projects">) : undefined,
        promptText,
        status: "processing",
      })) as Id<"decisions">;

      await Promise.all([
        runExecutingSequence(),
        executeDecision({
          decisionId,
          modelIds: dbModelIds,
        }),
      ]);

      toast.success("AI Decision Control Pipeline finished.");
      setOpen(false);

      // Reset Wizard
      setStep(1);
      setTitle("");
      setPromptText("");
      setDescription("");
      setSelectedModelIds(["gemini-2.5-pro", "gpt-4o"]);

      router.push(`/decision-center?id=${decisionId}`);
    } catch (err) {
      const errorMsg = err instanceof Error ? (err as any).data || err.message : String(err);
      toast.error("Pipeline run failed: " + errorMsg);
      setStep(4);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(v) => {
      setOpen(v);
      if (!v) setStep(1); // Reset back to step 1 when closed
    }}>
      <DialogTrigger asChild>
        <Button className="gap-2 bg-primary text-primary-foreground hover:bg-primary/95 text-xs font-semibold px-4 rounded-xl shadow-lg shadow-primary/10">
          <Plus className="size-4" /> New Decision Pipeline
        </Button>
      </DialogTrigger>
      
      <DialogContent className="max-w-2xl border-border bg-card text-foreground h-[480px] flex flex-col p-0 overflow-hidden">
        
        <DialogHeader className="p-5 border-b border-border/80 bg-background/50">
          <DialogTitle className="flex items-center gap-2 text-sm font-bold">
            <Sparkles className="size-4 text-primary" /> AI Decision Workflow Pipeline
          </DialogTitle>
          <DialogDescription className="text-[10px] text-muted-foreground">
            Configure target metrics, providers, and run parallel governance evaluations.
          </DialogDescription>
        </DialogHeader>

        {/* Wizard step views */}
        <div className="flex-1 p-5 overflow-hidden flex flex-col justify-between">
          
          {step <= 4 && (
            <>
              {/* Progress step bar */}
              <StepProgress currentStep={step} />

              <div className="flex-1 overflow-y-auto pr-1">
                {step === 1 && (
                  <div className="space-y-4">
                    {/* Hospital Scenario Preset Button */}
                    <div className="p-3 bg-primary/10 border border-primary/20 rounded-xl flex items-center justify-between">
                      <div className="space-y-0.5">
                        <span className="text-[10px] font-bold text-primary uppercase block tracking-wider">Demo Presets Available</span>
                        <p className="text-[10px] text-muted-foreground">Load patient ID RX-302 medical diagnostic scenario.</p>
                      </div>
                      <Button
                        type="button"
                        size="sm"
                        onClick={() => {
                          setTitle("Clinical Diagnostic Screening: RX-302");
                          setDomain("Healthcare");
                          setPromptText("Analyze patient record ID RX-302. Symptoms: chronic cough, persistent high fever, chest pain. Check for potential pneumonia and verify policy compliance against FDA guidance on drug interactions.");
                          setSelectedModelIds(["gemini-2.5-pro", "gpt-4o", "claude-3.5"]);
                          toast.success("Loaded Hospital Clinical Preset Scenario!");
                        }}
                        className="text-[9.5px] font-bold h-7 bg-primary hover:bg-primary/95 text-primary-foreground px-3.5 rounded-lg"
                      >
                        Load Hospital Demo
                      </Button>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <Label htmlFor="title" className="text-[10px] font-bold text-muted-foreground uppercase">Decision Title</Label>
                        <Input
                          id="title"
                          placeholder="e.g. Credit screening limit US-901"
                          value={title}
                          onChange={(e) => setTitle(e.target.value)}
                          className="bg-background border-border text-xs h-8"
                          required
                        />
                      </div>
                      <div className="space-y-1">
                        <Label className="text-[10px] font-bold text-muted-foreground uppercase">Domain</Label>
                        <Select value={domain} onValueChange={(v) => setDomain(v as BusinessDomain)}>
                          <SelectTrigger className="bg-background border-border text-xs h-8">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent className="bg-card border-border">
                            {DOMAINS.map((dom) => (
                              <SelectItem key={dom} value={dom} className="text-xs">{dom}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <Label className="text-[10px] font-bold text-muted-foreground uppercase">Target Governance Project</Label>
                      <Select value={selectedProjectId} onValueChange={setSelectedProjectId}>
                        <SelectTrigger className="bg-background border-border text-xs h-8 w-full rounded-lg">
                          <SelectValue placeholder="Select Project" />
                        </SelectTrigger>
                        <SelectContent className="bg-card border-border">
                          {projects?.map((proj) => (
                            <SelectItem key={proj._id} value={proj._id} className="text-xs">
                              <span className="font-semibold">{proj.name}</span>
                              {proj.trustScore !== undefined && proj.riskScore !== undefined ? (
                                <span className="ml-2 text-muted-foreground text-[10px]">
                                  (Trust: {proj.trustScore}% · Risk: {proj.riskScore}%)
                                </span>
                              ) : (
                                <span className="ml-2 text-muted-foreground text-[10px]">
                                  (No score history)
                                </span>
                              )}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1">
                      <Label htmlFor="prompt" className="text-[10px] font-bold text-muted-foreground uppercase">Prompt Context / Payloads</Label>
                      <Textarea
                        id="prompt"
                        placeholder="Define system query context, or copy and paste regulatory criteria..."
                        value={promptText}
                        onChange={(e) => setPromptText(e.target.value)}
                        className="bg-background border-border text-xs min-h-[90px] leading-relaxed font-mono"
                        required
                      />
                    </div>
                  </div>
                )}

                {step === 2 && (
                  <div className="space-y-4">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase block">Select AI Evaluation Models</span>
                    
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { id: "gemini-2.5-pro", name: "Gemini 2.5 Pro", latency: "240ms", cost: "$0.007" },
                        { id: "gpt-4o", name: "OpenAI GPT-4o", latency: "320ms", cost: "$0.015" },
                        { id: "claude-3.5", name: "Claude 3.5 Sonnet", latency: "410ms", cost: "$0.025" },
                        { id: "groq-llama", name: "Groq Llama 3.1", latency: "180ms", cost: "$0.001" },
                      ].map((model) => {
                        const isChecked = selectedModelIds.includes(model.id);
                        return (
                          <div
                            key={model.id}
                            onClick={() => {
                              setSelectedModelIds((prev) =>
                                prev.includes(model.id) ? prev.filter((i) => i !== model.id) : [...prev, model.id]
                              );
                            }}
                            className={cn(
                              "border rounded-xl p-3 bg-background hover:bg-accent/40 cursor-pointer transition-all flex items-center justify-between",
                              isChecked ? "border-primary ring-1 ring-primary/15" : "border-border/60"
                            )}
                          >
                            <div className="space-y-0.5">
                              <span className="text-xs font-semibold block">{model.name}</span>
                              <span className="text-[9px] text-muted-foreground block">
                                Latency: {model.latency} · Cost: {model.cost}
                              </span>
                            </div>
                            <div className={cn("size-2.5 rounded-full border", isChecked ? "bg-primary border-primary" : "border-muted")} />
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {step === 3 && (
                  <div className="space-y-4">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase block">Verification & Safety Toggles</span>

                    <div className="grid grid-cols-2 gap-4 bg-background/50 border border-border/80 rounded-xl p-4 text-xs">
                      <div className="flex items-center justify-between col-span-2 pb-2 border-b border-border/40">
                        <span className="text-muted-foreground">Tavily Grounding</span>
                        <input
                          type="checkbox"
                          checked={grounding}
                          onChange={(e) => setGrounding(e.target.checked)}
                          className="accent-primary size-4"
                        />
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground font-medium">Bias scan</span>
                        <input
                          type="checkbox"
                          checked={biasDetect}
                          onChange={(e) => setBiasDetect(e.target.checked)}
                          className="accent-primary size-3.5"
                        />
                      </div>

                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground font-medium">Privacy check</span>
                        <input
                          type="checkbox"
                          checked={privacyAnalysis}
                          onChange={(e) => setPrivacyAnalysis(e.target.checked)}
                          className="accent-primary size-3.5"
                        />
                      </div>

                      <div className="flex items-center justify-between col-span-2 pt-2 border-t border-border/40">
                        <span className="text-muted-foreground font-medium">Hallucination check</span>
                        <input
                          type="checkbox"
                          checked={hallucinationDetect}
                          onChange={(e) => setHallucinationDetect(e.target.checked)}
                          className="accent-primary size-3.5"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {step === 4 && (
                  <div className="space-y-4">
                    <span className="text-[10px] font-bold text-muted-foreground uppercase block">Launch Summary Check</span>
                    
                    <div className="border border-border/80 rounded-xl p-4 bg-background/40 space-y-3 text-xs leading-normal">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Title</span>
                        <span className="font-semibold">{title}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Models to call</span>
                        <span className="font-semibold text-primary">{selectedModelIds.join(", ")}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Grounding verification</span>
                        <span className="font-semibold text-success">{grounding ? "Enabled" : "Disabled"}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Estimated API costs</span>
                        <span className="font-mono font-bold">$0.024</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Wizard navigation bar */}
              <DialogFooter className="mt-4 border-t border-border/40 pt-4 flex flex-row items-center justify-between sm:justify-between w-full">
                {step > 1 ? (
                  <Button variant="ghost" size="sm" onClick={handleBack} className="text-xs gap-1.5">
                    <ArrowLeft className="size-3.5" /> Back
                  </Button>
                ) : (
                  <Button variant="ghost" size="sm" onClick={() => setOpen(false)} className="text-xs">
                    Cancel
                  </Button>
                )}

                {step < 4 ? (
                  <Button onClick={handleNext} size="sm" className="text-xs gap-1.5">
                    Next <ArrowRight className="size-3.5" />
                  </Button>
                ) : (
                  <Button onClick={handleLaunchPipeline} size="sm" className="text-xs gap-1.5 bg-primary text-primary-foreground hover:bg-primary/90 font-bold">
                    <Play className="size-3.5" /> Launch Pipeline
                  </Button>
                )}
              </DialogFooter>
            </>
          )}

          {step === 5 && (
            // LIVE PIPELINE RUNNING SCREEN
            <div className="flex-1 flex flex-col justify-center items-center max-w-sm mx-auto space-y-5">
              <div className="inline-flex p-3.5 rounded-full bg-primary/10 border border-primary/20 animate-pulse">
                <Loader2 className="size-6 text-primary animate-spin" />
              </div>
              <div className="text-center space-y-1">
                <span className="text-xs font-bold text-foreground block">Launching AI Decision pipeline</span>
                <span className="text-[10px] text-muted-foreground block">Writing logs and verifying policy checks...</span>
              </div>
              <div className="border border-border/80 rounded-xl p-3 bg-background/50 text-center w-full font-mono text-xs text-primary font-bold">
                {executingText}
              </div>
            </div>
          )}

        </div>

      </DialogContent>
    </Dialog>
  );
}
