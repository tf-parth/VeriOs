import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

/**
 * List all policies for an organization.
 */
export const list = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("policies")
      .withIndex("by_organizationId", (q) => q.eq("organizationId", args.organizationId))
      .collect();
  },
});

/**
 * Get a specific policy details.
 */
export const get = query({
  args: { id: v.id("policies") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

/**
 * Create a compliance policy.
 */
export const create = mutation({
  args: {
    name: v.string(),
    description: v.string(),
    organizationId: v.id("organizations"),
    rules: v.array(v.object({
      metric: v.string(),
      maxAllowed: v.number(),
    })),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("policies", {
      name: args.name,
      description: args.description,
      organizationId: args.organizationId,
      rules: args.rules,
      active: true,
    });
  },
});

/**
 * Toggle whether a policy is active or disabled.
 */
export const toggleActive = mutation({
  args: { id: v.id("policies"), active: v.boolean() },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.id, { active: args.active });
    return args.id;
  },
});

/**
 * Bootstrap default policies for a new organization.
 */
export const bootstrap = mutation({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("policies")
      .withIndex("by_organizationId", (q) => q.eq("organizationId", args.organizationId))
      .first();

    if (existing) {
      return [];
    }

    const defaultPolicies = [
      {
        name: "Affordability Bias Guardrail",
        description: "Limits demographic-linked bias scores to prevent credit lending disparities.",
        organizationId: args.organizationId,
        rules: [{ metric: "bias", maxAllowed: 40 }],
        active: true,
      },
      {
        name: "PII & Privacy Leak Leak Protection",
        description: "Scans prompts for PII leakage including phone numbers, credit card info, and social security numbers.",
        organizationId: args.organizationId,
        rules: [{ metric: "privacy", maxAllowed: 20 }],
        active: true,
      },
      {
        name: "Security & Jailbreak Prevention",
        description: "Checks responses for prompt injection vulnerabilities or jailbreak attempts.",
        organizationId: args.organizationId,
        rules: [{ metric: "security", maxAllowed: 15 }],
        active: true,
      },
    ];

    const ids = [];
    for (const p of defaultPolicies) {
      const id = await ctx.db.insert("policies", p);
      ids.push(id);
    }
    return ids;
  },
});
