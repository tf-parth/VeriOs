import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser } from "./auth";

/**
 * List all reports generated for a project.
 */
export const listByProject = query({
  args: { projectId: v.id("projects") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("reports")
      .withIndex("by_projectId", (q) => q.eq("projectId", args.projectId))
      .collect();
  },
});

/**
 * Create a new report record.
 */
export const createReport = mutation({
  args: {
    name: v.string(),
    projectId: v.id("projects"),
    url: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) {
      throw new Error("Unauthenticated");
    }

    return await ctx.db.insert("reports", {
      name: args.name,
      projectId: args.projectId,
      generatedById: user._id,
      url: args.url,
      createdAt: Date.now(),
    });
  },
});
