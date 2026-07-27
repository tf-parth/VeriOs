import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

const isProtectedRoute = createRouteMatcher([
  "/dashboard(.*)",
  "/decision-center(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  const isDev = process.env.NODE_ENV === "development" || !process.env.CLERK_SECRET_KEY;
  if (isDev) {
    return;
  }
  if (isProtectedRoute(req)) {
    await auth.protect();
  }
});

export const config = {
  matcher: [
    // Skip Next.js internals and all static files
    "/((?!_next|[^?]*\\.[^?]+$).*)",
    // Always run for API routes
    "/(api|trpc)(.*)",
  ],
};
