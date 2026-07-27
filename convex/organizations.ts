import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

/**
 * List all organizations.
 */
export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("organizations").collect();
  },
});

/**
 * Get organization by ID or Slug.
 */
export const get = query({
  args: { id: v.optional(v.id("organizations")), slug: v.optional(v.string()) },
  handler: async (ctx, args) => {
    if (args.id) {
      return await ctx.db.get(args.id);
    }
    if (args.slug) {
      return await ctx.db
        .query("organizations")
        .withIndex("by_slug", (q) => q.eq("slug", args.slug!))
        .unique();
    }
    return null;
  },
});

/**
 * Create a new organization.
 */
export const create = mutation({
  args: {
    name: v.string(),
    slug: v.string(),
    domain: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("organizations", {
      name: args.name,
      slug: args.slug,
      domain: args.domain,
      subscriptionStatus: "active",
    });
  },
});
