import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { type Issue } from '@/src/lib/db';
import { KanbanCard } from '@/src/components/KanbanCard';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface KanbanColumnProps {
  id: string;
  title: string;
  index: number;
  issues: Issue[];
  key?: React.Key;
}

export function KanbanColumn({ id, title, index, issues }: KanbanColumnProps) {
  const { setNodeRef, isOver } = useDroppable({
    id,
  });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        "flex flex-col w-80 h-full transition-colors",
      )}
    >
      <div className="flex items-center justify-between border-b border-[#333] pb-2 mb-4">
        <span className={cn(
          "text-xs font-mono uppercase tracking-tight",
          id === 'in-progress' ? "text-[#7C3AED]" : "text-[#737373]"
        )}>
          0{index} / {title}
        </span>
        <span className={cn(
          "text-[10px] px-2 py-0.5 rounded-full",
          id === 'in-progress' ? "bg-[#7C3AED] text-white" : "bg-[#1A1A1A] text-[#737373]"
        )}>
          {issues.length}
        </span>
      </div>

      <div className="flex flex-col gap-3 h-full overflow-y-auto pr-1 scrollbar-hide">
        <SortableContext items={issues.map((i) => i.id)} strategy={verticalListSortingStrategy}>
          {issues.map((issue) => (
            <KanbanCard key={issue.id} issue={issue} />
          ))}
        </SortableContext>
        {isOver && (
          <div className="h-24 border-2 border-dashed border-[#262626] rounded-sm bg-[#0D0D0D]/50" />
        )}
      </div>
    </div>
  );
}
