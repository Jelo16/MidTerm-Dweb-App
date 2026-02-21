import { useStats } from "@/hooks/use-stats";
import { useSchedules } from "@/hooks/use-schedules";
import { useAssignments } from "@/hooks/use-assignments";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { format } from "date-fns";
import { 
  Trophy, 
  Flame, 
  TrendingUp, 
  Clock, 
  CalendarCheck, 
  CheckCircle2, 
  BrainCircuit,
  AlertTriangle,
  Info
} from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { motion } from "framer-motion";

interface DashboardData {
  studyHours: number;
  performanceTrend: { name: string; score: number; title: string }[];
  tips: { title: string; description: string; type: string }[];
  totalAssignments: number;
  completedAssignments: number;
  pendingAssignments: number;
}

export default function Dashboard() {
  const { user } = useAuth();
  const { data: stats } = useStats();

  const { data: dashboard } = useQuery<DashboardData>({
    queryKey: ["/api/dashboard"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch dashboard");
      return res.json();
    },
  });

  const statCards = [
    { label: "Current Level", value: stats?.level || 1, icon: Trophy, color: "text-yellow-500", bg: "bg-yellow-500/10" },
    { label: "Day Streak", value: stats?.streakDays || 0, icon: Flame, color: "text-orange-500", bg: "bg-orange-500/10" },
    { label: "Total XP", value: stats?.xp || 0, icon: TrendingUp, color: "text-primary", bg: "bg-primary/10" },
    { label: "Study Hours", value: dashboard?.studyHours || 0, icon: Clock, color: "text-green-500", bg: "bg-green-500/10" },
  ];

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1 }
  };

  const chartData = dashboard?.performanceTrend || [];
  const tips = dashboard?.tips || [];

  const getTipIcon = (type: string) => {
    switch (type) {
      case "warning": return <AlertTriangle className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />;
      case "success": return <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />;
      default: return <Info className="w-4 h-4 text-primary shrink-0 mt-0.5" />;
    }
  };

  const getTipTitleColor = (type: string) => {
    switch (type) {
      case "warning": return "text-orange-600 dark:text-orange-400";
      case "success": return "text-green-600 dark:text-green-400";
      default: return "text-primary";
    }
  };

  return (
    <motion.div 
      className="space-y-8"
      variants={container}
      initial="hidden"
      animate="show"
      data-testid="page-dashboard"
    >
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold tracking-tight bg-gradient-to-r from-primary to-purple-600 bg-clip-text text-transparent" data-testid="text-dashboard-welcome">
            Welcome back, {user?.firstName}!
          </h1>
          <p className="text-muted-foreground mt-1">Here's your academic health overview for today.</p>
        </div>
        <div className="flex items-center gap-2 text-sm font-medium bg-card px-4 py-2 rounded-full border shadow-sm">
          <CalendarCheck className="w-4 h-4 text-primary" />
          {format(new Date(), "EEEE, MMMM do, yyyy")}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, i) => (
          <motion.div key={i} variants={item}>
            <Card className="hover:shadow-lg transition-all duration-300 border-none shadow-md">
              <CardContent className="p-6 flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-muted-foreground mb-1" data-testid={`text-stat-label-${i}`}>{stat.label}</p>
                  <h3 className="text-3xl font-bold tracking-tight" data-testid={`text-stat-value-${i}`}>{stat.value}</h3>
                </div>
                <div className={`p-4 rounded-2xl ${stat.bg}`}>
                  <stat.icon className={`w-6 h-6 ${stat.color}`} />
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <motion.div variants={item} className="lg:col-span-2">
          <Card className="h-full border-none shadow-lg">
            <CardHeader>
              <CardTitle data-testid="text-performance-title">Performance Trend</CardTitle>
              <CardDescription>
                {chartData.length > 0 
                  ? "Your exam scores from recent attempts" 
                  : "Complete exams to see your performance trend here"}
              </CardDescription>
            </CardHeader>
            <CardContent className="h-[300px]">
              {chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={chartData}>
                    <defs>
                      <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: 'hsl(var(--muted-foreground))', fontSize: 12}} dy={10} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill: 'hsl(var(--muted-foreground))', fontSize: 12}} domain={[0, 100]} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderRadius: '12px', border: '1px solid hsl(var(--border))', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                      formatter={(value: number) => [`${value}%`, 'Score']}
                    />
                    <Area type="monotone" dataKey="score" stroke="hsl(var(--primary))" strokeWidth={3} fillOpacity={1} fill="url(#colorScore)" />
                  </AreaChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground">
                  <div className="text-center">
                    <TrendingUp className="w-12 h-12 mx-auto mb-3 opacity-30" />
                    <p className="text-sm">No exam data yet</p>
                    <p className="text-xs mt-1">Take some exams to see your progress here</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        <motion.div variants={item}>
          <Card className="h-full border-none shadow-lg bg-gradient-to-b from-primary/5 to-transparent">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BrainCircuit className="w-5 h-5 text-primary" />
                Coach's Tips
              </CardTitle>
              <CardDescription>Personalized insights based on your activity</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4" data-testid="dashboard-tips">
              {tips.map((tip, i) => (
                <div key={i} className="bg-card p-4 rounded-xl border shadow-sm">
                  <div className="flex items-start gap-2">
                    {getTipIcon(tip.type)}
                    <div>
                      <h4 className={`font-semibold text-sm mb-1 ${getTipTitleColor(tip.type)}`} data-testid={`text-tip-title-${i}`}>{tip.title}</h4>
                      <p className="text-xs text-muted-foreground leading-relaxed" data-testid={`text-tip-desc-${i}`}>
                        {tip.description}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
              {tips.length === 0 && (
                <div className="bg-card p-4 rounded-xl border shadow-sm">
                  <h4 className="font-semibold text-sm mb-1 text-primary">Getting Started</h4>
                  <p className="text-xs text-muted-foreground leading-relaxed">
                    Sync your Canvas account, complete assignments and exams to get personalized tips.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </motion.div>
  );
}
