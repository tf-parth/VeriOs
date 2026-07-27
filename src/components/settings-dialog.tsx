"use client";

import { useState, useEffect } from "react";
import { useQuery, useMutation } from "convex/react";
import { api } from "../../convex/_generated/api";
import { useUser } from "@clerk/nextjs";
import { useTheme } from "next-themes";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import {
  Key,
  SunMoon,
  User,
  Building,
  Loader2,
  Lock,
  Check,
  Users,
  Grid,
  CreditCard,
  ToggleLeft,
  ToggleRight,
  ShieldCheck,
  Cpu
} from "lucide-react";
import { cn } from "@/lib/utils";

interface SettingsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SettingsDialog({ open, onOpenChange }: SettingsDialogProps) {
  const { user } = useUser();
  const { theme, setTheme } = useTheme();

  // Queries
  const currentUser = useQuery(api.users.current);
  const orgs = useQuery(api.organizations.list);
  const currentOrg = orgs && orgs.length > 0 ? orgs[0] : null;

  const settings = useQuery(
    api.settings.get,
    currentOrg ? { organizationId: currentOrg._id } : "skip"
  );

  // Mutations
  const updateSettings = useMutation(api.settings.update);

  // Local state for keys
  const [geminiKey, setGeminiKey] = useState("");
  const [openaiKey, setOpenaiKey] = useState("");
  const [claudeKey, setClaudeKey] = useState("");
  const [loading, setLoading] = useState(false);

  // Integrations state
  const [slackActive, setSlackActive] = useState(true);
  const [datadogActive, setDatadogActive] = useState(false);
  const [pagerDutyActive, setPagerDutyActive] = useState(true);

  const isAdmin = currentUser?.role === "admin";

  // Sync keys from settings query
  useEffect(() => {
    if (settings?.config) {
      setGeminiKey(settings.config.geminiApiKey || "");
      setOpenaiKey(settings.config.openaiApiKey || "");
      setClaudeKey(settings.config.claudeApiKey || "");
    }
  }, [settings]);

  const handleSaveKeys = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentOrg || !settings) return;

    if (!isAdmin) {
      toast.error("Only workspace Administrators can modify API keys.");
      return;
    }

    setLoading(true);
    try {
      await updateSettings({
        organizationId: currentOrg._id,
        config: {
          defaultModels: settings.config.defaultModels,
          autoApproveThreshold: settings.config.autoApproveThreshold,
          notifyOnViolation: settings.config.notifyOnViolation,
          geminiApiKey: geminiKey || undefined,
          openaiApiKey: openaiKey || undefined,
          claudeApiKey: claudeKey || undefined,
        },
      });
      toast.success("API keys updated successfully!");
    } catch (err) {
      toast.error("Failed to update API keys.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl border-border bg-card text-foreground flex flex-col p-0 overflow-hidden h-[540px] rounded-xl panel-shadow">
        <DialogHeader className="p-5 border-b border-border/60 bg-background/40">
          <DialogTitle className="flex items-center gap-2 text-sm font-extrabold uppercase tracking-wider text-foreground">
            <Building className="size-4.5 text-primary" /> Workspace Administration Control
          </DialogTitle>
          <DialogDescription className="text-[10px] text-muted-foreground">
            Configure enterprise security policies, credential keys, department roles, usage billing, and active integrations.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 flex overflow-hidden">
          <Tabs defaultValue="keys" className="flex w-full h-full">
            {/* Sidebar Tabs List */}
            <TabsList className="flex flex-col h-full items-stretch justify-start rounded-none border-r border-border/60 bg-background/25 w-44 p-2.5 gap-1 shrink-0">
              <TabsTrigger
                value="keys"
                className="justify-start gap-2 px-2.5 py-1.5 text-xs font-semibold border border-transparent data-[state=active]:bg-primary/10 data-[state=active]:border-primary/20 data-[state=active]:text-primary rounded-md"
              >
                <Key className="size-3.5" /> API Keys
              </TabsTrigger>
              <TabsTrigger
                value="depts"
                className="justify-start gap-2 px-2.5 py-1.5 text-xs font-semibold border border-transparent data-[state=active]:bg-primary/10 data-[state=active]:border-primary/20 data-[state=active]:text-primary rounded-md"
              >
                <Grid className="size-3.5" /> Departments
              </TabsTrigger>
              <TabsTrigger
                value="users"
                className="justify-start gap-2 px-2.5 py-1.5 text-xs font-semibold border border-transparent data-[state=active]:bg-primary/10 data-[state=active]:border-primary/20 data-[state=active]:text-primary rounded-md"
              >
                <Users className="size-3.5" /> Team & Roles
              </TabsTrigger>
              <TabsTrigger
                value="billing"
                className="justify-start gap-2 px-2.5 py-1.5 text-xs font-semibold border border-transparent data-[state=active]:bg-primary/10 data-[state=active]:border-primary/20 data-[state=active]:text-primary rounded-md"
              >
                <CreditCard className="size-3.5" /> Billing & Usage
              </TabsTrigger>
              <TabsTrigger
                value="integrations"
                className="justify-start gap-2 px-2.5 py-1.5 text-xs font-semibold border border-transparent data-[state=active]:bg-primary/10 data-[state=active]:border-primary/20 data-[state=active]:text-primary rounded-md"
              >
                <ToggleRight className="size-3.5" /> Integrations
              </TabsTrigger>
              <TabsTrigger
                value="theme"
                className="justify-start gap-2 px-2.5 py-1.5 text-xs font-semibold border border-transparent data-[state=active]:bg-primary/10 data-[state=active]:border-primary/20 data-[state=active]:text-primary rounded-md"
              >
                <SunMoon className="size-3.5" /> Appearance
              </TabsTrigger>
              <TabsTrigger
                value="profile"
                className="justify-start gap-2 px-2.5 py-1.5 text-xs font-semibold border border-transparent data-[state=active]:bg-primary/10 data-[state=active]:border-primary/20 data-[state=active]:text-primary rounded-md"
              >
                <User className="size-3.5" /> My Profile
              </TabsTrigger>
            </TabsList>

            {/* Content areas */}
            <div className="flex-1 p-5 overflow-y-auto">
              {/* API Keys Tab */}
              <TabsContent value="keys" className="mt-0 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block">
                    AI Service Credentials
                  </span>
                  {!isAdmin && (
                    <Badge variant="outline" className="text-[9px] bg-warning/5 border-warning/20 text-warning gap-1">
                      <Lock className="size-2.5" /> Read-Only
                    </Badge>
                  )}
                </div>

                <form onSubmit={handleSaveKeys} className="space-y-3.5">
                  <div className="space-y-1">
                    <Label htmlFor="gemini" className="text-[10px] font-semibold text-muted-foreground">Google Gemini API Key</Label>
                    <Input
                      id="gemini"
                      type="password"
                      placeholder={geminiKey ? "••••••••" : "Enter Gemini API Key..."}
                      value={geminiKey}
                      onChange={(e) => setGeminiKey(e.target.value)}
                      disabled={!isAdmin || loading}
                      className="text-xs bg-background border-border h-8 font-mono focus-visible:ring-primary focus-visible:ring-1"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="openai" className="text-[10px] font-semibold text-muted-foreground">OpenAI API Key</Label>
                    <Input
                      id="openai"
                      type="password"
                      placeholder={openaiKey ? "••••••••" : "Enter OpenAI API Key..."}
                      value={openaiKey}
                      onChange={(e) => setOpenaiKey(e.target.value)}
                      disabled={!isAdmin || loading}
                      className="text-xs bg-background border-border h-8 font-mono focus-visible:ring-primary focus-visible:ring-1"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label htmlFor="claude" className="text-[10px] font-semibold text-muted-foreground">Anthropic Claude API Key</Label>
                    <Input
                      id="claude"
                      type="password"
                      placeholder={claudeKey ? "••••••••" : "Enter Anthropic API Key..."}
                      value={claudeKey}
                      onChange={(e) => setClaudeKey(e.target.value)}
                      disabled={!isAdmin || loading}
                      className="text-xs bg-background border-border h-8 font-mono focus-visible:ring-primary focus-visible:ring-1"
                    />
                  </div>

                  {isAdmin && (
                    <Button type="submit" size="sm" className="w-full text-xs font-semibold h-8 mt-2" disabled={loading}>
                      {loading && <Loader2 className="size-3 mr-1 animate-spin" />} Save API Credentials
                    </Button>
                  )}
                </form>
              </TabsContent>

              {/* Departments Tab */}
              <TabsContent value="depts" className="mt-0 space-y-4">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block">
                  Active Department Nodes
                </span>

                <div className="space-y-2 text-xs">
                  {[
                    { name: "Legal & Compliance", code: "LEGAL", decisions: 842, status: "Active" },
                    { name: "Risk Underwriting", code: "RISK", decisions: 312, status: "Active" },
                    { name: "Medical Advisory Council", code: "MED", decisions: 94, status: "Active" },
                    { name: "Global Operations", code: "OPS", decisions: 36, status: "Active" }
                  ].map((dept) => (
                    <div key={dept.name} className="flex items-center justify-between p-3 rounded-lg border border-border/60 bg-background/25">
                      <div>
                        <span className="font-semibold text-foreground">{dept.name}</span>
                        <span className="ml-2 font-mono text-[9px] px-1 py-0 bg-muted rounded border border-border">{dept.code}</span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="text-muted-foreground text-[10px] font-mono">{dept.decisions} runs</span>
                        <Badge className="text-[9px] bg-success/15 border-success/20 text-success font-bold">{dept.status}</Badge>
                      </div>
                    </div>
                  ))}
                </div>
              </TabsContent>

              {/* Team & Roles Tab */}
              <TabsContent value="users" className="mt-0 space-y-4">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block">
                  User Permissions & Credentials
                </span>

                <div className="space-y-2.5 text-xs">
                  {[
                    { name: "Maya Chen", email: "m.chen@verios.ai", role: "ADMIN", dept: "Risk & Security" },
                    { name: "Dr. Marcus Vance", email: "m.vance@verios.ai", role: "REVIEWER", dept: "Medical Advisory" },
                    { name: "Sarah Jenkins", email: "s.jenkins@verios.ai", role: "REVIEWER", dept: "Legal & Compliance" }
                  ].map((u) => (
                    <div key={u.email} className="flex items-center justify-between p-3 rounded-lg border border-border/60 bg-background/25">
                      <div>
                        <div className="font-semibold text-foreground">{u.name}</div>
                        <div className="text-[10px] text-muted-foreground font-mono mt-0.5">{u.email} · {u.dept}</div>
                      </div>
                      <Badge variant="outline" className={cn(
                        "text-[9px] font-mono uppercase font-bold",
                        u.role === "ADMIN" ? "bg-primary/10 border-primary/20 text-primary" : "bg-info/10 border-info/20 text-info"
                      )}>
                        {u.role}
                      </Badge>
                    </div>
                  ))}
                </div>
              </TabsContent>

              {/* Billing & Usage Tab */}
              <TabsContent value="billing" className="mt-0 space-y-4">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block">
                  Quota Tracking & Token Costs
                </span>

                <div className="space-y-3.5 text-xs">
                  {/* Quota Progress */}
                  <div className="p-3.5 border border-border/60 rounded-lg bg-background/25 space-y-2">
                    <div className="flex justify-between text-[11px] font-semibold text-foreground">
                      <span>Monthly Analysis Quota</span>
                      <span>1,284 / 5,000 runs</span>
                    </div>
                    <div className="h-2 w-full bg-muted border border-border/40 rounded-full overflow-hidden">
                      <div className="h-full bg-primary rounded-full" style={{ width: "25.6%" }} />
                    </div>
                    <div className="text-[10px] text-muted-foreground leading-normal">
                      Reset date: August 1, 2026. Quota resets automatically each calendar month.
                    </div>
                  </div>

                  {/* Provider Cost Breakdown */}
                  <div className="p-3 border border-border/60 rounded-lg bg-background/25 space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">LLM Cost Allocation</span>
                    <div className="space-y-1.5 font-mono text-[10px]">
                      <div className="flex justify-between">
                        <span>Google Gemini API</span>
                        <span className="text-foreground font-semibold">$4.82</span>
                      </div>
                      <div className="flex justify-between">
                        <span>OpenAI GPT API</span>
                        <span className="text-foreground font-semibold">$12.50</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Anthropic Claude API</span>
                        <span className="text-foreground font-semibold">$8.40</span>
                      </div>
                    </div>
                  </div>
                </div>
              </TabsContent>

              {/* Integrations Tab */}
              <TabsContent value="integrations" className="mt-0 space-y-4">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block">
                  Connected Systems & Channels
                </span>

                <div className="space-y-2.5 text-xs">
                  {[
                    { name: "Slack Alerts Webhook", desc: "Forwards policy violation notifications into #compliance-alerts", active: slackActive, toggle: () => setSlackActive(!slackActive) },
                    { name: "Datadog Observability Pipeline", desc: "Streams consensus accuracy and validation metrics", active: datadogActive, toggle: () => setDatadogActive(!datadogActive) },
                    { name: "PagerDuty Incident Controller", desc: "Pagers on-duty reviewers on Critical Governance issues", active: pagerDutyActive, toggle: () => setPagerDutyActive(!pagerDutyActive) }
                  ].map((int) => (
                    <div key={int.name} className="flex items-start justify-between p-3 rounded-lg border border-border/60 bg-background/25">
                      <div className="max-w-[280px]">
                        <span className="font-semibold text-foreground block">{int.name}</span>
                        <span className="text-[10px] text-muted-foreground mt-0.5 block leading-normal">{int.desc}</span>
                      </div>
                      <button onClick={int.toggle} className="text-muted-foreground hover:text-foreground mt-1">
                        {int.active ? (
                          <ToggleRight className="size-8 text-primary" />
                        ) : (
                          <ToggleLeft className="size-8 text-muted-foreground" />
                        )}
                      </button>
                    </div>
                  ))}
                </div>
              </TabsContent>

              {/* Theme Tab */}
              <TabsContent value="theme" className="mt-0 space-y-4">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block">
                  Interface Styling
                </span>

                <div className="space-y-3">
                  <span className="text-xs text-muted-foreground block leading-relaxed">
                    Select a theme mode to customize the visual dashboard interface display.
                  </span>

                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: "light", name: "Light" },
                      { id: "dark", name: "Dark" },
                      { id: "system", name: "System" },
                    ].map((t) => {
                      const isSelected = theme === t.id;
                      return (
                        <button
                          key={t.id}
                          onClick={() => setTheme(t.id)}
                          className={cn(
                            "flex items-center justify-center p-3 rounded-lg border text-xs font-semibold transition-all bg-background/50 hover:bg-accent/40",
                            isSelected ? "border-primary bg-primary/10 text-primary font-bold" : "border-border"
                          )}
                        >
                          {t.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </TabsContent>

              {/* Profile Tab */}
              <TabsContent value="profile" className="mt-0 space-y-4">
                <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest block">
                  User Account Profile
                </span>

                <div className="border border-border/60 rounded-xl p-4 bg-background/40 space-y-3 text-xs leading-normal">
                  <div className="flex justify-between items-center pb-2 border-b border-border/20">
                    <span className="text-muted-foreground">Full Name</span>
                    <span className="font-semibold">{user?.fullName || currentUser?.name || "Maya Chen"}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-border/20">
                    <span className="text-muted-foreground">Email Address</span>
                    <span className="font-semibold font-mono">{user?.primaryEmailAddress?.emailAddress || currentUser?.email || "maya.chen@verios.ai"}</span>
                  </div>
                  <div className="flex justify-between items-center pb-2 border-b border-border/20">
                    <span className="text-muted-foreground">Permission Role</span>
                    <Badge variant="outline" className={cn(
                      "text-[9px] uppercase font-bold",
                      currentUser?.role === "admin" ? "bg-primary/10 border-primary/20 text-primary" : "bg-info/10 border-info/20 text-info"
                    )}>
                      {currentUser?.role || "reviewer"}
                    </Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Identity ID</span>
                    <span className="font-mono text-[9px] max-w-[150px] truncate">{currentUser?._id}</span>
                  </div>
                </div>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}
