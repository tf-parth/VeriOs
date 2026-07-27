import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser } from "./auth";

/**
 * List all prompt templates for a project.
 */
export const listByProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("prompts")
      .withIndex("by_projectId", (q) => q.eq("projectId", args.projectId))
      .collect();
  },
});

/**
 * Create a new prompt template.
 */
export const create = mutation({
  args: {
    title: v.string(),
    content: v.string(),
    version: v.number(),
    projectId: v.id("projects"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) {
      throw new Error("Unauthenticated");
    }

    return await ctx.db.insert("prompts", {
      title: args.title,
      content: args.content,
      version: args.version,
      projectId: args.projectId,
      createdById: user._id,
    });
  },
});

/**
 * Bootstrap standard prompts if none exist for a project.
 */
export const bootstrap = mutation({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) {
      throw new Error("Unauthenticated");
    }

    const existing = await ctx.db
      .query("prompts")
      .withIndex("by_projectId", (q) => q.eq("projectId", args.projectId))
      .first();

    if (existing) {
      return [];
    }

    const defaultPrompts = [
      {
        title: "Credit Scoring Assessment Prompt",
        content: "Analyze this retail lending applicant profiles for default risks. Applicant details: income: $78,000, age: 34, existing debt: $12,000, requesting: $15,000 credit line increase. Assess confidence, risk score, and policy compliance.",
        version: 1,
        projectId: args.projectId,
        createdById: user._id,
      },
      {
        title: "Claims Fraud Check Prompt",
        content: "Examine this insurance claim for indicators of fraud. Claimant reports water damage of $8,400 filed 2 days after policy renewal. Verify indicators of fraud and calculate risk metrics.",
        version: 1,
        projectId: args.projectId,
        createdById: user._id,
      },
    ];

    const ids = [];
    for (const p of defaultPrompts) {
      const id = await ctx.db.insert("prompts", p);
      ids.push(id);
    }
    return ids;
  },
});

/**
 * Update an existing prompt template.
 */
export const update = mutation({
  args: {
    id: v.id("prompts"),
    title: v.string(),
    content: v.string(),
    version: v.number(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) {
      throw new Error("Unauthenticated");
    }
    await ctx.db.patch(args.id, {
      title: args.title,
      content: args.content,
      version: args.version,
    });
    return args.id;
  },
});

/**
 * Delete an existing prompt template.
 */
export const remove = mutation({
  args: {
    id: v.id("prompts"),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) {
      throw new Error("Unauthenticated");
    }
    await ctx.db.delete(args.id);
    return args.id;
  },
});
