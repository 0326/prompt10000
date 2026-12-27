import { z } from 'zod';

export const ANALYTICS_EVENT_NAMES = [
  'page_view',
  'prompt_copy',
  'recipe_save',
  'recipe_remove',
  'style_compare',
  'model_select',
  'subject_select',
  'search',
  'inspiration_open',
] as const;

export const analyticsEventNameSchema = z.enum(ANALYTICS_EVENT_NAMES);
const analyticsIdSchema = z.string().regex(/^[a-zA-Z0-9_-]{8,80}$/);

export const analyticsEventInputSchema = z.object({
  eventId: z.string().uuid(),
  visitorId: analyticsIdSchema,
  sessionId: analyticsIdSchema,
  eventName: analyticsEventNameSchema,
  path: z.string().min(1).max(160).startsWith('/'),
  styleId: z.string().min(1).max(64).optional(),
  relatedStyleId: z.string().min(1).max(64).optional(),
  model: z.enum(['seedream', 'gpt', 'nano']).optional(),
  subjectPresetId: z.enum(['seed', 'trae', 'kitty', 'hajimi', 'other', 'all']).optional(),
  source: z.enum(['gallery', 'studio', 'inspiration', 'navigation', 'search']).optional(),
  result: z.enum(['copied', 'manual', 'failed', 'success']).optional(),
}).strict();

export const analyticsDaysSchema = z.coerce.number().int().min(1).max(90).default(30);
const countSchema = z.number().int().nonnegative();

export const analyticsDashboardSchema = z.object({
  range: z.object({
    days: z.number().int().min(1).max(90),
    startDate: z.string(),
    endDate: z.string(),
  }),
  summary: z.object({
    pageViews: countSchema,
    uniqueVisitors: countSchema,
    sessions: countSchema,
    activeUsers: countSchema,
    totalUsers: countSchema,
    newUsers: countSchema,
    anonymousVisitors: countSchema,
    promptCopies: countSchema,
    recipeSaves: countSchema,
  }),
  daily: z.array(z.object({
    date: z.string(),
    pageViews: countSchema,
    uniqueVisitors: countSchema,
    activeUsers: countSchema,
    promptCopies: countSchema,
  })),
  topStyles: z.array(z.object({
    styleId: z.string(),
    views: countSchema,
    uniqueVisitors: countSchema,
    promptCopies: countSchema,
    recipeSaves: countSchema,
    interactions: countSchema,
  })),
  events: z.array(z.object({
    eventName: analyticsEventNameSchema,
    count: countSchema,
    uniqueVisitors: countSchema,
  })),
  pages: z.array(z.object({
    path: z.string(),
    pageViews: countSchema,
    uniqueVisitors: countSchema,
  })),
});

export type AnalyticsEventInput = z.infer<typeof analyticsEventInputSchema>;
export type AnalyticsEventPayload = Omit<AnalyticsEventInput, 'eventId' | 'visitorId' | 'sessionId'>;
export type AnalyticsDashboard = z.infer<typeof analyticsDashboardSchema>;
export type AnalyticsEventName = z.infer<typeof analyticsEventNameSchema>;
