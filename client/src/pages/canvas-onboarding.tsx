import { useState } from "react";
import { useLocation } from "wouter";
import { useSaveCanvasSettings, useTestCanvasConnection } from "@/hooks/use-canvas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/hooks/use-auth";
import { useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import {
  GraduationCap,
  ArrowRight,
  Loader2,
  CheckCircle2,
  XCircle,
  Link2,
  Sparkles,
  BookOpen,
  FileText,
  Calendar,
} from "lucide-react";
import { motion } from "framer-motion";

export default function CanvasOnboarding() {
  const { user } = useAuth();
  const [, navigate] = useLocation();
  const saveMutation = useSaveCanvasSettings();
  const testMutation = useTestCanvasConnection();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [connectionStatus, setConnectionStatus] = useState<"idle" | "success" | "failed">("idle");
  const [step, setStep] = useState<"welcome" | "connect">("welcome");

  const form = useForm({
    defaultValues: {
      canvasDomain: "",
      canvasApiToken: "",
    },
  });

  const onSubmit = (data: { canvasDomain: string; canvasApiToken: string }) => {
    saveMutation.mutate(data, {
      onSuccess: async (result: any) => {
        const courses = result?.coursesSynced || 0;
        const assignments = result?.assignmentsSynced || 0;
        const desc = courses > 0 || assignments > 0
          ? `Synced ${courses} course${courses !== 1 ? 's' : ''} and ${assignments} assignment${assignments !== 1 ? 's' : ''} from Canvas.`
          : "Your Canvas account has been linked successfully.";
        toast({ title: "Canvas connected!", description: desc });
        queryClient.setQueryData([api.canvas.getSettings.path], result);
        await queryClient.invalidateQueries({ queryKey: ["/api/subjects"] });
        await queryClient.invalidateQueries({ queryKey: ["/api/assignments"] });
        navigate("/");
      },
      onError: (err) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      },
    });
  };

  const handleTestConnection = () => {
    const values = form.getValues();
    if (!values.canvasDomain || !values.canvasApiToken) {
      toast({ title: "Missing fields", description: "Please fill in both your Canvas domain and API token first.", variant: "destructive" });
      return;
    }
    saveMutation.mutate(values, {
      onSuccess: () => {
        testMutation.mutate(undefined, {
          onSuccess: (data) => {
            setConnectionStatus(data.connected ? "success" : "failed");
            if (data.connected) {
              toast({ title: "Connected!", description: "Your Canvas account is ready to go." });
            } else {
              toast({ title: "Connection failed", description: "Please double-check your domain and token.", variant: "destructive" });
            }
          },
        });
      },
    });
  };

  const features = [
    { icon: BookOpen, label: "Sync your courses & assignments" },
    { icon: FileText, label: "Submit work directly from AcadEase" },
    { icon: Calendar, label: "Auto-plan your study schedule" },
    { icon: Sparkles, label: "Get AI-powered coaching" },
  ];

  if (step === "welcome") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="w-full max-w-lg space-y-8 text-center"
        >
          <div className="flex justify-center">
            <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
              <GraduationCap className="w-8 h-8 text-primary" />
            </div>
          </div>

          <div>
            <h1 className="text-3xl font-bold tracking-tight" data-testid="text-onboarding-welcome">
              Welcome, {user?.firstName}!
            </h1>
            <p className="text-muted-foreground mt-2 text-lg">
              Let's connect your Canvas account to get started.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {features.map((feat, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 + i * 0.1 }}
              >
                <Card>
                  <CardContent className="p-4 flex flex-col items-center gap-2 text-center">
                    <feat.icon className="w-5 h-5 text-primary" />
                    <span className="text-sm font-medium">{feat.label}</span>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          <Button
            size="lg"
            className="w-full"
            onClick={() => setStep("connect")}
            data-testid="button-start-canvas-setup"
          >
            Connect Canvas Account
            <ArrowRight className="ml-2 w-4 h-4" />
          </Button>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-lg space-y-6"
      >
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <Link2 className="w-6 h-6 text-primary" />
            </div>
          </div>
          <h2 className="text-2xl font-bold tracking-tight" data-testid="text-onboarding-connect">
            Connect to Canvas
          </h2>
          <p className="text-muted-foreground mt-1">
            Enter your Canvas LMS credentials to link your account.
          </p>
        </div>

        <Card>
          <CardContent className="p-6">
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="canvasDomain"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Canvas Domain</FormLabel>
                      <FormControl>
                        <Input
                          data-testid="input-onboarding-domain"
                          placeholder="e.g. myschool.instructure.com"
                          {...field}
                        />
                      </FormControl>
                      <p className="text-xs text-muted-foreground">
                        Your school's Canvas URL without https://
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="canvasApiToken"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>API Access Token</FormLabel>
                      <FormControl>
                        <Input
                          data-testid="input-onboarding-token"
                          type="password"
                          placeholder="Paste your Canvas API token"
                          {...field}
                        />
                      </FormControl>
                      <p className="text-xs text-muted-foreground">
                        In Canvas: Account &gt; Settings &gt; New Access Token
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="flex gap-2 flex-wrap">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleTestConnection}
                    disabled={testMutation.isPending || saveMutation.isPending}
                    data-testid="button-onboarding-test"
                  >
                    {testMutation.isPending || saveMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : connectionStatus === "success" ? (
                      <CheckCircle2 className="w-4 h-4 mr-2 text-green-500" />
                    ) : connectionStatus === "failed" ? (
                      <XCircle className="w-4 h-4 mr-2 text-red-500" />
                    ) : (
                      <Link2 className="w-4 h-4 mr-2" />
                    )}
                    Test Connection
                  </Button>
                  <Button
                    type="submit"
                    disabled={saveMutation.isPending}
                    data-testid="button-onboarding-save"
                  >
                    {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    Save & Continue
                    <ArrowRight className="ml-2 w-4 h-4" />
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>

        <p className="text-center text-xs text-muted-foreground">
          Your credentials are stored securely and only used to communicate with your Canvas LMS.
        </p>
      </motion.div>
    </div>
  );
}
