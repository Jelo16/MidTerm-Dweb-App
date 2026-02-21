import { useCanvasSettings, useSaveCanvasSettings, useTestCanvasConnection, useSyncCanvasCourses } from "@/hooks/use-canvas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useState } from "react";
import { Loader2, CheckCircle2, XCircle, RefreshCw, Link2, Settings } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function CanvasSettingsPage() {
  const { data: settings, isLoading } = useCanvasSettings();
  const saveMutation = useSaveCanvasSettings();
  const testMutation = useTestCanvasConnection();
  const syncMutation = useSyncCanvasCourses();
  const { toast } = useToast();
  const [connectionStatus, setConnectionStatus] = useState<'idle' | 'success' | 'failed'>('idle');

  const form = useForm({
    defaultValues: {
      canvasDomain: "",
      canvasApiToken: "",
    },
  });

  const onSubmit = (data: { canvasDomain: string; canvasApiToken: string }) => {
    saveMutation.mutate(data, {
      onSuccess: (result: any) => {
        const courses = result?.coursesSynced || 0;
        const assignments = result?.assignmentsSynced || 0;
        const desc = courses > 0 || assignments > 0
          ? `Saved and synced ${courses} course${courses !== 1 ? 's' : ''} and ${assignments} assignment${assignments !== 1 ? 's' : ''}.`
          : "Your Canvas credentials have been stored and synced.";
        toast({ title: "Settings saved", description: desc });
        setConnectionStatus('idle');
      },
      onError: (err) => {
        toast({ title: "Error", description: err.message, variant: "destructive" });
      },
    });
  };

  const handleTestConnection = () => {
    testMutation.mutate(undefined, {
      onSuccess: (data) => {
        setConnectionStatus(data.connected ? 'success' : 'failed');
        toast({
          title: data.connected ? "Connected" : "Connection failed",
          description: data.connected
            ? "Successfully connected to your Canvas account."
            : "Could not connect. Please check your domain and token.",
          variant: data.connected ? "default" : "destructive",
        });
      },
    });
  };

  const handleSyncCourses = () => {
    syncMutation.mutate(undefined, {
      onSuccess: (data) => {
        toast({
          title: "Courses synced",
          description: `Imported ${data.synced} new course${data.synced !== 1 ? 's' : ''} from Canvas.`,
        });
      },
      onError: (err) => {
        toast({ title: "Sync failed", description: err.message, variant: "destructive" });
      },
    });
  };

  if (isLoading) return <div className="p-8">Loading settings...</div>;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight" data-testid="text-canvas-title">Canvas Integration</h1>
        <p className="text-muted-foreground">Connect AcadEase to your Canvas LMS account</p>
      </div>

      <div className="grid gap-6 max-w-2xl">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between gap-2">
            <CardTitle className="flex items-center gap-2">
              <Settings className="w-5 h-5" />
              Canvas Credentials
            </CardTitle>
            {settings && (
              <Badge variant={connectionStatus === 'success' ? 'default' : 'secondary'}>
                {connectionStatus === 'success' ? 'Connected' : connectionStatus === 'failed' ? 'Disconnected' : 'Not tested'}
              </Badge>
            )}
          </CardHeader>
          <CardContent>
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
                          data-testid="input-canvas-domain"
                          placeholder="e.g. myschool.instructure.com"
                          {...field}
                        />
                      </FormControl>
                      <p className="text-xs text-muted-foreground">The URL of your school's Canvas. Do not include https://</p>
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
                          data-testid="input-canvas-token"
                          type="password"
                          placeholder="Paste your Canvas API token"
                          {...field}
                        />
                      </FormControl>
                      <p className="text-xs text-muted-foreground">
                        Generate a token in Canvas: Account &gt; Settings &gt; New Access Token
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="flex gap-2 flex-wrap">
                  <Button type="submit" disabled={saveMutation.isPending} data-testid="button-save-canvas">
                    {saveMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                    Save Settings
                  </Button>
                  {settings && (
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleTestConnection}
                      disabled={testMutation.isPending}
                      data-testid="button-test-connection"
                    >
                      {testMutation.isPending ? (
                        <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      ) : connectionStatus === 'success' ? (
                        <CheckCircle2 className="w-4 h-4 mr-2 text-green-500" />
                      ) : connectionStatus === 'failed' ? (
                        <XCircle className="w-4 h-4 mr-2 text-red-500" />
                      ) : (
                        <Link2 className="w-4 h-4 mr-2" />
                      )}
                      Test Connection
                    </Button>
                  )}
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>

        {settings && (
          <Card>
            <CardHeader className="flex flex-row items-center justify-between gap-2">
              <CardTitle className="flex items-center gap-2">
                <RefreshCw className="w-5 h-5" />
                Sync from Canvas
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Pull your active courses from Canvas into AcadEase as subjects. This will also let you sync assignments for each course.
              </p>
              <Button
                onClick={handleSyncCourses}
                disabled={syncMutation.isPending}
                data-testid="button-sync-courses"
              >
                {syncMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <RefreshCw className="w-4 h-4 mr-2" />}
                Sync Courses from Canvas
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
