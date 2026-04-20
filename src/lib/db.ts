import Dexie, { type Table } from 'dexie';

export interface Issue {
  id: string; // Using string UUIDs for better sync compatibility
  title: string;
  description: string;
  status: 'todo' | 'in-progress' | 'done';
  priority: 'low' | 'medium' | 'high';
  order: number;
  createdAt: number;
  updatedAt: number;
  synced: boolean;
}

export class SwiftTrackDB extends Dexie {
  issues!: Table<Issue>;

  constructor() {
    super('SwiftTrackDB');
    this.version(1).stores({
      issues: 'id, title, status, priority, order, createdAt, synced'
    });
  }
}

export const db = new SwiftTrackDB();
