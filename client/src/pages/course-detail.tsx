import { useParams } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { useSubjects } from "@/hooks/use-subjects";
import { buildUrl } from "@shared/routes";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { motion } from "framer-motion";
import { format } from "date-fns";
import {
  BookOpen,
  GraduationCap,
  Users,
  Megaphone,
  ChevronRight,
  CheckCircle2,
  Circle,
  FileText,
  Link2,
  Video,
  HelpCircle,
  Loader2,
  ArrowLeft,
  TrendingUp,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { cn } from "@/lib/utils";

function useCourseModules(courseId: number | null) {
  return useQuery({
    queryKey: ["/api/canvas/courses", courseId, "modules"],
    queryFn: async () => {
      const res = await fetch(`/api/canvas/courses/${courseId}/modules`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch modules");
      return res.json();
    },
    enabled: !!courseId,
  });
}

function useCourseGrades(courseId: number | null) {
  return useQuery({
    queryKey: ["/api/canvas/courses", courseId, "grades"],
    queryFn: async () => {
      const res = await fetch(`/api/canvas/courses/${courseId}/grades`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch grades");
      return res.json();
    },
    enabled: !!courseId,
  });
}

function useCoursePeople(courseId: number | null) {
  return useQuery({
    queryKey: ["/api/canvas/courses", courseId, "people"],
    queryFn: async () => {
      const res = await fetch(`/api/canvas/courses/${courseId}/people`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch people");
      return res.json();
    },
    enabled: !!courseId,
  });
}

function useCourseAnnouncements(courseId: number | null) {
  return useQuery({
    queryKey: ["/api/canvas/courses", courseId, "announcements"],
    queryFn: async () => {
      const res = await fetch(`/api/canvas/courses/${courseId}/announcements`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch announcements");
      return res.json();
    },
    enabled: !!courseId,
  });
}

function getModuleItemIcon(type: string) {
  switch (type) {
    case "Assignment": return FileText;
    case "Quiz": return HelpCircle;
    case "File": return FileText;
    case "ExternalUrl": return Link2;
    case "ExternalTool": return Link2;
    case "Discussion": return Megaphone;
    case "Page": return BookOpen;
    default: return Circle;
  }
}

function ModulesTab({ courseId }: { courseId: number }) {
  const { data: modules, isLoading } = useCourseModules(courseId);

  if (isLoading) return <LoadingState text="Loading modules..." />;

  if (!modules || modules.length === 0) {
    return <EmptyState icon={BookOpen} title="No Modules" description="This course doesn't have any modules yet." />;
  }

  return (
    <div className="space-y-4">
      {modules.map((mod: any, i: number) => (
        <motion.div
          key={mod.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
        >
          <Card>
            <CardHeader className="flex flex-row items-center gap-3 pb-3">
              <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center">
                <BookOpen className="w-4 h-4 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <CardTitle className="text-base">{mod.name}</CardTitle>
                <p className="text-xs text-muted-foreground">{mod.items_count || 0} items</p>
              </div>
              {mod.state === "completed" && (
                <Badge variant="secondary">
                  <CheckCircle2 className="w-3 h-3 mr-1" /> Complete
                </Badge>
              )}
            </CardHeader>
            {mod.items && mod.items.length > 0 && (
              <CardContent className="pt-0">
                <div className="space-y-1">
                  {mod.items.map((item: any) => {
                    const ItemIcon = getModuleItemIcon(item.type);
                    const isCompleted = item.completion_requirement?.completed;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center gap-3 py-2 px-3 rounded-md text-sm"
                        data-testid={`module-item-${item.id}`}
                      >
                        {isCompleted ? (
                          <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                        ) : (
                          <ItemIcon className="w-4 h-4 text-muted-foreground shrink-0" />
                        )}
                        <span className={cn("flex-1 truncate", isCompleted && "text-muted-foreground")}>{item.title}</span>
                        <Badge variant="secondary" className="text-xs shrink-0">{item.type}</Badge>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            )}
          </Card>
        </motion.div>
      ))}
    </div>
  );
}

function GradesTab({ courseId }: { courseId: number }) {
  const { data: grades, isLoading } = useCourseGrades(courseId);

  if (isLoading) return <LoadingState text="Loading grades..." />;

  if (!grades) {
    return <EmptyState icon={TrendingUp} title="No Grades" description="No grade data available for this course." />;
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-sm text-muted-foreground mb-1">Current Score</p>
            <p className="text-4xl font-bold text-primary">{grades.currentScore != null ? `${grades.currentScore}%` : "--"}</p>
            {grades.currentGrade && <p className="text-sm text-muted-foreground mt-1">Grade: {grades.currentGrade}</p>}
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6 text-center">
            <p className="text-sm text-muted-foreground mb-1">Final Score</p>
            <p className="text-4xl font-bold">{grades.finalScore != null ? `${grades.finalScore}%` : "--"}</p>
            {grades.finalGrade && <p className="text-sm text-muted-foreground mt-1">Grade: {grades.finalGrade}</p>}
          </CardContent>
        </Card>
      </div>

      {grades.assignments && grades.assignments.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Assignment Grades</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-1">
              <div className="grid grid-cols-12 gap-2 text-xs font-medium text-muted-foreground px-3 py-2">
                <span className="col-span-5">Assignment</span>
                <span className="col-span-2 text-right">Score</span>
                <span className="col-span-2 text-right">Out of</span>
                <span className="col-span-3 text-right">Status</span>
              </div>
              {grades.assignments.map((a: any) => (
                <div key={a.id} className="grid grid-cols-12 gap-2 items-center px-3 py-2.5 rounded-md text-sm">
                  <span className="col-span-5 truncate font-medium">{a.name}</span>
                  <span className="col-span-2 text-right tabular-nums">{a.score != null ? a.score : "--"}</span>
                  <span className="col-span-2 text-right tabular-nums text-muted-foreground">{a.pointsPossible || "--"}</span>
                  <span className="col-span-3 text-right">
                    <Badge
                      variant={a.workflowState === "graded" ? "default" : "secondary"}
                    >
                      {a.workflowState === "graded" ? "Graded" : a.workflowState === "submitted" ? "Submitted" : "Missing"}
                    </Badge>
                  </span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function PeopleTab({ courseId }: { courseId: number }) {
  const { data: people, isLoading } = useCoursePeople(courseId);

  if (isLoading) return <LoadingState text="Loading people..." />;

  if (!people || people.length === 0) {
    return <EmptyState icon={Users} title="No People" description="No enrollment data available." />;
  }

  const teachers = people.filter((p: any) => p.type === "TeacherEnrollment" || p.role === "TeacherEnrollment");
  const students = people.filter((p: any) => p.type === "StudentEnrollment" || p.role === "StudentEnrollment");
  const others = people.filter((p: any) =>
    p.type !== "TeacherEnrollment" && p.type !== "StudentEnrollment" &&
    p.role !== "TeacherEnrollment" && p.role !== "StudentEnrollment"
  );

  const PersonCard = ({ person, roleLabel }: { person: any; roleLabel: string }) => (
    <div className="flex items-center gap-3 p-3 rounded-md" data-testid={`person-${person.id}`}>
      <Avatar className="w-9 h-9">
        <AvatarImage src={person.user?.avatar_url} />
        <AvatarFallback>{person.user?.short_name?.[0] || "?"}</AvatarFallback>
      </Avatar>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium truncate">{person.user?.name || "Unknown"}</p>
        {person.user?.email && <p className="text-xs text-muted-foreground truncate">{person.user.email}</p>}
      </div>
      <Badge variant="secondary">{roleLabel}</Badge>
    </div>
  );

  return (
    <div className="space-y-6">
      {teachers.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <GraduationCap className="w-4 h-4" /> Instructors ({teachers.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-1">
            {teachers.map((t: any) => <PersonCard key={t.id} person={t} roleLabel="Teacher" />)}
          </CardContent>
        </Card>
      )}
      {students.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4" /> Students ({students.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-1">
            {students.map((s: any) => <PersonCard key={s.id} person={s} roleLabel="Student" />)}
          </CardContent>
        </Card>
      )}
      {others.length > 0 && (
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4" /> Other ({others.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="pt-0 space-y-1">
            {others.map((o: any) => <PersonCard key={o.id} person={o} roleLabel={o.role?.replace("Enrollment", "") || "Other"} />)}
          </CardContent>
        </Card>
      )}
    </div>
  );
}

function AnnouncementsTab({ courseId }: { courseId: number }) {
  const { data: announcements, isLoading } = useCourseAnnouncements(courseId);

  if (isLoading) return <LoadingState text="Loading announcements..." />;

  if (!announcements || announcements.length === 0) {
    return <EmptyState icon={Megaphone} title="No Announcements" description="No announcements have been posted for this course." />;
  }

  return (
    <div className="space-y-4">
      {announcements.map((ann: any, i: number) => (
        <motion.div
          key={ann.id}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.05 }}
        >
          <Card data-testid={`announcement-${ann.id}`}>
            <CardContent className="p-5">
              <div className="flex items-start gap-3">
                <Avatar className="w-9 h-9 mt-0.5">
                  <AvatarImage src={ann.author?.avatar_image_url} />
                  <AvatarFallback>{ann.author?.display_name?.[0] || "?"}</AvatarFallback>
                </Avatar>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <span className="font-semibold text-sm">{ann.author?.display_name}</span>
                    <span className="text-xs text-muted-foreground">
                      {ann.posted_at ? format(new Date(ann.posted_at), "MMM d, yyyy 'at' h:mm a") : ""}
                    </span>
                  </div>
                  <h4 className="font-medium mb-2">{ann.title}</h4>
                  <div
                    className="text-sm text-muted-foreground prose prose-sm max-w-none"
                    dangerouslySetInnerHTML={{ __html: (ann.message || "").replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "") }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      ))}
    </div>
  );
}

function LoadingState({ text }: { text: string }) {
  return (
    <div className="flex items-center justify-center py-12 text-muted-foreground">
      <Loader2 className="w-5 h-5 animate-spin mr-2" />
      {text}
    </div>
  );
}

function EmptyState({ icon: Icon, title, description }: { icon: any; title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
      <Icon className="w-10 h-10 mb-3 opacity-20" />
      <h3 className="text-lg font-medium">{title}</h3>
      <p className="text-sm">{description}</p>
    </div>
  );
}

export default function CourseDetail() {
  const params = useParams<{ id: string }>();
  const subjectId = Number(params.id);
  const { data: subjects, isLoading } = useSubjects();
  const subject = subjects?.find(s => s.id === subjectId);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!subject) {
    return (
      <div className="space-y-4">
        <Link href="/subjects">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Subjects
          </Button>
        </Link>
        <EmptyState icon={BookOpen} title="Course Not Found" description="This course doesn't exist or you don't have access." />
      </div>
    );
  }

  if (!subject.canvasCourseId) {
    return (
      <div className="space-y-4">
        <Link href="/subjects">
          <Button variant="ghost" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" /> Back to Subjects
          </Button>
        </Link>
        <div className="flex flex-col items-center py-12">
          <div className="w-16 h-16 rounded-2xl mb-4 flex items-center justify-center text-white" style={{ backgroundColor: subject.color }}>
            <BookOpen className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold mb-2">{subject.name}</h2>
          <p className="text-muted-foreground text-center max-w-md">
            This subject is not linked to Canvas. Sync your courses from Canvas settings to access modules, grades, and people.
          </p>
          <Link href="/canvas-settings">
            <Button className="mt-4">Go to Canvas Settings</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <motion.div
      className="space-y-6"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
    >
      <div className="flex items-center gap-3">
        <Link href="/subjects">
          <Button variant="ghost" size="icon" data-testid="button-back-subjects">
            <ArrowLeft className="w-4 h-4" />
          </Button>
        </Link>
        <div className="w-12 h-12 rounded-xl flex items-center justify-center text-white shadow-md" style={{ backgroundColor: subject.color }}>
          <BookOpen className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-course-title">{subject.name}</h1>
          <p className="text-sm text-muted-foreground">{subject.semester}</p>
        </div>
      </div>

      <Tabs defaultValue="modules" className="w-full">
        <TabsList className="w-full justify-start" data-testid="tabs-course">
          <TabsTrigger value="modules" data-testid="tab-modules">
            <BookOpen className="w-4 h-4 mr-1.5" /> Modules
          </TabsTrigger>
          <TabsTrigger value="grades" data-testid="tab-grades">
            <TrendingUp className="w-4 h-4 mr-1.5" /> Grades
          </TabsTrigger>
          <TabsTrigger value="people" data-testid="tab-people">
            <Users className="w-4 h-4 mr-1.5" /> People
          </TabsTrigger>
          <TabsTrigger value="announcements" data-testid="tab-announcements">
            <Megaphone className="w-4 h-4 mr-1.5" /> Announcements
          </TabsTrigger>
        </TabsList>

        <TabsContent value="modules" className="mt-4">
          <ModulesTab courseId={subject.canvasCourseId} />
        </TabsContent>
        <TabsContent value="grades" className="mt-4">
          <GradesTab courseId={subject.canvasCourseId} />
        </TabsContent>
        <TabsContent value="people" className="mt-4">
          <PeopleTab courseId={subject.canvasCourseId} />
        </TabsContent>
        <TabsContent value="announcements" className="mt-4">
          <AnnouncementsTab courseId={subject.canvasCourseId} />
        </TabsContent>
      </Tabs>
    </motion.div>
  );
}
