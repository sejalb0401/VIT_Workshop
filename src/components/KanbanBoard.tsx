import React, { useState, useMemo } from 'react';
import { 
  DndContext, 
  DragOverlay, 
  closestCorners, 
  KeyboardSensor, 
  PointerSensor, 
  useSensor, 
  useSensors,
  type DragStartEvent,
  type DragOverEvent,
  type DragEndEvent,
  defaultDropAnimationSideEffects
} from '@dnd-kit/core';
import { 
  arrayMove, 
  SortableContext, 
  sortableKeyboardCoordinates, 
  verticalListSortingStrategy 
} from '@dnd-kit/sortable';
import { useLiveQuery } from 'dexie-react-hooks';
import { db, type Issue } from '@/src/lib/db';
import { SyncService } from '@/src/lib/SyncService';
import { KanbanColumn } from '@/src/components/KanbanColumn';
import { KanbanCard } from '@/src/components/KanbanCard';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import { IssueDialog } from '@/src/components/IssueDialog';

const COLUMNS: { id: Issue['status']; title: string }[] = [
  { id: 'todo', title: 'To Do' },
  { id: 'in-progress', title: 'In Progress' },
  { id: 'done', title: 'Done' }
];

export function KanbanBoard() {
  const issues = useLiveQuery(() => db.issues.toArray()) || [];
  const [activeId, setActiveId] = useState<string | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5,
      },
    }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  const activeIssue = useMemo(() => 
    issues.find((issue) => issue.id === activeId),
    [activeId, issues]
  );

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string);
  };

  const handleDragOver = async (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;

    const activeIssue = issues.find(i => i.id === active.id);
    if (!activeIssue) return;

    const overId = over.id as string;
    const isColumn = COLUMNS.some(c => c.id === overId);

    if (isColumn) {
      if (activeIssue.status !== overId) {
        await SyncService.updateIssue(activeIssue.id, { status: overId as Issue['status'] });
      }
      return;
    }

    const overIssue = issues.find(i => i.id === overId);
    if (overIssue && activeIssue.status !== overIssue.status) {
      await SyncService.updateIssue(activeIssue.id, { status: overIssue.status });
    }
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveId(null);

    if (!over) return;

    const activeId = active.id as string;
    const overId = over.id as string;

    if (activeId === overId) return;

    const activeIssue = issues.find(i => i.id === activeId);
    if (!activeIssue) return;

    const columnIssues = issues
      .filter(i => i.status === activeIssue.status)
      .sort((a, b) => a.order - b.order);

    const oldIndex = columnIssues.findIndex(i => i.id === activeId);
    const newIndex = columnIssues.findIndex(i => i.id === overId);

    if (newIndex !== -1) {
      const newArray = arrayMove(columnIssues, oldIndex, newIndex);
      // Update orders in DB
      for (let i = 0; i < newArray.length; i++) {
        if (newArray[i].order !== i) {
          await SyncService.updateIssue(newArray[i].id, { order: i });
        }
      }
    }
  };

  return (
    <div className="flex h-screen bg-[#0A0A0A] text-[#EDEDED] overflow-hidden">
      {/* Sidebar Rail */}
      <aside className="w-16 border-r border-[#262626] flex flex-col items-center py-6 gap-8 bg-[#0D0D0D] flex-shrink-0">
        <div className="w-10 h-10 bg-[#7C3AED] rounded-md flex items-center justify-center font-bold text-white shadow-[0_0_15px_rgba(124,58,237,0.3)]">ST</div>
        <div className="flex flex-col gap-6 opacity-40">
          <div className="w-5 h-5 border border-white"></div>
          <div className="w-5 h-5 rounded-full border border-white"></div>
          <div className="w-5 h-5 border border-white rotate-45"></div>
          <div className="w-5 h-5 border-l-2 border-b-2 border-white"></div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="h-20 border-b border-[#262626] flex items-center justify-between px-8 bg-[#0D0D0D] flex-shrink-0">
          <div>
            <div className="text-[10px] uppercase tracking-widest text-[#737373] mb-1 font-mono">Project / SwiftTrack-Issue-Board</div>
            <h1 className="text-2xl font-serif italic text-[#EDEDED]">LocalSync / Kanban</h1>
          </div>
          <div className="flex items-center gap-6">
            <div className="flex -space-x-2">
              <div className="w-8 h-8 rounded-full bg-[#333] border-2 border-[#0A0A0A] flex items-center justify-center text-[10px] font-mono">JD</div>
              <div className="w-8 h-8 rounded-full bg-[#444] border-2 border-[#0A0A0A] flex items-center justify-center text-[10px] font-mono">SB</div>
              <div className="w-8 h-8 rounded-full bg-[#555] border-2 border-[#0A0A0A] flex items-center justify-center text-[10px] font-mono">+1</div>
            </div>
            <Button onClick={() => setIsDialogOpen(true)} className="bg-white hover:bg-gray-200 text-black text-xs font-semibold rounded-sm uppercase tracking-tighter px-6 py-2 h-auto transition-all">
              New Issue
            </Button>
          </div>
        </header>

        <div className="flex-1 overflow-x-auto p-8">
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
          >
            <div className="flex gap-8 h-full min-w-max">
              {COLUMNS.map((col, index) => (
                <KanbanColumn
                  key={col.id}
                  id={col.id}
                  title={col.title}
                  index={index + 1}
                  issues={issues
                    .filter((i) => i.status === col.id)
                    .sort((a, b) => a.order - b.order)}
                />
              ))}
            </div>

            <DragOverlay dropAnimation={{
              sideEffects: defaultDropAnimationSideEffects({
                styles: {
                  active: {
                    opacity: '0.4',
                  },
                },
              }),
            }}>
              {activeIssue ? <KanbanCard issue={activeIssue} isOverlay /> : null}
            </DragOverlay>
          </DndContext>
        </div>
      </main>

      <IssueDialog 
        isOpen={isDialogOpen} 
        onClose={() => setIsDialogOpen(false)} 
      />
    </div>
  );
}
