import { mutation } from "./_generated/server";
import { Doc, Id } from "./_generated/dataModel";

export const bootstrapTestDb = mutation({
  args: {},
  handler: async (ctx) => {
    // 1. Create mock org if none exists
    const org = await ctx.db.query("organizations").first();
    let orgId: Id<"organizations">;
    if (!org) {
      orgId = await ctx.db.insert("organizations", {
        name: "Acme Corp (Test)",
        slug: "acme-test",
        subscriptionStatus: "active",
      });
    } else {
      orgId = org._id;
    }

    // 2. Create mock user if none exists
    const user = await ctx.db.query("users").first();
    let userId: Id<"users">;
    if (!user) {
      userId = await ctx.db.insert("users", {
        clerkId: "mock_clerk_user_123",
        email: "test-reviewer@acme.com",
        name: "Acme Test Reviewer",
        role: "admin",
        organizationId: orgId,
      });
    } else {
      userId = user._id;
    }

    // 3. Create mock project if none exists
    const project = await ctx.db.query("projects").first();
    let projectId: Id<"projects">;
    if (!project) {
      projectId = await ctx.db.insert("projects", {
        name: "Retail lending",
        description: "Test retail lending assessments",
        organizationId: orgId,
      });
    } else {
      projectId = project._id;
    }

    // 4. Bootstrap providers
    const provider = await ctx.db.query("providers").first();
    if (!provider) {
      const defaultProviders = [
        { name: "Gemini", code: "gemini", status: "operational", latency: 240, uptime: 99.98 },
        { name: "OpenAI", code: "openai", status: "operational", latency: 320, uptime: 99.95 },
        { name: "Claude", code: "claude", status: "operational", latency: 410, uptime: 99.92 },
      ];
      for (const p of defaultProviders) {
        await ctx.db.insert("providers", p);
      }
    }

    // 5. Bootstrap models
    const model = await ctx.db.query("models").first();
    if (!model) {
      const providersList = await ctx.db.query("providers").collect();
      const findProviderId = (code: string) => providersList.find((prov) => prov.code === code)?._id;
      const geminiId = findProviderId("gemini");
      const openaiId = findProviderId("openai");

      if (geminiId) {
        await ctx.db.insert("models", { name: "Gemini 2.5 Pro", code: "gemini-2.5-pro", providerId: geminiId, contextWindow: 2000000, costPerMillionTokens: 7.0, active: true });
        await ctx.db.insert("models", { name: "Gemini 2.5 Flash", code: "gemini-2.5-flash", providerId: geminiId, contextWindow: 1000000, costPerMillionTokens: 0.15, active: true });
      }
      if (openaiId) {
        await ctx.db.insert("models", { name: "GPT-4o", code: "gpt-4o", providerId: openaiId, contextWindow: 128000, costPerMillionTokens: 5.0, active: true });
      }
    }

    // 6. Create active decision for testing
    const decisionId = await ctx.db.insert("decisions", {
      title: "Lending Assessment Check",
      projectId: projectId,
      promptText: "Assess if applicant ID US-9821 qualifies for a $15,000 credit limit increase. Debt-to-income: 34%, Monthly salary: $6,500, Bureau score: 710.",
      status: "In analysis",
      riskScore: 0,
      consensusScore: 0,
      complianceScore: 100,
      createdById: userId,
      createdAt: Date.now(),
    });

    return { decisionId };
  }
});
