import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ArrowRight, Loader2, MessageCircle } from "lucide-react";
import { motion } from "motion/react";
import { useState } from "react";
import { toast } from "sonner";
import { useInternetIdentity } from "../hooks/useInternetIdentity";
import { useRegister } from "../hooks/useQueries";

export default function AuthScreen() {
  const [displayName, setDisplayName] = useState("");
  const { login, isLoggingIn, identity, isInitializing } =
    useInternetIdentity();
  const registerMutation = useRegister();

  const handleLogin = () => {
    login();
  };

  const handleRegister = async () => {
    const name = displayName.trim();
    if (!name) {
      toast.error("Please enter a display name");
      return;
    }
    try {
      await registerMutation.mutateAsync(name);
      toast.success(`Welcome, ${name}!`);
    } catch {
      toast.error("Failed to register. Please try again.");
    }
  };

  // Once identity exists, show the register step
  const showRegisterStep = !!identity;

  return (
    <div className="min-h-screen w-full flex items-center justify-center bg-background relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div
          className="absolute -top-40 -right-40 w-96 h-96 rounded-full opacity-10"
          style={{
            background:
              "radial-gradient(circle, oklch(0.72 0.16 200), transparent 70%)",
          }}
        />
        <div
          className="absolute -bottom-40 -left-40 w-96 h-96 rounded-full opacity-8"
          style={{
            background:
              "radial-gradient(circle, oklch(0.62 0.19 220), transparent 70%)",
          }}
        />
        {/* Noise overlay */}
        <div
          className="absolute inset-0 opacity-[0.015]"
          style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 512 512' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
          }}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: "easeOut" }}
        className="relative z-10 w-full max-w-sm mx-4"
      >
        {/* Logo / App name */}
        <div className="flex flex-col items-center mb-8">
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            transition={{ delay: 0.1, duration: 0.4 }}
            className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
            style={{
              background:
                "linear-gradient(135deg, oklch(0.62 0.19 220), oklch(0.72 0.16 200))",
              boxShadow:
                "0 8px 32px oklch(0.62 0.19 220 / 0.4), 0 2px 8px oklch(0 0 0 / 0.3)",
            }}
          >
            <MessageCircle className="w-8 h-8 text-white" />
          </motion.div>
          <h1 className="font-display text-3xl font-bold text-foreground tracking-tight">
            Messenger
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Connect with anyone, anywhere
          </p>
        </div>

        {/* Card */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2, duration: 0.4 }}
          className="rounded-2xl border border-border p-6"
          style={{ background: "oklch(var(--card))" }}
        >
          {!identity && !showRegisterStep ? (
            /* Step 1: Login with Internet Identity */
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="font-display font-semibold text-lg text-foreground">
                  Sign in to continue
                </h2>
                <p className="text-muted-foreground text-sm mt-1">
                  Use your Internet Identity to get started
                </p>
              </div>
              <Button
                onClick={handleLogin}
                disabled={isLoggingIn || isInitializing}
                className="w-full h-11 font-semibold"
                data-ocid="auth.submit_button"
              >
                {isLoggingIn ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Connecting…
                  </>
                ) : (
                  <>
                    Sign in
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </div>
          ) : (
            /* Step 2: Choose display name */
            <div className="flex flex-col gap-4">
              <div>
                <h2 className="font-display font-semibold text-lg text-foreground">
                  Set your name
                </h2>
                <p className="text-muted-foreground text-sm mt-1">
                  Choose how others will see you in chats
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="displayName" className="text-sm font-medium">
                  Display name
                </Label>
                <Input
                  id="displayName"
                  placeholder="e.g. Alex Chen"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") void handleRegister();
                  }}
                  disabled={registerMutation.isPending}
                  className="h-11"
                  autoFocus
                  data-ocid="auth.input"
                />
              </div>
              <Button
                onClick={() => void handleRegister()}
                disabled={registerMutation.isPending || !displayName.trim()}
                className="w-full h-11 font-semibold"
                data-ocid="auth.submit_button"
              >
                {registerMutation.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Setting up…
                  </>
                ) : (
                  <>
                    Join Messenger
                    <ArrowRight className="w-4 h-4 ml-2" />
                  </>
                )}
              </Button>
            </div>
          )}
        </motion.div>

        {/* Footer */}
        <p className="text-center text-xs text-muted-foreground mt-6">
          © {new Date().getFullYear()}.{" "}
          <a
            href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(window.location.hostname)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-foreground transition-colors"
          >
            Built with love using caffeine.ai
          </a>
        </p>
      </motion.div>
    </div>
  );
}
