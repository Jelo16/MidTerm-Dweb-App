import { useExams, useGenerateExam, useSubmitExam } from "@/hooks/use-exams";
import { useSubjects } from "@/hooks/use-subjects";
import { Button } from "@/components/ui/button";
import { BrainCircuit, Play, CheckCircle, Loader2, RotateCcw, ArrowLeft } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import { buildUrl, api } from "@shared/routes";

const QUESTION_TYPES = [
  { value: "multiple_choice", label: "Multiple Choice" },
  { value: "true_false", label: "True / False" },
  { value: "identification", label: "Identification" },
  { value: "flashcard", label: "Flashcards" },
] as const;

const generateSchema = z.object({
  subjectId: z.coerce.number().optional(),
  title: z.string().min(1),
  topic: z.string().min(1),
  difficulty: z.enum(["easy", "medium", "hard"]),
  numQuestions: z.coerce.number().min(1).max(50),
});

export default function Exams() {
  const { data: exams } = useExams();
  const { data: subjects } = useSubjects();
  const generateMutation = useGenerateExam();
  const submitMutation = useSubmitExam();
  const { toast } = useToast();
  
  const [isOpen, setIsOpen] = useState(false);
  const [activeExamId, setActiveExamId] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [flippedCards, setFlippedCards] = useState<Set<string>>(new Set());
  const [selectedTypes, setSelectedTypes] = useState<string[]>(["multiple_choice"]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [modules, setModules] = useState<any[]>([]);
  const [selectedModuleIds, setSelectedModuleIds] = useState<number[]>([]);
  const [loadingModules, setLoadingModules] = useState(false);

  const form = useForm({
    resolver: zodResolver(generateSchema),
    defaultValues: {
      title: "",
      topic: "",
      difficulty: "medium" as const,
      numQuestions: 10,
    }
  });

  useEffect(() => {
    if (!selectedCourseId) {
      setModules([]);
      setSelectedModuleIds([]);
      return;
    }
    setLoadingModules(true);
    const url = buildUrl(api.canvas.getModules.path, { courseId: selectedCourseId });
    fetch(url, { credentials: "include" })
      .then(r => r.ok ? r.json() : [])
      .then(data => {
        setModules(data || []);
        setSelectedModuleIds([]);
      })
      .catch(() => setModules([]))
      .finally(() => setLoadingModules(false));
  }, [selectedCourseId]);

  const toggleType = (type: string) => {
    setSelectedTypes(prev => 
      prev.includes(type) 
        ? prev.filter(t => t !== type)
        : [...prev, type]
    );
  };

  const toggleModule = (id: number) => {
    setSelectedModuleIds(prev =>
      prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
    );
  };

  const onGenerate = (data: any) => {
    if (selectedTypes.length === 0) {
      toast({ title: "Error", description: "Select at least one question type", variant: "destructive" });
      return;
    }
    generateMutation.mutate({
      ...data,
      questionTypes: selectedTypes,
      moduleIds: selectedModuleIds.length > 0 ? selectedModuleIds : undefined,
      courseId: selectedCourseId || undefined,
    }, {
      onSuccess: () => {
        setIsOpen(false);
        form.reset();
        setSelectedTypes(["multiple_choice"]);
        setSelectedCourseId(null);
        setSelectedModuleIds([]);
      }
    });
  };

  const handleSubmitExam = () => {
    if (!activeExamId) return;
    submitMutation.mutate({ id: activeExamId, answers }, {
      onSuccess: () => {
        setActiveExamId(null);
        setAnswers({});
        setFlippedCards(new Set());
      }
    });
  };

  const activeExam = exams?.find(e => e.id === activeExamId);

  const canvasCourses = subjects?.filter(s => s.canvasCourseId) || [];

  if (activeExam) {
    const questions = activeExam.questions as any[];
    const gradableQuestions = questions.filter(q => q.type !== "flashcard");
    const answeredCount = gradableQuestions.filter(q => answers[q.id]).length;
    const progress = gradableQuestions.length > 0 ? (answeredCount / gradableQuestions.length) * 100 : 100;

    return (
      <div className="max-w-3xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500" data-testid="page-exam-taking">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold" data-testid="text-exam-title">{activeExam.title}</h1>
            <p className="text-muted-foreground text-sm">{questions.length} questions</p>
          </div>
          <Button variant="outline" onClick={() => { setActiveExamId(null); setAnswers({}); setFlippedCards(new Set()); }} data-testid="button-exit-exam">
            <ArrowLeft className="w-4 h-4 mr-2" /> Exit
          </Button>
        </div>

        <Progress value={progress} className="h-2" />

        <div className="space-y-6">
          {questions?.map((q: any, index: number) => {
            if (q.type === "flashcard") {
              const isFlipped = flippedCards.has(q.id);
              return (
                <Card key={q.id} className="cursor-pointer" onClick={() => {
                  setFlippedCards(prev => {
                    const next = new Set(prev);
                    if (next.has(q.id)) next.delete(q.id); else next.add(q.id);
                    return next;
                  });
                }} data-testid={`flashcard-${q.id}`}>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <Badge variant="secondary">Flashcard</Badge>
                      <span className="text-xs text-muted-foreground">{isFlipped ? "Answer" : "Click to flip"}</span>
                    </div>
                  </CardHeader>
                  <CardContent className="min-h-[120px] flex items-center justify-center">
                    <p className="text-lg text-center font-medium">
                      {isFlipped ? q.back : q.front}
                    </p>
                  </CardContent>
                </Card>
              );
            }

            if (q.type === "identification") {
              return (
                <Card key={q.id} data-testid={`question-${q.id}`}>
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <CardTitle className="text-lg">Question {index + 1}</CardTitle>
                      <Badge variant="secondary">Identification</Badge>
                    </div>
                    <p className="text-muted-foreground">{q.question}</p>
                  </CardHeader>
                  <CardContent>
                    <Input
                      placeholder="Type your answer..."
                      value={answers[q.id] || ""}
                      onChange={(e) => setAnswers(prev => ({ ...prev, [q.id]: e.target.value }))}
                      data-testid={`input-answer-${q.id}`}
                    />
                  </CardContent>
                </Card>
              );
            }

            return (
              <Card key={q.id} data-testid={`question-${q.id}`}>
                <CardHeader>
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <CardTitle className="text-lg">Question {index + 1}</CardTitle>
                    <Badge variant="secondary">{q.type === "true_false" ? "True / False" : "Multiple Choice"}</Badge>
                  </div>
                  <p className="text-muted-foreground">{q.question}</p>
                </CardHeader>
                <CardContent>
                  <RadioGroup 
                    onValueChange={(val) => setAnswers(prev => ({ ...prev, [q.id]: val }))} 
                    value={answers[q.id]}
                  >
                    {q.options?.map((opt: string, i: number) => (
                      <div key={i} className="flex items-center space-x-2 p-2 rounded-md hover-elevate transition-colors">
                        <RadioGroupItem value={opt} id={`q${q.id}-opt${i}`} />
                        <Label htmlFor={`q${q.id}-opt${i}`} className="flex-1 cursor-pointer">{opt}</Label>
                      </div>
                    ))}
                  </RadioGroup>
                </CardContent>
              </Card>
            );
          })}
        </div>

        <Button 
          className="w-full" 
          onClick={handleSubmitExam}
          disabled={submitMutation.isPending}
          data-testid="button-submit-exam"
        >
          {submitMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
          Submit Exam
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8" data-testid="page-exams">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" data-testid="text-exams-title">Exam Generator</h1>
          <p className="text-muted-foreground">Practice makes perfect with AI-generated tests</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" data-testid="button-generate-exam">
              <BrainCircuit className="w-4 h-4" /> Generate New Exam
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Generate Practice Exam</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onGenerate)} className="space-y-4 pt-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Exam Title</FormLabel>
                      <FormControl><Input placeholder="Calculus Midterm Prep" {...field} data-testid="input-exam-title" /></FormControl>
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
                      <Select onValueChange={field.onChange}>
                        <FormControl>
                          <SelectTrigger data-testid="select-subject"><SelectValue placeholder="Select subject" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {subjects?.map(s => <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="topic"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Topic</FormLabel>
                      <FormControl><Input placeholder="Derivatives, Chain Rule" {...field} data-testid="input-exam-topic" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="difficulty"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Difficulty</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue="medium">
                        <FormControl>
                          <SelectTrigger data-testid="select-difficulty"><SelectValue /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="easy">Easy</SelectItem>
                          <SelectItem value="medium">Medium</SelectItem>
                          <SelectItem value="hard">Hard</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="numQuestions"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Number of Questions</FormLabel>
                      <FormControl><Input type="number" min={1} max={50} {...field} data-testid="input-num-questions" /></FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <div className="space-y-2">
                  <Label>Question Types</Label>
                  <div className="grid grid-cols-2 gap-2">
                    {QUESTION_TYPES.map(qt => (
                      <label key={qt.value} className="flex items-center gap-2 p-2 rounded-md border cursor-pointer hover-elevate">
                        <Checkbox 
                          checked={selectedTypes.includes(qt.value)}
                          onCheckedChange={() => toggleType(qt.value)}
                          data-testid={`checkbox-type-${qt.value}`}
                        />
                        <span className="text-sm">{qt.label}</span>
                      </label>
                    ))}
                  </div>
                </div>

                {canvasCourses.length > 0 && (
                  <div className="space-y-2">
                    <Label>Source from Canvas Modules (optional)</Label>
                    <Select onValueChange={(v) => setSelectedCourseId(Number(v))} value={selectedCourseId?.toString() || ""}>
                      <SelectTrigger data-testid="select-canvas-course"><SelectValue placeholder="Select a course" /></SelectTrigger>
                      <SelectContent>
                        {canvasCourses.map(c => (
                          <SelectItem key={c.id} value={c.canvasCourseId!.toString()}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    {loadingModules && <p className="text-sm text-muted-foreground">Loading modules...</p>}
                    {modules.length > 0 && (
                      <div className="space-y-1 max-h-40 overflow-y-auto border rounded-md p-2">
                        {modules.map((m: any) => (
                          <label key={m.id} className="flex items-center gap-2 p-1.5 rounded cursor-pointer hover-elevate">
                            <Checkbox 
                              checked={selectedModuleIds.includes(m.id)}
                              onCheckedChange={() => toggleModule(m.id)}
                              data-testid={`checkbox-module-${m.id}`}
                            />
                            <span className="text-sm">{m.name}</span>
                          </label>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <Button type="submit" className="w-full" disabled={generateMutation.isPending} data-testid="button-submit-generate">
                  {generateMutation.isPending ? <><Loader2 className="w-4 h-4 animate-spin mr-2" /> Generating...</> : "Generate Exam"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      {(!exams || exams.length === 0) && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <BrainCircuit className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Exams Yet</h3>
            <p className="text-muted-foreground text-sm max-w-sm">Generate your first practice exam to start studying. Choose question types, topics, and even Canvas modules.</p>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {exams?.map((exam) => (
          <Card key={exam.id} className="hover-elevate" data-testid={`exam-card-${exam.id}`}>
            <CardHeader>
              <div className="flex justify-between items-start gap-2 flex-wrap">
                <Badge variant="outline">{subjects?.find(s => s.id === exam.subjectId)?.name}</Badge>
                {exam.status === 'completed' && <Badge variant="secondary">Score: {exam.score}</Badge>}
              </div>
              <CardTitle className="text-base">{exam.title}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 text-sm text-muted-foreground">
                <div className="flex justify-between gap-2">
                  <span>Questions:</span>
                  <span className="font-medium text-foreground">{exam.totalQuestions}</span>
                </div>
                <div className="flex justify-between gap-2">
                  <span>Status:</span>
                  <span className="font-medium text-foreground capitalize">{exam.status}</span>
                </div>
              </div>
            </CardContent>
            <CardFooter>
              {exam.status !== 'completed' ? (
                <Button 
                  className="w-full gap-2" 
                  onClick={() => setActiveExamId(exam.id)}
                  data-testid={`button-start-exam-${exam.id}`}
                >
                  <Play className="w-4 h-4" /> Start Exam
                </Button>
              ) : (
                <Button variant="outline" className="w-full gap-2" onClick={() => setActiveExamId(exam.id)} data-testid={`button-review-exam-${exam.id}`}>
                  <RotateCcw className="w-4 h-4" /> Review
                </Button>
              )}
            </CardFooter>
          </Card>
        ))}
      </div>
    </div>
  );
}
