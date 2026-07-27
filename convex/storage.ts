import { mutation, query } from "./_generated/server";
import { v } from "convex/values";

/**
 * Generate a secure upload URL for storing attachments (reports, evidence).
 */
export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    return await ctx.storage.generateUploadUrl();
  },
});

/**
 * Save file metadata referencing uploaded storage item.
 */
export const saveFileMetadata = mutation({
  args: {
    decisionId: v.optional(v.id("decisions")),
    fileId: v.string(),
    fileName: v.string(),
    fileType: v.string(),
    fileSize: v.number(),
  },
  handler: async (ctx, args) => {
    return await ctx.db.insert("storage", args);
  },
});

/**
 * Get the public download URL of a stored file.
 */
export const getFileUrl = query({
  args: { fileId: v.string() },
  handler: async (ctx, args) => {
    return await ctx.storage.getUrl(args.fileId);
  },
});
