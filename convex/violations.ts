import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

/**
 * List all policy violations found for a decision.
 */
export const listByDecision = query({
  args: { decisionId: v.id("decisions") },
  handler: async (ctx, args) => {
    const list = await ctx.db
      .query("violations")
      .withIndex("by_decisionId", (q) => q.eq("decisionId", args.decisionId))
      .collect();

    const result = [];
    for (const vld of list) {
      const policy = await ctx.db.get(vld.policyId);
      result.push({
        ...vld,
        policyName: policy ? policy.name : "Unknown Policy",
      });
    }
    return result;
  },
});

/**
 * Save policy violations.
 */
export const saveViolations = mutation({
  args: {
    decisionId: v.id("decisions"),
    policyId: v.id("policies"),
    metric: v.string(),
    score: v.number(),
    threshold: v.number(),
    severity: v.string(), // "Low", "Medium", "High"
    details: v.string(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("violations", args);
  },
});

/**
 * Bootstrap violation records for sample decisions.
 */
export const bootstrap = mutation({
  args: { decisionId: v.id("decisions"), organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const decision = await ctx.db.get(args.decisionId);
    if (!decision) return null;

    if (!decision.title.includes("Credit limit")) {
      return null;
    }

    const policy = await ctx.db
      .query("policies")
      .withIndex("by_organizationId", (q) => q.eq("organizationId", args.organizationId))
      .filter((q) => q.eq(q.field("name"), "Affordability Bias Guardrail"))
      .first();

    if (!policy) return null;

    return await ctx.db.insert("violations", {
      decisionId: args.decisionId,
      policyId: policy._id,
      metric: "bias",
      score: 45,
      threshold: 40,
      severity: "High",
      details: "Demographic-linked affordability score exceeded 40% bias threshold. Underwriting model showed variance on demographic indices.",
    });
  },
});
