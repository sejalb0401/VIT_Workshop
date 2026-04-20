import React from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { type Issue } from '@/src/lib/db';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { Clock } from 'lucide-react';

interface KanbanCardProps {
  issue: Issue;
  isOverlay?: boolean;
  key?: React.Key;
}

const PRIORITY_COLORS = {
  low: "border-[#404040] text-[#A1A1A1]",
  medium: "border-[#7C3AED] text-[#7C3AED]",
  high: "border-[#EF4444] text-[#EF4444]",
};

export function KanbanCard({ issue, isOverlay }: KanbanCardProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: issue.id,
    disabled: isOverlay
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  const shortId = `ST-${issue.id.slice(0, 3).toUpperCase()}`;

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...attributes}
      {...listeners}
      className={cn(
        "cursor-grab active:cursor-grabbing group",
        isDragging && "opacity-0"
      )}
    >
      <div className={cn(
        "p-4 rounded-sm border transition-all duration-200",
        issue.status === 'in-progress' 
          ? "bg-[#1A1A1A] border-[#7C3AED]" 
          : "bg-[#141414] border-[#262626] hover:border-[#7C3AED]",
        !issue.synced && "border-l-4 border-l-yellow-600/50"
      )}>
        <div className="text-[10px] font-mono text-[#737373] mb-2 uppercase tracking-tight">
          {shortId}
        </div>
        
        <h3 className={cn(
          "font-serif text-lg leading-tight mb-3 text-[#EDEDED]",
          issue.status === 'done' && "line-through opacity-40"
        )}>
          {issue.title}
        </h3>

        <div className="flex justify-between items-center">
          <span className={cn(
            "text-[9px] px-2 py-0.5 border rounded-full uppercase tracking-wider font-semibold",
            PRIORITY_COLORS[issue.priority]
          )}>
            {issue.priority}
          </span>
          
          <div className="w-5 h-5 rounded-full bg-[#333] text-[8px] flex items-center justify-center font-mono border border-[#444]">
            JS
          </div>
        </div>
      </div>
    </div>
  );
}
