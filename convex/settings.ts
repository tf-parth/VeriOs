import { query, mutation, internalQuery } from "./_generated/server";
import { v } from "convex/values";

/**
 * Get organization-wide settings (masked for client consumption).
 */
export const get = query({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("settings")
      .withIndex("by_organizationId", (q) => q.eq("organizationId", args.organizationId))
      .unique();

    if (existing) {
      return {
        ...existing,
        config: {
          ...existing.config,
          geminiApiKey: existing.config.geminiApiKey ? "••••••••" : undefined,
          openaiApiKey: existing.config.openaiApiKey ? "••••••••" : undefined,
          claudeApiKey: existing.config.claudeApiKey ? "••••••••" : undefined,
        },
      };
    }

    return {
      organizationId: args.organizationId,
      config: {
        defaultModels: ["gemini-2.5-pro", "gemini-2.5-flash", "gpt-4o"],
        autoApproveThreshold: 30,
        notifyOnViolation: true,
        geminiApiKey: undefined,
        openaiApiKey: undefined,
        claudeApiKey: undefined,
      },
    };
  },
});

/**
 * Internal query to fetch unmasked settings for AI actions.
 */
export const getRaw = internalQuery({
  args: { organizationId: v.id("organizations") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("settings")
      .withIndex("by_organizationId", (q) => q.eq("organizationId", args.organizationId))
      .unique();
  },
});

/**
 * Update organization settings configuration.
 */
export const update = mutation({
  args: {
    organizationId: v.id("organizations"),
    config: v.object({
      defaultModels: v.array(v.string()),
      autoApproveThreshold: v.number(),
      notifyOnViolation: v.boolean(),
      geminiApiKey: v.optional(v.string()),
      openaiApiKey: v.optional(v.string()),
      claudeApiKey: v.optional(v.string()),
    }),
  },
  handler: async (ctx, args) => {
    const config = { ...args.config };
    const existing = await ctx.db
      .query("settings")
      .withIndex("by_organizationId", (q) => q.eq("organizationId", args.organizationId))
      .unique();

    if (existing) {
      // Preserve existing keys if they are sent as masked
      if (config.geminiApiKey === "••••••••") config.geminiApiKey = existing.config.geminiApiKey;
      if (config.openaiApiKey === "••••••••") config.openaiApiKey = existing.config.openaiApiKey;
      if (config.claudeApiKey === "••••••••") config.claudeApiKey = existing.config.claudeApiKey;

      await ctx.db.patch(existing._id, {
        config,
      });
      return existing._id;
    } else {
      if (config.geminiApiKey === "••••••••") config.geminiApiKey = undefined;
      if (config.openaiApiKey === "••••••••") config.openaiApiKey = undefined;
      if (config.claudeApiKey === "••••••••") config.claudeApiKey = undefined;

      return await ctx.db.insert("settings", {
        organizationId: args.organizationId,
        config,
      });
    }
  },
});

