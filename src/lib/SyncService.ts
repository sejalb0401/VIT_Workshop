import { db, type Issue } from './db';

const SYNC_INTERVAL = 30000; // 30 seconds

export class SyncService {
  private static intervalId: any = null;

  static async startAutoSync() {
    if (this.intervalId) return;
    this.intervalId = setInterval(() => this.sync(), SYNC_INTERVAL);
    // Initial sync
    await this.sync();
  }

  static stopAutoSync() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
  }

  static async sync() {
    try {
      // 1. Find all unsynced issues
      const unsyncedIssues = await db.issues.filter(i => !i.synced).toArray();
      
      const response = await fetch('/api/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ issues: unsyncedIssues })
      });

      if (response.ok) {
        const { issues: remoteIssues } = await response.json();
        
        // 2. Clear and bulk update local with server state
        // This is a simple reconciliation for the MVP
        await db.issues.clear();
        await db.issues.bulkAdd(remoteIssues);
        console.log('Sync complete:', remoteIssues.length, 'issues');
      }
    } catch (err) {
      console.warn('Sync failed (offline or server issues):', err);
    }
  }

  static async addIssue(issue: Omit<Issue, 'id' | 'createdAt' | 'updatedAt' | 'synced'>) {
    const newIssue: Issue = {
      ...issue,
      id: crypto.randomUUID(),
      createdAt: Date.now(),
      updatedAt: Date.now(),
      synced: false
    };
    await db.issues.add(newIssue);
    this.sync().catch(console.error); // Trigger background sync
    return newIssue;
  }

  static async updateIssue(id: string, updates: Partial<Issue>) {
    await db.issues.update(id, {
      ...updates,
      updatedAt: Date.now(),
      synced: false
    });
    this.sync().catch(console.error);
  }

  static async deleteIssue(id: string) {
    // For MVP, we just delete locally. Server sync would need a "deleted" flag for robust sync.
    // In this draft, we'll just delete and re-sync.
    await db.issues.delete(id);
    this.sync().catch(console.error);
  }
}
