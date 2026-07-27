import { query, mutation, MutationCtx } from "./_generated/server";
import { v } from "convex/values";
import { Id } from "./_generated/dataModel";

/**
 * Recalculate a project's overall scores based on all its completed decisions.
 */
export async function recalculateProjectScoresHelper(
  ctx: MutationCtx,
  projectId: Id<"projects">
) {
  const decisions = await ctx.db
    .query("decisions")
    .withIndex("by_projectId", (q) => q.eq("projectId", projectId))
    .collect();

  const completedDecisions = decisions.filter(
    (d) => d.status === "completed" || d.completedAt !== undefined
  );

  if (completedDecisions.length === 0) {
    await ctx.db.patch(projectId, {
      trustScore: 100,
      riskScore: 0,
    });
    return;
  }

  const totalRisk = completedDecisions.reduce((sum, d) => sum + d.riskScore, 0);
  const avgRisk = Math.round(totalRisk / completedDecisions.length);
  const avgTrust = 100 - avgRisk;

  await ctx.db.patch(projectId, {
    trustScore: avgTrust,
    riskScore: avgRisk,
  });
}

/**
 * Mutation wrapper to manually recalculate project scores.
 */
export const recalculateProjectScores = mutation({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    await recalculateProjectScoresHelper(ctx, args.projectId);
  },
});

/**
 * List all projects belonging to an organization.
 */
export const listByOrg = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("projects")
      .withIndex("by_organizationId", (q) => q.eq("organizationId", args.organizationId))
      .collect();
  },
});

/**
 * Get a specific project by its ID.
 */
export const get = query({
  args: { id: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

/**
 * Create a new project under an organization.
 */
export const create = mutation({
  args: {
    name: v.string(),
    description: v.optional(v.string()),
    organizationId: v.id("organizations"),
    teamId: v.optional(v.id("teams")),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("projects", {
      name: args.name,
      description: args.description,
      organizationId: args.organizationId,
      teamId: args.teamId,
      trustScore: 100,
      riskScore: 0,
    });
  },
});

/**
 * Bootstrap the default projects for the dashboard layout if none exist.
 */
export const bootstrap = mutation({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("projects")
      .withIndex("by_organizationId", (q) => q.eq("organizationId", args.organizationId))
      .first();

    if (existing) {
      return [];
    }

    const p1 = await ctx.db.insert("projects", {
      name: "Retail lending",
      description: "Credit scoring and risk profiling systems",
      organizationId: args.organizationId,
      trustScore: 100,
      riskScore: 0,
    });

    const p2 = await ctx.db.insert("projects", {
      name: "Claims intelligence",
      description: "Automated fraud detection and triage systems",
      organizationId: args.organizationId,
      trustScore: 100,
      riskScore: 0,
    });

    const p3 = await ctx.db.insert("projects", {
      name: "Procurement ops",
      description: "Supplier screening and categorization workflows",
      organizationId: args.organizationId,
      trustScore: 100,
      riskScore: 0,
    });

    const p4 = await ctx.db.insert("projects", {
      name: "Identity operations",
      description: "KYC and fraud checks control center",
      organizationId: args.organizationId,
      trustScore: 100,
      riskScore: 0,
    });

    return [p1, p2, p3, p4];
  },
});
