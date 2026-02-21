import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { format } from "date-fns";
import { Megaphone, Loader2, Inbox as InboxIcon } from "lucide-react";
import { motion } from "framer-motion";

function useAllAnnouncements() {
  return useQuery({
    queryKey: ["/api/canvas/announcements"],
    queryFn: async () => {
      const res = await fetch("/api/canvas/announcements", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch announcements");
      return res.json();
    },
  });
}

export default function InboxPage() {
  const { data: announcements, isLoading } = useAllAnnouncements();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight" data-testid="text-inbox-title">Inbox</h1>
        <p className="text-muted-foreground">Announcements from your Canvas courses</p>
      </div>

      {(!announcements || announcements.length === 0) ? (
        <div className="flex flex-col items-center justify-center py-16 text-center text-muted-foreground">
          <InboxIcon className="w-12 h-12 mb-4 opacity-20" />
          <h3 className="text-lg font-medium">No Announcements</h3>
          <p className="text-sm max-w-md">
            When your professors post announcements in Canvas, they will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {announcements.map((ann: any, i: number) => (
            <motion.div
              key={ann.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
            >
              <Card data-testid={`inbox-announcement-${ann.id}`}>
                <CardContent className="p-5">
                  <div className="flex items-start gap-3">
                    <Avatar className="w-10 h-10 mt-0.5">
                      <AvatarImage src={ann.author?.avatar_image_url} />
                      <AvatarFallback>{ann.author?.display_name?.[0] || "?"}</AvatarFallback>
                    </Avatar>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="font-semibold text-sm">{ann.author?.display_name}</span>
                        <Badge
                          variant="secondary"
                          style={{
                            borderLeft: `3px solid ${ann.subjectColor || "#6366f1"}`,
                          }}
                        >
                          {ann.subjectName}
                        </Badge>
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
      )}
    </div>
  );
}
