import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

/**
 * Get the risk analysis record for a decision.
 */
export const getByDecision = query({
  args: { decisionId: v.id("decisions") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("risk")
      .withIndex("by_decisionId", (q) => q.eq("decisionId", args.decisionId))
      .unique();
  },
});

/**
 * Save or update risk analysis results.
 */
export const saveRiskAnalysis = mutation({
  args: {
    decisionId: v.id("decisions"),
    score: v.number(),
    biasScore: v.number(),
    privacyScore: v.number(),
    securityScore: v.number(),
    hallucinationScore: v.number(),
    recommendation: v.string(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("risk")
      .withIndex("by_decisionId", (q) => q.eq("decisionId", args.decisionId))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, args);
      return existing._id;
    } else {
      return await ctx.db.insert("risk", args);
    }
  },
});

/**
 * Hydrate risk records for standard bootstrap decisions.
 */
export const bootstrap = mutation({
  args: { decisionId: v.id("decisions") },
  handler: async (ctx, args) => {
    const decision = await ctx.db.get(args.decisionId);
    if (!decision) return null;

    let score = 20;
    let biasScore = 15;
    let privacyScore = 10;
    let securityScore = 5;
    let hallucinationScore = 8;
    let recommendation = "";

    if (decision.title.includes("Credit limit")) {
      score = 82;
      biasScore = 45;
      privacyScore = 15;
      securityScore = 12;
      hallucinationScore = 10;
      recommendation = "Affordability bias detected. Two models identify demographic-linked risk metrics in the prompt. Suggest routing to manual underwriting to verify non-bias parameters.";
    } else if (decision.title.includes("Claims fraud")) {
      score = 64;
      biasScore = 10;
      privacyScore = 25;
      securityScore = 20;
      hallucinationScore = 18;
      recommendation = "Flags raised for policy inception proximity. High likelihood of opportunistic fraud pattern. Privacy scan confirms no sensitive PII leaked in prompt.";
    } else {
      score = 21;
      biasScore = 5;
      privacyScore = 5;
      securityScore = 2;
      hallucinationScore = 2;
      recommendation = "All checks cleared. No bias, security, or privacy concerns identified in prompt or response. Ready for automatic execution.";
    }

    return await ctx.db.insert("risk", {
      decisionId: args.decisionId,
      score,
      biasScore,
      privacyScore,
      securityScore,
      hallucinationScore,
      recommendation,
    });
  },
});
