import { useAchievements } from "@/hooks/use-stats";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Trophy, Medal, Crown, Star } from "lucide-react";
import { motion } from "framer-motion";

export default function Scoreboard() {
  const { data: achievements, isLoading } = useAchievements();

  // Mock leaderboard data
  const leaderboard = [
    { name: "Alex Chen", xp: 12500, level: 12 },
    { name: "Sarah Jones", xp: 11200, level: 11 },
    { name: "You", xp: 9800, level: 9 }, // Highlight user
    { name: "Mike Ross", xp: 8500, level: 8 },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Smart Scoreboard</h1>
        <p className="text-muted-foreground">Track your progress and achievements</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 space-y-6">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Trophy className="w-5 h-5 text-yellow-500" /> Leaderboard
          </h2>
          <div className="bg-card rounded-2xl border shadow-sm overflow-hidden">
            {leaderboard.map((user, index) => (
              <div 
                key={index} 
                className={`flex items-center p-4 border-b last:border-0 ${user.name === 'You' ? 'bg-primary/5' : ''}`}
              >
                <div className="w-8 font-bold text-muted-foreground">#{index + 1}</div>
                <div className="flex-1 font-medium">{user.name}</div>
                <div className="text-right">
                  <div className="font-bold">{user.xp} XP</div>
                  <div className="text-xs text-muted-foreground">Lvl {user.level}</div>
                </div>
                {index === 0 && <Crown className="ml-4 w-5 h-5 text-yellow-500" />}
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-xl font-bold flex items-center gap-2">
            <Medal className="w-5 h-5 text-purple-500" /> Recent Badges
          </h2>
          <div className="grid gap-4">
            {achievements?.map((ach) => (
              <motion.div 
                key={ach.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-card p-4 rounded-xl border shadow-sm flex items-center gap-4"
              >
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-yellow-400 to-orange-500 flex items-center justify-center text-white shadow-md">
                  <Star className="w-6 h-6 fill-current" />
                </div>
                <div>
                  <h4 className="font-bold">{ach.title}</h4>
                  <p className="text-xs text-muted-foreground">{ach.description}</p>
                </div>
              </motion.div>
            ))}
            {achievements?.length === 0 && (
              <div className="text-center p-8 text-muted-foreground border-2 border-dashed rounded-xl">
                No badges yet. Keep studying!
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
