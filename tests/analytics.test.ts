import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../server/database.js', () => ({
  databaseConfigured: vi.fn(() => true),
  databaseFetch: vi.fn(),
}));

import { databaseFetch } from '../server/database.js';
import { readAnalyticsDashboard, recordAnalyticsEvent } from '../server/analytics.js';
import {
  ANALYTICS_EVENT_NAMES,
  analyticsDashboardSchema,
  analyticsDaysSchema,
  analyticsEventInputSchema,
  type AnalyticsEventInput,
} from '../shared/analytics.js';

const fetchMock = vi.mocked(databaseFetch);
const event: AnalyticsEventInput = {
  eventId: '7c456c1a-3a15-4f73-96f2-77a34a1c2830',
  visitorId: 'visitor_2be1479c-89f2-4b6b-a1a7-36780c0c342f',
  sessionId: 'session_08d70c15-1f12-4e17-b5e2-62438296a1a4',
  eventName: 'prompt_copy',
  path: '/studio/riso-overprint',
  styleId: 'riso-overprint',
  model: 'seedream',
  subjectPresetId: 'seed',
  source: 'studio',
  result: 'copied',
};

const dashboard = {
  range: { days: 7, startDate: '2026-12-07', endDate: '2026-12-13' },
  summary: {
    pageViews: 120,
    uniqueVisitors: 35,
    sessions: 48,
    activeUsers: 12,
    totalUsers: 30,
    newUsers: 4,
    anonymousVisitors: 25,
    promptCopies: 26,
    recipeSaves: 8,
  },
  daily: [{ date: '2026-12-13', pageViews: 20, uniqueVisitors: 8, activeUsers: 3, promptCopies: 5 }],
  topStyles: [{ styleId: 'riso-overprint', views: 12, uniqueVisitors: 7, promptCopies: 5, recipeSaves: 2, interactions: 19 }],
  events: [{ eventName: 'page_view', count: 120, uniqueVisitors: 35 }],
  pages: [{ path: '/', pageViews: 60, uniqueVisitors: 25 }],
};

describe('网站统计埋点', () => {
  beforeEach(() => fetchMock.mockReset());

  it('仅允许已定义事件和有界字段，不接收提示词正文等额外数据', () => {
    expect(ANALYTICS_EVENT_NAMES).toContain('page_view');
    expect(ANALYTICS_EVENT_NAMES).toContain('prompt_copy');
    expect(analyticsEventInputSchema.parse(event)).toEqual(event);
    expect(analyticsEventInputSchema.safeParse({ ...event, prompt: '私密提示词' }).success).toBe(false);
    expect(analyticsEventInputSchema.safeParse({ ...event, eventName: 'arbitrary_event' }).success).toBe(false);
    expect(analyticsEventInputSchema.safeParse({ ...event, path: 'https://example.com' }).success).toBe(false);
    expect(analyticsDaysSchema.parse(undefined)).toBe(30);
    expect(analyticsDaysSchema.safeParse(91).success).toBe(false);
  });

  it('写入时使用服务端会话身份，并通过事件 ID 忽略重复上报', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 201 }));
    await expect(recordAnalyticsEvent(event, 'verified-user')).resolves.toBe(true);

    const [path, init] = fetchMock.mock.calls[0]!;
    expect(path).toBe('/rest/v1/analytics_events');
    expect(init?.method).toBe('POST');
    expect(init?.headers).toMatchObject({ Prefer: 'resolution=ignore-duplicates,return=minimal' });
    const body = JSON.parse(String(init?.body)) as Record<string, unknown>;
    expect(body).toMatchObject({
      id: event.eventId,
      visitor_id: event.visitorId,
      session_id: event.sessionId,
      subject: 'verified-user',
      event_name: 'prompt_copy',
      style_id: 'riso-overprint',
      result: 'copied',
    });
    expect(body).not.toHaveProperty('prompt');
  });

  it('匿名事件不伪造用户身份', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 201 }));
    await recordAnalyticsEvent({ ...event, eventName: 'page_view', path: '/' });
    const body = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body)) as { subject: unknown };
    expect(body.subject).toBeNull();
  });

  it('通过数据库聚合函数读取并校验看板数据', async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(dashboard), { status: 200 }));
    await expect(readAnalyticsDashboard(7)).resolves.toEqual(dashboard);

    const [path, init] = fetchMock.mock.calls[0]!;
    expect(path).toBe('/rest/v1/rpc/read_analytics_dashboard');
    expect(JSON.parse(String(init?.body))).toEqual({ p_days: 7 });
    expect(analyticsDashboardSchema.parse(dashboard)).toEqual(dashboard);
  });
});
