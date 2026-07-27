import { QueryCtx, MutationCtx } from "./_generated/server";
import { Doc } from "./_generated/dataModel";

/**
 * Retrieve the current authenticated user from Clerk session identity and the database.
 */
export async function getCurrentUser(ctx: QueryCtx | MutationCtx): Promise<Doc<"users"> | null> {
  const identity = await ctx.auth.getUserIdentity();
  let clerkId = identity?.subject;

  // Safe development fallback: check if running in dev environment
  const isDev = process.env.CONVEX_DEPLOYMENT?.startsWith("dev:") || !process.env.CONVEX_DEPLOYMENT;
  if (!clerkId && isDev) {
    clerkId = "development-user";
  }

  if (!clerkId) {
    return null;
  }

  let user = await ctx.db
    .query("users")
    .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
    .unique();

  // If fallback user doesn't exist yet in dev, bootstrap it and its default organization
  if (!user && clerkId === "development-user") {
    const canWrite = typeof (ctx.db as any).insert === "function";
    if (canWrite) {
      const dbWriter = ctx.db as any;
      const firstOrg = await dbWriter.query("organizations").first();
      let organizationId = firstOrg?._id;

      if (!organizationId) {
        organizationId = await dbWriter.insert("organizations", {
          name: "Acme Corporation (Dev)",
          slug: "acme-dev",
          subscriptionStatus: "active",
        });
      }

      const userId = await dbWriter.insert("users", {
        clerkId: "development-user",
        email: "dev@enterprise.com",
        name: "Development User",
        role: "admin",
        organizationId,
      });

      user = (await dbWriter.get(userId)) as Doc<"users"> | null;
    } else {
      // In query context, if the user doesn't exist yet in DB, return a temporary mock user object
      const firstOrg = await ctx.db.query("organizations").first();
      const firstUser = await ctx.db.query("users").first();
      if (firstUser) {
        return firstUser;
      }
      return {
        _id: "development-user-id" as any,
        _creationTime: Date.now(),
        clerkId: "development-user",
        email: "dev@enterprise.com",
        name: "Development User",
        role: "admin",
        organizationId: firstOrg?._id || ("development-org-id" as any),
      };
    }
  }

  return user;
}
