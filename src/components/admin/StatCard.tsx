import { ReactNode } from 'react';
import { cn } from '../../lib/utils';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: ReactNode;
  trend?: {
    value: number;
    label: string;
  };
  className?: string;
}

export default function StatCard({ title, value, icon, trend, className }: StatCardProps) {
  return (
    <div className={cn("bg-surface dark:bg-surface-dark p-6 rounded-2xl border border-border dark:border-border-dark flex flex-col shadow-sm", className)}>
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-text-secondary font-medium text-sm">{title}</h3>
        <div className="w-10 h-10 rounded-full bg-background dark:bg-background flex items-center justify-center border border-border dark:border-border-dark">
          {icon}
        </div>
      </div>
      <div className="mt-auto">
        <div className="text-2xl font-bold text-text-primary mb-1 truncate" title={String(value)}>{value}</div>
        {trend && (
          <div className="flex items-center gap-1">
            <span className={cn(
              "text-xs font-semibold px-2 py-0.5 rounded-full",
              trend.value >= 0 ? "bg-success-light text-success" : "bg-error/10 text-error"
            )}>
              {trend.value >= 0 ? '+' : ''}{trend.value}%
            </span>
            <span className="text-text-muted text-xs">{trend.label}</span>
          </div>
        )}
      </div>
    </div>
  );
}
