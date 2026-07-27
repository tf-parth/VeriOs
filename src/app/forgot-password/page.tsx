"use client";

import { useSignIn } from "@clerk/nextjs";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AuthLayout } from "@/components/auth-layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, KeyRound, MailCheck } from "lucide-react";
import { toast } from "sonner";

export default function ForgotPasswordPage() {
  const { isLoaded, signIn, setActive } = useSignIn();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  // Reset steps state
  const [pendingVerification, setPendingVerification] = useState(false);
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [verifying, setVerifying] = useState(false);

  const router = useRouter();

  const handleRequestReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded) return;
    setLoading(true);

    try {
      await signIn.create({
        strategy: "reset_password_email_code",
        identifier: email,
      });
      setPendingVerification(true);
      toast.success("Password reset code sent to your email!");
    } catch (err: any) {
      const errorMsg = err.errors?.[0]?.message || "Could not request password reset.";
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyReset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded) return;

    if (newPassword !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    setVerifying(true);
    try {
      const result = await signIn.attemptFirstFactor({
        strategy: "reset_password_email_code",
        code,
        password: newPassword,
      });

      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId });
        toast.success("Password reset successfully! Logged in.");
        router.push("/dashboard");
      } else {
        toast.warning("Verification is incomplete. Contact support.");
      }
    } catch (err: any) {
      const errorMsg = err.errors?.[0]?.message || "Failed to reset password. Check the code.";
      toast.error(errorMsg);
    } finally {
      setVerifying(false);
    }
  };

  if (pendingVerification) {
    return (
      <AuthLayout>
        <div className="space-y-6">
          {/* Header */}
          <div className="space-y-2 text-center">
            <div className="size-12 rounded-full bg-success/10 text-success flex items-center justify-center mx-auto mb-2">
              <MailCheck className="size-6" />
            </div>
            <h1 className="text-xl font-bold tracking-tight">Check your email</h1>
            <p className="text-xs text-muted-foreground leading-relaxed">
              We have sent a reset code to <span className="font-mono text-foreground font-semibold">{email}</span>. Enter it below to define your new credentials.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleVerifyReset} className="space-y-3">
            <div className="space-y-1.5">
              <Label htmlFor="code" className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                Reset Code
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

            <div className="space-y-1.5">
              <Label htmlFor="password" className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                New Password
              </Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                className="bg-background/50 border-border h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="confirm" className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
                Confirm Password
              </Label>
              <Input
                id="confirm"
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                className="bg-background/50 border-border h-9 text-xs"
              />
            </div>

            <Button type="submit" className="w-full text-xs font-semibold h-9 mt-2" disabled={verifying}>
              {verifying && <Loader2 className="size-3.5 mr-1.5 animate-spin" />} Reset Password
            </Button>
          </form>

          {/* Footer link */}
          <div className="text-center text-xs text-muted-foreground">
            Didn't get the code?{" "}
            <button
              onClick={() => setPendingVerification(false)}
              className="font-semibold text-primary hover:underline"
            >
              Request again
            </button>
          </div>
        </div>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="space-y-2 text-center">
          <div className="size-12 rounded-full bg-primary/10 text-primary flex items-center justify-center mx-auto mb-2">
            <KeyRound className="size-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tight">Forgot Password</h1>
          <p className="text-xs text-muted-foreground leading-relaxed">
            Enter your work email address below and we will send you a secure code to reset your account credentials.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleRequestReset} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="email" className="text-[10px] uppercase font-bold text-muted-foreground tracking-wider">
              Email Address
            </Label>
            <Input
              id="email"
              type="email"
              placeholder="name@company.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="bg-background/50 border-border h-9 text-xs"
            />
          </div>

          <Button type="submit" className="w-full text-xs font-semibold h-9 mt-2" disabled={loading}>
            {loading && <Loader2 className="size-3.5 mr-1.5 animate-spin" />} Send Reset Link
          </Button>
        </form>

        {/* Footer back link */}
        <div className="text-center text-xs text-muted-foreground">
          Back to{" "}
          <Link href="/sign-in" className="font-semibold text-primary hover:underline">
            Sign In
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
