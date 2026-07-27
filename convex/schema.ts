import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    email: v.string(),
    name: v.string(),
    role: v.string(), // "admin", "reviewer", "member"
    organizationId: v.optional(v.id("organizations")),
  })
    .index("by_clerkId", ["clerkId"])
    .index("by_organizationId", ["organizationId"]),

  organizations: defineTable({
    name: v.string(),
    slug: v.string(),
    domain: v.optional(v.string()),
    subscriptionStatus: v.string(),
  }).index("by_slug", ["slug"]),

  teams: defineTable({
    name: v.string(),
    organizationId: v.id("organizations"),
  }).index("by_organizationId", ["organizationId"]),

  projects: defineTable({
    name: v.string(),
    description: v.optional(v.string()),
    organizationId: v.id("organizations"),
    teamId: v.optional(v.id("teams")),
    trustScore: v.optional(v.number()),
    riskScore: v.optional(v.number()),
  }).index("by_organizationId", ["organizationId"]),

  providers: defineTable({
    name: v.string(), // e.g. "Gemini", "OpenAI"
    code: v.string(), // e.g. "gemini", "openai"
    status: v.string(), // "operational", "degraded", "down"
    latency: v.number(), // in ms
    uptime: v.number(), // e.g. 99.98
  }).index("by_code", ["code"]),

  models: defineTable({
    name: v.string(),
    code: v.string(),
    providerId: v.id("providers"),
    contextWindow: v.number(),
    costPerMillionTokens: v.number(),
    active: v.boolean(),
  }).index("by_code", ["code"]),

  prompts: defineTable({
    title: v.string(),
    content: v.string(),
    version: v.number(),
    projectId: v.id("projects"),
    createdById: v.id("users"),
  }).index("by_projectId", ["projectId"]),

  decisions: defineTable({
    title: v.string(),
    projectId: v.id("projects"),
    promptId: v.optional(v.id("prompts")),
    promptText: v.string(),
    status: v.string(), // "In analysis", "Needs review", "Approved", "Rejected"
    riskScore: v.number(),
    consensusScore: v.number(),
    complianceScore: v.number(),
    createdById: v.id("users"),
    createdAt: v.number(),
    finalResponse: v.optional(v.string()),
    completedAt: v.optional(v.number()),
  }).index("by_projectId", ["projectId"]),

  responses: defineTable({
    decisionId: v.id("decisions"),
    modelId: v.id("models"),
    promptText: v.string(),
    responseText: v.string(),
    confidence: v.number(),
    latency: v.number(), // ms
    metrics: v.object({
      consensus: v.number(),
      risk: v.number(),
      bias: v.number(),
      privacy: v.number(),
      security: v.number(),
      hallucination: v.number(),
      fairness: v.number(),
      trustScore: v.number(),
    }),
    createdAt: v.number(),
  }).index("by_decisionId", ["decisionId"]),

  consensus: defineTable({
    decisionId: v.id("decisions"),
    score: v.number(),
    analysis: v.string(),
    agreementMatrix: v.string(), // JSON string representing agreement between pairs of models
  }).index("by_decisionId", ["decisionId"]),

  risk: defineTable({
    decisionId: v.id("decisions"),
    score: v.number(),
    biasScore: v.number(),
    privacyScore: v.number(),
    securityScore: v.number(),
    hallucinationScore: v.number(),
    recommendation: v.string(),
  }).index("by_decisionId", ["decisionId"]),

  policies: defineTable({
    name: v.string(),
    description: v.string(),
    organizationId: v.id("organizations"),
    rules: v.array(v.object({
      metric: v.string(), // "bias", "risk", "privacy", "security", "hallucination"
      maxAllowed: v.number(),
    })),
    active: v.boolean(),
  }).index("by_organizationId", ["organizationId"]),

  violations: defineTable({
    decisionId: v.id("decisions"),
    policyId: v.id("policies"),
    metric: v.string(),
    score: v.number(),
    threshold: v.number(),
    severity: v.string(), // "Low", "Medium", "High"
    details: v.string(),
  }).index("by_decisionId", ["decisionId"]),

  approvals: defineTable({
    decisionId: v.id("decisions"),
    status: v.string(), // "Pending", "Approved", "Rejected"
    reviewerId: v.optional(v.id("users")),
    comments: v.optional(v.string()),
    updatedAt: v.number(),
  }).index("by_decisionId", ["decisionId"]),

  audit_logs: defineTable({
    userId: v.optional(v.id("users")),
    action: v.string(),
    details: v.string(),
    entityId: v.optional(v.string()),
    entityType: v.optional(v.string()),
    timestamp: v.number(),
  }).index("by_timestamp", ["timestamp"]),

  analytics: defineTable({
    organizationId: v.id("organizations"),
    metricType: v.string(), // "decision_volume", "avg_risk", "compliance_score"
    value: v.number(),
    timestamp: v.number(),
  }).index("by_organizationId_and_type", ["organizationId", "metricType"]),

  reports: defineTable({
    name: v.string(),
    projectId: v.id("projects"),
    generatedById: v.id("users"),
    url: v.string(), // storage ID
    createdAt: v.number(),
  }).index("by_projectId", ["projectId"]),

  notifications: defineTable({
    userId: v.id("users"),
    title: v.string(),
    message: v.string(),
    read: v.boolean(),
    type: v.string(), // "approval_required", "policy_violation"
    createdAt: v.number(),
  }).index("by_userId", ["userId"]),

  storage: defineTable({
    decisionId: v.optional(v.id("decisions")),
    fileId: v.string(),
    fileName: v.string(),
    fileType: v.string(),
    fileSize: v.number(),
  }).index("by_decisionId", ["decisionId"]),

  settings: defineTable({
    organizationId: v.id("organizations"),
    config: v.object({
      defaultModels: v.array(v.string()),
      autoApproveThreshold: v.number(),
      notifyOnViolation: v.boolean(),
      geminiApiKey: v.optional(v.string()),
      openaiApiKey: v.optional(v.string()),
      claudeApiKey: v.optional(v.string()),
    }),
  }).index("by_organizationId", ["organizationId"]),
});
