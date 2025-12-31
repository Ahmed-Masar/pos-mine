import { LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/card";

interface StatsCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: number;
  description?: string;
  colorClass?: string;
}

export function StatsCard({ title, value, icon: Icon, trend, description, colorClass = "from-primary to-primary/80" }: StatsCardProps) {
  return (
    <Card className="p-5 gradient-card border-border hover:shadow-glow transition-smooth cursor-pointer group">
      <div className="flex items-start justify-between">
        <div className="space-y-1.5">
          <p className="text-xs text-muted-foreground">{title}</p>
          <p className="text-2xl font-bold">{value}</p>
          {(trend !== undefined || description) && (
            <p className={`text-xs flex items-center gap-1 ${trend && trend > 0 ? 'text-success' : trend && trend < 0 ? 'text-destructive' : 'text-muted-foreground'}`}>
              {trend !== undefined && (
                <>
                  <span className={`inline-block ${trend > 0 ? 'animate-bounce-subtle-up' : trend < 0 ? 'animate-bounce-subtle-down' : ''}`}>
                    {trend > 0 ? '↑' : trend < 0 ? '↓' : ''}
                  </span>
                  <span>{Math.abs(trend)}%</span>
                </>
              )}
              {description && <span className="text-muted-foreground">{description}</span>}
            </p>
          )}
        </div>
        <div className={`p-2.5 rounded-lg bg-gradient-to-br ${colorClass} group-hover:scale-110 transition-transform duration-300`}>
          <Icon className="h-5 w-5 text-white" />
        </div>
      </div>
    </Card>
  );
}
