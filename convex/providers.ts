import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

/**
 * List all active AI providers and their health details.
 */
export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("providers").collect();
  },
});

/**
 * Get a specific provider by its code (e.g. "gemini").
 */
export const getById = query({
  args: { id: v.id("providers") },
  handler: async (ctx, args) => {
    return await ctx.db.get(args.id);
  },
});

export const get = query({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("providers")
      .withIndex("by_code", (q) => q.eq("code", args.code))
      .unique();
  },
});

/**
 * Update the operational status and response latency of a provider.
 */
export const updateStatus = mutation({
  args: {
    code: v.string(),
    status: v.string(), // "operational", "degraded", "down"
    latency: v.number(),
    uptime: v.number(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("providers")
      .withIndex("by_code", (q) => q.eq("code", args.code))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        status: args.status,
        latency: args.latency,
        uptime: args.uptime,
      });
      return existing._id;
    }
    return null;
  },
});

/**
 * Bootstrap standard AI providers in the system if not already present.
 */
export const bootstrap = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("providers").first();
    if (existing) {
      return [];
    }

    const defaultProviders = [
      { name: "Gemini", code: "gemini", status: "operational", latency: 240, uptime: 99.98 },
      { name: "OpenAI", code: "openai", status: "operational", latency: 320, uptime: 99.95 },
      { name: "Claude", code: "claude", status: "operational", latency: 410, uptime: 99.92 },
      { name: "Grok", code: "grok", status: "operational", latency: 380, uptime: 99.85 },
      { name: "Mistral", code: "mistral", status: "operational", latency: 290, uptime: 99.91 },
      { name: "Llama (Custom)", code: "llama", status: "operational", latency: 180, uptime: 100.00 },
    ];

    const ids = [];
    for (const p of defaultProviders) {
      const id = await ctx.db.insert("providers", p);
      ids.push(id);
    }
    return ids;
  },
});
