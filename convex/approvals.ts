import { query, mutation } from "./_generated/server";
import { v } from "convex/values";
import { getCurrentUser } from "./auth";

/**
 * Get the approval workflow status for a decision.
 */
export const getByDecision = query({
  args: { decisionId: v.id("decisions") },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("approvals")
      .withIndex("by_decisionId", (q) => q.eq("decisionId", args.decisionId))
      .unique();
  },
});

/**
 * Submit a decision for manager approval.
 */
export const submitApproval = mutation({
  args: { decisionId: v.id("decisions") },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("approvals")
      .withIndex("by_decisionId", (q) => q.eq("decisionId", args.decisionId))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        status: "Pending",
        updatedAt: Date.now(),
      });
    } else {
      await ctx.db.insert("approvals", {
        decisionId: args.decisionId,
        status: "Pending",
        updatedAt: Date.now(),
      });
    }

    await ctx.db.patch(args.decisionId, { status: "Needs review" });
    return args.decisionId;
  },
});

/**
 * Approve a decision and audit-log the action.
 */
export const approveDecision = mutation({
  args: { decisionId: v.id("decisions"), comments: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) {
      throw new Error("Unauthenticated");
    }

    const existing = await ctx.db
      .query("approvals")
      .withIndex("by_decisionId", (q) => q.eq("decisionId", args.decisionId))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        status: "Approved",
        reviewerId: user._id,
        comments: args.comments,
        updatedAt: Date.now(),
      });
    } else {
      await ctx.db.insert("approvals", {
        decisionId: args.decisionId,
        status: "Approved",
        reviewerId: user._id,
        comments: args.comments,
        updatedAt: Date.now(),
      });
    }

    await ctx.db.patch(args.decisionId, { status: "Approved" });

    // Log event in audit trail
    await ctx.db.insert("audit_logs", {
      userId: user._id,
      action: "approve_decision",
      details: `Approved decision: "${args.decisionId}"`,
      entityId: args.decisionId,
      entityType: "decision",
      timestamp: Date.now(),
    });

    return args.decisionId;
  },
});

/**
 * Reject a decision and audit-log the action.
 */
export const rejectDecision = mutation({
  args: { decisionId: v.id("decisions"), comments: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const user = await getCurrentUser(ctx);
    if (!user) {
      throw new Error("Unauthenticated");
    }

    const existing = await ctx.db
      .query("approvals")
      .withIndex("by_decisionId", (q) => q.eq("decisionId", args.decisionId))
      .unique();

    if (existing) {
      await ctx.db.patch(existing._id, {
        status: "Rejected",
        reviewerId: user._id,
        comments: args.comments,
        updatedAt: Date.now(),
      });
    } else {
      await ctx.db.insert("approvals", {
        decisionId: args.decisionId,
        status: "Rejected",
        reviewerId: user._id,
        comments: args.comments,
        updatedAt: Date.now(),
      });
    }

    await ctx.db.patch(args.decisionId, { status: "Rejected" });

    // Log event in audit trail
    await ctx.db.insert("audit_logs", {
      userId: user._id,
      action: "reject_decision",
      details: `Rejected decision: "${args.decisionId}"`,
      entityId: args.decisionId,
      entityType: "decision",
      timestamp: Date.now(),
    });

    return args.decisionId;
  },
});

/**
 * Bootstrap mock approval records.
 */
export const bootstrap = mutation({
  args: { decisionId: v.id("decisions") },
  handler: async (ctx, args) => {
    const decision = await ctx.db.get(args.decisionId);
    if (!decision) return null;

    let status = "Pending";
    if (decision.status === "Approved") {
      status = "Approved";
    } else if (decision.status === "Rejected") {
      status = "Rejected";
    }

    const users = await ctx.db.query("users").collect();
    const reviewerId = users.length > 0 ? users[0]._id : undefined;

    return await ctx.db.insert("approvals", {
      decisionId: args.decisionId,
      status,
      reviewerId: status !== "Pending" ? reviewerId : undefined,
      comments: status === "Approved" ? "Underwriting criteria met after checking additional references." : undefined,
      updatedAt: Date.now(),
    });
  },
});
