import { Switch, Route, Redirect } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import { useCanvasSettings } from "@/hooks/use-canvas";
import { Loader2 } from "lucide-react";

import Layout from "@/components/layout";
import Dashboard from "@/pages/dashboard";
import AuthPage from "@/pages/auth-page";
import CanvasOnboarding from "@/pages/canvas-onboarding";
import Subjects from "@/pages/subjects";
import Assignments from "@/pages/assignments";
import Exams from "@/pages/exams";
import Files from "@/pages/files";
import Schedule from "@/pages/schedule";
import Scoreboard from "@/pages/scoreboard";
import CanvasSettingsPage from "@/pages/canvas-settings";
import CourseDetail from "@/pages/course-detail";
import InboxPage from "@/pages/inbox";
import MessagesPage from "@/pages/messages";
import ReviewerPage from "@/pages/reviewer";
import NotFound from "@/pages/not-found";

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, isLoading } = useAuth();
  const { data: canvasSettings, isLoading: canvasLoading } = useCanvasSettings();

  if (isLoading || canvasLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/auth" />;
  }

  if (!canvasSettings || !canvasSettings.canvasDomain) {
    return <Redirect to="/onboarding" />;
  }

  return (
    <Layout>
      <Component />
    </Layout>
  );
}

function OnboardingRoute() {
  const { user, isLoading } = useAuth();
  const { data: canvasSettings, isLoading: canvasLoading } = useCanvasSettings();

  if (isLoading || canvasLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/auth" />;
  }

  if (canvasSettings && canvasSettings.canvasDomain) {
    return <Redirect to="/" />;
  }

  return <CanvasOnboarding />;
}

function Router() {
  return (
    <Switch>
      <Route path="/auth" component={AuthPage} />
      <Route path="/onboarding" component={OnboardingRoute} />
      
      <Route path="/">
        <ProtectedRoute component={Dashboard} />
      </Route>
      <Route path="/subjects">
        <ProtectedRoute component={Subjects} />
      </Route>
      <Route path="/assignments">
        <ProtectedRoute component={Assignments} />
      </Route>
      <Route path="/exams">
        <ProtectedRoute component={Exams} />
      </Route>
      <Route path="/files">
        <ProtectedRoute component={Files} />
      </Route>
      <Route path="/schedule">
        <ProtectedRoute component={Schedule} />
      </Route>
      <Route path="/scoreboard">
        <ProtectedRoute component={Scoreboard} />
      </Route>
      <Route path="/course/:id">
        <ProtectedRoute component={CourseDetail} />
      </Route>
      <Route path="/inbox">
        <ProtectedRoute component={InboxPage} />
      </Route>
      <Route path="/messages">
        <ProtectedRoute component={MessagesPage} />
      </Route>
      <Route path="/reviewer">
        <ProtectedRoute component={ReviewerPage} />
      </Route>
      <Route path="/canvas-settings">
        <ProtectedRoute component={CanvasSettingsPage} />
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
