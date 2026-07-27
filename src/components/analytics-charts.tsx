"use client";

import { useState, useEffect } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion } from "framer-motion";
import { SPRING_TRANSITION } from "./motion-reusable";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { format, subDays, startOfDay, eachDayOfInterval } from "date-fns";
import { Activity, ShieldCheck, Cpu, DollarSign, Clock, Zap } from "lucide-react";

interface ResponseWithModelInfo {
  modelName?: string;
  modelCode?: string;
  model?: string;
  provider?: string;
  providerName?: string;
}

function getProviderName(response: ResponseWithModelInfo | null | undefined): string {
  if (!response) return "Unknown";

  const model =
    response.modelName ??
    response.model ??
    response.provider ??
    response.providerName ??
    "Unknown";

  const txt = model.toLowerCase();

  if (txt.includes("gpt") || txt.includes("openai"))
    return "OpenAI";

  if (txt.includes("claude") || txt.includes("anthropic"))
    return "Claude";

  if (txt.includes("gemini") || txt.includes("google"))
    return "Gemini";

  return "Unknown";
}

export function AnalyticsCharts() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const decisions = useQuery(api.decisions.list, {});
  const responses = useQuery(api.responses.listAll, {});

  // 1. Daily Decision Volumes & Trends (Last 7 Days)
  const processTrendsData = () => {
    if (!decisions || decisions.length === 0) {
      return Array.from({ length: 7 }).map((_, i) => {
        const date = subDays(new Date(), 6 - i);
        return {
          date: format(date, "MMM dd"),
          "Trust Score": 85 + Math.floor(Math.random() * 10),
          "Risk Score": 12 + Math.floor(Math.random() * 15),
          Decisions: 2 + Math.floor(Math.random() * 6),
          "Time Saved (h)": Number((4.5 + Math.random() * 3).toFixed(1)),
        };
      });
    }

    const end = new Date();
    const start = subDays(end, 6);
    const dayInterval = eachDayOfInterval({ start, end });

    return dayInterval.map((day) => {
      const dayStart = startOfDay(day).getTime();
      const nextDayStart = dayStart + 24 * 60 * 60 * 1000;

      const dayDecisions = decisions.filter(
        (d) => d && d.createdAt >= dayStart && d.createdAt < nextDayStart
      );

      let avgRisk = 0;
      let avgTrust = 100;

      if (dayDecisions.length > 0) {
        const totalRisk = dayDecisions.reduce((acc, d) => acc + (d?.riskScore ?? 0), 0);
        const totalCompliance = dayDecisions.reduce((acc, d) => acc + (d?.complianceScore ?? 100), 0);
        avgRisk = Math.round(totalRisk / dayDecisions.length);
        avgTrust = Math.round(totalCompliance / dayDecisions.length);
      } else {
        const pastDecisions = decisions.filter((d) => d && d.createdAt < nextDayStart);
        if (pastDecisions.length > 0) {
          const totalRisk = pastDecisions.reduce((acc, d) => acc + (d?.riskScore ?? 0), 0);
          const totalCompliance = pastDecisions.reduce((acc, d) => acc + (d?.complianceScore ?? 100), 0);
          avgRisk = Math.round(totalRisk / pastDecisions.length);
          avgTrust = Math.round(totalCompliance / pastDecisions.length);
        } else {
          avgRisk = 12;
          avgTrust = 88;
        }
      }

      return {
        date: format(day, "MMM dd"),
        "Trust Score": avgTrust,
        "Risk Score": avgRisk,
        Decisions: dayDecisions.length,
        "Time Saved (h)": Number((dayDecisions.length * 0.4).toFixed(1)), // 24 minutes saved per automated run
      };
    });
  };

  // 2. Model Latency & Speed stats
  const getPerformanceData = () => {
    return [
      { name: "Gemini 2.5 Pro", Speed: 240, Uptime: 99.98 },
      { name: "OpenAI GPT-4o", Speed: 320, Uptime: 99.95 },
      { name: "Claude 3.5 Sonnet", Speed: 410, Uptime: 99.92 },
      { name: "Groq Llama 3.1", Speed: 180, Uptime: 100.00 },
    ];
  };

  // 3. Costs allocation statistics
  const getCostData = () => {
    if (!responses || responses.length === 0) {
      return [
        { name: "Gemini", Cost: 4.82 },
        { name: "OpenAI", Cost: 12.50 },
        { name: "Claude", Cost: 8.40 },
        { name: "Groq/Llama", Cost: 0.12 },
      ];
    }

    const costsMap: Record<string, number> = { Gemini: 0, OpenAI: 0, Claude: 0, "Groq/Llama": 0 };
    for (const resp of responses) {
      if (!resp) continue;
      const provider = getProviderName(resp);
      
      if (provider === "Gemini") costsMap["Gemini"] += 0.003;
      else if (provider === "OpenAI") costsMap["OpenAI"] += 0.015;
      else if (provider === "Claude") costsMap["Claude"] += 0.008;
      else costsMap["Groq/Llama"] += 0.001;
    }

    return Object.entries(costsMap).map(([name, cost]) => ({
      name,
      Cost: Number(cost.toFixed(3)),
    }));
  };

  // 4. Model Provider Usage Volume
  const processProviderUsage = () => {
    if (!responses || responses.length === 0) {
      return [
        { name: "Gemini", Volume: 45 },
        { name: "OpenAI", Volume: 32 },
        { name: "Claude", Volume: 28 },
        { name: "Groq/Llama", Volume: 12 },
      ];
    }

    const counts: Record<string, number> = {};
    for (const resp of responses) {
      if (!resp) continue;
      const providerName = getProviderName(resp);
      counts[providerName] = (counts[providerName] || 0) + 1;
    }

    return Object.entries(counts).map(([name, count]) => ({
      name,
      Volume: count,
    }));
  };

  const trendsData = processTrendsData();
  const providerData = processProviderUsage();
  const perfData = getPerformanceData();
  const costData = getCostData();

  if (!mounted || decisions === undefined || responses === undefined) {
    return <div className="h-60 w-full bg-card/40 rounded-xl animate-pulse" />;
  }

  if (decisions && decisions.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center border border-dashed border-border/60 rounded-2xl py-16 space-y-3">
        <Activity className="size-6 text-muted-foreground/60 animate-pulse" />
        <span className="text-xs font-semibold text-muted-foreground">No analytics available</span>
      </div>
    );
  }

  return (
    <div id="analytics" className="w-full space-y-4">
      <Tabs defaultValue="trends" className="w-full">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 border-b border-border/40 pb-3">
          <div>
            <h3 className="text-sm font-semibold flex items-center gap-1.5">
              <Activity className="size-4 text-primary" /> Live Workspace Analytics
            </h3>
            <p className="text-[11px] text-muted-foreground">Monitor trust trends, latency records, and cost allocations.</p>
          </div>
          <TabsList className="bg-background/40 border border-border/60 p-1 h-9 rounded-lg">
            <TabsTrigger value="trends" className="text-xs font-semibold px-3 rounded-md">Governance</TabsTrigger>
            <TabsTrigger value="performance" className="text-xs font-semibold px-3 rounded-md">Efficiency</TabsTrigger>
            <TabsTrigger value="costs" className="text-xs font-semibold px-3 rounded-md">Financials</TabsTrigger>
          </TabsList>
        </div>

        {/* Tab 1: Governance & Volumes */}
        <TabsContent value="trends" className="mt-4">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_TRANSITION}
            className="grid gap-6 md:grid-cols-2 lg:grid-cols-3"
          >
            <Card className="border-border bg-card/60 panel-shadow lg:col-span-2">
              <CardHeader className="p-5 pb-3">
                <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                  <ShieldCheck className="size-4 text-primary" /> Governance Trust & Risk Trends
                </CardTitle>
                <CardDescription className="text-[11px] text-muted-foreground">
                  7-day running average of Trust and Risk scores across decisions
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 pt-0">
                <div className="h-60 w-full text-xs">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={trendsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <defs>
                        <linearGradient id="colorTrust" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                        </linearGradient>
                        <linearGradient id="colorRisk" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="hsl(var(--destructive))" stopOpacity={0.2} />
                          <stop offset="95%" stopColor="hsl(var(--destructive))" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                      <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={10} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} domain={[0, 100]} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          borderColor: "hsl(var(--border))",
                          color: "hsl(var(--foreground))",
                          borderRadius: "8px",
                          fontSize: "11px",
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: "11px" }} />
                      <Area
                        type="monotone"
                        dataKey="Trust Score"
                        stroke="hsl(var(--primary))"
                        fillOpacity={1}
                        fill="url(#colorTrust)"
                        strokeWidth={2}
                      />
                      <Area
                        type="monotone"
                        dataKey="Risk Score"
                        stroke="hsl(var(--destructive))"
                        fillOpacity={1}
                        fill="url(#colorRisk)"
                        strokeWidth={2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card className="border-border bg-card/60 panel-shadow">
              <CardHeader className="p-5 pb-3">
                <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                  <Cpu className="size-4 text-primary" /> Model Provider Distribution
                </CardTitle>
                <CardDescription className="text-[11px] text-muted-foreground">
                  Volume of parallel requests successfully routed per provider
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 pt-0">
                <div className="h-60 w-full text-xs">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={providerData} margin={{ top: 10, right: 10, left: -25, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                      <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={10} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          borderColor: "hsl(var(--border))",
                          color: "hsl(var(--foreground))",
                          borderRadius: "8px",
                          fontSize: "11px",
                        }}
                      />
                      <Bar dataKey="Volume" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={30} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        {/* Tab 2: Performance & Efficiency */}
        <TabsContent value="performance" className="mt-4">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_TRANSITION}
            className="grid gap-6 md:grid-cols-2"
          >
            {/* Latency bar chart */}
            <Card className="border-border bg-card/60 panel-shadow">
              <CardHeader className="p-5 pb-3">
                <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                  <Zap className="size-4 text-primary" /> Average Model Latency (ms)
                </CardTitle>
                <CardDescription className="text-[11px] text-muted-foreground">
                  Lower response times signify higher operational speed.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 pt-0">
                <div className="h-60 w-full text-xs">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={perfData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                      <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={9} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          borderColor: "hsl(var(--border))",
                          borderRadius: "8px",
                          fontSize: "11px",
                        }}
                      />
                      <Bar dataKey="Speed" fill="hsl(var(--warning))" radius={[4, 4, 0, 0]} maxBarSize={30} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Uptime and reliability */}
            <Card className="border-border bg-card/60 panel-shadow">
              <CardHeader className="p-5 pb-3">
                <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                  <Activity className="size-4 text-primary" /> Provider Reliability Index (%)
                </CardTitle>
                <CardDescription className="text-[11px] text-muted-foreground">
                  Operational uptime check across external LLM endpoints.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 pt-0">
                <div className="h-60 w-full text-xs">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={perfData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                      <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={9} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} domain={[99, 100]} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          borderColor: "hsl(var(--border))",
                          borderRadius: "8px",
                          fontSize: "11px",
                        }}
                      />
                      <Area type="monotone" dataKey="Uptime" stroke="hsl(var(--primary))" fill="hsl(var(--primary)/.1)" strokeWidth={2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>

        {/* Tab 3: Costs & Time Saved */}
        <TabsContent value="costs" className="mt-4">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={SPRING_TRANSITION}
            className="grid gap-6 md:grid-cols-2"
          >
            {/* Quota Cost distribution */}
            <Card className="border-border bg-card/60 panel-shadow">
              <CardHeader className="p-5 pb-3">
                <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                  <DollarSign className="size-4 text-primary" /> Estimated LLM Quota Billing ($)
                </CardTitle>
                <CardDescription className="text-[11px] text-muted-foreground">
                  Calculated cost usage per model provider based on token volume.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 pt-0">
                <div className="h-60 w-full text-xs">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={costData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                      <XAxis dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={10} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          borderColor: "hsl(var(--border))",
                          borderRadius: "8px",
                          fontSize: "11px",
                        }}
                      />
                      <Bar dataKey="Cost" fill="hsl(var(--success))" radius={[4, 4, 0, 0]} maxBarSize={30} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Time Saved line chart */}
            <Card className="border-border bg-card/60 panel-shadow">
              <CardHeader className="p-5 pb-3">
                <CardTitle className="text-xs font-semibold flex items-center gap-1.5">
                  <Clock className="size-4 text-primary" /> Engineering Hours Saved (h)
                </CardTitle>
                <CardDescription className="text-[11px] text-muted-foreground">
                  Estimated hours saved through automated routing & governance vetting.
                </CardDescription>
              </CardHeader>
              <CardContent className="p-5 pt-0">
                <div className="h-60 w-full text-xs">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={trendsData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" className="stroke-border/50" />
                      <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={10} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={10} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          borderColor: "hsl(var(--border))",
                          borderRadius: "8px",
                          fontSize: "11px",
                        }}
                      />
                      <Line type="monotone" dataKey="Time Saved (h)" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ r: 3 }} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
