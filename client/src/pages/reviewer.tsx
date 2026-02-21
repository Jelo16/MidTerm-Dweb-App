import { useState, useEffect } from "react";
import { useSubjects } from "@/hooks/use-subjects";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { BookOpen, Download, FileText, Loader2, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { buildUrl, api } from "@shared/routes";

interface ReviewSection {
  heading: string;
  summary: string;
  keyPoints: string[];
  definitions: { term: string; definition: string }[];
}

interface ReviewSummary {
  title: string;
  sections: ReviewSection[];
}

export default function Reviewer() {
  const { data: subjects } = useSubjects();
  const { toast } = useToast();
  
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [modules, setModules] = useState<any[]>([]);
  const [selectedModuleIds, setSelectedModuleIds] = useState<number[]>([]);
  const [loadingModules, setLoadingModules] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [summary, setSummary] = useState<ReviewSummary | null>(null);
  const [downloading, setDownloading] = useState<string | null>(null);

  const canvasCourses = subjects?.filter(s => s.canvasCourseId) || [];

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

  const toggleModule = (id: number) => {
    setSelectedModuleIds(prev =>
      prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
    );
  };

  const selectAll = () => {
    if (selectedModuleIds.length === modules.length) {
      setSelectedModuleIds([]);
    } else {
      setSelectedModuleIds(modules.map(m => m.id));
    }
  };

  const handleGenerate = async () => {
    if (!selectedCourseId || selectedModuleIds.length === 0) {
      toast({ title: "Error", description: "Select a course and at least one module", variant: "destructive" });
      return;
    }
    setGenerating(true);
    try {
      const res = await fetch("/api/reviewer/summarize", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ courseId: selectedCourseId, moduleIds: selectedModuleIds }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to generate review");
      const data = await res.json();
      setSummary(data);
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Failed to generate review", variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = async (format: "docx" | "pdf") => {
    if (!summary) return;
    setDownloading(format);
    try {
      const res = await fetch("/api/reviewer/download", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ format, summary }),
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to download");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `review.${format}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (err: any) {
      toast({ title: "Error", description: err.message || "Download failed", variant: "destructive" });
    } finally {
      setDownloading(null);
    }
  };

  if (summary) {
    return (
      <div className="max-w-4xl mx-auto space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500" data-testid="page-reviewer-summary">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <div>
            <Button variant="ghost" className="gap-2 mb-2" onClick={() => setSummary(null)} data-testid="button-back-reviewer">
              <ArrowLeft className="w-4 h-4" /> Back
            </Button>
            <h1 className="text-2xl font-bold" data-testid="text-review-title">{summary.title}</h1>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" className="gap-2" onClick={() => handleDownload("docx")} disabled={!!downloading} data-testid="button-download-docx">
              {downloading === "docx" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
              Word
            </Button>
            <Button variant="outline" className="gap-2" onClick={() => handleDownload("pdf")} disabled={!!downloading} data-testid="button-download-pdf">
              {downloading === "pdf" ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
              PDF
            </Button>
          </div>
        </div>

        <div className="space-y-6">
          {summary.sections.map((section, i) => (
            <Card key={i} data-testid={`review-section-${i}`}>
              <CardHeader>
                <CardTitle className="text-lg">{section.heading}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {section.summary && (
                  <p className="text-muted-foreground leading-relaxed">{section.summary}</p>
                )}
                
                {section.keyPoints && section.keyPoints.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-semibold text-sm">Key Points</h4>
                    <ul className="space-y-1.5">
                      {section.keyPoints.map((point, j) => (
                        <li key={j} className="flex gap-2 text-sm">
                          <span className="text-primary mt-1 shrink-0">&#8226;</span>
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {section.definitions && section.definitions.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="font-semibold text-sm">Key Terms</h4>
                    <div className="bg-muted/50 rounded-md p-4 space-y-3">
                      {section.definitions.map((def, k) => (
                        <div key={k} className="text-sm">
                          <span className="font-semibold text-primary">{def.term}: </span>
                          <span className="text-muted-foreground">{def.definition}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="flex gap-2 justify-center flex-wrap pb-8">
          <Button variant="outline" className="gap-2" onClick={() => handleDownload("docx")} disabled={!!downloading}>
            {downloading === "docx" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
            Download as Word
          </Button>
          <Button variant="outline" className="gap-2" onClick={() => handleDownload("pdf")} disabled={!!downloading}>
            {downloading === "pdf" ? <Loader2 className="w-4 h-4 animate-spin" /> : <FileText className="w-4 h-4" />}
            Download as PDF
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8" data-testid="page-reviewer">
      <div>
        <h1 className="text-3xl font-bold tracking-tight" data-testid="text-reviewer-title">Reviewer</h1>
        <p className="text-muted-foreground">Select modules from your courses to generate a comprehensive study review</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Select Course & Modules</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label>Course</Label>
            {canvasCourses.length === 0 ? (
              <p className="text-sm text-muted-foreground">No Canvas courses synced yet. Go to Canvas Settings to sync your courses first.</p>
            ) : (
              <Select onValueChange={(v) => setSelectedCourseId(Number(v))} value={selectedCourseId?.toString() || ""}>
                <SelectTrigger data-testid="select-reviewer-course"><SelectValue placeholder="Choose a course" /></SelectTrigger>
                <SelectContent>
                  {canvasCourses.map(c => (
                    <SelectItem key={c.id} value={c.canvasCourseId!.toString()}>{c.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </div>

          {loadingModules && (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="w-4 h-4 animate-spin" /> Loading modules...
            </div>
          )}

          {modules.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Label>Modules</Label>
                <button onClick={selectAll} className="text-xs text-primary hover:underline" data-testid="button-select-all-modules">
                  {selectedModuleIds.length === modules.length ? "Deselect All" : "Select All"}
                </button>
              </div>
              <div className="space-y-1 max-h-60 overflow-y-auto border rounded-md p-3">
                {modules.map((m: any) => (
                  <label key={m.id} className="flex items-center gap-3 p-2 rounded-md cursor-pointer hover-elevate" data-testid={`checkbox-reviewer-module-${m.id}`}>
                    <Checkbox 
                      checked={selectedModuleIds.includes(m.id)}
                      onCheckedChange={() => toggleModule(m.id)}
                    />
                    <div className="flex-1 min-w-0">
                      <span className="text-sm font-medium">{m.name}</span>
                      {m.items_count > 0 && (
                        <span className="text-xs text-muted-foreground ml-2">{m.items_count} items</span>
                      )}
                    </div>
                  </label>
                ))}
              </div>
              <p className="text-xs text-muted-foreground">{selectedModuleIds.length} of {modules.length} modules selected</p>
            </div>
          )}

          <Button 
            className="w-full gap-2" 
            onClick={handleGenerate}
            disabled={generating || selectedModuleIds.length === 0}
            data-testid="button-generate-review"
          >
            {generating ? (
              <><Loader2 className="w-4 h-4 animate-spin" /> Generating Review...</>
            ) : (
              <><BookOpen className="w-4 h-4" /> Generate Review</>
            )}
          </Button>
        </CardContent>
      </Card>

      {canvasCourses.length === 0 && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <BookOpen className="w-12 h-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Courses Available</h3>
            <p className="text-muted-foreground text-sm max-w-sm">Sync your Canvas courses first to use the Reviewer. Go to Canvas Settings to get started.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
