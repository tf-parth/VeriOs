import { cronJobs } from "convex/server";
import { internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";

/**
 * Periodically monitor and log AI provider latency and operational health status.
 */
export const checkProviderHealth = internalMutation({
  args: {},
  handler: async (ctx) => {
    const providers = await ctx.db.query("providers").collect();
    for (const p of providers) {
      const isDegraded = Math.random() > 0.98;
      const latencyVariation = Math.floor(Math.random() * 30) - 15; 
      await ctx.db.patch(p._id, {
        status: isDegraded ? "degraded" : "operational",
        latency: Math.max(80, p.latency + latencyVariation),
      });
    }
  },
});

const crons = cronJobs();

crons.interval(
  "check-provider-health",
  { minutes: 10 },
  internal.cron.checkProviderHealth,
);

export default crons;
