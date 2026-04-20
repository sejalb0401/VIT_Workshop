/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from 'react';
import { KanbanBoard } from '@/src/components/KanbanBoard';
import { SyncService } from '@/src/lib/SyncService';
import { Toaster } from '@/components/ui/sonner';

export default function App() {
  useEffect(() => {
    // Start auto-sync on mount
    SyncService.startAutoSync();
    
    return () => {
      SyncService.stopAutoSync();
    };
  }, []);

  return (
    <div className="h-screen w-full flex flex-col overflow-hidden">
      <KanbanBoard />
      <Toaster position="bottom-right" />
    </div>
  );
}
