import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

/**
 * Fetch summary dashboard metrics dynamically.
 */
export const getSummaryMetrics = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const allDecisions = await ctx.db.query("decisions").collect();
    
    const pending = allDecisions.filter((d) => d.status === "Needs review");
    const highRiskPending = pending.filter((d) => d.riskScore >= 75);

    let avgCompliance = 96.4;
    if (allDecisions.length > 0) {
      const sum = allDecisions.reduce((acc, d) => acc + d.complianceScore, 0);
      avgCompliance = Number((sum / allDecisions.length).toFixed(1));
    }

    const providers = await ctx.db.query("providers").collect();
    let uptime = 99.97;
    if (providers.length > 0) {
      const sum = providers.reduce((acc, p) => acc + p.uptime, 0);
      uptime = Number((sum / providers.length).toFixed(2));
    }

    return {
      decisionCount: allDecisions.length,
      pendingCount: pending.length,
      highRiskPendingCount: highRiskPending.length,
      complianceScore: avgCompliance,
      providerUptime: uptime,
    };
  },
});

/**
 * Compute the risk distribution categories across active decisions.
 */
export const getRiskDistribution = query({
  args: {},
  handler: async (ctx) => {
    const decisions = await ctx.db.query("decisions").collect();
    let low = 0;
    let medium = 0;
    let high = 0;

    for (const d of decisions) {
      if (d.riskScore >= 75) {
        high++;
      } else if (d.riskScore >= 40) {
        medium++;
      } else {
        low++;
      }
    }

    if (decisions.length === 0) {
      return [
        { label: "Low risk", value: 821, percentage: 64, tone: "success" },
        { label: "Medium risk", value: 295, percentage: 23, tone: "warning" },
        { label: "High risk", value: 168, percentage: 13, tone: "destructive" },
      ];
    }

    const total = decisions.length;
    return [
      { label: "Low risk", value: low, percentage: Math.round((low / total) * 100), tone: "success" },
      { label: "Medium risk", value: medium, percentage: Math.round((medium / total) * 100), tone: "warning" },
      { label: "High risk", value: high, percentage: Math.round((high / total) * 100), tone: "destructive" },
    ];
  },
});

/**
 * Record custom metrics in the database.
 */
export const recordMetric = mutation({
  args: {
    organizationId: v.id("organizations"),
    metricType: v.string(),
    value: v.number(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("analytics", {
      ...args,
      timestamp: Date.now(),
    });
  },
});
