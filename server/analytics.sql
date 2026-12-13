CREATE TABLE IF NOT EXISTS public.analytics_events (
  id text PRIMARY KEY,
  occurred_at timestamptz NOT NULL DEFAULT now(),
  visitor_id text NOT NULL,
  session_id text NOT NULL,
  subject text,
  event_name text NOT NULL,
  path text NOT NULL,
  style_id text,
  related_style_id text,
  model text,
  subject_preset_id text,
  source text,
  result text
);

CREATE INDEX IF NOT EXISTS analytics_events_occurred_at_idx
  ON public.analytics_events (occurred_at DESC);
CREATE INDEX IF NOT EXISTS analytics_events_style_occurred_at_idx
  ON public.analytics_events (style_id, occurred_at DESC)
  WHERE style_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS analytics_events_subject_idx
  ON public.analytics_events (subject)
  WHERE subject IS NOT NULL;

CREATE OR REPLACE FUNCTION public.read_analytics_dashboard(p_days integer DEFAULT 30)
RETURNS jsonb
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  WITH input AS (
    SELECT GREATEST(1, LEAST(90, COALESCE(p_days, 30))) AS days
  ),
  params AS (
    SELECT
      days,
      timezone(
        'Asia/Shanghai',
        (((NOW() AT TIME ZONE 'Asia/Shanghai')::date - (days - 1))::timestamp)
      ) AS start_at,
      ((NOW() AT TIME ZONE 'Asia/Shanghai')::date) AS end_date
    FROM input
  ),
  scoped AS (
    SELECT e.*
    FROM public.analytics_events AS e
    CROSS JOIN params AS p
    WHERE e.occurred_at >= p.start_at
      AND e.occurred_at < timezone('Asia/Shanghai', ((p.end_date + 1)::timestamp))
  ),
  user_first_seen AS (
    SELECT subject, MIN(occurred_at) AS first_at
    FROM public.analytics_events
    WHERE subject IS NOT NULL
    GROUP BY subject
  ),
  summary AS (
    SELECT jsonb_build_object(
      'pageViews', COUNT(*) FILTER (WHERE s.event_name = 'page_view'),
      'uniqueVisitors', COUNT(DISTINCT s.visitor_id),
      'sessions', COUNT(DISTINCT s.session_id),
      'activeUsers', COUNT(DISTINCT s.subject),
      'totalUsers', (SELECT COUNT(*) FROM user_first_seen),
      'newUsers', (
        SELECT COUNT(*)
        FROM user_first_seen AS u
        CROSS JOIN params AS p
        WHERE u.first_at >= p.start_at
          AND u.first_at < timezone('Asia/Shanghai', ((p.end_date + 1)::timestamp))
      ),
      'anonymousVisitors', COUNT(DISTINCT s.visitor_id) FILTER (WHERE s.subject IS NULL),
      'promptCopies', COUNT(*) FILTER (WHERE s.event_name = 'prompt_copy'),
      'recipeSaves', COUNT(*) FILTER (WHERE s.event_name = 'recipe_save')
    ) AS value
    FROM scoped AS s
  ),
  dates AS (
    SELECT generate_series(
      (p.start_at AT TIME ZONE 'Asia/Shanghai')::date,
      p.end_date,
      interval '1 day'
    )::date AS day
    FROM params AS p
  ),
  daily_counts AS (
    SELECT
      ((s.occurred_at AT TIME ZONE 'Asia/Shanghai')::date) AS day,
      COUNT(*) FILTER (WHERE s.event_name = 'page_view') AS page_views,
      COUNT(DISTINCT s.visitor_id) AS unique_visitors,
      COUNT(DISTINCT s.subject) AS active_users,
      COUNT(*) FILTER (WHERE s.event_name = 'prompt_copy') AS prompt_copies
    FROM scoped AS s
    GROUP BY day
  ),
  daily AS (
    SELECT COALESCE(jsonb_agg(
      jsonb_build_object(
        'date', d.day,
        'pageViews', COALESCE(c.page_views, 0),
        'uniqueVisitors', COALESCE(c.unique_visitors, 0),
        'activeUsers', COALESCE(c.active_users, 0),
        'promptCopies', COALESCE(c.prompt_copies, 0)
      ) ORDER BY d.day
    ), '[]'::jsonb) AS value
    FROM dates AS d
    LEFT JOIN daily_counts AS c ON c.day = d.day
  ),
  style_counts AS (
    SELECT
      s.style_id,
      COUNT(*) FILTER (
        WHERE s.event_name = 'page_view' AND s.path LIKE '/studio/%'
      ) AS views,
      COUNT(DISTINCT s.visitor_id) AS unique_visitors,
      COUNT(*) FILTER (WHERE s.event_name = 'prompt_copy') AS prompt_copies,
      COUNT(*) FILTER (WHERE s.event_name = 'recipe_save') AS recipe_saves,
      COUNT(*) AS interactions
    FROM scoped AS s
    WHERE s.style_id IS NOT NULL
    GROUP BY s.style_id
  ),
  top_styles AS (
    SELECT COALESCE(jsonb_agg(
      jsonb_build_object(
        'styleId', ranked.style_id,
        'views', ranked.views,
        'uniqueVisitors', ranked.unique_visitors,
        'promptCopies', ranked.prompt_copies,
        'recipeSaves', ranked.recipe_saves,
        'interactions', ranked.interactions
      ) ORDER BY ranked.interactions DESC, ranked.prompt_copies DESC, ranked.style_id
    ), '[]'::jsonb) AS value
    FROM (
      SELECT *
      FROM style_counts
      ORDER BY interactions DESC, prompt_copies DESC, style_id
      LIMIT 20
    ) AS ranked
  ),
  events AS (
    SELECT COALESCE(jsonb_agg(
      jsonb_build_object(
        'eventName', ranked.event_name,
        'count', ranked.count,
        'uniqueVisitors', ranked.unique_visitors
      ) ORDER BY ranked.count DESC, ranked.event_name
    ), '[]'::jsonb) AS value
    FROM (
      SELECT
        s.event_name,
        COUNT(*) AS count,
        COUNT(DISTINCT s.visitor_id) AS unique_visitors
      FROM scoped AS s
      GROUP BY s.event_name
      ORDER BY count DESC, s.event_name
    ) AS ranked
  ),
  pages AS (
    SELECT COALESCE(jsonb_agg(
      jsonb_build_object(
        'path', ranked.path,
        'pageViews', ranked.page_views,
        'uniqueVisitors', ranked.unique_visitors
      ) ORDER BY ranked.page_views DESC, ranked.path
    ), '[]'::jsonb) AS value
    FROM (
      SELECT
        s.path,
        COUNT(*) AS page_views,
        COUNT(DISTINCT s.visitor_id) AS unique_visitors
      FROM scoped AS s
      WHERE s.event_name = 'page_view'
      GROUP BY s.path
      ORDER BY page_views DESC, s.path
      LIMIT 12
    ) AS ranked
  )
  SELECT jsonb_build_object(
    'range', (
      SELECT jsonb_build_object(
        'days', p.days,
        'startDate', (p.start_at AT TIME ZONE 'Asia/Shanghai')::date,
        'endDate', p.end_date
      )
      FROM params AS p
    ),
    'summary', (SELECT value FROM summary),
    'daily', (SELECT value FROM daily),
    'topStyles', (SELECT value FROM top_styles),
    'events', (SELECT value FROM events),
    'pages', (SELECT value FROM pages)
  );
$$;
