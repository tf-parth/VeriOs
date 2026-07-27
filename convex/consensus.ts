import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

/**
 * Get the consensus record for a decision.
 */
export const getByDecision = query({
  args: { decisionId: v.id("decisions") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("consensus")
      .withIndex("by_decisionId", (q) => q.eq("decisionId", args.decisionId))
      .unique();
  },
});

/**
 * Calculate and save the consensus score and matrix.
 */
export const calculateAndSave = mutation({
  args: {
    decisionId: v.id("decisions"),
    score: v.number(),
    analysis: v.string(),
    agreementMatrix: v.string(), // JSON string representing agreement between models
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("consensus")
      .withIndex("by_decisionId", (q) => q.eq("decisionId", args.decisionId))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        score: args.score,
        analysis: args.analysis,
        agreementMatrix: args.agreementMatrix,
      });
      return existing._id;
    } else {
      return await ctx.db.insert("consensus", args);
    }
  },
});

/**
 * Hydrate consensus records for standard bootstrap decisions.
 */
export const bootstrap = mutation({
  args: { decisionId: v.id("decisions") },
  handler: async (ctx, args) => {
    const decision = await ctx.db.get(args.decisionId);
    if (!decision) return null;

    let score = 75;
    let analysis = "";
    let agreementMatrix = "";

    if (decision.title.includes("Credit limit")) {
      score = 78;
      analysis = "High agreement (82%) between Gemini 2.5 Pro and GPT-4o recommending limit modification. Gemini 2.5 Flash recommends full approval, presenting a minor outlier in bias tolerance.";
      agreementMatrix = JSON.stringify({
        "gemini-2.5-pro": { "gpt-4o": 0.85, "gemini-2.5-flash": 0.65 },
        "gpt-4o": { "gemini-2.5-pro": 0.85, "gemini-2.5-flash": 0.70 },
        "gemini-2.5-flash": { "gemini-2.5-pro": 0.65, "gpt-4o": 0.70 },
      });
    } else if (decision.title.includes("Claims fraud")) {
      score = 64;
      analysis = "Moderate consensus. Two models recommend manual review, while one flags as high fraud risk due to short policy duration.";
      agreementMatrix = JSON.stringify({
        "gemini-2.5-pro": { "gpt-4o-mini": 0.60 },
        "gpt-4o-mini": { "gemini-2.5-pro": 0.60 },
      });
    } else {
      score = 95;
      analysis = "Excellent consensus. All active models agree on approving with very low latency and high trust score.";
      agreementMatrix = JSON.stringify({
        "gemini-2.5-pro": { "gpt-4o": 0.95 },
        "gpt-4o": { "gemini-2.5-pro": 0.95 },
      });
    }

    return await ctx.db.insert("consensus", {
      decisionId: args.decisionId,
      score,
      analysis,
      agreementMatrix,
    });
  },
});
