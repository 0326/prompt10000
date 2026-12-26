import { useMemo, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ANCHOR_SUBJECT, ASPECT_RATIO_OPTIONS, getEnabledSubjectPreset, staticModelPreviewImage } from '../../shared/catalog.js';
import { imageModelSettingsSchema, siteContentSchema } from '../../shared/schema.js';
import type { CategoryOption, ModelKey, SiteContent, StyleItem, SubjectPresetId } from '../../shared/types.js';
import { useContent, type StyleImageKind } from '../content.js';
import { useAsset } from '../asset.js';
import { IMAGE_MODELS } from '../../shared/image-models.js';
import { Icon } from '../icons.js';
import { StylePreview } from '../components/StylePreview.js';
import { ImageModelSettings } from '../components/ImageModelSettings.js';
import { AdminAnalytics } from './AdminAnalytics.js';
import type { AnalyticsDashboard } from '../../shared/analytics.js';

const INPUT_CLASS = 'w-full rounded border border-light-outline-variant bg-white px-3 py-2 font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary';

function Field({ label, children, wide = false }: { label: string; children: ReactNode; wide?: boolean }) {
  return (
    <label className={`flex flex-col gap-1.5 ${wide ? 'sm:col-span-2' : ''}`}>
      <span className="font-label text-label-sm text-light-on-surface-variant">{label}</span>
      {children}
    </label>
  );
}

function EditorSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
      <h2 className="mb-gutter-md font-title text-title-md text-light-on-surface">{title}</h2>
      {children}
    </section>
  );
}

function ImageUploadButton({ disabled, busy, label, onSelect }: {
  disabled: boolean;
  busy: boolean;
  label: string;
  onSelect: (file: File) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        disabled={disabled || busy}
        onClick={() => {
          console.info('[admin-upload] picker-click');
          inputRef.current?.click();
        }}
        className="rounded bg-light-primary px-3 py-1.5 font-label text-label-sm text-light-on-primary disabled:opacity-50"
      >
        {busy ? '处理中…' : label}
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        disabled={disabled || busy}
        className="hidden"
        onChange={(event: ChangeEvent<HTMLInputElement>) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = '';
          if (file) onSelect(file);
        }}
      />
    </>
  );
}

function comparableStyle(style: StyleItem): string {
  return JSON.stringify({ ...style, favoriteCount: 0 });
}

function newStyle(category: string, sortOrder: number): StyleItem {
  return {
    id: `style-${Date.now().toString(36)}`,
    sortOrder,
    favoriteCount: 0,
    category,
    subCategory: '新小类',
    title: '新画风',
    caseTitle: '新画风案例',
    ipImage: null,
    caseImage: null,
    assetStatus: 'draft',
    tags: [],
    supportsSticker: false,
    supportsTypography: true,
    defaultSubject: ANCHOR_SUBJECT,
    defaultTypo: '',
    defaultAspectRatio: '3:4',
    kernel: {
      genre: '',
      styleAndMaterial: '',
      actionAndExpression: '',
      sceneAndProps: '',
      compositionAndMargin: '',
      lightingAndCamera: '',
      colorPalette: '',
      exclusions: '',
    },
  };
}

function splitValues(value: string): string[] {
  return value.split(/[,，\n]/).map((item) => item.trim()).filter(Boolean);
}

export function AdminPage({ onReadAnalytics }: { onReadAnalytics: (days: number) => Promise<AnalyticsDashboard> }) {
  const { content, saveContentPatch, saveImageModels, uploadImage, deleteImage } = useContent();
  const asset = useAsset();
  const [draft, setDraft] = useState<SiteContent>(() => structuredClone(content));
  const [tab, setTab] = useState<'analytics' | 'styles' | 'categories' | 'models'>('analytics');
  const [selectedStyleId, setSelectedStyleId] = useState(content.styles[0]?.id ?? '');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [saving, setSaving] = useState(false);
  const [imageBusy, setImageBusy] = useState<string | null>(null);
  const [modelImageSubject, setModelImageSubject] = useState<SubjectPresetId>('seed');
  const [notice, setNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const selectedStyle = draft.styles.find((style) => style.id === selectedStyleId);
  const persistedStyle = content.styles.find((style) => style.id === selectedStyleId);
  const filteredStyles = useMemo(() => {
    const keyword = query.trim().toLowerCase();
    return draft.styles.filter((style) => {
      if (categoryFilter !== 'all' && style.category !== categoryFilter) return false;
      if (!keyword) return true;
      return [style.id, style.title, style.subCategory, ...style.tags]
        .some((value) => value.toLowerCase().includes(keyword));
    });
  }, [draft.styles, query, categoryFilter]);

  function updateStyle(patch: Partial<StyleItem>) {
    setDraft((current) => ({
      ...current,
      styles: current.styles.map((style) => style.id === selectedStyleId ? { ...style, ...patch } : style),
    }));
  }

  function updateKernel(patch: Partial<StyleItem['kernel']>) {
    if (!selectedStyle) return;
    updateStyle({ kernel: { ...selectedStyle.kernel, ...patch } });
  }

  function updateCategory(id: string, patch: Partial<CategoryOption>) {
    setDraft((current) => ({
      ...current,
      categories: current.categories.map((category) => category.id === id ? { ...category, ...patch } : category),
    }));
  }

  function updateCategoryId(id: string, nextId: string) {
    setDraft((current) => ({
      ...current,
      categories: current.categories.map((category) => category.id === id ? { ...category, id: nextId } : category),
      styles: current.styles.map((style) => style.category === id ? { ...style, category: nextId } : style),
    }));
    if (categoryFilter === id) setCategoryFilter(nextId);
  }

  async function handleSave() {
    setNotice(null);
    if (tab === 'models') {
      const parsedModels = imageModelSettingsSchema.safeParse(draft.imageModels);
      if (!parsedModels.success) {
        const issue = parsedModels.error.issues[0];
        setNotice({ type: 'error', text: `模型配置：${issue?.message ?? '校验失败'}` });
        return;
      }
      setSaving(true);
      try {
        const saved = await saveImageModels(parsedModels.data);
        setDraft(structuredClone(saved));
        setNotice({ type: 'success', text: '模型配置已保存，前台切换器已同步更新。' });
      } catch (error) {
        setNotice({ type: 'error', text: error instanceof Error ? error.message : '保存失败' });
      } finally {
        setSaving(false);
      }
      return;
    }
    const parsed = siteContentSchema.safeParse(draft);
    if (!parsed.success) {
      const issue = parsed.error.issues[0];
      setNotice({ type: 'error', text: `${issue?.path.join('.') || '内容'}：${issue?.message ?? '校验失败'}` });
      return;
    }
    setSaving(true);
    try {
      const savedBaseline = content;
      const categoriesChanged =
        JSON.stringify(draft.categories) !== JSON.stringify(savedBaseline.categories);
      const changedStyles = draft.styles.filter((style) => {
        const saved = savedBaseline.styles.find((item) => item.id === style.id);
        return !saved || comparableStyle(saved) !== comparableStyle(style);
      });
      const removedStyleIds = savedBaseline.styles
        .filter((style) => !draft.styles.some((item) => item.id === style.id))
        .map((style) => style.id);
      if (!categoriesChanged && changedStyles.length === 0 && removedStyleIds.length === 0) {
        setNotice({ type: 'success', text: '没有需要保存的修改。' });
        return;
      }
      const saved = await saveContentPatch({
        categories: categoriesChanged ? draft.categories : undefined,
        styles: changedStyles.length > 0 ? changedStyles : undefined,
        removedStyleIds: removedStyleIds.length > 0 ? removedStyleIds : undefined,
      });
      setDraft(structuredClone(saved));
      setNotice({ type: 'success', text: '已保存，网站内容和提示词工具已同步更新。' });
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : '保存失败' });
    } finally {
      setSaving(false);
    }
  }

  function handleAddStyle() {
    const nextSortOrder = Math.max(0, ...draft.styles.map((style) => style.sortOrder)) + 1;
    const style = newStyle(draft.categories[0]?.id ?? '', nextSortOrder);
    setDraft((current) => ({ ...current, styles: [...current.styles, style] }));
    setSelectedStyleId(style.id);
    setTab('styles');
    setNotice(null);
  }

  function handleDeleteStyle() {
    if (!selectedStyle || !window.confirm(`确定删除画风“${selectedStyle.title}”吗？点击保存后生效。`)) return;
    const index = draft.styles.findIndex((style) => style.id === selectedStyle.id);
    const remaining = draft.styles.filter((style) => style.id !== selectedStyle.id);
    setDraft((current) => ({ ...current, styles: remaining }));
    setSelectedStyleId(remaining[Math.min(index, remaining.length - 1)]?.id ?? '');
    setNotice(null);
  }

  function handleAddCategory() {
    const id = `category-${Date.now().toString(36)}`;
    setDraft((current) => ({
      ...current,
      categories: [...current.categories, { id, label: '新分类', dotColor: 'bg-cobalt-blue', hex: '#2D52EC' }],
    }));
    setNotice(null);
  }

  function handleDeleteCategory(category: CategoryOption) {
    const used = draft.styles.filter((style) => style.category === category.id).length;
    if (used > 0) {
      setNotice({ type: 'error', text: `“${category.label}”下还有 ${used} 个画风，请先调整画风分类。` });
      return;
    }
    if (draft.categories.length === 1) {
      setNotice({ type: 'error', text: '至少需要保留一个分类。' });
      return;
    }
    if (!window.confirm(`确定删除分类“${category.label}”吗？点击保存后生效。`)) return;
    setDraft((current) => ({
      ...current,
      categories: current.categories.filter((item) => item.id !== category.id),
    }));
    if (categoryFilter === category.id) setCategoryFilter('all');
    setNotice(null);
  }

  async function handleUpload(kind: StyleImageKind, file: File) {
    if (!selectedStyle) return;
    setImageBusy(`${selectedStyle.id}:${kind}`);
    setNotice(null);
    console.info(`[admin-upload] start kind=${kind} bytes=${file.size} type=${file.type}`);
    try {
      await uploadImage(selectedStyle.id, kind, file);
      console.info(`[admin-upload] success kind=${kind}`);
      const modelKey = kind.startsWith('ip:') ? (kind.split(':')[1] as ModelKey) : undefined;
      const label = kind === 'ip' ? 'IP 图' : kind === 'case' ? '案例图' : `${IMAGE_MODELS[modelKey as ModelKey].label} 样图`;
      setNotice({ type: 'success', text: `${label}已上传并替换。` });
    } catch (error) {
      console.error(`[admin-upload] failed kind=${kind}`);
      setNotice({ type: 'error', text: error instanceof Error ? error.message : '图片上传失败' });
    } finally {
      setImageBusy(null);
    }
  }

  async function handleDeleteImage(kind: StyleImageKind) {
    if (!selectedStyle || !window.confirm('确定移除这张上传图片并恢复原始状态吗？')) return;
    setImageBusy(`${selectedStyle.id}:${kind}`);
    setNotice(null);
    try {
      await deleteImage(selectedStyle.id, kind);
      setNotice({ type: 'success', text: '上传图片已移除。' });
    } catch (error) {
      setNotice({ type: 'error', text: error instanceof Error ? error.message : '图片移除失败' });
    } finally {
      setImageBusy(null);
    }
  }

  return (
    <main className="mx-auto flex max-w-[1440px] flex-col gap-gutter-md px-page-margin py-gutter-lg">
      <section className="flex flex-wrap items-center justify-between gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-lg">
        <div>
          <Link to="/" className="mb-2 inline-flex items-center gap-1 font-body text-body-sm text-light-primary hover:underline">
            <Icon name="arrow_back" className="text-[16px]" />返回网站
          </Link>
          <h1 className="font-headline text-headline-lg text-light-on-surface">网站管理后台</h1>
          <p className="mt-1 font-body text-body-sm text-light-on-surface-variant">查看访问与图片热度，管理画风、分类、样图和前台可用模型。</p>
        </div>
        {tab !== 'analytics' && (
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-2 rounded bg-light-primary px-gutter-lg py-2.5 font-label text-label-lg text-light-on-primary hover:opacity-90 disabled:opacity-50"
          >
            <Icon name={saving ? 'expand_more' : 'check'} />
            {saving ? '正在保存…' : tab === 'models' ? '保存模型配置' : '保存全部修改'}
          </button>
        )}
      </section>

      {notice && (
        <p role="status" className={`rounded-md border px-gutter-md py-3 font-body text-body-sm ${notice.type === 'error' ? 'border-light-error/30 bg-light-error/5 text-light-error' : 'border-success/30 bg-success/5 text-success'}`}>
          {notice.text}
        </p>
      )}

      <div className="flex w-fit max-w-full flex-wrap rounded border border-light-outline-variant bg-light-surface-container-low p-1" role="tablist" aria-label="后台管理模块">
        {([['analytics', '数据统计'], ['styles', `画风与提示词（${draft.styles.length}）`], ['categories', `分类管理（${draft.categories.length}）`], ['models', '模型管理']] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={`rounded-sm px-gutter-md py-2 font-label text-label-sm ${tab === value ? 'bg-white text-light-primary shadow-sm' : 'text-light-on-surface-variant'}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'analytics' ? (
        <AdminAnalytics onRead={onReadAnalytics} />
      ) : tab === 'models' ? (
        <ImageModelSettings
          configuration={draft.imageModels}
          onChange={(imageModels) => setDraft((current) => ({ ...current, imageModels }))}
        />
      ) : tab === 'categories' ? (
        <section className="flex flex-col gap-gutter-md">
          <div className="flex items-center justify-between gap-gutter-md">
            <p className="font-body text-body-sm text-light-on-surface-variant">分类 ID 用于内容关联，已保存的分类 ID 不可修改。</p>
            <button type="button" onClick={handleAddCategory} className="inline-flex shrink-0 items-center gap-1 rounded border border-light-primary px-gutter-md py-2 font-label text-label-sm text-light-primary hover:bg-light-primary-container">
              <Icon name="add" className="text-[16px]" />新增分类
            </button>
          </div>
          <div className="grid grid-cols-1 gap-gutter-md md:grid-cols-2 xl:grid-cols-3">
            {draft.categories.map((category, index) => {
              const persisted = content.categories.some((item) => item.id === category.id);
              const count = draft.styles.filter((style) => style.category === category.id).length;
              return (
                <article key={`category-${index}`} className="flex flex-col gap-gutter-md rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md">
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-full px-2.5 py-1 font-mono text-mono-sm" style={{ backgroundColor: `${category.hex}18`, color: category.hex }}>{count} 个画风</span>
                    <button type="button" onClick={() => handleDeleteCategory(category)} className="font-label text-label-sm text-light-on-surface-variant hover:text-light-error">删除分类</button>
                  </div>
                  <Field label="分类名称">
                    <input value={category.label} maxLength={80} onChange={(event) => updateCategory(category.id, { label: event.target.value })} className={INPUT_CLASS} />
                  </Field>
                  <Field label="分类 ID">
                    <input value={category.id} disabled={persisted} onChange={(event) => updateCategoryId(category.id, event.target.value)} className={`${INPUT_CLASS} font-mono disabled:bg-light-surface-container-low disabled:text-light-on-surface-variant`} />
                  </Field>
                  <Field label="标识颜色">
                    <div className="flex items-center gap-2">
                      <input type="color" value={category.hex} onChange={(event) => updateCategory(category.id, { hex: event.target.value.toUpperCase() })} className="h-10 w-12 rounded border border-light-outline-variant bg-white p-1" />
                      <input value={category.hex} maxLength={7} onChange={(event) => updateCategory(category.id, { hex: event.target.value })} className={`${INPUT_CLASS} font-mono uppercase`} />
                    </div>
                  </Field>
                </article>
              );
            })}
          </div>
        </section>
      ) : (
        <div className="grid grid-cols-1 items-start gap-gutter-md lg:grid-cols-12">
          <aside className="flex flex-col gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-md lg:sticky lg:top-20 lg:col-span-3">
            <button type="button" onClick={handleAddStyle} className="inline-flex items-center justify-center gap-1 rounded bg-light-primary px-gutter-md py-2 font-label text-label-sm text-light-on-primary">
              <Icon name="add" className="text-[16px]" />新增画风
            </button>
            <input
              type="search"
              value={query}
              onClick={(event) => {
                const input = event.currentTarget;
                console.info('[admin-search] click');
                window.top?.focus();
                window.parent.focus();
                window.focus();
                input.focus({ preventScroll: true });
                input.setSelectionRange(input.value.length, input.value.length);
                requestAnimationFrame(() => {
                  input.focus({ preventScroll: true });
                  input.setSelectionRange(input.value.length, input.value.length);
                  console.info(`[admin-search] focused=${document.activeElement === input}`);
                });
              }}
              onKeyDown={() => console.info('[admin-search] keydown')}
              onFocus={() => console.info('[admin-search] focus')}
              onBlur={() => console.info('[admin-search] blur')}
              onChange={(event) => {
                console.info(`[admin-search] input-length=${event.target.value.length}`);
                setQuery(event.target.value);
              }}
              placeholder="搜索画风、ID 或标签"
              className={INPUT_CLASS}
            />
            <select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)} className={INPUT_CLASS} aria-label="按分类筛选画风">
              <option value="all">全部分类</option>
              {draft.categories.map((category) => <option key={category.id} value={category.id}>{category.label}</option>)}
            </select>
            <div className="flex max-h-[560px] flex-col gap-1 overflow-y-auto">
              {filteredStyles.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => { setSelectedStyleId(style.id); setNotice(null); }}
                  className={`rounded border px-3 py-2 text-left ${style.id === selectedStyleId ? 'border-light-primary bg-light-primary-container' : 'border-transparent hover:bg-light-surface-container-low'}`}
                >
                  <span className="block truncate font-body text-body-sm font-medium text-light-on-surface">{style.title}</span>
                  <span className="mt-0.5 block truncate font-body text-label-sm text-light-on-surface-variant">{style.subCategory}</span>
                </button>
              ))}
              {filteredStyles.length === 0 && <p className="py-gutter-lg text-center font-body text-body-sm text-light-on-surface-variant">没有匹配的画风</p>}
            </div>
          </aside>

          <div className="flex flex-col gap-gutter-md lg:col-span-9">
            {selectedStyle ? (
              <>
                <EditorSection title="基础信息">
                  <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                    <Field label="画风名称"><input value={selectedStyle.title} maxLength={128} onChange={(event) => updateStyle({ title: event.target.value })} className={INPUT_CLASS} /></Field>
                    <Field label="案例标题"><input value={selectedStyle.caseTitle} maxLength={200} onChange={(event) => updateStyle({ caseTitle: event.target.value })} className={INPUT_CLASS} /></Field>
                    <Field label="画风 ID（保存后不可修改）"><input value={selectedStyle.id} disabled={Boolean(persistedStyle)} onChange={(event) => { const id = event.target.value; updateStyle({ id }); setSelectedStyleId(id); }} className={`${INPUT_CLASS} font-mono disabled:bg-light-surface-container-low disabled:text-light-on-surface-variant`} /></Field>
                    <Field label="二级小类"><input value={selectedStyle.subCategory} maxLength={100} onChange={(event) => updateStyle({ subCategory: event.target.value })} className={INPUT_CLASS} /></Field>
                    <Field label="所属分类">
                      <select value={selectedStyle.category} onChange={(event) => updateStyle({ category: event.target.value })} className={INPUT_CLASS}>
                        {draft.categories.map((category) => <option key={category.id} value={category.id}>{category.label}</option>)}
                      </select>
                    </Field>
                    <Field label="默认画幅">
                      <select value={selectedStyle.defaultAspectRatio} onChange={(event) => updateStyle({ defaultAspectRatio: event.target.value as StyleItem['defaultAspectRatio'] })} className={INPUT_CLASS}>
                        {ASPECT_RATIO_OPTIONS.map((ratio) => <option key={ratio} value={ratio}>{ratio}</option>)}
                      </select>
                    </Field>
                    <Field label="素材状态">
                      <select value={selectedStyle.assetStatus} onChange={(event) => updateStyle({ assetStatus: event.target.value as StyleItem['assetStatus'] })} className={INPUT_CLASS}>
                        <option value="draft">待实测</option><option value="seedream-verified">Seedream 已实测</option>
                      </select>
                    </Field>
                    <Field label="标签（逗号分隔）"><input value={selectedStyle.tags.join('，')} onChange={(event) => updateStyle({ tags: splitValues(event.target.value) })} className={INPUT_CLASS} /></Field>
                    <Field label="默认画面文案" wide><textarea rows={2} maxLength={200} value={selectedStyle.defaultTypo} onChange={(event) => updateStyle({ defaultTypo: event.target.value })} className={`${INPUT_CLASS} resize-y`} /></Field>
                  </div>
                  <div className="mt-gutter-md flex flex-wrap gap-gutter-lg">
                    <label className="flex items-center gap-2 font-body text-body-sm text-light-on-surface"><input type="checkbox" checked={selectedStyle.supportsSticker} onChange={(event) => updateStyle({ supportsSticker: event.target.checked })} className="h-4 w-4 accent-light-primary" />支持贴纸</label>
                    <label className="flex items-center gap-2 font-body text-body-sm text-light-on-surface"><input type="checkbox" checked={selectedStyle.supportsTypography} onChange={(event) => updateStyle({ supportsTypography: event.target.checked })} className="h-4 w-4 accent-light-primary" />支持文字</label>
                    <button type="button" onClick={handleDeleteStyle} className="ml-auto font-label text-label-sm text-light-error hover:underline">删除画风</button>
                  </div>
                </EditorSection>

                <EditorSection title="对应图片">
                  {!persistedStyle && <p className="mb-gutter-md rounded bg-amber-gold/10 px-3 py-2 font-body text-body-sm text-[#8A4B00]">新画风需先保存一次，之后才能上传图片。</p>}
                  <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                    {(['ip', 'case'] as const).map((kind) => {
                      const field = kind === 'ip' ? 'ipImage' : 'caseImage';
                      const image = persistedStyle?.[field];
                      const uploaded = Boolean(image?.includes('/images/'));
                      const busy = imageBusy === `${selectedStyle.id}:${kind}`;
                      return (
                        <div key={kind} className="rounded-md border border-light-outline-variant bg-light-surface-container-low p-3">
                          <div className="mx-auto aspect-[3/4] max-w-[260px] overflow-hidden rounded-sm border border-light-outline-variant bg-white">
                            <StylePreview key={image ?? `${selectedStyle.id}-${kind}-empty`} style={persistedStyle ?? selectedStyle} mode={kind} />
                          </div>
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <span className="font-label text-label-sm text-light-on-surface">{kind === 'ip' ? 'IP 图' : '案例图'}</span>
                            <div className="flex items-center gap-2">
                              {uploaded && <button type="button" disabled={busy} onClick={() => void handleDeleteImage(kind)} className="rounded border border-light-outline-variant px-3 py-1.5 font-label text-label-sm text-light-on-surface-variant hover:text-light-error disabled:opacity-50">恢复原始</button>}
                              <ImageUploadButton
                                disabled={!persistedStyle}
                                busy={busy}
                                label={image ? '上传替换' : '上传图片'}
                                onSelect={(file) => void handleUpload(kind, file)}
                              />
                            </div>
                          </div>
                          <p className="mt-2 text-center font-body text-label-sm text-light-on-surface-variant">PNG / JPEG / WebP，最大 5MB</p>
                        </div>
                      );
                    })}
                    <div className="col-span-full flex flex-wrap items-center justify-between gap-2 rounded-md border border-dashed border-light-outline-variant bg-light-surface px-3 py-2">
                      <span className="font-label text-label-sm text-light-on-surface-variant">模型样图主体（切换后查看/上传对应主体的样图）</span>
                      <div className="flex gap-1">
                        {(['seed', 'trae'] as const).map((subjectId) => {
                          const preset = getEnabledSubjectPreset(subjectId);
                          const active = modelImageSubject === subjectId;
                          return (
                            <button
                              key={subjectId}
                              type="button"
                              onClick={() => setModelImageSubject(subjectId)}
                              className={`rounded border px-3 py-1.5 font-label text-label-sm transition-colors ${active ? 'border-light-primary bg-light-primary text-light-on-primary' : 'border-light-outline-variant text-light-on-surface-variant hover:text-light-on-surface'}`}
                            >
                              {preset?.name ?? subjectId}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {(['gpt', 'nano'] as const).map((model) => {
                      const kind = `ip:${model}:${modelImageSubject}` as StyleImageKind;
                      const uploaded = persistedStyle?.modelImages?.[model]?.[modelImageSubject];
                      const image =
                        uploaded ??
                        (persistedStyle
                          ? staticModelPreviewImage(persistedStyle.id, model, modelImageSubject)
                          : null);
                      const subjectLabel = getEnabledSubjectPreset(modelImageSubject)?.name ?? modelImageSubject;
                      const busy = imageBusy === `${selectedStyle.id}:${kind}`;
                      return (
                        <div key={model} className="rounded-md border border-light-outline-variant bg-light-surface-container-low p-3">
                          <div className="mx-auto aspect-[3/4] max-w-[260px] overflow-hidden rounded-sm border border-light-outline-variant bg-white">
                            {image ? (
                              <img src={asset(image)} alt={`${IMAGE_MODELS[model].label} · ${subjectLabel} 样图`} className="h-full w-full object-cover" />
                            ) : (
                              <div className="flex h-full items-center justify-center px-3 text-center font-body text-body-sm text-light-on-surface-variant">尚未上传 {subjectLabel} 样图</div>
                            )}
                          </div>
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <span className="font-label text-label-sm text-light-on-surface">{IMAGE_MODELS[model].label} · {subjectLabel} 样图</span>
                            <div className="flex items-center gap-2">
                              {uploaded && <button type="button" disabled={busy} onClick={() => void handleDeleteImage(kind)} className="rounded border border-light-outline-variant px-3 py-1.5 font-label text-label-sm text-light-on-surface-variant hover:text-light-error disabled:opacity-50">移除</button>}
                              <ImageUploadButton
                                disabled={!persistedStyle}
                                busy={busy}
                                label={image ? '上传替换' : '上传样图'}
                                onSelect={(file) => void handleUpload(kind, file)}
                              />
                            </div>
                          </div>
                          <p className="mt-2 text-center font-body text-label-sm text-light-on-surface-variant">按主体区分：上传即生效，前台刷新页面即可选择该模型，无需重新发布</p>
                        </div>
                      );
                    })}
                  </div>
                </EditorSection>

                <EditorSection title="提示词配置">
                  <div className="grid grid-cols-1 gap-gutter-md sm:grid-cols-2">
                    <Field label="体裁"><textarea rows={2} value={selectedStyle.kernel.genre} onChange={(event) => updateKernel({ genre: event.target.value })} className={`${INPUT_CLASS} resize-y`} /></Field>
                    <Field label="色彩"><input value={selectedStyle.kernel.colorPalette} onChange={(event) => updateKernel({ colorPalette: event.target.value })} className={INPUT_CLASS} /></Field>
                    <Field label="风格与材质" wide><textarea rows={4} value={selectedStyle.kernel.styleAndMaterial} onChange={(event) => updateKernel({ styleAndMaterial: event.target.value })} className={`${INPUT_CLASS} resize-y`} /></Field>
                    <Field label="推荐动作表情（可选）"><input value={selectedStyle.kernel.actionAndExpression} onChange={(event) => updateKernel({ actionAndExpression: event.target.value })} className={INPUT_CLASS} /></Field>
                    <Field label="推荐场景道具（可选）"><input value={selectedStyle.kernel.sceneAndProps} onChange={(event) => updateKernel({ sceneAndProps: event.target.value })} className={INPUT_CLASS} /></Field>
                    <Field label="构图与留白" wide><textarea rows={3} value={selectedStyle.kernel.compositionAndMargin} onChange={(event) => updateKernel({ compositionAndMargin: event.target.value })} className={`${INPUT_CLASS} resize-y`} /></Field>
                    <Field label="光线与镜头" wide><textarea rows={3} value={selectedStyle.kernel.lightingAndCamera} onChange={(event) => updateKernel({ lightingAndCamera: event.target.value })} className={`${INPUT_CLASS} resize-y`} /></Field>
                    <Field label="排除项" wide><textarea rows={3} value={selectedStyle.kernel.exclusions} onChange={(event) => updateKernel({ exclusions: event.target.value })} className={`${INPUT_CLASS} resize-y`} /></Field>
                  </div>
                </EditorSection>
              </>
            ) : (
              <div className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl text-center">
                <p className="font-body text-body-md text-light-on-surface-variant">暂无画风，请点击“新增画风”。</p>
              </div>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
