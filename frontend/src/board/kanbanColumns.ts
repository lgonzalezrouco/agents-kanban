import type { KanbanColumn } from '@/model/job/KanbanColumn.js';

export const KANBAN_COLUMNS: { id: KanbanColumn; title: string }[] = [
  { id: 'pending', title: 'Pending' },
  { id: 'running', title: 'Running' },
  { id: 'waitingApproval', title: 'Waiting Approval' },
  { id: 'done', title: 'Done' },
];
