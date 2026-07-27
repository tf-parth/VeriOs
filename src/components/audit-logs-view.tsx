"use client";

import { useState, useEffect } from "react";
import { useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { motion } from "framer-motion";
import { 
  Clock, 
  Activity, 
  Check, 
  AlertTriangle, 
  Fingerprint, 
  Search, 
  ShieldAlert, 
  Download, 
  Filter,
  ArrowUpDown,
  Building,
  UserCheck
} from "lucide-react";
import { format } from "date-fns";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function AuditLogsView() {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    setMounted(true);
  }, []);

  const [searchQuery, setSearchQuery] = useState("");
  const [limit, setLimit] = useState(50);
  const [deptFilter, setDeptFilter] = useState<string>("all");
  const [actionFilter, setActionFilter] = useState<string>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const logs = useQuery(api.audit.list, { limit });

  const getLogStyle = (action: string) => {
    const act = action.toLowerCase();
    if (act.includes("approve") || act.includes("completed")) {
      return "text-success bg-success/10 border-success/20";
    }
    if (act.includes("reject") || act.includes("failed") || act.includes("violation")) {
      return "text-destructive bg-destructive/10 border-destructive/20";
    }
    if (act.includes("processing") || act.includes("running")) {
      return "text-warning bg-warning/10 border-warning/20";
    }
    return "text-info bg-info/10 border-info/20";
  };

  const getLogIcon = (action: string) => {
    const act = action.toLowerCase();
    if (act.includes("approve") || act.includes("completed")) return Check;
    if (act.includes("reject") || act.includes("failed") || act.includes("violation")) return AlertTriangle;
    return Activity;
  };

  const filteredLogs = logs?.filter((log) => {
    const matchSearch =
      log.actor.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.action.toLowerCase().includes(searchQuery.toLowerCase()) ||
      log.details.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (log.decisionTitle && log.decisionTitle.toLowerCase().includes(searchQuery.toLowerCase()));

    if (!matchSearch) return false;

    // Department Filter
    if (deptFilter !== "all" && log.department?.toLowerCase() !== deptFilter.toLowerCase()) {
      return false;
    }

    // Action Category Filter
    if (actionFilter !== "all") {
      const act = log.action.toLowerCase();
      if (actionFilter === "approvals" && !act.includes("approve") && !act.includes("reject")) return false;
      if (actionFilter === "violations" && !act.includes("fail") && !act.includes("violation")) return false;
      if (actionFilter === "system" && (act.includes("approve") || act.includes("reject") || act.includes("fail") || act.includes("violation"))) return false;
    }

    // Linked Decision Status Filter
    if (statusFilter !== "all" && log.decisionStatus?.toLowerCase() !== statusFilter.toLowerCase()) {
      return false;
    }

    return true;
  });

  const handleExportCSV = () => {
    if (!filteredLogs || filteredLogs.length === 0) return;
    const headers = ["Timestamp", "User/Actor", "Role/Department", "ActionType", "Target Decision", "Risk Score", "Governance Status", "Summary Details"];
    
    const rows = filteredLogs.map((log) => [
      format(new Date(log.timestamp), "yyyy-MM-dd HH:mm:ss"),
      log.actor,
      log.department || "System",
      log.action.toUpperCase(),
      log.decisionTitle || "N/A",
      log.decisionRisk !== undefined ? `${log.decisionRisk}%` : "N/A",
      log.decisionStatus || "N/A",
      `"${log.details.replace(/"/g, '""')}"`
    ]);

    const csvContent = [headers.join(","), ...rows.map(e => e.join(","))].join("\n");
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `verios_governance_audit_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!mounted) return null;

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border/40 pb-4">
        <div>
          <h2 className="text-lg font-semibold flex items-center gap-2 tracking-tight">
            <Fingerprint className="size-5 text-primary" /> Governance Audit & Compliance Trail
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Immutable log of all model executions, policy compliance flags, and reviewer validation decisions.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button 
            onClick={handleExportCSV} 
            disabled={!filteredLogs || filteredLogs.length === 0}
            size="sm" 
            variant="outline" 
            className="text-[11px] font-semibold h-8 gap-1.5 px-3 border-border/80 hover:bg-card"
          >
            <Download className="size-3.5" /> Export Audit CSV
          </Button>

          {/* Show Selector */}
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-wider">Limit:</span>
            <Select value={String(limit)} onValueChange={(val) => setLimit(Number(val))}>
              <SelectTrigger className="w-[88px] bg-card border-border/80 text-xs h-8">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                <SelectItem value="25" className="text-xs">25 logs</SelectItem>
                <SelectItem value="50" className="text-xs">50 logs</SelectItem>
                <SelectItem value="100" className="text-xs">100 logs</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Advanced Filters Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center justify-between">
        {/* Search */}
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-3.5 text-muted-foreground pointer-events-none" />
          <Input
            type="search"
            placeholder="Search actors, decisions, detail trails..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 bg-card/60 border-border/80 h-8.5 text-xs rounded-lg placeholder:text-muted-foreground/60 focus-visible:ring-1 focus-visible:ring-primary"
          />
        </div>

        {/* Dropdown Filters */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Department Filter */}
          <div className="flex items-center gap-1.5">
            <Building className="size-3.5 text-muted-foreground" />
            <Select value={deptFilter} onValueChange={setDeptFilter}>
              <SelectTrigger className="w-[120px] bg-card/60 border-border/80 text-[11px] h-8">
                <SelectValue placeholder="All Roles" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                <SelectItem value="all" className="text-xs">All Roles</SelectItem>
                <SelectItem value="admin" className="text-xs">Administrators</SelectItem>
                <SelectItem value="reviewer" className="text-xs">Reviewers</SelectItem>
                <SelectItem value="system" className="text-xs">System Engine</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Action Filter */}
          <div className="flex items-center gap-1.5">
            <Filter className="size-3.5 text-muted-foreground" />
            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger className="w-[130px] bg-card/60 border-border/80 text-[11px] h-8">
                <SelectValue placeholder="All Actions" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                <SelectItem value="all" className="text-xs">All Action Types</SelectItem>
                <SelectItem value="approvals" className="text-xs">Approvals / Rejections</SelectItem>
                <SelectItem value="violations" className="text-xs">Policy Violations</SelectItem>
                <SelectItem value="system" className="text-xs">Execution Events</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Decision Status Filter */}
          <div className="flex items-center gap-1.5">
            <UserCheck className="size-3.5 text-muted-foreground" />
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[130px] bg-card/60 border-border/80 text-[11px] h-8">
                <SelectValue placeholder="Decision Status" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                <SelectItem value="all" className="text-xs">All Statuses</SelectItem>
                <SelectItem value="completed" className="text-xs">Completed</SelectItem>
                <SelectItem value="processing" className="text-xs">Processing</SelectItem>
                <SelectItem value="needs review" className="text-xs">Needs Review</SelectItem>
                <SelectItem value="approved" className="text-xs">Approved</SelectItem>
                <SelectItem value="rejected" className="text-xs">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Enterprise High Density Data Table */}
      <div className="rounded-xl border border-border bg-card/30 overflow-hidden panel-shadow">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-card/90 border-b border-border text-muted-foreground font-semibold">
                <th className="py-3 px-4 font-semibold tracking-wider text-[10px] uppercase">Timestamp</th>
                <th className="py-3 px-4 font-semibold tracking-wider text-[10px] uppercase">User/Actor</th>
                <th className="py-3 px-4 font-semibold tracking-wider text-[10px] uppercase">Department</th>
                <th className="py-3 px-4 font-semibold tracking-wider text-[10px] uppercase">Action</th>
                <th className="py-3 px-4 font-semibold tracking-wider text-[10px] uppercase">Target Decision</th>
                <th className="py-3 px-4 font-semibold tracking-wider text-[10px] uppercase text-center">Risk Score</th>
                <th className="py-3 px-4 font-semibold tracking-wider text-[10px] uppercase text-center">Status</th>
                <th className="py-3 px-4 font-semibold tracking-wider text-[10px] uppercase">Summary Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {filteredLogs ? (
                filteredLogs.length > 0 ? (
                  filteredLogs.map((log, idx) => {
                    const styleClass = getLogStyle(log.action);
                    const LogIcon = getLogIcon(log.action);

                    return (
                      <motion.tr
                        key={log._id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: Math.min(idx * 0.015, 0.35), ease: "easeOut" }}
                        className="hover:bg-card/25 transition-colors group border-l-2 border-l-transparent hover:border-l-primary duration-200"
                      >
                        {/* Timestamp */}
                        <td className="py-3.5 px-4 font-medium text-muted-foreground/90 whitespace-nowrap">
                          {format(new Date(log.timestamp), "MMM dd, yyyy HH:mm:ss")}
                        </td>

                        {/* User/Actor */}
                        <td className="py-3.5 px-4 font-semibold text-foreground">
                          {log.actor}
                        </td>

                        {/* Department/Role */}
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center rounded-md px-1.5 py-0.5 text-[10px] font-bold font-mono tracking-wide uppercase bg-muted/65 border border-border/80 text-muted-foreground">
                            {log.department || "SYSTEM"}
                          </span>
                        </td>

                        {/* Action Badge */}
                        <td className="py-3.5 px-4">
                          <span className={cn(
                            "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold border",
                            styleClass
                          )}>
                            <LogIcon className="size-2.5" />
                            {log.action.replace("_", " ").toUpperCase()}
                          </span>
                        </td>

                        {/* Decision Link */}
                        <td className="py-3.5 px-4 font-medium text-foreground max-w-[200px] truncate">
                          {log.decisionTitle || (
                            <span className="text-muted-foreground/45 italic">None</span>
                          )}
                        </td>

                        {/* Decision Risk */}
                        <td className="py-3.5 px-4 text-center">
                          {log.decisionRisk !== undefined ? (
                            <span className={cn(
                              "inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-extrabold border font-mono",
                              log.decisionRisk >= 60 
                                ? "bg-destructive/10 text-destructive border-destructive/25" 
                                : log.decisionRisk >= 20 
                                  ? "bg-warning/10 text-warning border-warning/25" 
                                  : "bg-success/10 text-success border-success/25"
                            )}>
                              {log.decisionRisk}%
                            </span>
                          ) : (
                            <span className="text-muted-foreground/30">—</span>
                          )}
                        </td>

                        {/* Decision Status */}
                        <td className="py-3.5 px-4 text-center">
                          {log.decisionStatus ? (
                            <span className={cn(
                              "inline-flex items-center rounded px-1.5 py-0.5 text-[9px] uppercase tracking-wide font-bold border",
                              log.decisionStatus.toLowerCase() === "approved" || log.decisionStatus.toLowerCase() === "completed"
                                ? "bg-success/10 text-success border-success/25"
                                : log.decisionStatus.toLowerCase() === "rejected"
                                  ? "bg-destructive/10 text-destructive border-destructive/25"
                                  : "bg-warning/10 text-warning border-warning/25"
                            )}>
                              {log.decisionStatus}
                            </span>
                          ) : (
                            <span className="text-muted-foreground/30">—</span>
                          )}
                        </td>

                        {/* Summary Details */}
                        <td className="py-3.5 px-4 text-muted-foreground text-[11px] leading-relaxed max-w-[320px] truncate group-hover:whitespace-normal group-hover:max-w-none transition-all">
                          {log.details}
                        </td>
                      </motion.tr>
                    );
                  })
                ) : (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-muted-foreground text-xs bg-card/5">
                      <ShieldAlert className="size-8 mx-auto text-muted-foreground/45 mb-2.5 animate-pulse" />
                      No audit trail logs matched the selected filters.
                    </td>
                  </tr>
                )
              ) : (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-muted-foreground text-xs">
                    <span className="inline-flex size-4 border-2 border-primary border-t-transparent rounded-full animate-spin mr-2 align-middle" />
                    Hydrating immutable compliance record...
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
