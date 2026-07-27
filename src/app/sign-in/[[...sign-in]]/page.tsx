"use client";

import { useSignIn } from "@clerk/nextjs";
import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AuthLayout } from "@/components/auth-layout";
import { AuthCard, AuthInput, AuthButton } from "@/components/auth-components";
import { Chrome, Github, Shield } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";

// Standard Spring Settings
const SPRING_TRANSITION = {
  type: "spring",
  stiffness: 220,
  damping: 24,
  mass: 0.8,
} as const;

export default function SignInPage() {
  const { isLoaded, signIn, setActive } = useSignIn();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const router = useRouter();

  const handleEmailSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isLoaded) return;
    setLoading(true);

    try {
      const result = await signIn.create({
        identifier: email,
        password,
      });
      if (result.status === "complete") {
        await setActive({ session: result.createdSessionId });
        setSuccess(true);
        toast.success("Welcome back!");
        // Small delay to show the success checkmark animation
        setTimeout(() => {
          router.push("/dashboard");
        }, 1000);
      } else {
        toast.warning("Verification or secondary security steps are required.");
      }
    } catch (err: any) {
      const errorMsg = err.errors?.[0]?.message || "Invalid email or password.";
      toast.error(errorMsg);
      setLoading(false);
    }
  };

  const handleOAuth = (provider: "oauth_google" | "oauth_github") => {
    if (!isLoaded) return;
    try {
      signIn.authenticateWithRedirect({
        strategy: provider,
        redirectUrl: "/sso-callback",
        redirectUrlComplete: "/dashboard",
      });
    } catch (err: any) {
      toast.error("Social login redirection failed.");
    }
  };

  return (
    <AuthLayout>
      <AuthCard>
        <div className="space-y-6">
          {/* Card Header */}
          <div className="space-y-1.5">
            <motion.h1 
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1, ...SPRING_TRANSITION }}
              className="text-xl font-extrabold tracking-tight bg-gradient-to-r from-foreground to-foreground/80 bg-clip-text text-transparent"
            >
              Welcome Back
            </motion.h1>
            <motion.p 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.2 }}
              className="text-xs text-muted-foreground font-medium"
            >
              Sign in to continue to VeriOS.
            </motion.p>
          </div>

          {/* Social Authentication buttons */}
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

          {/* Divider */}
          <div className="relative flex items-center justify-center py-2">
            <div className="absolute inset-0 flex items-center">
              <span className="w-full h-[1px] bg-gradient-to-r from-transparent via-border/60 to-transparent" />
            </div>
            <span className="relative px-4 text-[9px] text-muted-foreground font-bold tracking-widest bg-[#0a0c10]/90 rounded-full border border-border/40 uppercase">
              Or continue with
            </span>
          </div>

          {/* Email Password sign-in form */}
          <form onSubmit={handleEmailSignIn} className="space-y-4">
            <AuthInput
              id="email"
              type="email"
              label="Email Address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />

            <div className="space-y-1">
              <AuthInput
                id="password"
                type="password"
                label="Password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
              <div className="flex justify-end pt-1">
                <Link 
                  href="/forgot-password" 
                  className="text-[10px] font-semibold text-primary/80 hover:text-primary transition-colors duration-200"
                >
                  Forgot Password?
                </Link>
              </div>
            </div>

            {/* Remember me check */}
            <div className="flex items-center gap-2 pt-1 select-none">
              <input
                id="remember"
                type="checkbox"
                className="accent-primary rounded size-3.5 border-border bg-background cursor-pointer"
              />
              <label 
                htmlFor="remember" 
                className="text-[10px] font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
              >
                Remember my active session
              </label>
            </div>

            {/* Submit button */}
            <AuthButton 
              type="submit" 
              loading={loading} 
              success={success}
              className="mt-4"
            >
              Authenticate Account
            </AuthButton>

            {/* Dev Mode Bypass Button */}
            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => {
                toast.success("Bypassing authentication in development mode...");
                router.push("/dashboard");
              }}
              className="w-full h-11 bg-success/15 hover:bg-success/25 text-success border border-success/25 font-extrabold rounded-xl text-xs flex items-center justify-center gap-2 cursor-pointer transition-all"
            >
              <Shield className="size-4" />
              Bypass Auth (Dev Mode)
            </motion.button>
          </form>

          {/* Footer */}
          <div className="text-center text-xs text-muted-foreground pt-2">
            Don't have an account?{" "}
            <Link 
              href="/sign-up" 
              className="font-extrabold text-primary hover:underline hover:text-primary/90 transition-colors"
            >
              Create Account
            </Link>
          </div>
        </div>
      </AuthCard>
    </AuthLayout>
  );
}
