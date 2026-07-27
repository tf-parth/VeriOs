"use client";

import { useSignUp } from "@clerk/nextjs";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AuthLayout } from "@/components/auth-layout";
import { AuthCard, AuthInput, AuthButton } from "@/components/auth-components";
import { Chrome, Github, MailCheck, Shield } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";

// Standard Spring Settings
const SPRING_TRANSITION = {
  type: "spring",
  stiffness: 220,
  damping: 24,
  mass: 0.8,
} as const;

export default function SignUpPage() {
  const { isLoaded, signUp, setActive } = useSignUp();
  const [name, setName] = useState("");
  const [orgName, setOrgName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);

  // Verification state
  const [pendingVerification, setPendingVerification] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [success, setSuccess] = useState(false);

  const router = useRouter();

  const handleEmailSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded) return;

    if (password !== confirmPassword) {
      toast.error("Passwords do not match.");
      return;
    }

    if (!agreed) {
      toast.error("Please accept the Terms and Privacy Policy.");
      return;
    }

    setLoading(true);
    try {
      const parts = name.trim().split(/\s+/);
      const firstName = parts[0] || "";
      const lastName = parts.slice(1).join(" ") || "";

      await signUp.create({
        emailAddress: email,
        password,
        firstName,
        lastName,
        unsafeMetadata: {
          organizationName: orgName,
        },
      });

      // Send verification email
      await signUp.prepareEmailAddressVerification({ strategy: "email_code" });
      setPendingVerification(true);
      toast.success("Verification code sent to your email!");
    } catch (err: any) {
      const errorMsg = err.errors?.[0]?.message || "Sign up failed.";
      toast.error(errorMsg);
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded) return;
    setVerifying(true);

    try {
      const completeSignUp = await signUp.attemptEmailAddressVerification({
        code: verificationCode,
      });

      if (completeSignUp.status === "complete") {
        await setActive({ session: completeSignUp.createdSessionId });
        setSuccess(true);
        toast.success("Account created successfully!");
        // Delay redirect slightly to show verified visual checkmark state
        setTimeout(() => {
          router.push("/dashboard");
        }, 1000);
      } else {
        toast.warning("Verification is incomplete. Contact support.");
        setVerifying(false);
      }
    } catch (err: any) {
      const errorMsg = err.errors?.[0]?.message || "Invalid verification code.";
      toast.error(errorMsg);
      setVerifying(false);
    }
  };

  const handleOAuth = (provider: "oauth_google" | "oauth_github") => {
    if (!isLoaded) return;
    try {
      signUp.authenticateWithRedirect({
        strategy: provider,
        redirectUrl: "/sso-callback",
        redirectUrlComplete: "/dashboard",
      });
    } catch (err: any) {
      toast.error("Social login redirection failed.");
    }
  };

  if (pendingVerification) {
    return (
      <AuthLayout>
        <AuthCard>
          <div className="space-y-6">
            {/* Header */}
            <div className="space-y-2 text-center">
              <motion.div 
                initial={{ scale: 0.8, rotate: -15 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={SPRING_TRANSITION}
                className="size-12 rounded-full bg-success/15 border border-success/30 text-success flex items-center justify-center mx-auto mb-2"
              >
                <MailCheck className="size-6" />
              </motion.div>
              <h1 className="text-xl font-extrabold tracking-tight">Check your email</h1>
              <p className="text-xs text-muted-foreground leading-relaxed font-medium">
                We have sent a verification code to <span className="font-mono text-foreground font-semibold bg-background/50 border border-border/40 px-2 py-0.5 rounded-md">{email}</span>.
              </p>
            </div>

            {/* Form */}
            <form onSubmit={handleVerifyCode} className="space-y-4">
              <AuthInput
                id="code"
                type="text"
                label="Verification Code"
                value={verificationCode}
                onChange={(e) => setVerificationCode(e.target.value)}
                required
                maxLength={6}
                className="text-center font-mono tracking-[0.4em] text-lg font-bold"
              />

              <AuthButton 
                type="submit" 
                loading={verifying}
                success={success}
                className="mt-4"
              >
                Verify Code & Register
              </AuthButton>
            </form>

            {/* Footer back link */}
            <div className="text-center text-xs text-muted-foreground">
              Wrong email address?{" "}
              <button
                type="button"
                onClick={() => setPendingVerification(false)}
                className="font-extrabold text-primary hover:underline"
              >
                Go back
              </button>
            </div>
          </div>
        </AuthCard>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <AuthCard>
        <div className="space-y-6">
          {/* Header */}
          <div className="space-y-1.5">
            <motion.h1 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, ...SPRING_TRANSITION }}
              className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent"
            >
              Create Account
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-xs text-muted-foreground font-medium"
            >
              Verify your credentials to register on VeriOS.
            </motion.p>
          </div>

          {/* Input Form */}
          <form onSubmit={handleEmailSignUp} className="space-y-3">
            <AuthInput
              id="name"
              label="Full Name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />

            <AuthInput
              id="orgName"
              label="Organization Name"
              value={orgName}
              onChange={(e) => setOrgName(e.target.value)}
              required
            />

            <AuthInput
              id="email"
              type="email"
              label="Work Email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <div className="grid grid-cols-2 gap-3">
              <AuthInput
                id="password"
                type="password"
                label="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <AuthInput
                id="confirm"
                type="password"
                label="Confirm"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
              />
            </div>

            {/* T&C checkbox */}
            <div className="flex items-start gap-2 pt-2 select-none">
              <input
                id="terms"
                type="checkbox"
                checked={agreed}
                onChange={(e) => setAgreed(e.target.checked)}
                className="accent-primary rounded size-3.5 border-border bg-background cursor-pointer mt-0.5"
              />
              <label 
                htmlFor="terms" 
                className="text-[10px] font-semibold text-muted-foreground leading-normal cursor-pointer"
              >
                I agree to the <Link href="#" className="text-primary hover:underline">Terms of Service</Link> and <Link href="#" className="text-primary hover:underline">Privacy Policy</Link>
              </label>
            </div>

            {/* Submit button */}
            <AuthButton 
              type="submit" 
              loading={loading}
              className="mt-4"
            >
              Register Workspace
            </AuthButton>

            {/* Dev Mode Bypass Button */}
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                toast.success("Bypassing registration in development mode...");
                router.push("/dashboard");
              }}
              className="w-full h-11 bg-success/15 hover:bg-success/25 text-success border border-success/25 font-extrabold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <Shield className="size-4" />
              Bypass Auth (Dev Mode)
            </motion.button>
          </form>

          {/* Divider */}
          <div className="relative flex items-center justify-center py-2">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full h-[1px] bg-gradient-to-r from-transparent via-border/60 to-transparent" />
            </div>
            <span className="relative px-4 text-[9px] text-muted-foreground font-bold tracking-widest bg-[#0a0c10]/90 rounded-full border border-border/40 uppercase">
              Or register with
            </span>
          </div>

          {/* Social Authentication */}
          <div className="grid grid-cols-2 gap-3">
            <motion.button
              type="button"
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleOAuth("oauth_google")}
              className="h-10 text-xs border border-border/80 bg-background/20 hover:bg-background/40 hover:border-primary/30 rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors group cursor-pointer"
            >
              <Chrome className="size-4 text-muted-foreground group-hover:text-primary transition-colors group-hover:rotate-12 duration-300" />
              <span>Google</span>
            </motion.button>
            <motion.button
              type="button"
              whileHover={{ scale: 1.02, y: -2 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => handleOAuth("oauth_github")}
              className="h-10 text-xs border border-border/80 bg-background/20 hover:bg-background/40 hover:border-primary/30 rounded-xl font-semibold flex items-center justify-center gap-2 transition-colors group cursor-pointer"
            >
              <Github className="size-4 text-muted-foreground group-hover:text-foreground transition-colors group-hover:rotate-12 duration-300" />
              <span>GitHub</span>
            </motion.button>
          </div>

          {/* Footer */}
          <div className="text-center text-xs text-muted-foreground pt-2">
            Already have an account?{" "}
            <Link 
              href="/sign-in" 
              className="font-extrabold text-primary hover:underline hover:text-primary/90 transition-colors"
            >
              Sign In
            </Link>
          </div>
        </div>
      </AuthCard>
    </AuthLayout>
  );
}
