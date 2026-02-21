import { useSubjects, useCreateSubject, useDeleteSubject } from "@/hooks/use-subjects";
import { useSyncCanvasAssignments, useCanvasSettings } from "@/hooks/use-canvas";
import { Button } from "@/components/ui/button";
import { Plus, Trash2, Book, RefreshCw, ExternalLink, Loader2, ChevronRight } from "lucide-react";
import { Link } from "wouter";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertSubjectSchema } from "@shared/schema";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

export default function Subjects() {
  const { data: subjects, isLoading } = useSubjects();
  const { data: canvasSettings } = useCanvasSettings();
  const createMutation = useCreateSubject();
  const deleteMutation = useDeleteSubject();
  const syncAssignmentsMutation = useSyncCanvasAssignments();
  const [isOpen, setIsOpen] = useState(false);
  const { toast } = useToast();

  const form = useForm({
    resolver: zodResolver(insertSubjectSchema.pick({ name: true, color: true, semester: true, canvasUrl: true })),
    defaultValues: {
      name: "",
      color: "#6366f1",
      semester: "Fall 2024",
      canvasUrl: ""
    }
  });

  const onSubmit = (data: any) => {
    createMutation.mutate({ ...data, userId: "current" }, {
      onSuccess: () => {
        setIsOpen(false);
        form.reset();
      }
    });
  };

  const handleSyncAssignments = (canvasCourseId: number) => {
    syncAssignmentsMutation.mutate(canvasCourseId, {
      onSuccess: (data) => {
        toast({
          title: "Assignments synced",
          description: `Imported ${data.synced} new assignment${data.synced !== 1 ? 's' : ''} from Canvas.`,
        });
      },
      onError: (err) => {
        toast({ title: "Sync failed", description: err.message, variant: "destructive" });
      },
    });
  };

  if (isLoading) return <div className="p-8">Loading subjects...</div>;

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between flex-wrap gap-2">
        <div>
          <h1 className="text-3xl font-bold tracking-tight" data-testid="text-subjects-title">Subjects</h1>
          <p className="text-muted-foreground">Manage your enrolled courses</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-add-subject">
              <Plus className="w-4 h-4 mr-2" /> Add Subject
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[425px]">
            <DialogHeader>
              <DialogTitle>Add New Subject</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Subject Name</FormLabel>
                      <FormControl>
                        <Input data-testid="input-subject-name" placeholder="e.g. Advanced Calculus" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="semester"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Semester</FormLabel>
                      <FormControl>
                        <Input data-testid="input-subject-semester" placeholder="e.g. Fall 2024" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="canvasUrl"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Canvas Course Link (Optional)</FormLabel>
                      <FormControl>
                        <Input data-testid="input-canvas-url" placeholder="https://canvas.instructure.com/courses/..." {...field} value={field.value || ""} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="color"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Color Tag</FormLabel>
                      <FormControl>
                        <div className="flex gap-2 items-center">
                          <Input type="color" className="w-12 h-10 p-1 cursor-pointer" {...field} />
                          <span className="text-sm text-muted-foreground">{field.value}</span>
                        </div>
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" disabled={createMutation.isPending} data-testid="button-create-subject">
                  {createMutation.isPending ? "Creating..." : "Create Subject"}
                </Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        <AnimatePresence>
          {subjects?.map((subject) => (
            <motion.div
              key={subject.id}
              layout
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="group relative bg-card rounded-md border hover:shadow-md transition-all duration-300"
              data-testid={`card-subject-${subject.id}`}
            >
              <Link href={`/course/${subject.id}`}>
                <div className="p-6 cursor-pointer">
                  <div 
                    className="w-12 h-12 rounded-md mb-4 flex items-center justify-center text-white shadow-md"
                    style={{ backgroundColor: subject.color }}
                  >
                    <Book className="w-6 h-6" />
                  </div>
                  <h3 className="font-bold text-lg mb-1">{subject.name}</h3>
                  <p className="text-sm text-muted-foreground mb-2">{subject.semester}</p>

                  <div className="flex items-center gap-2 flex-wrap mb-3">
                    {subject.canvasCourseId && (
                      <Badge variant="secondary">Canvas Linked</Badge>
                    )}
                  </div>

                  <div className="flex items-center text-xs font-medium text-primary mt-2">
                    View Course <ChevronRight className="w-3 h-3 ml-1" />
                  </div>
                </div>
              </Link>

              <div className="absolute top-4 right-4 invisible group-hover:visible flex gap-1">
                {subject.canvasCourseId && canvasSettings && (
                  <Button 
                    variant="ghost" 
                    size="icon"
                    onClick={(e) => { e.stopPropagation(); handleSyncAssignments(subject.canvasCourseId!); }}
                    disabled={syncAssignmentsMutation.isPending}
                    data-testid={`button-sync-assignments-${subject.id}`}
                  >
                    {syncAssignmentsMutation.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
                  </Button>
                )}
                <Button 
                  variant="ghost" 
                  size="icon"
                  onClick={(e) => { e.stopPropagation(); deleteMutation.mutate(subject.id); }}
                  data-testid={`button-delete-subject-${subject.id}`}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
        
        {subjects?.length === 0 && (
          <div className="col-span-full flex flex-col items-center justify-center p-12 text-center border-2 border-dashed rounded-md text-muted-foreground">
            <Book className="w-12 h-12 mb-4 opacity-20" />
            <h3 className="text-lg font-medium">No subjects yet</h3>
            <p className="text-sm">Add a subject manually or sync from Canvas in the Canvas settings page.</p>
          </div>
        )}
      </div>
    </div>
  );
}
