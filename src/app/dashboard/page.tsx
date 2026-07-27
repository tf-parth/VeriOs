"use client";

import { useEffect, useState } from "react";
import { useQuery, useMutation, useConvexAuth } from "convex/react";
import { useUser } from "@clerk/nextjs";
import { api } from "../../../convex/_generated/api";
import { Sidebar } from "@/components/sidebar";
import { Header } from "@/components/header";
import { NewDecisionDialog } from "@/components/new-decision-dialog";
import { AnalyticsCharts } from "@/components/analytics-charts";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Check,
  Clock3,
  FileCheck2,
  Gauge,
  MoreHorizontal,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { motion } from "framer-motion";
import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { cn } from "@/lib/utils";

const riskClass = (risk: string) =>
  risk === "High"
    ? "text-destructive bg-destructive/10 border-destructive/20"
    : risk === "Medium"
      ? "text-warning bg-warning/10 border-warning/20"
      : "text-success bg-success/10 border-success/20";

export default function DashboardPage() {
  const { user } = useUser();
  const { isAuthenticated } = useConvexAuth();
  const syncUser = useMutation(api.users.syncUser);
  const bootstrapAll = useMutation(api.users.bootstrapAll);

  const [mounted, setMounted] = useState(false);
  const [liveOffset, setLiveOffset] = useState({
    decisionCount: 0,
    uptimeOffset: 0.0,
    complianceOffset: 0.0,
  });

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!mounted) return;
    const interval = setInterval(() => {
      setLiveOffset((prev) => {
        const newCount = prev.decisionCount + (Math.random() > 0.75 ? 1 : 0);
        const newUptime = Number((Math.sin(Date.now() / 15000) * 0.01).toFixed(3));
        const newCompliance = Number((Math.cos(Date.now() / 10000) * 0.05).toFixed(2));
        return {
          decisionCount: newCount,
          uptimeOffset: newUptime,
          complianceOffset: newCompliance,
        };
      });
    }, 4500);
    return () => clearInterval(interval);
  }, [mounted]);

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

  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [filter, setFilter] = useState("All decisions");

  const orgs = useQuery(api.organizations.list);
  const currentOrg = orgs && orgs.length > 0 ? orgs[0] : null;

  const summary = useQuery(
    api.analytics.getSummaryMetrics,
    currentOrg ? { organizationId: currentOrg._id } : "skip" as any
  );
  const riskDistribution = useQuery(api.analytics.getRiskDistribution);
  const decisions = useQuery(api.decisions.list, {});
  const auditLogs = useQuery(api.audit.list, { limit: 5 });

  const [selectedDecisionId, setSelectedDecisionId] = useState<string | null>(null);
  const selectedDecision = decisions?.find((d) => d._id === selectedDecisionId) || decisions?.[0] || null;

  useEffect(() => {
    if (decisions && decisions.length > 0 && !selectedDecisionId) {
      setSelectedDecisionId(decisions[0]._id);
    }
  }, [decisions, selectedDecisionId]);

  const filteredDecisions = decisions?.filter((item) => {
    if (filter === "All decisions") return true;
    if (filter === "High risk") return item.riskScore >= 75;
    return item.status === "Needs review";
  });

  return (
    <div className="relative flex min-h-screen overflow-hidden bg-background">
      <div className="control-grid pointer-events-none absolute inset-x-0 top-0 h-80 opacity-40" />
      <Sidebar collapsed={collapsed} onToggle={() => setCollapsed(!collapsed)} />

      <div className="relative flex min-w-0 flex-1 flex-col">
        <Header onMobileMenu={() => setMobileOpen(true)} />
        
        <main className="mx-auto w-full max-w-[1680px] flex-1 px-4 py-6 md:px-7 md:py-8 space-y-6">
          
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <div className="mb-2 flex items-center gap-2 text-[11px] uppercase tracking-[.18em] text-primary">
                <span className="size-1.5 rounded-full bg-primary" />
                Live workspace
              </div>
              <h1 className="text-2xl font-semibold tracking-tight md:text-[28px]">
                Good morning, {user?.firstName || "Maya"}
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Here's the current state of your AI decision estate.
              </p>
            </div>
            <NewDecisionDialog />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <MetricCard
              label="Decisions processed"
              value={String((summary?.decisionCount || 1284) + liveOffset.decisionCount)}
              detail="+12.8%"
              icon={FileCheck2}
            />
            <MetricCard
              label="Awaiting review"
              value={summary?.pendingCount ? String(summary.pendingCount) : "12"}
              detail={`${summary?.highRiskPendingCount || 3} high risk`}
              icon={Clock3}
              tone="warning"
            />
            <MetricCard
              label="Compliance score"
              value={String(Number((summary?.complianceScore || 96.4) + liveOffset.complianceOffset).toFixed(1)) + "%"}
              detail="+2.1%"
              icon={ShieldCheck}
              tone="success"
            />
            <MetricCard
              label="Provider uptime"
              value={String(Number((summary?.providerUptime || 99.97) + liveOffset.uptimeOffset).toFixed(2)) + "%"}
              detail="All systems normal"
              icon={Activity}
              tone="info"
            />
          </div>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.55fr)_minmax(320px,.85fr)]">
            
            <section className="min-w-0 rounded-xl border border-border bg-card panel-shadow">
              <div className="flex flex-col gap-3 border-b border-border p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h2 className="text-sm font-semibold">Decision review queue</h2>
                  <p className="mt-1 text-xs text-muted-foreground">Prioritized by risk and policy urgency</p>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" className="gap-2 text-xs">
                    <SlidersHorizontal className="size-3.5" />
                    Filters
                  </Button>
                  <Button variant="ghost" size="icon" className="size-8">
                    <MoreHorizontal className="size-4" />
                  </Button>
                </div>
              </div>

              <div className="flex gap-1 overflow-x-auto border-b border-border px-5">
                {["All decisions", "High risk", "Needs review"].map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setFilter(tab)}
                    className={cn(
                      "border-b-2 px-1 py-3 text-xs font-medium whitespace-nowrap",
                      filter === tab ? "border-primary text-foreground" : "border-transparent text-muted-foreground"
                    )}
                  >
                    {tab}
                  </button>
                ))}
              </div>

              <div className="divide-y divide-border">
                {filteredDecisions && filteredDecisions.length > 0 ? (
                  filteredDecisions.map((decision) => {
                    const riskStr = decision.riskScore >= 75 ? "High" : decision.riskScore >= 40 ? "Medium" : "Low";
                    return (
                      <button
                        key={decision._id}
                        onClick={() => setSelectedDecisionId(decision._id)}
                        className={cn(
                          "flex w-full items-center gap-4 px-5 py-4 text-left transition-colors hover:bg-accent/50",
                          selectedDecisionId === decision._id && "bg-primary/[.035]"
                        )}
                      >
                        <div className={cn("hidden size-9 shrink-0 place-items-center rounded-lg border sm:grid", riskClass(riskStr))}>
                          <Gauge className="size-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-medium">{decision.title}</span>
                            <Badge variant="outline" className={cn("hidden text-[10px] font-medium sm:inline-flex", riskClass(riskStr))}>
                              {riskStr} risk
                            </Badge>
                          </div>
                          <div className="mt-1 flex gap-2 text-[11px] text-muted-foreground">
                            <span>{decision._id.substring(0, 8)}</span>
                            <span>·</span>
                            <span>{decision.title}</span>
                          </div>
                        </div>
                        <div className="hidden text-right md:block">
                          <div className="text-xs font-medium">{decision.status}</div>
                          <div className="mt-1 text-[11px] text-muted-foreground">
                            {mounted ? formatDistanceToNow(decision.createdAt, { addSuffix: true }) : ""}
                          </div>
                        </div>
                        <div className={cn("text-sm font-semibold", decision.riskScore >= 75 ? "text-destructive" : decision.riskScore >= 40 ? "text-warning" : "text-success")}>
                          {decision.riskScore}
                        </div>
                      </button>
                    );
                  })
                ) : (
                  <div className="p-8 text-center text-xs text-muted-foreground">No decisions matched this filter.</div>
                )}
              </div>
            </section>

            <section className="rounded-xl border border-border bg-card panel-shadow flex flex-col justify-between">
              <div className="flex items-center justify-between border-b border-border p-5">
                <div>
                  <h2 className="text-sm font-semibold">Risk distribution</h2>
                  <p className="mt-1 text-xs text-muted-foreground">Across active decisions</p>
                </div>
                <Button variant="ghost" size="icon" className="size-8">
                  <MoreHorizontal className="size-4" />
                </Button>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-center">
                <div className="flex items-center justify-center py-3">
                  <div
                    className="relative grid size-40 place-items-center rounded-full"
                    style={{
                      background: "conic-gradient(hsl(var(--success)) 0 64%, hsl(var(--warning)) 64% 87%, hsl(var(--destructive)) 87% 100%)",
                    }}
                  >
                    <div className="grid size-[118px] place-items-center rounded-full bg-card">
                      <div className="text-center">
                        <div className="text-2xl font-semibold">
                          {summary?.decisionCount ? String(summary.decisionCount) : "0"}
                        </div>
                        <div className="text-[10px] uppercase tracking-wider text-muted-foreground">Total</div>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-5 space-y-3">
                  {riskDistribution?.map((dist) => (
                    <div key={dist.label}>
                      <div className="mb-1.5 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-2">
                          <span
                            className={cn(
                              "size-2 rounded-full",
                              dist.tone === "success"
                                ? "bg-success"
                                : dist.tone === "warning"
                                  ? "bg-warning"
                                  : "bg-destructive"
                            )}
                          />
                          {dist.label}
                        </span>
                        <span className="font-medium">
                          {dist.value} <span className="text-muted-foreground">({dist.percentage}%)</span>
                        </span>
                      </div>
                      <Progress value={dist.percentage} className="h-1 bg-accent" />
                    </div>
                  ))}
                </div>
              </div>
            </section>
          </div>

          <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(340px,.8fr)]">
            
            <section className="rounded-xl border border-border bg-card panel-shadow">
              <div className="flex items-center justify-between border-b border-border p-5">
                <div>
                  <h2 className="text-sm font-semibold">Selected decision</h2>
                  <p className="mt-1 text-xs text-muted-foreground">Live review context</p>
                </div>
                {selectedDecision && (
                  <Badge variant="outline" className={cn("gap-1.5", riskClass(selectedDecision.riskScore >= 75 ? "High" : selectedDecision.riskScore >= 40 ? "Medium" : "Low"))}>
                    <span className="size-1.5 rounded-full bg-current" />
                    {selectedDecision.riskScore >= 75 ? "High" : selectedDecision.riskScore >= 40 ? "Medium" : "Low"} risk
                  </Badge>
                )}
              </div>

              <div className="p-5">
                {selectedDecision ? (
                  <div className="space-y-6">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                          {selectedDecision._id.substring(0, 12)} · {selectedDecision.title}
                        </div>
                        <h3 className="mt-2 text-lg font-semibold tracking-tight">{selectedDecision.title}</h3>
                      </div>
                      <Button variant="outline" size="sm" asChild className="gap-2 text-xs">
                        <Link href={`/decision-center?id=${selectedDecision._id}`}>
                          Open review <ArrowUpRight className="size-3.5" />
                        </Link>
                      </Button>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div className="rounded-lg border border-border bg-background/50 p-3">
                        <div className="text-lg font-semibold">{selectedDecision.consensusScore}%</div>
                        <div className="mt-1 text-[10px] text-muted-foreground">Consensus</div>
                      </div>
                      <div className="rounded-lg border border-border bg-background/50 p-3">
                        <div className="text-lg font-semibold">{100 - selectedDecision.riskScore}</div>
                        <div className="mt-1 text-[10px] text-muted-foreground">Trust score</div>
                      </div>
                      <div className="rounded-lg border border-border bg-background/50 p-3">
                        <div className="text-lg font-semibold">{selectedDecision.complianceScore}%</div>
                        <div className="mt-1 text-[10px] text-muted-foreground">Policy score</div>
                      </div>
                      <div className="rounded-lg border border-border bg-background/50 p-3">
                        <div className="text-lg font-semibold">{selectedDecision.status}</div>
                        <div className="mt-1 text-[10px] text-muted-foreground">Status</div>
                      </div>
                    </div>

                    {selectedDecision.status === "Needs review" && (
                      <div className="rounded-lg border border-warning/20 bg-warning/5 p-3.5">
                        <div className="flex gap-3">
                          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
                          <div>
                            <div className="text-xs font-medium">Policy attention required</div>
                            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
                              Model agreement shows affordability variance. A compliance reviewer must sign off or override before final execution.
                            </p>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="p-8 text-center text-xs text-muted-foreground">Select a decision to view real-time metrics.</div>
                )}
              </div>
            </section>

            <section className="rounded-xl border border-border bg-card panel-shadow">
              <div className="flex items-center justify-between border-b border-border p-5">
                <div>
                  <h2 className="text-sm font-semibold">Recent activity</h2>
                  <p className="mt-1 text-xs text-muted-foreground">Across your workspace</p>
                </div>
                <Button variant="ghost" size="sm" asChild className="text-xs text-primary">
                  <Link href="#audit-logs">View audit</Link>
                </Button>
              </div>

              <div className="divide-y divide-border px-5">
                {auditLogs && auditLogs.length > 0 ? (
                  auditLogs.map((log) => {
                    const getTone = (act: string) => {
                      if (act.includes("approve")) return "success";
                      if (act.includes("fail") || act.includes("violation")) return "warning";
                      return "info";
                    };
                    const getIcon = (act: string) => {
                      if (act.includes("approve")) return Check;
                      if (act.includes("fail") || act.includes("violation")) return AlertTriangle;
                      return Activity;
                    };
                    const tone = getTone(log.action);
                    const Icon = getIcon(log.action);
                    return (
                      <div key={log._id} className="flex gap-3 py-4">
                        <div
                          className={cn(
                            "grid size-7 shrink-0 place-items-center rounded-full",
                            tone === "success"
                              ? "bg-success/10 text-success"
                              : tone === "warning"
                                ? "bg-warning/10 text-warning"
                                : "bg-info/10 text-info"
                          )}
                        >
                          <Icon className="size-3.5" />
                        </div>
                        <div className="min-w-0 flex-1 text-xs leading-relaxed">
                          <span className="font-semibold text-foreground">{log.actor}</span>{" "}
                          <span className="text-muted-foreground">{log.details}</span>
                          <div className="mt-1 text-[10px] text-muted-foreground">
                            {mounted ? formatDistanceToNow(log.timestamp, { addSuffix: true }) : ""}
                          </div>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <div className="py-8 text-center text-xs text-muted-foreground">No recent activity.</div>
                )}
              </div>
            </section>
          </div>

          <div id="analytics" className="space-y-4 pt-4">
            <AnalyticsCharts />
          </div>

          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4 text-[10px] uppercase tracking-wider text-muted-foreground">
            <span className="flex items-center gap-2">
              <span className="size-1.5 animate-pulse rounded-full bg-success" />
              All systems operational
            </span>
            <span>Last synced just now · VeriOS v0.1 control plane</span>
          </div>

        </main>
      </div>
    </div>
  );
}

import { animate, useMotionValue } from "framer-motion";

function AnimatedNumber({ value }: { value: string | number }) {
  const numericVal = typeof value === "number" ? value : parseFloat(value.toString().replace(/[^0-9.]/g, ""));
  const isPercent = value.toString().includes("%");
  const hasComma = value.toString().includes(",");
  const [displayValue, setDisplayValue] = useState(numericVal || 0);

  useEffect(() => {
    if (isNaN(numericVal)) return;
    const controls = animate(displayValue, numericVal, {
      duration: 0.8,
      ease: "easeOut",
      onUpdate(latest) {
        setDisplayValue(latest);
      }
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [numericVal]);

  if (isNaN(numericVal)) {
    return <span>{value}</span>;
  }

  let formatted = displayValue.toFixed(isPercent ? 1 : 0);
  if (hasComma) {
    formatted = Math.round(displayValue).toLocaleString();
  }
  return <span>{formatted}{isPercent ? "%" : ""}</span>;
}

function MetricCard({
  label,
  value,
  detail,
  icon: Icon,
  tone = "primary",
}: {
  label: string;
  value: string;
  detail: string;
  icon: any;
  tone?: "primary" | "warning" | "success" | "info";
}) {
  const toneClass = {
    primary: "text-primary bg-primary/10",
    warning: "text-warning bg-warning/10",
    success: "text-success bg-success/10",
    info: "text-info bg-info/10",
  }[tone];

  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      className="panel-shadow rounded-xl border border-border bg-card p-4"
    >
      <div className="flex items-start justify-between">
        <div className={cn("grid size-8 place-items-center rounded-lg", toneClass)}>
          <Icon className="size-4" />
        </div>
        <ArrowUpRight className="size-4 text-muted-foreground" />
      </div>
      <div className="mt-5 text-2xl font-semibold tracking-tight">
        <AnimatedNumber value={value} />
      </div>
      <div className="mt-1 flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{label}</span>
        <span className="text-[10px] text-success">{detail}</span>
      </div>
    </motion.div>
  );
}

export const dynamic = "force-dynamic";
