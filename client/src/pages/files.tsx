import { useFiles } from "@/hooks/use-stats";
import { useSubjects } from "@/hooks/use-subjects";
import { Button } from "@/components/ui/button";
import { FolderOpen, File, Upload, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";

export default function Files() {
  const { data: files, isLoading } = useFiles();
  const { data: subjects } = useSubjects();

  // Mock upload handler
  const handleUpload = () => {
    alert("File upload is mocked in this demo.");
  };

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Smart Files</h1>
          <p className="text-muted-foreground">Organized automatically by subject</p>
        </div>
        <Button className="gap-2 shadow-lg shadow-primary/25 rounded-full px-6" onClick={handleUpload}>
          <Upload className="w-4 h-4" /> Upload File
        </Button>
      </div>

      <div className="bg-card rounded-2xl border shadow-sm p-6 space-y-4">
        <div className="flex gap-4 items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input className="pl-10" placeholder="Search files..." />
          </div>
        </div>

        <div className="rounded-xl border overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead>File Name</TableHead>
                <TableHead>Subject</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Uploaded</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {files?.map((file) => (
                <TableRow key={file.id} className="hover:bg-muted/20">
                  <TableCell className="font-medium flex items-center gap-2">
                    <div className="w-8 h-8 rounded bg-primary/10 flex items-center justify-center text-primary">
                      <File className="w-4 h-4" />
                    </div>
                    {file.name}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {subjects?.find(s => s.id === file.subjectId)?.name || 'General'}
                    </Badge>
                  </TableCell>
                  <TableCell className="uppercase text-xs font-bold text-muted-foreground">{file.fileType}</TableCell>
                  <TableCell className="text-muted-foreground">{Math.round(file.size / 1024)} KB</TableCell>
                  <TableCell className="text-muted-foreground">{format(new Date(file.uploadedAt), "MMM d, yyyy")}</TableCell>
                </TableRow>
              ))}
              {files?.length === 0 && (
                <TableRow>
                  <TableCell colSpan={5} className="text-center py-12 text-muted-foreground">
                    <FolderOpen className="w-12 h-12 mx-auto mb-2 opacity-20" />
                    No files found
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  );
}
