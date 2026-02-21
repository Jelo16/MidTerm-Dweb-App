import { useAssignments, useCreateAssignment, useAnalyzeAssignment } from "@/hooks/use-assignments";
import { useSubjects } from "@/hooks/use-subjects";
import { useSubmitToCanvas, useCanvasSettings } from "@/hooks/use-canvas";
import { Button } from "@/components/ui/button";
import { Plus, Wand2, Loader2, Send } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { motion, AnimatePresence } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

interface AssignmentFormData {
  title: string;
  subjectId: string;
  content: string;
  dueDate: string;
}

interface FeedbackData {
  strengths?: string[];
  weaknesses?: string[];
  recommendations?: string;
}

export default function Assignments() {
  const { data: assignments, isLoading } = useAssignments();
  const { data: subjects } = useSubjects();
  const { data: canvasSettings } = useCanvasSettings();
  const createMutation = useCreateAssignment();
  const analyzeMutation = useAnalyzeAssignment();
  const submitToCanvasMutation = useSubmitToCanvas();
  const [isOpen, setIsOpen] = useState(false);
  const [submitDialogId, setSubmitDialogId] = useState<number | null>(null);
  const [submitContent, setSubmitContent] = useState("");
  const { toast } = useToast();

  const form = useForm<AssignmentFormData>({
    defaultValues: {
      title: "",
      subjectId: "",
      content: "",
      dueDate: "",
    },
  });

  const onSubmit = (data: AssignmentFormData) => {
    if (!data.title.trim()) {
      toast({ title: "Title is required", variant: "destructive" });
      return;
    }
    if (!data.subjectId) {
      toast({ title: "Please select a subject", variant: "destructive" });
      return;
    }

    createMutation.mutate({
      title: data.title.trim(),
      subjectId: Number(data.subjectId),
      content: data.content.trim() || undefined,
      dueDate: data.dueDate ? new Date(data.dueDate) : undefined,
      userId: "current",
    } as any, {
      onSuccess: () => {
        setIsOpen(false);
        form.reset();
        toast({ title: "Assignment created" });
      },
      onError: (err) => {
        toast({ title: "Failed to create assignment", description: err.message, variant: "destructive" });
      },
    });
  };

  const handleAnalyze = (id: number, content: string | null) => {
    if (!content) return;
    analyzeMutation.mutate({ id, content });
  };

  const handleSubmitToCanvas = (assignmentId: number) => {
    if (!submitContent.trim()) return;
    submitToCanvasMutation.mutate(
      { assignmentId, content: submitContent, submissionType: 'text' },
      {
        onSuccess: () => {
          toast({ title: "Submitted to Canvas", description: "Your work has been submitted successfully." });
          setSubmitDialogId(null);
          setSubmitContent("");
        },
        onError: (err) => {
          toast({ title: "Submission failed", description: err.message, variant: "destructive" });
        },
      }
    );
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" data-testid="text-assignments-title">Assignment Coach</h1>
          <p className="text-muted-foreground">AI-powered feedback for your work</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-new-assignment">
              <Plus className="w-4 h-4 mr-2" /> New Assignment
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Assignment</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Title</FormLabel>
                      <FormControl><Input data-testid="input-assignment-title" placeholder="Essay Draft 1" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="subjectId"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subject</FormLabel>
                      <Select onValueChange={field.onChange} value={field.value}>
                        <FormControl>
                          <SelectTrigger data-testid="select-assignment-subject">
                            <SelectValue placeholder="Select subject" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {subjects?.map((s: any) => (
                            <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="content"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Content (Paste text for analysis)</FormLabel>
                      <FormControl><Textarea className="min-h-[100px]" data-testid="input-assignment-content" placeholder="Paste your essay or answers here..." {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="dueDate"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Due Date (optional)</FormLabel>
                      <FormControl><Input type="date" data-testid="input-assignment-due-date" {...field} /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={createMutation.isPending} data-testid="button-create-assignment">
                  {createMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
                  Create
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {(!assignments || assignments.length === 0) && (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground" data-testid="text-no-assignments">No assignments yet. Create one or sync from Canvas to get started.</p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-6">
        <AnimatePresence>
          {assignments?.map((assignment: any) => {
            const subject = subjects?.find((s: any) => s.id === assignment.subjectId);
            const isCanvasAssignment = !!assignment.canvasAssignmentId;
            const feedback = assignment.feedback as FeedbackData | null;
            
            return (
              <motion.div
                key={assignment.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                data-testid={`card-assignment-${assignment.id}`}
              >
                <Card>
                  <CardHeader className="flex flex-row items-start justify-between gap-2 pb-2 flex-wrap">
                    <div>
                      <CardTitle className="text-xl mb-1">{assignment.title}</CardTitle>
                      <div className="flex gap-2 flex-wrap">
                        {subject && <Badge variant="secondary">{subject.name}</Badge>}
                        <Badge variant={assignment.status === 'analyzed' ? 'default' : 'outline'}>
                          {assignment.status}
                        </Badge>
                        {isCanvasAssignment && (
                          <Badge variant="secondary">
                            Canvas
                          </Badge>
                        )}
                        {assignment.canvasSubmitted && (
                          <Badge variant="default">
                            Submitted to Canvas
                          </Badge>
                        )}
                        {assignment.grade && <Badge variant="secondary">Est. Grade: {assignment.grade}</Badge>}
                        {assignment.dueDate && (
                          <Badge variant="outline">
                            Due: {new Date(assignment.dueDate).toLocaleDateString()}
                          </Badge>
                        )}
                      </div>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      {assignment.status === 'pending' && assignment.content && (
                        <Button 
                          size="sm" 
                          onClick={() => handleAnalyze(assignment.id, assignment.content)}
                          disabled={analyzeMutation.isPending}
                          data-testid={`button-analyze-${assignment.id}`}
                        >
                          {analyzeMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-1" /> : <Wand2 className="w-4 h-4 mr-1" />}
                          Analyze with AI
                        </Button>
                      )}
                      {isCanvasAssignment && !assignment.canvasSubmitted && canvasSettings && (
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => setSubmitDialogId(assignment.id)}
                          data-testid={`button-submit-canvas-${assignment.id}`}
                        >
                          <Send className="w-4 h-4 mr-1" />
                          Submit to Canvas
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    {assignment.content && (
                      <p className="text-sm text-muted-foreground line-clamp-3 mb-4 font-mono bg-muted/30 p-3 rounded-md" data-testid={`text-content-${assignment.id}`}>
                        {assignment.content}
                      </p>
                    )}
                    
                    {!assignment.content && isCanvasAssignment && (
                      <p className="text-sm text-muted-foreground mb-4 italic">
                        This assignment was imported from Canvas. Add your work to get AI feedback and submit.
                      </p>
                    )}
                    
                    {feedback && (
                      <div className="bg-primary/5 p-4 rounded-md border border-primary/10">
                        <h4 className="font-semibold text-primary mb-2 flex items-center gap-2">
                          <Wand2 className="w-4 h-4" /> AI Feedback
                        </h4>
                        <div className="grid md:grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="font-medium text-green-600 mb-1">Strengths</p>
                            <ul className="list-disc list-inside text-muted-foreground">
                              {feedback.strengths?.map((s: string, i: number) => (
                                <li key={i}>{s}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <p className="font-medium text-orange-600 mb-1">Weaknesses</p>
                            <ul className="list-disc list-inside text-muted-foreground">
                              {feedback.weaknesses?.map((s: string, i: number) => (
                                <li key={i}>{s}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                        {feedback.recommendations && (
                          <div className="mt-4 pt-4 border-t border-primary/10">
                            <p className="font-medium text-blue-600 mb-1">Recommendations</p>
                            <p className="text-muted-foreground text-sm">{feedback.recommendations}</p>
                          </div>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <Dialog open={submitDialogId !== null} onOpenChange={(open) => { if (!open) { setSubmitDialogId(null); setSubmitContent(""); } }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Submit to Canvas</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <p className="text-sm text-muted-foreground">
              Enter your work below. This will be submitted directly to Canvas as a text entry.
            </p>
            <Textarea
              className="min-h-[150px]"
              placeholder="Enter your submission content..."
              value={submitContent}
              onChange={(e) => setSubmitContent(e.target.value)}
              data-testid="input-canvas-submission"
            />
            <Button
              className="w-full"
              disabled={submitToCanvasMutation.isPending || !submitContent.trim()}
              onClick={() => submitDialogId && handleSubmitToCanvas(submitDialogId)}
              data-testid="button-confirm-canvas-submit"
            >
              {submitToCanvasMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Send className="w-4 h-4 mr-2" />
              )}
              Submit to Canvas
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
