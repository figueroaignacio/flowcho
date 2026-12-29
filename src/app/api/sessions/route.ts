import { eraseSessions, readSessions, saveSessions } from '@/features/account/sessions';

export const GET = readSessions;
export const PUT = saveSessions;
export const DELETE = eraseSessions;
