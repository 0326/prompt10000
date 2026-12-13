import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import type { AnalyticsEventInput, AnalyticsEventPayload } from '../shared/analytics.js';

type AnalyticsSender = (event: AnalyticsEventInput) => Promise<void>;

let send: AnalyticsSender = async () => {};
let memoryVisitorId = '';
let memorySessionId = '';

export function configureAnalytics(sender: AnalyticsSender): void {
  send = sender;
}

function persistentId(kind: 'visitor' | 'session'): string {
  const memoryId = kind === 'visitor' ? memoryVisitorId : memorySessionId;
  if (memoryId) return memoryId;
  const key = `qiantu.analytics.${kind}`;
  try {
    const storage = kind === 'visitor' ? window.localStorage : window.sessionStorage;
    const existing = storage.getItem(key);
    if (existing && /^[a-zA-Z0-9_-]{8,80}$/.test(existing)) {
      if (kind === 'visitor') memoryVisitorId = existing;
      else memorySessionId = existing;
      return existing;
    }
    const created = `${kind}_${crypto.randomUUID()}`;
    storage.setItem(key, created);
    if (kind === 'visitor') memoryVisitorId = created;
    else memorySessionId = created;
    return created;
  } catch {
    const created = `${kind}_${crypto.randomUUID()}`;
    if (kind === 'visitor') memoryVisitorId = created;
    else memorySessionId = created;
    return created;
  }
}

export function createAnalyticsEvent(payload: AnalyticsEventPayload): AnalyticsEventInput {
  return {
    ...payload,
    eventId: crypto.randomUUID(),
    visitorId: persistentId('visitor'),
    sessionId: persistentId('session'),
  };
}

export function trackAnalytics(payload: AnalyticsEventPayload): void {
  void send(createAnalyticsEvent(payload)).catch(() => {});
}

export function AnalyticsPageViewTracker() {
  const location = useLocation();

  useEffect(() => {
    const studioMatch = /^\/studio\/([^/]+)/.exec(location.pathname);
    trackAnalytics({
      eventName: 'page_view',
      path: location.pathname,
      styleId: studioMatch?.[1]?.slice(0, 64),
      source: 'navigation',
    });
  }, [location.pathname]);

  return null;
}
