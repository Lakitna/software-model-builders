/**
 * The board's column and label vocabulary, shared by the write commands so `move`, `new` and `merge`
 * never restate a status, priority or size list.
 */

export const DONE = 'done';

export const STAGES = [
    'backlog',
    'questions',
    'to-analyze',
    'to-plan',
    'todo',
    'in-progress',
    'review',
    'owner-review',
    'done',
] as const;

export const PRIORITIES = ['critical', 'high', 'medium', 'low'] as const;

export const SIZES = new Set(['size:xs', 'size:s', 'size:m', 'size:l', 'size:xl']);
