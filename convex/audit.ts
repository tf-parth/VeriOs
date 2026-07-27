import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser } from "./auth";

/**
 * List recent audit logs, mapping actor names from the users table.
 */
export const list = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = args.limit || 50;
    const logs = await ctx.db
      .query("audit_logs")
      .withIndex("by_timestamp")
      .order("desc")
      .take(limit);

    const result = [];
    for (const log of logs) {
      let actor = "System";
      let department = "System";
      if (log.userId) {
        const user = await ctx.db.get(log.userId);
        if (user) {
          actor = user.name;
          department = user.role.toUpperCase(); // e.g. "ADMIN" / "REVIEWER"
        }
      }

      let decisionTitle = undefined;
      let decisionRisk = undefined;
      let decisionStatus = undefined;
      if (log.entityType === "decision" && log.entityId) {
        try {
          const decision = (await ctx.db.get(log.entityId as any)) as any;
          if (decision) {
            decisionTitle = decision.title;
            decisionRisk = decision.riskScore;
            decisionStatus = decision.status;
          }
        } catch (e) {
          // ignore invalid IDs
        }
      }

      result.push({
        ...log,
        actor,
        department,
        decisionTitle,
        decisionRisk,
        decisionStatus,
      });
    }
    return result;
  },
});

/**
 * Write a new entry to the audit log.
 */
export const logEvent = mutation({
  args: {
    action: v.string(),
    details: v.string(),
    entityId: v.optional(v.string()),
    entityType: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    const userId = user?._id;

    return await ctx.db.insert("audit_logs", {
      userId,
      action: args.action,
      details: args.details,
      entityId: args.entityId,
      entityType: args.entityType,
      timestamp: Date.now(),
    });
  },
});

/**
 * Hydrate audit logs for sample workspace activity.
 */
export const bootstrap = mutation({
  args: {},
  handler: async (ctx) => {
    const existing = await ctx.db.query("audit_logs").first();
    if (existing) {
      return [];
    }

    const users = await ctx.db.query("users").collect();
    const admin = users.find((u) => u.role === "admin") || users[0];
    const adminId = admin ? admin._id : undefined;

    const defaultLogs = [
      {
        userId: adminId,
        action: "approve_decision",
        details: "Approved Supplier risk classification decision.",
        entityType: "decision",
        timestamp: Date.now() - 8 * 60 * 1000,
      },
      {
        userId: undefined,
        action: "policy_check_failed",
        details: "Policy engine flagged Credit limit recommendation for demographic-linked affordability score bias.",
        entityType: "decision",
        timestamp: Date.now() - 12 * 60 * 1000,
      },
      {
        userId: undefined,
        action: "analysis_completed",
        details: "Gemini 2.5 Pro completed analysis for Claims fraud triage.",
        entityType: "decision",
        timestamp: Date.now() - 18 * 60 * 1000,
      },
    ];

    const ids = [];
    for (const log of defaultLogs) {
      const id = await ctx.db.insert("audit_logs", log);
      ids.push(id);
    }
    return ids;
  },
});
