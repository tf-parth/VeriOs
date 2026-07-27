import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

/**
 * List all teams under a specific organization.
 */
export const listByOrg = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("teams")
      .withIndex("by_organizationId", (q) => q.eq("organizationId", args.organizationId))
      .collect();
  },
});

/**
 * Create a new team within an organization.
 */
export const create = mutation({
  args: {
    name: v.string(),
    organizationId: v.id("organizations"),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("teams", {
      name: args.name,
      organizationId: args.organizationId,
    });
  },
});
