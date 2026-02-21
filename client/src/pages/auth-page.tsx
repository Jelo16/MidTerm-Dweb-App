import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { GraduationCap, Eye, EyeOff, CheckCircle2, ArrowLeft, Loader2 } from "lucide-react";
import { useAuth, useLogin, useRegister, useForgotPassword, useResetPassword } from "@/hooks/use-auth";
import { Redirect } from "wouter";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

type AuthView = "login" | "register" | "forgot" | "reset";

export default function AuthPage() {
  const { user, isLoading } = useAuth();
  const [view, setView] = useState<AuthView>("login");
  const [resetToken, setResetToken] = useState("");

  if (!isLoading && user) {
    return <Redirect to="/" />;
  }

  return (
    <div className="min-h-screen grid lg:grid-cols-2" data-testid="page-auth">
      <div className="bg-primary relative overflow-hidden hidden lg:flex flex-col p-12 text-primary-foreground">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1517842645767-c639042777db?auto=format&fit=crop&q=80')] bg-cover bg-center opacity-10 mix-blend-overlay"></div>
        
        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-12">
            <div className="w-10 h-10 rounded-xl bg-white/20 flex items-center justify-center backdrop-blur-sm">
              <GraduationCap className="w-6 h-6" />
            </div>
            <span className="text-xl font-bold tracking-tight">AcadEase</span>
          </div>
          
          <div className="mt-auto space-y-6">
            <h1 className="text-5xl font-extrabold leading-tight">
              Study Smarter,<br/>Not Harder.
            </h1>
            <p className="text-lg text-primary-foreground/80 max-w-md leading-relaxed">
              The AI-powered student assistant that organizes your files, plans your schedule, and coaches you to better grades.
            </p>
            
            <div className="space-y-3 pt-4">
              {['Intelligent Assignment Coach', 'Auto Study Planner', 'Exam Generator', 'Module Reviewer'].map((feat, i) => (
                <div key={i} className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-accent" />
                  <span className="font-medium">{feat}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="flex items-center justify-center p-8 bg-background">
        <div className="w-full max-w-md">
          {view === "login" && (
            <LoginForm 
              onSwitchToRegister={() => setView("register")} 
              onSwitchToForgot={() => setView("forgot")}
            />
          )}
          {view === "register" && (
            <RegisterForm onSwitchToLogin={() => setView("login")} />
          )}
          {view === "forgot" && (
            <ForgotPasswordForm 
              onSwitchToLogin={() => setView("login")}
              onTokenReceived={(token) => { setResetToken(token); setView("reset"); }}
            />
          )}
          {view === "reset" && (
            <ResetPasswordForm 
              token={resetToken}
              onSwitchToLogin={() => setView("login")}
            />
          )}
        </div>
      </div>
    </div>
  );
}

function LoginForm({ onSwitchToRegister, onSwitchToForgot }: { onSwitchToRegister: () => void; onSwitchToForgot: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const loginMutation = useLogin();
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    loginMutation.mutate({ email, password, rememberMe }, {
      onError: (err) => {
        toast({ title: "Login Failed", description: err.message, variant: "destructive" });
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="text-center lg:text-left">
        <div className="flex items-center gap-3 mb-4 lg:hidden justify-center">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground">
            <GraduationCap className="w-6 h-6" />
          </div>
          <span className="text-xl font-bold tracking-tight">AcadEase</span>
        </div>
        <h2 className="text-3xl font-bold tracking-tight" data-testid="text-login-title">Welcome Back</h2>
        <p className="text-muted-foreground mt-2">Sign in to access your student dashboard.</p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="login-email">Email</Label>
              <Input 
                id="login-email"
                type="email" 
                placeholder="you@example.com" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)}
                required
                data-testid="input-login-email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="login-password">Password</Label>
              <div className="relative">
                <Input 
                  id="login-password"
                  type={showPassword ? "text" : "password"} 
                  placeholder="Enter your password" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  data-testid="input-login-password"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full"
                  onClick={() => setShowPassword(!showPassword)}
                  data-testid="button-toggle-password"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </Button>
              </div>
            </div>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="flex items-center gap-2 cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={rememberMe} 
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="rounded border-border"
                  data-testid="input-remember-me"
                />
                <span className="text-sm text-muted-foreground">Remember me</span>
              </label>
              <button 
                type="button" 
                onClick={onSwitchToForgot}
                className="text-sm text-primary hover:underline"
                data-testid="link-forgot-password"
              >
                Forgot password?
              </button>
            </div>
            <Button 
              type="submit" 
              className="w-full" 
              disabled={loginMutation.isPending}
              data-testid="button-login"
            >
              {loginMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Sign In
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className="text-center text-sm text-muted-foreground">
        Don't have an account?{" "}
        <button onClick={onSwitchToRegister} className="text-primary hover:underline font-medium" data-testid="link-register">
          Create an account
        </button>
      </p>
    </div>
  );
}

function RegisterForm({ onSwitchToLogin }: { onSwitchToLogin: () => void }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const registerMutation = useRegister();
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast({ title: "Error", description: "Passwords do not match", variant: "destructive" });
      return;
    }
    registerMutation.mutate({ email, password, firstName, lastName }, {
      onError: (err) => {
        toast({ title: "Registration Failed", description: err.message, variant: "destructive" });
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="text-center lg:text-left">
        <div className="flex items-center gap-3 mb-4 lg:hidden justify-center">
          <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground">
            <GraduationCap className="w-6 h-6" />
          </div>
          <span className="text-xl font-bold tracking-tight">AcadEase</span>
        </div>
        <h2 className="text-3xl font-bold tracking-tight" data-testid="text-register-title">Create Account</h2>
        <p className="text-muted-foreground mt-2">Join AcadEase and start studying smarter.</p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="reg-first">First Name</Label>
                <Input 
                  id="reg-first"
                  placeholder="John" 
                  value={firstName} 
                  onChange={(e) => setFirstName(e.target.value)}
                  required
                  data-testid="input-register-firstname"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="reg-last">Last Name</Label>
                <Input 
                  id="reg-last"
                  placeholder="Doe" 
                  value={lastName} 
                  onChange={(e) => setLastName(e.target.value)}
                  required
                  data-testid="input-register-lastname"
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reg-email">Email</Label>
              <Input 
                id="reg-email"
                type="email" 
                placeholder="you@example.com" 
                value={email} 
                onChange={(e) => setEmail(e.target.value)}
                required
                data-testid="input-register-email"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="reg-password">Password</Label>
              <div className="relative">
                <Input 
                  id="reg-password"
                  type={showPassword ? "text" : "password"} 
                  placeholder="At least 6 characters" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  data-testid="input-register-password"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full"
                  onClick={() => setShowPassword(!showPassword)}
                  data-testid="button-toggle-register-password"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reg-confirm">Confirm Password</Label>
              <Input 
                id="reg-confirm"
                type={showPassword ? "text" : "password"} 
                placeholder="Confirm your password" 
                value={confirmPassword} 
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                data-testid="input-register-confirm"
              />
            </div>
            <Button 
              type="submit" 
              className="w-full" 
              disabled={registerMutation.isPending}
              data-testid="button-register"
            >
              {registerMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Create Account
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <button onClick={onSwitchToLogin} className="text-primary hover:underline font-medium" data-testid="link-login">
          Sign in
        </button>
      </p>
    </div>
  );
}

function ForgotPasswordForm({ onSwitchToLogin, onTokenReceived }: { onSwitchToLogin: () => void; onTokenReceived: (token: string) => void }) {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [tokenInput, setTokenInput] = useState("");
  const forgotMutation = useForgotPassword();
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    forgotMutation.mutate(email, {
      onSuccess: (data) => {
        toast({ title: "Check your email", description: data.message });
        setSubmitted(true);
      },
      onError: (err) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      },
    });
  };

  const handleTokenSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tokenInput.trim()) {
      onTokenReceived(tokenInput.trim());
    }
  };

  return (
    <div className="space-y-6">
      <div className="text-center lg:text-left">
        <button onClick={onSwitchToLogin} className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-4" data-testid="link-back-login">
          <ArrowLeft className="w-4 h-4" /> Back to login
        </button>
        <h2 className="text-3xl font-bold tracking-tight" data-testid="text-forgot-title">Forgot Password</h2>
        <p className="text-muted-foreground mt-2">
          {submitted ? "We've sent a 6-digit code to your email. Enter it below to reset your password." : "Enter your email and we'll send you a reset code."}
        </p>
      </div>

      <Card>
        <CardContent className="pt-6">
          {!submitted ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="forgot-email">Email</Label>
                <Input 
                  id="forgot-email"
                  type="email" 
                  placeholder="you@example.com" 
                  value={email} 
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  data-testid="input-forgot-email"
                />
              </div>
              <Button 
                type="submit" 
                className="w-full" 
                disabled={forgotMutation.isPending}
                data-testid="button-forgot-submit"
              >
                {forgotMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                Send Reset Code
              </Button>
            </form>
          ) : (
            <form onSubmit={handleTokenSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="reset-code">6-Digit Reset Code</Label>
                <Input 
                  id="reset-code"
                  type="text" 
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="Enter 6-digit code"
                  className="text-center text-2xl tracking-[0.5em] font-bold"
                  value={tokenInput} 
                  onChange={(e) => setTokenInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  required
                  data-testid="input-reset-code"
                />
                <p className="text-xs text-muted-foreground text-center">Check your email for the code. It expires in 10 minutes.</p>
              </div>
              <Button 
                type="submit" 
                className="w-full"
                disabled={tokenInput.length !== 6}
                data-testid="button-continue-reset"
              >
                Verify Code
              </Button>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ResetPasswordForm({ token, onSwitchToLogin }: { token: string; onSwitchToLogin: () => void }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const resetMutation = useResetPassword();
  const { toast } = useToast();

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (password !== confirmPassword) {
      toast({ title: "Error", description: "Passwords do not match", variant: "destructive" });
      return;
    }
    resetMutation.mutate({ token, password }, {
      onSuccess: (data) => {
        toast({ title: "Success", description: data.message });
        onSwitchToLogin();
      },
      onError: (err) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      },
    });
  };

  return (
    <div className="space-y-6">
      <div className="text-center lg:text-left">
        <h2 className="text-3xl font-bold tracking-tight" data-testid="text-reset-title">Reset Password</h2>
        <p className="text-muted-foreground mt-2">Enter your new password below.</p>
      </div>

      <Card>
        <CardContent className="pt-6">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reset-password">New Password</Label>
              <div className="relative">
                <Input 
                  id="reset-password"
                  type={showPassword ? "text" : "password"} 
                  placeholder="At least 6 characters" 
                  value={password} 
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  minLength={6}
                  data-testid="input-reset-password"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-0 top-0 h-full"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </Button>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reset-confirm">Confirm New Password</Label>
              <Input 
                id="reset-confirm"
                type={showPassword ? "text" : "password"} 
                placeholder="Confirm your new password" 
                value={confirmPassword} 
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                data-testid="input-reset-confirm"
              />
            </div>
            <Button 
              type="submit" 
              className="w-full" 
              disabled={resetMutation.isPending}
              data-testid="button-reset-submit"
            >
              {resetMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
              Set New Password
            </Button>
          </form>
        </CardContent>
      </Card>

      <p className="text-center text-sm text-muted-foreground">
        <button onClick={onSwitchToLogin} className="text-primary hover:underline font-medium">
          Back to login
        </button>
      </p>
    </div>
  );
}
