/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type * as actions from "../actions.js";
import type * as aiProviderLayer from "../aiProviderLayer.js";
import type * as analytics from "../analytics.js";
import type * as approvals from "../approvals.js";
import type * as audit from "../audit.js";
import type * as auth from "../auth.js";
import type * as consensus from "../consensus.js";
import type * as cron from "../cron.js";
import type * as decisions from "../decisions.js";
import type * as models from "../models.js";
import type * as notifications from "../notifications.js";
import type * as organizations from "../organizations.js";
import type * as policies from "../policies.js";
import type * as projects from "../projects.js";
import type * as prompts from "../prompts.js";
import type * as providers from "../providers.js";
import type * as reports from "../reports.js";
import type * as responses from "../responses.js";
import type * as risk from "../risk.js";
import type * as settings from "../settings.js";
import type * as storage from "../storage.js";
import type * as teams from "../teams.js";
import type * as testing from "../testing.js";
import type * as users from "../users.js";
import type * as violations from "../violations.js";

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";

declare const fullApi: ApiFromModules<{
  actions: typeof actions;
  aiProviderLayer: typeof aiProviderLayer;
  analytics: typeof analytics;
  approvals: typeof approvals;
  audit: typeof audit;
  auth: typeof auth;
  consensus: typeof consensus;
  cron: typeof cron;
  decisions: typeof decisions;
  models: typeof models;
  notifications: typeof notifications;
  organizations: typeof organizations;
  policies: typeof policies;
  projects: typeof projects;
  prompts: typeof prompts;
  providers: typeof providers;
  reports: typeof reports;
  responses: typeof responses;
  risk: typeof risk;
  settings: typeof settings;
  storage: typeof storage;
  teams: typeof teams;
  testing: typeof testing;
  users: typeof users;
  violations: typeof violations;
}>;

/**
 * A utility for referencing Convex functions in your app's public API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;

/**
 * A utility for referencing Convex functions in your app's internal API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = internal.myModule.myFunction;
 * ```
 */
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;

export declare const components: {};
