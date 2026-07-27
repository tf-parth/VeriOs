"use client";

import { useSignUp } from "@clerk/nextjs";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AuthLayout } from "@/components/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, MailCheck } from "lucide-react";
import { toast } from "sonner";

export default function VerifyEmailPage() {
  const { isLoaded, signUp, setActive } = useSignUp();
  const [code, setCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const router = useRouter();

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded) return;
    setVerifying(true);

    try {
      const completeSignUp = await signUp.attemptEmailAddressVerification({
        code,
      });

      if (completeSignUp.status === "complete") {
        await setActive({ session: completeSignUp.createdSessionId });
        toast.success("Email verified successfully!");
        router.push("/dashboard");
      } else {
        toast.warning("Verification is incomplete. Please contact support.");
      }
    } catch (err: any) {
      const errorMsg = err.errors?.[0]?.message || "Invalid verification code.";
      toast.error(errorMsg);
    } finally {
      setVerifying(false);
    }
  };

  return (
    <AuthLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="space-y-2 text-center">
          <div className="size-12 rounded-full bg-success/10 text-success flex items-center justify-center mx-auto mb-2">
            <MailCheck className="size-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Verify Email</h1>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Please check your inbox for a verification code and enter it below to activate your account.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleVerify} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="code" className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
              Verification Code
            </Label>
            <Input
              id="code"
              type="text"
              placeholder="123456"
              value={code}
              onChange={(e) => setCode(e.target.value)}
              required
              maxLength={6}
              className="bg-background/50 border-border h-9 text-xs text-center font-mono letter-spacing-lg"
            />
          </div>

          <Button type="submit" className="w-full text-xs font-semibold h-9 mt-2" disabled={verifying}>
            {verifying && <Loader2 className="size-3.5 mr-1.5 animate-spin" />} Verify and Continue
          </Button>
        </form>

        {/* Footer */}
        <div className="text-center text-xs text-muted-foreground">
          Go back to{" "}
          <Link href="/sign-up" className="font-semibold text-primary hover:underline">
            Sign Up
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
