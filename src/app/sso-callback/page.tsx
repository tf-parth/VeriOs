"use client";

import { AuthenticateWithRedirectCallback } from "@clerk/nextjs";

export default function SSOCallbackPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center text-foreground p-6">
      <div className="space-y-4 text-center">
        <div className="size-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs text-muted-foreground">Propagating security handshake session, please wait...</p>
      </div>
      <AuthenticateWithRedirectCallback />
    </div>
  );
}
