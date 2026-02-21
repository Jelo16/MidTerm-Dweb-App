import { useSchedules, useCreateSchedule, useToggleScheduleComplete } from "@/hooks/use-schedules";
import { useSubjects } from "@/hooks/use-subjects";
import { Button } from "@/components/ui/button";
import { Plus, Calendar as CalendarIcon, CheckCircle2, Circle } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertScheduleSchema } from "@shared/schema";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useState } from "react";
import { format, isToday, parseISO } from "date-fns";
import { cn } from "@/lib/utils";

export default function Schedule() {
  const { data: schedules } = useSchedules();
  const { data: subjects } = useSubjects();
  const createMutation = useCreateSchedule();
  const toggleMutation = useToggleScheduleComplete();
  const [isOpen, setIsOpen] = useState(false);

  const form = useForm({
    resolver: zodResolver(insertScheduleSchema.pick({ title: true, subjectId: true, type: true, startTime: true, endTime: true })),
    defaultValues: {
      type: "study",
    }
  });

  const onSubmit = (data: any) => {
    // Basic date creation for demo purposes - in real app use robust date picker
    const start = new Date(data.startTime);
    const end = new Date(data.endTime);
    
    createMutation.mutate({
      ...data,
      subjectId: Number(data.subjectId),
      startTime: start,
      endTime: end,
      userId: "current"
    }, {
      onSuccess: () => {
        setIsOpen(false);
        form.reset();
      }
    });
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Auto Study Planner</h1>
          <p className="text-muted-foreground">Your adaptive schedule for success</p>
        </div>
        <Dialog open={isOpen} onOpenChange={setIsOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2 shadow-lg shadow-primary/25 rounded-full px-6">
              <Plus className="w-4 h-4" /> Add Block
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add Study Block</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4 pt-4">
                <FormField
                  control={form.control}
                  name="title"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Task Title</FormLabel>
                      <FormControl><Input placeholder="Read Chapter 4" {...field} /></FormControl>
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
                          <SelectTrigger><SelectValue placeholder="Select subject" /></SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {subjects?.map(s => <SelectItem key={s.id} value={s.id.toString()}>{s.name}</SelectItem>)}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="startTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Start Time</FormLabel>
                        <FormControl><Input type="datetime-local" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="endTime"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>End Time</FormLabel>
                        <FormControl><Input type="datetime-local" {...field} /></FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={createMutation.isPending}>Add to Schedule</Button>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="flex items-center gap-2 mb-4">
            <CalendarIcon className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold">Today's Plan</h2>
          </div>
          
          <div className="space-y-3">
            {schedules?.map((item) => (
              <div 
                key={item.id} 
                className={cn(
                  "flex items-center p-4 rounded-xl border bg-card hover:shadow-md transition-all group",
                  item.isCompleted ? "opacity-60 bg-muted/30" : ""
                )}
              >
                <button 
                  onClick={() => toggleMutation.mutate({ id: item.id, isCompleted: !item.isCompleted })}
                  className="mr-4 text-muted-foreground hover:text-primary transition-colors"
                >
                  {item.isCompleted ? (
                    <CheckCircle2 className="w-6 h-6 text-green-500" />
                  ) : (
                    <Circle className="w-6 h-6" />
                  )}
                </button>
                <div className="flex-1">
                  <h3 className={cn("font-semibold", item.isCompleted && "line-through")}>{item.title}</h3>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-1">
                    <span 
                      className="w-2 h-2 rounded-full" 
                      style={{ backgroundColor: subjects?.find(s => s.id === item.subjectId)?.color || 'gray' }}
                    />
                    <span>{subjects?.find(s => s.id === item.subjectId)?.name}</span>
                    <span>•</span>
                    <span>{format(new Date(item.startTime), "h:mm a")} - {format(new Date(item.endTime), "h:mm a")}</span>
                  </div>
                </div>
              </div>
            ))}
            {schedules?.length === 0 && (
              <p className="text-muted-foreground text-center py-8">No tasks scheduled for today. Relax!</p>
            )}
          </div>
        </div>

        <div className="bg-primary/5 rounded-2xl p-6 border border-primary/10">
          <h3 className="font-bold text-lg mb-4 text-primary">AI Insights</h3>
          <p className="text-sm text-muted-foreground mb-4">
            Based on your deadlines, AcadEase recommends adding a study block for 
            <span className="font-semibold text-foreground"> Calculus </span> 
            on Thursday morning.
          </p>
          <Button variant="outline" className="w-full bg-background">Accept Recommendation</Button>
        </div>
      </div>
    </div>
  );
}
