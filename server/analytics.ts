import {
  analyticsDashboardSchema,
  analyticsEventInputSchema,
  type AnalyticsDashboard,
  type AnalyticsEventInput,
} from '../shared/analytics.js';
import { databaseConfigured, databaseFetch } from './database.js';

export async function recordAnalyticsEvent(input: AnalyticsEventInput, subject?: string): Promise<boolean> {
  const event = analyticsEventInputSchema.parse(input);
  if (!databaseConfigured()) return false;
  await databaseFetch('/rest/v1/analytics_events', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Prefer: 'resolution=ignore-duplicates,return=minimal',
    },
    body: JSON.stringify({
      id: event.eventId,
      visitor_id: event.visitorId,
      session_id: event.sessionId,
      subject: subject || null,
      event_name: event.eventName,
      path: event.path,
      style_id: event.styleId ?? null,
      related_style_id: event.relatedStyleId ?? null,
      model: event.model ?? null,
      subject_preset_id: event.subjectPresetId ?? null,
      source: event.source ?? null,
      result: event.result ?? null,
    }),
  });
  return true;
}

export async function readAnalyticsDashboard(days: number): Promise<AnalyticsDashboard> {
  const response = await databaseFetch('/rest/v1/rpc/read_analytics_dashboard', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_days: days }),
  });
  return analyticsDashboardSchema.parse(await response.json());
}
