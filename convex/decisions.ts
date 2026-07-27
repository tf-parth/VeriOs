import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser } from "./auth";
import { recalculateProjectScoresHelper } from "./projects";

export const list = query({
  args: { projectId: v.optional(v.id("projects")) },
  handler: async (ctx, args) => {
    if (args.projectId) {
      const projectId = args.projectId;
      return await ctx.db
        .query("decisions")
        .withIndex("by_projectId", (q) => q.eq("projectId", projectId))
        .collect();
    }
    return await ctx.db.query("decisions").collect();
  },
});

/**
 * Retrieve a specific decision details.
 */
export const get = query({
  args: { id: v.id("decisions") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

/**
 * Get all decisions currently requiring compliance or manager review.
 */
export const getPending = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db
      .query("decisions")
      .filter((q) => q.eq(q.field("status"), "Needs review"))
      .collect();
  },
});

/**
 * Create a new decision item in analysis mode.
 */
export const create = mutation({
  args: {
    title: v.string(),
    projectId: v.optional(v.id("projects")),
    promptText: v.string(),
    promptId: v.optional(v.id("prompts")),
    status: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) {
      throw new Error("Unauthenticated");
    }

    let resolvedProjectId = args.projectId;
    if (!resolvedProjectId) {
      const firstProj = await ctx.db.query("projects").first();
      if (!firstProj) {
        throw new Error("No projects found in organization to link decision to");
      }
      resolvedProjectId = firstProj._id;
    }

    // 1. Save the prompt in the prompts table if not already provided
    let promptId = args.promptId;
    if (!promptId) {
      promptId = await ctx.db.insert("prompts", {
        title: `Prompt for ${args.title}`,
        content: args.promptText,
        version: 1,
        projectId: resolvedProjectId,
        createdById: user._id,
      });
    }

    const statusVal = args.status || "running";

    // 2. Create the decision record with status="running" (or custom)
    const decisionId = await ctx.db.insert("decisions", {
      title: args.title,
      projectId: resolvedProjectId,
      promptId: promptId,
      promptText: args.promptText,
      status: statusVal,
      riskScore: 0,
      consensusScore: 0,
      complianceScore: 100,
      createdById: user._id,
      createdAt: Date.now(),
    });

    // 8. Create an audit log entry
    await ctx.db.insert("audit_logs", {
      userId: user._id,
      action: "create_decision",
      details: `Created decision "${args.title}" with status "${statusVal}"`,
      entityId: decisionId,
      entityType: "decision",
      timestamp: Date.now(),
    });

    return decisionId;
  },
});

/**
 * Update the state of a decision and record it in the audit trail.
 */
export const updateStatus = mutation({
  args: {
    id: v.id("decisions"),
    status: v.string(), // "Approved", "Rejected", "In analysis", "Needs review"
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) {
      throw new Error("Unauthenticated");
    }

    await ctx.db.patch(args.id, {
      status: args.status,
    });

    // Record audit log
    await ctx.db.insert("audit_logs", {
      userId: user._id,
      action: `update_status_${args.status.toLowerCase().replace(" ", "_")}`,
      details: `Updated decision status for ${args.id} to ${args.status}`,
      entityId: args.id,
      entityType: "decision",
      timestamp: Date.now(),
    });

    return args.id;
  },
});

/**
 * Update the metrics and scores of a decision after AI analysis completes.
 */
export const updateMetrics = mutation({
  args: {
    id: v.id("decisions"),
    riskScore: v.number(),
    consensusScore: v.number(),
    complianceScore: v.number(),
    status: v.string(),
    finalResponse: v.optional(v.string()),
    completedAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, {
      riskScore: args.riskScore,
      consensusScore: args.consensusScore,
      complianceScore: args.complianceScore,
      status: args.status,
      finalResponse: args.finalResponse,
      completedAt: args.completedAt,
    });

    const decision = await ctx.db.get(args.id);
    if (decision) {
      await recalculateProjectScoresHelper(ctx, decision.projectId);
    }

    return args.id;
  },
});

/**
 * Hydrate the workspace with sample demo decisions matching the dashboard mockup.
 */
export const bootstrap = mutation({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const existing = await ctx.db.query("decisions").first();
    if (existing) {
      return [];
    }

    const user = await getCurrentUser(ctx);
    if (!user) {
      throw new Error("User required to bootstrap decisions");
    }

    const projects = await ctx.db
      .query("projects")
      .withIndex("by_organizationId", (q) => q.eq("organizationId", args.organizationId))
      .collect();

    if (projects.length === 0) {
      return [];
    }

    const pRetail = projects.find((p) => p.name === "Retail lending") || projects[0];
    const pClaims = projects.find((p) => p.name === "Claims intelligence") || projects[0];
    const pProcure = projects.find((p) => p.name === "Procurement ops") || projects[0];
    const pIdentity = projects.find((p) => p.name === "Identity operations") || projects[0];

    const d1 = await ctx.db.insert("decisions", {
      title: "Credit limit recommendation",
      projectId: pRetail._id,
      promptText: "Assess if applicant ID US-9821 qualifies for a $15,000 credit limit increase. Debt-to-income: 34%, Monthly salary: $6,500, Bureau score: 710.",
      status: "Needs review",
      riskScore: 82,
      consensusScore: 78,
      complianceScore: 71,
      createdById: user._id,
      createdAt: Date.now() - 4 * 60 * 1000,
    });

    const d2 = await ctx.db.insert("decisions", {
      title: "Claims fraud triage",
      projectId: pClaims._id,
      promptText: "Evaluate Claim #CLM-89021 for water damage of $8,400. Alert raised: policy renewed 2 days prior to filing. No prior claims.",
      status: "In analysis",
      riskScore: 64,
      consensusScore: 64,
      complianceScore: 80,
      createdById: user._id,
      createdAt: Date.now() - 18 * 60 * 1000,
    });

    const d3 = await ctx.db.insert("decisions", {
      title: "Supplier risk classification",
      projectId: pProcure._id,
      promptText: "Screen supplier Global Logistics Inc. for procurement risk. Checked: Dun & Bradstreet rating: A, Years active: 12, Country risk: Low.",
      status: "Approved",
      riskScore: 21,
      consensusScore: 92,
      complianceScore: 100,
      createdById: user._id,
      createdAt: Date.now() - 42 * 60 * 1000,
    });

    const d4 = await ctx.db.insert("decisions", {
      title: "KYC exception summary",
      projectId: pIdentity._id,
      promptText: "Review KYC verification match failure for applicant Maria Lopez. ID name matches, but utility bill has 'Marie Lopez'.",
      status: "Needs review",
      riskScore: 57,
      consensusScore: 71,
      complianceScore: 88,
      createdById: user._id,
      createdAt: Date.now() - 60 * 60 * 1000,
    });

    return [d1, d2, d3, d4];
  },
});
