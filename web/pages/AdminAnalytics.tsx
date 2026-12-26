import { useEffect, useState } from 'react';
import type {
  AnalyticsDashboard,
  AnalyticsEventName,
} from '../../shared/analytics.js';
import { useContent } from '../content.js';
import { useAsset } from '../asset.js';
import { Icon } from '../icons.js';

const EVENT_LABELS: Record<AnalyticsEventName, string> = {
  page_view: '页面浏览',
  prompt_copy: '提示词复制',
  recipe_save: '收藏配方',
  recipe_remove: '取消收藏',
  style_compare: '画风对比',
  model_select: '模型切换',
  subject_select: '主体切换',
  search: '搜索',
  inspiration_open: '灵感点击',
};

const numberFormat = new Intl.NumberFormat('zh-CN');

function formatNumber(value: number): string {
  return numberFormat.format(value);
}

function shortDate(value: string): string {
  return value.slice(5).replace('-', '/');
}

function MetricCard({ label, value, detail }: { label: string; value: number; detail: string }) {
  return (
    <article className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-4">
      <p className="font-label text-label-sm text-light-on-surface-variant">{label}</p>
      <p className="mt-2 font-headline type-display leading-none tabular-nums text-light-on-surface">{formatNumber(value)}</p>
      <p className="mt-2 font-body type-caption text-light-on-surface-variant">{detail}</p>
    </article>
  );
}

function TrendChart({ data }: { data: AnalyticsDashboard['daily'] }) {
  const width = 760;
  const height = 230;
  const margin = { top: 18, right: 18, bottom: 34, left: 42 };
  const innerWidth = width - margin.left - margin.right;
  const innerHeight = height - margin.top - margin.bottom;
  const maxValue = Math.max(1, ...data.flatMap((item) => [item.pageViews, item.uniqueVisitors]));
  const x = (index: number) => margin.left + (index / Math.max(1, data.length - 1)) * innerWidth;
  const y = (value: number) => margin.top + innerHeight - (value / maxValue) * innerHeight;
  const points = (key: 'pageViews' | 'uniqueVisitors') =>
    data.map((item, index) => `${x(index)},${y(item[key])}`).join(' ');
  const labelStep = Math.max(1, Math.ceil(data.length / 6));

  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <h3 className="font-title text-title-md text-light-on-surface">访问趋势</h3>
          <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">每日页面浏览量与独立访客</p>
        </div>
        <div className="flex items-center gap-3 font-label type-caption text-light-on-surface-variant">
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#2D52EC]" />PV</span>
          <span className="inline-flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#0F9F8F]" />UV</span>
        </div>
      </div>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${width} ${height}`} className="h-auto min-w-[620px] w-full" role="img" aria-label="PV 与 UV 每日趋势图">
          {[0, 0.5, 1].map((ratio) => {
            const tickValue = Math.round(maxValue * ratio);
            const tickY = y(tickValue);
            return (
              <g key={ratio}>
                <line x1={margin.left} x2={width - margin.right} y1={tickY} y2={tickY} stroke="#E5E7EB" strokeDasharray="4 4" />
                <text x={margin.left - 8} y={tickY + 4} textAnchor="end" fontSize="11" fill="#737780">{formatNumber(tickValue)}</text>
              </g>
            );
          })}
          <polyline points={points('pageViews')} fill="none" stroke="#2D52EC" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          <polyline points={points('uniqueVisitors')} fill="none" stroke="#0F9F8F" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" />
          {data.map((item, index) => (
            (index % labelStep === 0 || index === data.length - 1) ? (
              <text key={item.date} x={x(index)} y={height - 8} textAnchor="middle" fontSize="11" fill="#737780">{shortDate(item.date)}</text>
            ) : null
          ))}
          {data.length > 0 && (
            <>
              <circle cx={x(data.length - 1)} cy={y(data[data.length - 1]!.pageViews)} r="4" fill="#2D52EC" stroke="white" strokeWidth="2" />
              <circle cx={x(data.length - 1)} cy={y(data[data.length - 1]!.uniqueVisitors)} r="4" fill="#0F9F8F" stroke="white" strokeWidth="2" />
            </>
          )}
        </svg>
      </div>
    </div>
  );
}

export function AdminAnalytics({ onRead }: { onRead: (days: number) => Promise<AnalyticsDashboard> }) {
  const { content } = useContent();
  const asset = useAsset();
  const [days, setDays] = useState(30);
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState<AnalyticsDashboard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    void onRead(days)
      .then((result) => {
        if (active) setData(result);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : '统计数据读取失败');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [days, onRead, revision]);

  const maxEventCount = Math.max(1, ...(data?.events.map((item) => item.count) ?? []));

  return (
    <div className="flex flex-col gap-gutter-md">
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
        <div>
          <h2 className="font-title text-headline-lg text-light-on-surface">网站数据概览</h2>
          <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">
            {data ? `${data.range.startDate} 至 ${data.range.endDate}` : '查看访问、用户和关键操作数据'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <div className="inline-flex rounded border border-light-outline-variant bg-light-surface-container-low p-1" role="group" aria-label="统计时间范围">
            {[7, 30, 90].map((value) => (
              <button
                key={value}
                type="button"
                aria-pressed={days === value}
                onClick={() => setDays(value)}
                className={`rounded-sm px-3 py-1.5 font-label text-label-sm ${days === value ? 'bg-white text-light-primary shadow-sm' : 'text-light-on-surface-variant'}`}
              >
                近 {value} 天
              </button>
            ))}
          </div>
          <button
            type="button"
            title="刷新统计数据"
            aria-label="刷新统计数据"
            disabled={loading}
            onClick={() => setRevision((value) => value + 1)}
            className="inline-flex h-9 w-9 items-center justify-center rounded border border-light-outline-variant text-light-on-surface-variant hover:text-light-primary disabled:opacity-50"
          >
            <Icon name="refresh" className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </section>

      {error && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-light-error/30 bg-light-error/5 px-gutter-md py-3 text-light-error">
          <span className="font-body text-body-sm">{error}。请确认统计数据库结构已创建。</span>
          <button type="button" onClick={() => setRevision((value) => value + 1)} className="font-label text-label-sm underline">重新加载</button>
        </div>
      )}

      {loading && !data ? (
        <div className="flex min-h-64 items-center justify-center rounded-md border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface-variant">
          <Icon name="refresh" className="mr-2 animate-spin" />正在读取统计数据…
        </div>
      ) : data ? (
        <>
          <section aria-label="核心数据指标" className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <MetricCard label="浏览量 PV" value={data.summary.pageViews} detail="全部页面浏览次数" />
            <MetricCard label="独立访客 UV" value={data.summary.uniqueVisitors} detail="按浏览器访客标识去重" />
            <MetricCard label="访问会话" value={data.summary.sessions} detail="按浏览器会话标识去重" />
            <MetricCard label="活跃登录用户" value={data.summary.activeUsers} detail="期间有行为的登录账号" />
            <MetricCard label="新增登录用户" value={data.summary.newUsers} detail="期间首次出现的账号" />
            <MetricCard label="累计登录用户" value={data.summary.totalUsers} detail="埋点上线后出现过的账号" />
            <MetricCard label="提示词复制" value={data.summary.promptCopies} detail="复制按钮全部点击次数" />
            <MetricCard label="新增收藏" value={data.summary.recipeSaves} detail="成功保存配方次数" />
          </section>

          <div className="grid grid-cols-1 items-start gap-gutter-md xl:grid-cols-3">
            <section className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md xl:col-span-2">
              <TrendChart data={data.daily} />
            </section>
            <section className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
              <h3 className="font-title text-title-md text-light-on-surface">关键操作分布</h3>
              <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">操作次数及独立访客数</p>
              <div className="mt-4 flex flex-col gap-3">
                {data.events.length === 0 && <p className="py-8 text-center font-body text-body-sm text-light-on-surface-variant">当前时间范围内暂无数据</p>}
                {data.events.map((item) => (
                  <div key={item.eventName}>
                    <div className="mb-1 flex items-center justify-between gap-3 font-body text-body-sm">
                      <span className="text-light-on-surface">{EVENT_LABELS[item.eventName]}</span>
                      <span className="shrink-0 tabular-nums text-light-on-surface-variant">{formatNumber(item.count)} 次 · {formatNumber(item.uniqueVisitors)} 人</span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-light-surface-container-low">
                      <div className="h-full rounded-full bg-light-primary" style={{ width: `${Math.max(2, (item.count / maxEventCount) * 100)}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>

          <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-lowest">
            <div className="flex flex-wrap items-end justify-between gap-2 border-b border-light-outline-variant p-gutter-md">
              <div>
                <h3 className="font-title text-title-md text-light-on-surface">画风与图片热度</h3>
                <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">按查看、复制、收藏等总互动量排序，最多展示前 20 项</p>
              </div>
              <span className="font-label text-label-sm text-light-on-surface-variant">匿名访客 {formatNumber(data.summary.anonymousVisitors)}</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead className="bg-light-surface-container-low font-label text-label-sm text-light-on-surface-variant">
                  <tr>
                    <th className="px-4 py-3 font-medium">排名 / 画风</th>
                    <th className="px-3 py-3 text-right font-medium">创作台查看</th>
                    <th className="px-3 py-3 text-right font-medium">独立访客</th>
                    <th className="px-3 py-3 text-right font-medium">提示词复制</th>
                    <th className="px-3 py-3 text-right font-medium">收藏</th>
                    <th className="px-4 py-3 text-right font-medium">总互动</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {data.topStyles.map((item, index) => {
                    const style = content.styles.find((entry) => entry.id === item.styleId);
                    return (
                      <tr key={item.styleId} className="font-body text-body-sm text-light-on-surface hover:bg-light-surface-container-low/60">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <span className={`w-5 text-center font-mono text-mono-sm ${index < 3 ? 'text-light-primary' : 'text-light-on-surface-variant'}`}>{index + 1}</span>
                            <div className="h-12 w-9 shrink-0 overflow-hidden rounded-sm border border-light-outline-variant bg-light-surface-container-low">
                              {style?.ipImage && <img src={asset(style.ipImage)} alt="" className="h-full w-full object-cover" loading="lazy" />}
                            </div>
                            <div className="min-w-0">
                              <p className="max-w-64 truncate font-medium">{style?.title ?? item.styleId}</p>
                              <p className="mt-0.5 max-w-64 truncate font-body type-caption text-light-on-surface-variant">{style?.subCategory ?? item.styleId}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right tabular-nums">{formatNumber(item.views)}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{formatNumber(item.uniqueVisitors)}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{formatNumber(item.promptCopies)}</td>
                        <td className="px-3 py-3 text-right tabular-nums">{formatNumber(item.recipeSaves)}</td>
                        <td className="px-4 py-3 text-right font-mono font-medium tabular-nums text-light-primary">{formatNumber(item.interactions)}</td>
                      </tr>
                    );
                  })}
                  {data.topStyles.length === 0 && (
                    <tr><td colSpan={6} className="px-4 py-12 text-center font-body text-body-sm text-light-on-surface-variant">暂无统计数据，产生访问和操作后会显示在这里。</td></tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <section className="overflow-hidden rounded-md border border-light-outline-variant bg-light-surface-container-lowest">
            <div className="border-b border-light-outline-variant p-gutter-md">
              <h3 className="font-title text-title-md text-light-on-surface">页面访问排行</h3>
              <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">按页面浏览量排序，最多展示前 12 个页面</p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] border-collapse text-left font-body text-body-sm">
                <thead className="bg-light-surface-container-low text-light-on-surface-variant">
                  <tr><th className="px-4 py-3 font-medium">页面</th><th className="px-4 py-3 text-right font-medium">PV</th><th className="px-4 py-3 text-right font-medium">UV</th></tr>
                </thead>
                <tbody className="divide-y divide-light-outline-variant">
                  {data.pages.map((page) => {
                    const studioStyleId = page.path.startsWith('/studio/') ? page.path.slice('/studio/'.length) : '';
                    const style = content.styles.find((entry) => entry.id === studioStyleId);
                    const label = page.path === '/' ? '风格库首页' : page.path === '/inspiration' ? '灵感库' : page.path.startsWith('/manual') ? '说明书' : page.path === '/moodboard' ? '我的收藏' : page.path === '/admin' ? '管理后台' : style ? `创作台 · ${style.title}` : page.path;
                    return (
                      <tr key={page.path} className="text-light-on-surface">
                        <td className="px-4 py-3"><span className="block truncate">{label}</span><span className="mt-0.5 block font-mono type-caption text-light-on-surface-variant">{page.path}</span></td>
                        <td className="px-4 py-3 text-right tabular-nums">{formatNumber(page.pageViews)}</td>
                        <td className="px-4 py-3 text-right tabular-nums">{formatNumber(page.uniqueVisitors)}</td>
                      </tr>
                    );
                  })}
                  {data.pages.length === 0 && <tr><td colSpan={3} className="px-4 py-10 text-center text-light-on-surface-variant">暂无页面访问数据</td></tr>}
                </tbody>
              </table>
            </div>
          </section>

          <p className="font-body type-caption leading-relaxed text-light-on-surface-variant">
            数据自统计功能上线后开始累积。UV 按浏览器本地随机访客标识去重，登录用户按 TRAE 账号去重；不记录提示词正文、搜索关键词或其他表单内容。画风“查看”按进入对应创作台计次，“总互动”为该画风全部已采集事件之和。
          </p>
        </>
      ) : null}
    </div>
  );
}
