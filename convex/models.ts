import { query, mutation } from "./_generated/server";
import { v } from "convex/values";

/**
 * List all active models and include their provider details.
 */
export const listActive = query({
  args: {},
  handler: async (ctx) => {
    const list = await ctx.db
      .query("models")
      .filter((q) => q.eq(q.field("active"), true))
      .collect();

    const result = [];
    for (const model of list) {
      const provider = await ctx.db.get(model.providerId);
      result.push({
        ...model,
        providerName: provider ? provider.name : "Unknown",
        providerCode: provider ? provider.code : "unknown",
      });
    }
    return result;
  },
});

/**
 * Bootstrap standard AI models mapped to their respective providers.
 */
export const bootstrap = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("models").first();
    if (existing) {
      return [];
    }

    const providers = await ctx.db.query("providers").collect();
    const findProviderId = (code: string) => {
      const p = providers.find((prov) => prov.code === code);
      return p ? p._id : null;
    };

    const geminiId = findProviderId("gemini");
    const openaiId = findProviderId("openai");
    const claudeId = findProviderId("claude");
    const grokId = findProviderId("grok");
    const mistralId = findProviderId("mistral");
    const llamaId = findProviderId("llama");

    const defaultModels = [];
    if (geminiId) {
      defaultModels.push(
        { name: "Gemini 2.5 Pro", code: "gemini-2.5-pro", providerId: geminiId, contextWindow: 2000000, costPerMillionTokens: 7.0, active: true },
        { name: "Gemini 2.5 Flash", code: "gemini-2.5-flash", providerId: geminiId, contextWindow: 1000000, costPerMillionTokens: 0.15, active: true }
      );
    }
    if (openaiId) {
      defaultModels.push(
        { name: "GPT-4o", code: "gpt-4o", providerId: openaiId, contextWindow: 128000, costPerMillionTokens: 5.0, active: true },
        { name: "GPT-4o mini", code: "gpt-4o-mini", providerId: openaiId, contextWindow: 128000, costPerMillionTokens: 0.15, active: true }
      );
    }
    if (claudeId) {
      defaultModels.push(
        { name: "Claude 3.5 Sonnet", code: "claude-3.5-sonnet", providerId: claudeId, contextWindow: 2000000, costPerMillionTokens: 15.0, active: true }
      );
    }
    if (grokId) {
      defaultModels.push(
        { name: "Grok 2", code: "grok-2", providerId: grokId, contextWindow: 128000, costPerMillionTokens: 2.0, active: true }
      );
    }
    if (mistralId) {
      defaultModels.push(
        { name: "Mistral Large 2", code: "mistral-large-2", providerId: mistralId, contextWindow: 128000, costPerMillionTokens: 3.0, active: true }
      );
    }
    if (llamaId) {
      defaultModels.push(
        { name: "Llama 3.1 70B", code: "llama-3.1-70b", providerId: llamaId, contextWindow: 131072, costPerMillionTokens: 0.0, active: true }
      );
    }

    const ids = [];
    for (const m of defaultModels) {
      const id = await ctx.db.insert("models", m);
      ids.push(id);
    }
    return ids;
  },
});
