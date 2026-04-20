import React, { useState } from 'react';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogFooter 
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { SyncService } from '@/src/lib/SyncService';
import { type Issue } from '@/src/lib/db';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';

// Note: Shadcn Select might not be installed yet, I'll fallback to a simpler version if needed, 
// but I'll try to use it and install if missing.
// Actually I didn't add 'select' to shadcn add. I'll add it now.

interface IssueDialogProps {
  isOpen: boolean;
  onClose: () => void;
  issue?: Issue;
}

export function IssueDialog({ isOpen, onClose, issue }: IssueDialogProps) {
  const [title, setTitle] = useState(issue?.title || '');
  const [description, setDescription] = useState(issue?.description || '');
  const [priority, setPriority] = useState<Issue['priority']>(issue?.priority || 'medium');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setIsSubmitting(true);
    try {
      if (issue) {
        await SyncService.updateIssue(issue.id, { title, description, priority });
        toast.info('Issue updated');
      } else {
        await SyncService.addIssue({
          title,
          description,
          status: 'todo',
          priority,
          order: 0,
        });
        toast.success('Issue created');
      }
      reset();
      onClose();
    } catch (err) {
      toast.error('Operation failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const reset = () => {
    setTitle('');
    setDescription('');
    setPriority('medium');
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px] bg-[#0D0D0D] border-[#262626] text-[#EDEDED]">
        <DialogHeader>
          <DialogTitle className="font-serif italic text-xl">
            {issue ? 'Edit Issue' : 'New Issue'}
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 py-6">
          <div className="space-y-2">
            <label className="text-[10px] font-mono uppercase tracking-widest text-[#737373]">
              Title
            </label>
            <Input 
              placeholder="e.g., Implement local storage" 
              value={title} 
              onChange={(e) => setTitle(e.target.value)}
              required
              className="bg-[#141414] border-[#262626] focus:border-[#7C3AED] focus:ring-0 rounded-sm font-sans"
            />
          </div>
          <div className="space-y-2">
            <label className="text-[10px] font-mono uppercase tracking-widest text-[#737373]">
              Description
            </label>
            <Textarea 
              placeholder="Provide more context..." 
              className="resize-none bg-[#141414] border-[#262626] focus:border-[#7C3AED] focus:ring-0 rounded-sm font-sans h-32"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </div>
          <div className="space-y-2 flex flex-col">
            <label className="text-[10px] font-mono uppercase tracking-widest text-[#737373] mb-2">
              Priority
            </label>
            <div className="flex gap-2">
              {(['low', 'medium', 'high'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriority(p)}
                  className={cn(
                    "flex-1 text-[10px] py-2 rounded-sm border uppercase font-mono tracking-tighter transition-all",
                    priority === p 
                      ? p === 'high' ? "bg-[#EF4444] border-[#EF4444] text-white" : "bg-[#7C3AED] border-[#7C3AED] text-white"
                      : "bg-[#1A1A1A] border-[#262626] text-[#737373] hover:border-[#404040]"
                  )}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>
          <DialogFooter className="pt-6 gap-3">
            <Button type="button" variant="ghost" onClick={onClose} className="text-[#737373] hover:text-[#EDEDED] uppercase text-[10px] tracking-widest font-mono">
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting} className="bg-white hover:bg-[#EDEDED] text-black rounded-sm uppercase text-[10px] tracking-widest font-bold px-8 h-auto py-3">
              {isSubmitting ? 'Saving...' : issue ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
