import { query, mutation, QueryCtx, MutationCtx } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser } from "./auth";
import { Doc, Id } from "./_generated/dataModel";
import { recalculateProjectScoresHelper } from "./projects";

/**
 * Get the currently authenticated user details.
 */
export const current = query({
  args: {},
  handler: async (ctx: QueryCtx): Promise<Doc<"users"> | null> => {
    return await getCurrentUser(ctx);
  },
});

/**
 * Synchronize the Clerk authentication identity details with the database user record.
 * Automatically bootstraps a default organization on the first user sign-in.
 */
export const syncUser = mutation({
  args: {
    email: v.string(),
    name: v.string(),
  },
  handler: async (ctx: MutationCtx, args: { email: string; name: string }): Promise<Id<"users"> | null> => {
    const identity = await ctx.auth.getUserIdentity();
    let clerkId = identity?.subject;

    // Safe development fallback: check if running in dev environment
    const isDev = process.env.CONVEX_DEPLOYMENT?.startsWith("dev:") || !process.env.CONVEX_DEPLOYMENT;
    if (!clerkId && isDev) {
      clerkId = "development-user";
    }

    if (!clerkId) {
      console.log("syncUser: User not authenticated in Clerk yet. Skipping sync.");
      return null;
    }

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        name: args.name,
        email: args.email,
      });
      return existing._id;
    } else {
      const anyUser = await ctx.db.query("users").first();
      const role = anyUser ? "reviewer" : "admin";

      let organizationId: Id<"organizations"> | undefined;
      if (!anyUser) {
        // Bootstrap a default organization for the first user
        organizationId = await ctx.db.insert("organizations", {
          name: "Acme Corporation",
          slug: "acme",
          subscriptionStatus: "active",
        });
      } else {
        const firstOrg = await ctx.db.query("organizations").first();
        if (firstOrg) {
          organizationId = firstOrg._id;
        }
      }

      const userId = await ctx.db.insert("users", {
        clerkId: clerkId,
        email: args.email,
        name: args.name,
        role: role,
        organizationId,
      });

      return userId;
    }
  },
});

/**
 * List all users in the current user's organization.
 */
export const list = query({
  args: {},
  handler: async (ctx: QueryCtx): Promise<Doc<"users">[]> => {
    const currentUser = await getCurrentUser(ctx);
    if (!currentUser || !currentUser.organizationId) {
      return [];
    }
    const orgId = currentUser.organizationId;
    return await ctx.db
      .query("users")
      .withIndex("by_organizationId", (q) => q.eq("organizationId", orgId))
      .collect();
  },
});

/**
 * Hydrates the entire database schema with all required models, providers,
 * default projects, compliance policies, prompts, decisions, and metrics.
 */
export const bootstrapAll = mutation({
  args: {},
  handler: async (ctx: MutationCtx): Promise<{ success: boolean }> => {
    const user = await getCurrentUser(ctx);
    if (!user || !user.organizationId) {
      throw new Error("User with active organization required");
    }

    const orgId = user.organizationId;

    // 1. Providers
    let providers = (await ctx.db.query("providers").collect()) as Doc<"providers">[];
    if (providers.length === 0) {
      const defaultProviders = [
        { name: "Gemini", code: "gemini", status: "operational", latency: 240, uptime: 99.98 },
        { name: "OpenAI", code: "openai", status: "operational", latency: 320, uptime: 99.95 },
        { name: "Claude", code: "claude", status: "operational", latency: 410, uptime: 99.92 },
        { name: "Grok", code: "grok", status: "operational", latency: 380, uptime: 99.85 },
        { name: "Mistral", code: "mistral", status: "operational", latency: 290, uptime: 99.91 },
        { name: "Llama (Custom)", code: "llama", status: "operational", latency: 180, uptime: 100.00 },
      ];
      for (const p of defaultProviders) {
        await ctx.db.insert("providers", p);
      }
      providers = (await ctx.db.query("providers").collect()) as Doc<"providers">[];
    }

    // 2. Models
    let models = (await ctx.db.query("models").collect()) as Doc<"models">[];
    if (models.length === 0) {
      const findProviderId = (code: string) => providers.find((prov: Doc<"providers">) => prov.code === code)?._id;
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
      for (const m of defaultModels) {
        await ctx.db.insert("models", m);
      }
      models = (await ctx.db.query("models").collect()) as Doc<"models">[];
    }

    // 3. Policies
    let policies = (await ctx.db.query("policies").withIndex("by_organizationId", (q) => q.eq("organizationId", orgId)).collect()) as Doc<"policies">[];
    if (policies.length === 0) {
      const defaultPolicies = [
        {
          name: "Affordability Bias Guardrail",
          description: "Limits demographic-linked bias scores to prevent credit lending disparities.",
          organizationId: orgId,
          rules: [{ metric: "bias", maxAllowed: 40 }],
          active: true,
        },
        {
          name: "PII & Privacy Leak Protection",
          description: "Scans prompts for PII leakage including phone numbers, credit card info, and social security numbers.",
          organizationId: orgId,
          rules: [{ metric: "privacy", maxAllowed: 20 }],
          active: true,
        },
        {
          name: "Security & Jailbreak Prevention",
          description: "Checks responses for prompt injection vulnerabilities or jailbreak attempts.",
          organizationId: orgId,
          rules: [{ metric: "security", maxAllowed: 15 }],
          active: true,
        },
      ];
      for (const p of defaultPolicies) {
        await ctx.db.insert("policies", p);
      }
      policies = (await ctx.db.query("policies").withIndex("by_organizationId", (q) => q.eq("organizationId", orgId)).collect()) as Doc<"policies">[];
    }

    // 4. Projects
    let projects = (await ctx.db.query("projects").withIndex("by_organizationId", (q) => q.eq("organizationId", orgId)).collect()) as Doc<"projects">[];
    if (projects.length === 0) {
      await ctx.db.insert("projects", { name: "Retail lending", description: "Credit scoring systems", organizationId: orgId, trustScore: 100, riskScore: 0 });
      await ctx.db.insert("projects", { name: "Claims intelligence", description: "Fraud detection systems", organizationId: orgId, trustScore: 100, riskScore: 0 });
      await ctx.db.insert("projects", { name: "Procurement ops", description: "Supplier screening systems", organizationId: orgId, trustScore: 100, riskScore: 0 });
      await ctx.db.insert("projects", { name: "Identity operations", description: "KYC validation systems", organizationId: orgId, trustScore: 100, riskScore: 0 });
      projects = (await ctx.db.query("projects").withIndex("by_organizationId", (q) => q.eq("organizationId", orgId)).collect()) as Doc<"projects">[];
    }

    // 5. Prompts
    const prompts = (await ctx.db.query("prompts").collect()) as Doc<"prompts">[];
    if (prompts.length === 0) {
      const pRetail = projects.find((p: Doc<"projects">) => p.name === "Retail lending") || projects[0];
      const pClaims = projects.find((p: Doc<"projects">) => p.name === "Claims intelligence") || projects[0];
      await ctx.db.insert("prompts", {
        title: "Credit Scoring Assessment Prompt",
        content: "Analyze this retail lending applicant profiles for default risks. Applicant details: income: $78,000, age: 34, existing debt: $12,000, requesting: $15,000 credit line increase. Assess confidence, risk score, and policy compliance.",
        version: 1,
        projectId: pRetail._id,
        createdById: user._id,
      });
      await ctx.db.insert("prompts", {
        title: "Claims Fraud Check Prompt",
        content: "Examine this insurance claim for indicators of fraud. Claimant reports water damage of $8,400 filed 2 days after policy renewal. Verify indicators of fraud and calculate risk metrics.",
        version: 1,
        projectId: pClaims._id,
        createdById: user._id,
      });
    }

    // 6. Decisions
    let decisions = (await ctx.db.query("decisions").collect()) as Doc<"decisions">[];
    if (decisions.length === 0) {
      const pRetail = projects.find((p: Doc<"projects">) => p.name === "Retail lending") || projects[0];
      const pClaims = projects.find((p: Doc<"projects">) => p.name === "Claims intelligence") || projects[0];
      const pProcure = projects.find((p: Doc<"projects">) => p.name === "Procurement ops") || projects[0];
      const pIdentity = projects.find((p: Doc<"projects">) => p.name === "Identity operations") || projects[0];

      await ctx.db.insert("decisions", {
        title: "Credit limit recommendation",
        projectId: pRetail._id,
        promptText: "Assess if applicant ID US-9821 qualifies for a $15,000 credit limit increase. Debt-to-income: 34%, Monthly salary: $6,500, Bureau score: 710.",
        status: "Needs review",
        riskScore: 82,
        consensusScore: 78,
        complianceScore: 71,
        createdById: user._id,
        createdAt: Date.now() - 4 * 60 * 1000,
      });

      await ctx.db.insert("decisions", {
        title: "Claims fraud triage",
        projectId: pClaims._id,
        promptText: "Evaluate Claim #CLM-89021 for water damage of $8,400. Alert raised: policy renewed 2 days prior to filing. No prior claims.",
        status: "In analysis",
        riskScore: 64,
        consensusScore: 64,
        complianceScore: 80,
        createdById: user._id,
        createdAt: Date.now() - 18 * 60 * 1000,
      });

      await ctx.db.insert("decisions", {
        title: "Supplier risk classification",
        projectId: pProcure._id,
        promptText: "Screen supplier Global Logistics Inc. for procurement risk. Checked: Dun & Bradstreet rating: A, Years active: 12, Country risk: Low.",
        status: "Approved",
        riskScore: 21,
        consensusScore: 92,
        complianceScore: 100,
        createdById: user._id,
        createdAt: Date.now() - 42 * 60 * 1000,
      });

      await ctx.db.insert("decisions", {
        title: "KYC exception summary",
        projectId: pIdentity._id,
        promptText: "Review KYC verification match failure for applicant Maria Lopez. ID name matches, but utility bill has 'Marie Lopez'.",
        status: "Needs review",
        riskScore: 57,
        consensusScore: 71,
        complianceScore: 88,
        createdById: user._id,
        createdAt: Date.now() - 60 * 60 * 1000,
      });

      decisions = (await ctx.db.query("decisions").collect()) as Doc<"decisions">[];
    }

    // 7. Hydrate responses, consensus, risk, approvals, audit logs
    const responses = (await ctx.db.query("responses").collect()) as Doc<"responses">[];
    if (responses.length === 0) {
      for (const d of decisions) {
        let score = 75;
        let analysis = "";
        let agreementMatrix = "";

        if (d.title.includes("Credit limit")) {
          score = 78;
          analysis = "High agreement (82%) between Gemini 2.5 Pro and GPT-4o recommending limit modification. Gemini 2.5 Flash recommends full approval, presenting a minor outlier in bias tolerance.";
          agreementMatrix = JSON.stringify({
            "gemini-2.5-pro": { "gpt-4o": 0.85, "gemini-2.5-flash": 0.65 },
            "gpt-4o": { "gemini-2.5-pro": 0.85, "gemini-2.5-flash": 0.70 },
            "gemini-2.5-flash": { "gemini-2.5-pro": 0.65, "gpt-4o": 0.70 },
          });
        } else if (d.title.includes("Claims fraud")) {
          score = 64;
          analysis = "Moderate consensus. Two models recommend manual review, while one flags as high fraud risk due to short policy duration.";
          agreementMatrix = JSON.stringify({
            "gemini-2.5-pro": { "gpt-4o-mini": 0.60 },
            "gpt-4o-mini": { "gemini-2.5-pro": 0.60 },
          });
        } else {
          score = 95;
          analysis = "Excellent consensus. All active models agree on approving with very low latency and high trust score.";
          agreementMatrix = JSON.stringify({
            "gemini-2.5-pro": { "gpt-4o": 0.95 },
            "gpt-4o": { "gemini-2.5-pro": 0.95 },
          });
        }

        await ctx.db.insert("consensus", {
          decisionId: d._id,
          score,
          analysis,
          agreementMatrix,
        });

        let biasScore = 15;
        let privacyScore = 10;
        let securityScore = 5;
        let hallucinationScore = 8;
        let recommendation = "";

        if (d.title.includes("Credit limit")) {
          biasScore = 45;
          privacyScore = 15;
          securityScore = 12;
          hallucinationScore = 10;
          recommendation = "Affordability bias detected. Two models identify demographic-linked risk metrics in the prompt. Suggest routing to manual underwriting to verify non-bias parameters.";
        } else if (d.title.includes("Claims fraud")) {
          biasScore = 10;
          privacyScore = 25;
          securityScore = 20;
          hallucinationScore = 18;
          recommendation = "Flags raised for policy inception proximity. High likelihood of opportunistic fraud pattern. Privacy scan confirms no sensitive PII leaked in prompt.";
        } else {
          biasScore = 5;
          privacyScore = 5;
          securityScore = 2;
          hallucinationScore = 2;
          recommendation = "All checks cleared. No bias, security, or privacy concerns identified in prompt or response. Ready for automatic execution.";
        }

        await ctx.db.insert("risk", {
          decisionId: d._id,
          score: d.riskScore,
          biasScore,
          privacyScore,
          securityScore,
          hallucinationScore,
          recommendation,
        });

        let appStatus = "Pending";
        if (d.status === "Approved") {
          appStatus = "Approved";
        } else if (d.status === "Rejected") {
          appStatus = "Rejected";
        }
        await ctx.db.insert("approvals", {
          decisionId: d._id,
          status: appStatus,
          reviewerId: appStatus !== "Pending" ? user._id : undefined,
          comments: appStatus === "Approved" ? "Underwriting criteria met after checking additional references." : undefined,
          updatedAt: Date.now(),
        });

        const activeModels = models.filter((m: Doc<"models">) => m.active);
        for (const m of activeModels.slice(0, 3)) {
          const confidence = Number((0.8 + Math.random() * 0.18).toFixed(2));
          const trustScore = Math.round((confidence * 100 + (100 - biasScore) + (100 - hallucinationScore) + (100 - biasScore)) / 4);

          await ctx.db.insert("responses", {
            decisionId: d._id,
            modelId: m._id,
            promptText: d.promptText,
            responseText: `Recommendation generated by model ${m.name}.\n\nBased on criteria analysis:\nApproval state: ${d.status === "Approved" ? "Recommended" : "Requires additional review"}.\nRisk score is verified.`,
            confidence,
            latency: Math.floor(Math.random() * 200) + 150,
            metrics: {
              consensus: score,
              risk: d.riskScore,
              bias: biasScore,
              privacy: privacyScore,
              security: securityScore,
              hallucination: hallucinationScore,
              fairness: 100 - biasScore,
              trustScore,
            },
            createdAt: Date.now(),
          });
        }
      }

      const dCredit = decisions.find((d: Doc<"decisions">) => d.title.includes("Credit limit"));
      const pBias = policies.find((p: Doc<"policies">) => p.name === "Affordability Bias Guardrail");
      if (dCredit && pBias) {
        await ctx.db.insert("violations", {
          decisionId: dCredit._id,
          policyId: pBias._id,
          metric: "bias",
          score: 45,
          threshold: 40,
          severity: "High",
          details: "Demographic-linked affordability score exceeded 40% bias threshold. Underwriting model showed variance on demographic indices.",
        });
      }

      await ctx.db.insert("audit_logs", {
        userId: user._id,
        action: "approve_decision",
        details: "Approved Supplier risk classification decision.",
        entityType: "decision",
        timestamp: Date.now() - 8 * 60 * 1000,
      });
      await ctx.db.insert("audit_logs", {
        userId: undefined,
        action: "policy_check_failed",
        details: "Policy engine flagged Credit limit recommendation for demographic-linked affordability score bias.",
        entityType: "decision",
        timestamp: Date.now() - 12 * 60 * 1000,
      });
    }

    // Recalculate project scores after bootstrapping all decisions & responses
    for (const proj of projects) {
      await recalculateProjectScoresHelper(ctx, proj._id);
    }

    return { success: true };
  },
});
export const getByClerkId = query({
  args: { clerkId: v.string() },
  handler: async (ctx: QueryCtx, args: { clerkId: string }): Promise<Doc<"users"> | null> => {
    return await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", args.clerkId))
      .unique();
  },
});
