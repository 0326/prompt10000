import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Icon } from '../icons.js';
import { copyText, promptManualCopy } from '../clipboard.js';
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom';
import {
  ASPECT_RATIO_OPTIONS,
  DEFAULT_ACTION_AND_EXPRESSION,
  DEFAULT_TRAE_SCENE_AND_PROPS,
  DEFAULT_SUBJECT_PRESET_ID,
  isOtherStyle,
  compilePrompt,
  getDefaultActionAndExpression,
  getDefaultSceneAndProps,
  getEnabledSubjectPreset,
  getSubjectPreset,
  withSubjectPreviewImage,
  withModelPreviewImage,
} from '../../shared/catalog.js';
import type {
  AspectRatioOption,
  CompilePromptInput,
  DeliverableMode,
  ImageModelTarget,
  ModelKey,
  PromptSegmentKind,
  StyleItem,
  StyleOverrides,
  SubjectPresetId,
} from '../../shared/types.js';
import { getRecipeModelVersion, resolveDeliverableMode, type RecipeInput, type SavedRecipe } from '../../shared/schema.js';
import { IMAGE_MODELS } from '../../shared/image-models.js';
import { createRecipeInput, type GenerationRequest, type CopyGenerationResult } from '../generation.js';
import { ModelSwitcher, type ImageModelSelection } from '../components/ModelSwitcher.js';
import { StylePreview } from '../components/StylePreview.js';
import { StyleCompareModal } from '../components/StyleCompareModal.js';
import { useContent } from '../content.js';
import { trackAnalytics } from '../analytics.js';

const RATIO_BOX_DIMS: Record<AspectRatioOption, { w: number; h: number }> = {
  '3:4': { w: 11, h: 14 },
  '1:1': { w: 12, h: 12 },
  '16:9': { w: 16, h: 9 },
  '4:3': { w: 14, h: 11 },
  '9:16': { w: 9, h: 15 },
  '2:3': { w: 10, h: 15 },
  '3:2': { w: 15, h: 10 },
  '21:9': { w: 18, h: 8 },
};
const SEGMENT_COLORS: Record<PromptSegmentKind, string> = {
  skeleton: 'bg-slate-200/70',
  style: 'bg-violet-200/60',
  subject: 'bg-blue-200/60',
  action: 'bg-pink-200/60',
  scene: 'bg-lime-200/60',
  typography: 'bg-emerald-200/60',
  lighting: 'bg-amber-200/60',
  color: 'bg-orange-200/60',
  composition: 'bg-teal-200/60',
  engineering: 'bg-cyan-200/60',
  exclusion: 'bg-rose-200/50',
};

const QUICK_ACTIONS: { label: string; value: string }[] = [
  { label: '默认 · 自然正视', value: DEFAULT_ACTION_AND_EXPRESSION },
  {
    label: '微笑招手',
    value: '面带自然微笑，身体正对镜头，一只手抬至肩侧轻轻招手，另一只手自然下垂',
  },
  {
    label: '歪头眨眼',
    value: '头部向左侧轻轻倾斜约15度，左眼俏皮眨起，右眼平视镜头，嘴角微微上扬',
  },
  {
    label: '托腮思考',
    value: '身体略微前倾，一只手轻托脸颊，手肘自然支撑，视线略向上，神情专注沉静',
  },
];
const QUICK_SCENES: { label: string; value: string }[] = [
  {
    label: '暖白几何',
    value: '纯净暖白背景，远侧仅保留两组低饱和几何色块，无其他道具，主体周围充分留白',
  },
  {
    label: '咖啡馆窗边',
    value: '白天咖啡馆靠窗座位，木质桌面与虚化窗框，柔和自然侧光，浅景深，无其他人物',
  },
  {
    label: '霓虹雨夜街',
    value: '雨后城市街道，湿润路面反射蓝紫霓虹，背景招牌虚化，无其他人物，主体轮廓清晰',
  },
  { label: '开发者桌面', value: DEFAULT_TRAE_SCENE_AND_PROPS },
];

interface PromptWorkbenchPageProps {
  selection: ImageModelSelection;
  recipes: SavedRecipe[];
  onSaveRecipe: (recipe: RecipeInput) => Promise<void>;
  isStyleSaved: (styleId: string, target: ImageModelTarget, mode: DeliverableMode) => boolean;
  canSendToTrae: boolean;
  onCopyToTrae: (request: GenerationRequest) => Promise<CopyGenerationResult>;
}

function OptionButtons<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string; badge?: string }[];
  onChange: (value: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-gutter-xs">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-label text-label-sm transition-colors duration-state-change ${
            value === option.value
              ? 'border-light-primary bg-light-primary text-light-on-primary'
              : 'border-light-outline-variant bg-white text-light-on-surface-variant hover:border-light-primary'
          }`}
        >
          {option.label}
          {option.badge && (
            <span className={`rounded-full px-1.5 py-0.5 type-caption ${value === option.value ? 'bg-white/20' : 'bg-amber-gold/20 text-[#8A4B00]'}`}>
              {option.badge}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

const PRESET_IDENTITY_KEYWORDS: Record<SubjectPresetId, string> = {
  other: '',
  seed: '科技偶像少女',
  trae: '方块机器人',
  kitty: '猫耳少女',
  hajimi: '橘虎斑小蜂猫',
};

type WorkbenchProps = Omit<PromptWorkbenchPageProps, 'recipes'> & {
  style: StyleItem;
  recipe?: SavedRecipe;
};

function Workbench({ style, recipe, selection, ...props }: WorkbenchProps) {
  const { content } = useContent();
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const cameFromInspiration = (location.state as { from?: string } | null)?.from === '/inspiration';
  const backTo = cameFromInspiration ? '/inspiration' : '/';
  const backLabel = cameFromInspiration ? '返回灵感库' : '返回风格库';
  const other = isOtherStyle(style);
  const initialPreset = other ? undefined : getEnabledSubjectPreset(recipe?.subjectPresetId ?? searchParams.get('subject') ?? undefined);
  const initialSubjectId = other ? 'other' : initialPreset?.id ?? DEFAULT_SUBJECT_PRESET_ID;
  const [selectedPresetId, setSelectedPresetId] = useState<SubjectPresetId | undefined>(
    recipe && !other ? initialPreset?.id : initialSubjectId,
  );
  const [subject, setSubject] = useState(recipe?.subject ?? initialPreset?.prompt ?? style.defaultSubject);
  const [action, setAction] = useState(recipe?.action ?? (other ? style.kernel.actionAndExpression : getDefaultActionAndExpression(initialSubjectId)));
  const [scene, setScene] = useState(recipe?.scene ?? (other ? style.kernel.sceneAndProps : getDefaultSceneAndProps(initialSubjectId)));
  const [typography, setTypography] = useState(recipe?.typography ?? style.defaultTypo);
  const [aspectRatio, setAspectRatio] = useState<AspectRatioOption>(recipe?.aspectRatio ?? style.defaultAspectRatio);
  const [overrides, setOverrides] = useState<StyleOverrides>(recipe?.overrides ?? {});
  const [restoringModel, setRestoringModel] = useState(Boolean(recipe));
  const [expanded, setExpanded] = useState(false);
  const [previewMode, setPreviewMode] = useState<'single' | 'compare'>('single');
  const [copiedPrompt, setCopiedPrompt] = useState('');
  const [saveStatus, setSaveStatus] = useState<'idle' | 'saving' | 'failed'>('idle');
  const [sendStatus, setSendStatus] = useState<'idle' | 'sending' | CopyGenerationResult>('idle');

  const savedFamily = restoringModel ? selection.options.find((option) => option.model === recipe?.model) : undefined;
  const savedVersion = recipe && savedFamily?.versions.find((option) => option.id === getRecipeModelVersion(recipe));
  const modelUnavailable = restoringModel && !savedVersion;
  const requestedFamily = selection.options.find((option) => option.model === searchParams.get('model'));
  const requestedVersion = requestedFamily?.versions.find((option) => option.id === searchParams.get('version'));
  const flareFamily = other ? selection.options.find((option) => option.model === 'gpt') : undefined;
  const flare = flareFamily?.versions.find((entry) => entry.id === 'gpt-image-2.6-flare');
  const family = flare && flareFamily ? { ...flareFamily, versions: [flare], defaultVersion: flare } : savedVersion && savedFamily ? savedFamily : (requestedFamily ?? selection.family);
  const version = flare || savedVersion || requestedVersion || (selection.family.model === family.model ? selection.version : family.defaultVersion);
  const target = version.target;
  const mode = recipe ? resolveDeliverableMode(recipe) : 'poster';
  const showTrae = target.model === 'seedream' && mode !== 'reference' && !modelUnavailable;

  function selectModel(model: ModelKey, versionId?: string) {
    setRestoringModel(false);
    setSendStatus('idle');
    selection.onSelect(model, versionId);
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set('model', model);
    if (versionId) nextParams.set('version', versionId);
    else nextParams.delete('version');
    setSearchParams(nextParams, { replace: true });
  }

  const compileInput = useMemo<CompilePromptInput>(
    () => ({
      style,
      subjectPresetId: selectedPresetId,
      subject,
      action,
      scene,
      typography,
      aspectRatio,
      mode,
      ...target,
      overrides,
    }),
    [style, selectedPresetId, subject, action, scene, typography, aspectRatio, mode, target, overrides]
  );
  const selectedPreset = getSubjectPreset(selectedPresetId);
  const previewSubjectId = selectedPresetId ?? initialSubjectId;
  const defaultAction = getDefaultActionAndExpression(previewSubjectId);
  const defaultScene = getDefaultSceneAndProps(previewSubjectId);
  const compiled = useMemo(() => compilePrompt(compileInput), [compileInput]);
  const displayedPrompt = modelUnavailable ? recipe?.compiledPrompt ?? '' : compiled.full;
  const promptCopied = displayedPrompt !== '' && copiedPrompt === displayedPrompt;
  const similarStyle = useMemo(
    () => content.styles.find((item) => isOtherStyle(item) === other && item.category === style.category && item.id !== style.id),
    [content.styles, style]
  );
  const saved = !modelUnavailable && props.isStyleSaved(style.id, target, mode);
  const categoryLabel = content.categories.find(({ id }) => id === style.category)?.label;
  const stylePath = style.title.includes(style.subCategory)
    ? categoryLabel
    : [categoryLabel, style.subCategory].filter(Boolean).join(' / ');
  const overridden = Object.values(overrides).some((value) => value?.trim());
  const actionOptions = style.kernel.actionAndExpression.trim()
    ? [...QUICK_ACTIONS, { label: '画风推荐', value: style.kernel.actionAndExpression }]
    : QUICK_ACTIONS;
  const sceneOptions = [
    {
      label: previewSubjectId === 'trae' ? '默认 · 开发者桌面' : '默认 · 浅灰影棚',
      value: defaultScene,
    },
    ...QUICK_SCENES.filter((item) => item.value !== defaultScene),
    ...(style.kernel.sceneAndProps.trim()
      ? [{ label: '画风推荐', value: style.kernel.sceneAndProps }]
      : []),
  ];

  async function handleCopy(text: string) {
    const copied = await copyText(text);
    trackAnalytics({
      eventName: 'prompt_copy',
      path: `/studio/${style.id}`,
      styleId: style.id,
      model: target.model,
      subjectPresetId: selectedPresetId,
      source: 'studio',
      result: copied ? 'copied' : 'failed',
    });
    if (!copied) {
      promptManualCopy(text);
      return;
    }
    setCopiedPrompt(text);
    window.setTimeout(() => setCopiedPrompt((previous) => previous === text ? '' : previous), 1800);
  }

  async function handleSend() {
    if (!showTrae || target.model !== 'seedream' || sendStatus === 'sending') return;
    setSendStatus('sending');
    const presetPrompt = selectedPreset?.prompt ?? style.defaultSubject;
    const customSubject = subject.trim() && subject.trim() !== presetPrompt ? subject.trim() : undefined;
    const customOverrides = {
      lighting: overrides.lighting?.trim() || undefined,
      colorPalette: overrides.colorPalette?.trim() || undefined,
      composition: overrides.composition?.trim() || undefined,
    };
    const result = await props.onCopyToTrae({
      styleId: style.id,
      subjectPresetId: selectedPresetId,
      subject: customSubject,
      action: action.trim() && action.trim() !== defaultAction ? action.trim() : undefined,
      scene: scene.trim() && scene.trim() !== defaultScene ? scene.trim() : undefined,
      typography: typography && typography !== style.defaultTypo ? typography : undefined,
      aspectRatio: aspectRatio !== style.defaultAspectRatio ? aspectRatio : undefined,
      ...(mode === 'sticker' ? { mode } : {}),
      seedreamVersion: target.seedreamVersion,
      overrides: Object.values(customOverrides).some(Boolean) ? customOverrides : undefined,
    });
    trackAnalytics({
      eventName: 'prompt_copy',
      path: `/studio/${style.id}`,
      styleId: style.id,
      model: target.model,
      subjectPresetId: selectedPresetId,
      source: 'studio',
      result,
    });
    setSendStatus(result);
  }

  async function handleSave() {
    if (modelUnavailable) return;
    setSaveStatus('saving');
    try {
      await props.onSaveRecipe(createRecipeInput(compileInput, compiled));
      setSaveStatus('idle');
    } catch {
      setSaveStatus('failed');
      window.setTimeout(() => setSaveStatus('idle'), 2400);
    }
  }

  const warnings: ReactNode[] = compiled.warnings.map((warning) => (
    <p
      key={warning.code}
      className={`rounded-sm px-gutter-sm py-2 font-body text-body-sm ${
        warning.level === 'warn' ? 'bg-amber-gold/15 text-[#8A4B00]' : 'bg-light-surface-container-low text-light-on-surface-variant'
      }`}
    >
      {warning.message}
    </p>
  ));

  return (
    <main className="max-w-[1440px] mx-auto px-page-margin py-3 flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 min-w-0">
          <Link to={backTo} className="inline-flex items-center gap-1 text-light-primary hover:underline font-body text-body-sm shrink-0">
            <Icon className="text-[18px]" name="arrow_back" />
            {backLabel}
          </Link>
          <span className="text-light-outline-variant">/</span>
          <div className="min-w-0">
            {stylePath && <p className="type-caption text-light-on-surface-variant">{stylePath}</p>}
            <h1 className="font-headline text-headline-md text-light-on-surface">{style.title}</h1>
          </div>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={modelUnavailable || saveStatus === 'saving'}
            aria-pressed={saved}
            className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 font-label text-label-sm transition-colors duration-state-change disabled:opacity-60 shrink-0 ${
              saved
                ? 'border-light-primary/30 bg-light-primary-container text-light-primary'
                : 'border-light-outline-variant bg-white text-light-on-surface-variant hover:border-light-primary hover:text-light-primary'
            }`}
          >
            <Icon className="text-[16px]" name={saved ? 'bookmark_filled' : 'bookmark'} />
            <span>
              {saveStatus === 'saving'
                ? '保存中…'
                : saveStatus === 'failed'
                  ? '保存失败'
                  : saved
                    ? '已收藏'
                    : '收藏'}
            </span>
          </button>
        </div>
        {other ? <span className="type-label">{version.label}</span> : <ModelSwitcher selection={{ ...selection, family, version, onSelect: selectModel }} tone="workbench" />}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 lg:gap-gutter-lg items-start">
        <section aria-label="画风预览" className="md:col-span-6 lg:col-span-7 flex flex-col gap-3">
          <div className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-label text-label-sm text-light-on-surface">画风预览</h2>
              <OptionButtons
                value={previewMode}
                label="预览模式"
                onChange={setPreviewMode}
                options={[{ value: 'single', label: '单图预览' }, { value: 'compare', label: '与相近画风对比' }]}
              />
            </div>
            {previewMode === 'single' ? (
              <div className="relative w-full overflow-hidden rounded-sm border border-light-outline-variant">
                <StylePreview
                  key={`${previewSubjectId}-${family.model}`}
                  style={
                    family.model === 'seedream'
                      ? withSubjectPreviewImage(style, previewSubjectId)
                      : withModelPreviewImage(style, family.model, previewSubjectId)
                  }
                  variant="workbench"
                />
              </div>
            ) : similarStyle ? (
              <StyleCompareModal
                styles={[
                  family.model === 'seedream'
                    ? withSubjectPreviewImage(style, previewSubjectId)
                    : withModelPreviewImage(style, family.model, previewSubjectId),
                  family.model === 'seedream'
                    ? withSubjectPreviewImage(similarStyle, previewSubjectId)
                    : withModelPreviewImage(similarStyle, family.model, previewSubjectId),
                ]}
                subjects={[previewSubjectId, previewSubjectId]}
                onClose={() => setPreviewMode('single')}
              />
            ) : (
              <p className="p-gutter-lg text-center font-body text-body-sm text-light-on-surface-variant">暂无可对比的相近画风。</p>
            )}
          </div>
        </section>

        <aside aria-label="创作台参数配置" className="md:col-span-6 lg:col-span-5 rounded-md border border-light-outline-variant bg-light-surface-container-lowest flex flex-col overflow-hidden">
          <div className="p-3.5 lg:p-gutter-md flex flex-col gap-3">
            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface">模型版本</span>
              {family.versions.length > 1 ? (
                <OptionButtons
                  value={version.id}
                  label="模型版本"
                  onChange={(versionId) => selectModel(family.model, versionId)}
                  options={family.versions.map((entry) => ({
                    value: entry.id,
                    label: entry.label,
                    badge: entry.id === family.defaultVersion.id ? '默认' : undefined,
                  }))}
                />
              ) : (
                <span className="font-body text-body-sm text-light-on-surface-variant">{version.label}</span>
              )}
              {modelUnavailable && recipe && (
                <div className="flex flex-wrap items-center gap-2 rounded bg-amber-gold/10 px-2.5 py-2 text-body-sm text-[#8A4B00]" role="status">
                  <span>这份收藏的 {IMAGE_MODELS[recipe.model].label} 版本当前不可用。</span>
                  <button type="button" className="underline" onClick={() => selectModel(family.model, version.id)}>用 {family.label} 继续</button>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="workbench-subject" className="font-label text-label-sm text-light-on-surface">
                  画面主体
                </label>
              </div>
              <textarea
                id="workbench-subject"
                value={subject}
                onChange={(event) => {
                  const nextSubject = event.target.value;
                  setSubject(nextSubject);
                  if (selectedPresetId && selectedPresetId !== 'other') {
                    const keyword = PRESET_IDENTITY_KEYWORDS[selectedPresetId];
                    if (!nextSubject.includes(keyword)) {
                      setSelectedPresetId(undefined);
                    }
                  }
                }}
                maxLength={400}
                rows={3}
                className="w-full resize-y rounded bg-white border border-light-outline-variant px-3 py-2 font-body text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="workbench-action" className="font-label text-label-sm text-light-on-surface">
                  动作表情
                </label>
                <div className="flex flex-wrap items-center gap-1">
                  {actionOptions.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      aria-pressed={action === item.value}
                      title={item.value}
                      onClick={() => setAction(item.value)}
                      className={`rounded-full border px-2 py-0.5 font-label type-caption transition-colors duration-state-change ${
                        action === item.value
                          ? 'border-light-primary bg-light-primary-container text-light-primary'
                          : 'border-light-outline-variant bg-white text-light-on-surface-variant hover:border-light-primary hover:text-light-primary'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                id="workbench-action"
                value={action}
                maxLength={160}
                rows={2}
                onChange={(event) => setAction(event.target.value)}
                placeholder="可选，如：自然微笑，抬手打招呼，视线看向镜头"
                className="w-full resize-y rounded bg-white border border-light-outline-variant px-3 py-2 font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="workbench-scene" className="font-label text-label-sm text-light-on-surface">
                  场景道具
                </label>
                <div className="flex flex-wrap items-center gap-1">
                  {sceneOptions.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      aria-pressed={scene === item.value}
                      title={item.value}
                      onClick={() => setScene(item.value)}
                      className={`rounded-full border px-2 py-0.5 font-label type-caption transition-colors duration-state-change ${
                        scene === item.value
                          ? 'border-light-primary bg-light-primary-container text-light-primary'
                          : 'border-light-outline-variant bg-white text-light-on-surface-variant hover:border-light-primary hover:text-light-primary'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
              <textarea
                id="workbench-scene"
                value={scene}
                maxLength={160}
                rows={2}
                onChange={(event) => setScene(event.target.value)}
                placeholder="可选，如：雨后街道，蓝紫霓虹反射，无其他人物"
                className="w-full resize-y rounded bg-white border border-light-outline-variant px-3 py-2 font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
              <p className="font-body type-caption text-light-on-surface-variant">
                {other ? '已使用样图的动作与场景，可自由修改。' : '默认项在所有画风下保持一致；选择「画风推荐」才使用当前画风的专属描述。'}
              </p>
            </div>

            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface">画面文案</span>
              <textarea
                value={typography}
                onChange={(event) => setTypography(event.target.value)}
                maxLength={200}
                rows={2}
                placeholder={target.model === 'seedream' && target.seedreamVersion === '5.0'
                  ? '可选，建议 ≤ 8 字，留空则无文字'
                  : '输入要逐字显示的内容，可换行'}
                className="w-full resize-y rounded bg-white border border-light-outline-variant px-3 py-2 font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
            </label>

            <div className="flex flex-col gap-1.5">
              <span className="font-label text-label-sm text-light-on-surface">比例</span>
              <div role="group" aria-label="画幅比例" className="grid grid-cols-4 gap-1.5">
                {ASPECT_RATIO_OPTIONS.map((ratio) => {
                  const active = aspectRatio === ratio;
                  const dims = RATIO_BOX_DIMS[ratio];
                  return (
                    <button
                      key={ratio}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setAspectRatio(ratio)}
                      className={`flex flex-col items-center justify-center gap-1 rounded border py-1.5 px-1 font-mono type-caption leading-tight transition-colors duration-state-change ${
                        active
                          ? 'border-light-primary bg-light-primary-container text-light-primary font-medium'
                          : 'border-light-outline-variant bg-white text-light-on-surface-variant hover:border-light-primary/50 hover:text-light-on-surface'
                      }`}
                    >
                      <span className="flex h-4 items-center justify-center" aria-hidden="true">
                        <span
                          className="rounded-[2px] border-[1.5px] border-current"
                          style={{ width: `${dims.w}px`, height: `${dims.h}px` }}
                        />
                      </span>
                      <span>{ratio}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setExpanded((current) => !current)}
                className="flex items-center justify-between rounded border border-light-outline-variant bg-light-surface-container-low px-3 py-2 text-left"
              >
                <span className="font-label text-label-sm text-light-on-surface">高级微调（光线 / 色彩 / 构图）</span>
                <span className="flex items-center gap-1.5">
                  {overridden && (
                    <span className="rounded-full bg-light-primary-container px-2 py-0.5 font-label type-caption text-light-primary">
                      已自定义
                    </span>
                  )}
                  <Icon name="expand_more" className={`transition-transform ${expanded ? 'rotate-180' : ''}`} />
                </span>
              </button>
              {expanded && (
                <div className="flex flex-col gap-2.5 rounded border border-light-outline-variant bg-white p-3">
                  {([
                    ['lighting', '光线', style.kernel.lightingAndCamera],
                    ['colorPalette', '色彩', style.kernel.colorPalette],
                    ['composition', '构图', style.kernel.compositionAndMargin],
                  ] as const).map(([key, label, original]) => (
                    <label key={key} className="flex flex-col gap-1">
                      <span className="font-label text-label-sm text-light-on-surface">{label}</span>
                      <input
                        value={overrides[key] ?? ''}
                        placeholder={original}
                        maxLength={240}
                        onChange={(event) => setOverrides((current) => ({ ...current, [key]: event.target.value }))}
                        className="w-full rounded border border-light-outline-variant bg-light-surface-container-low px-2.5 py-1.5 font-body text-body-sm text-light-on-surface focus:outline-none focus:border-light-primary"
                      />
                    </label>
                  ))}
                  <button
                    type="button"
                    onClick={() => setOverrides({})}
                    className="self-start rounded-full border border-light-outline-variant px-3 py-1 font-label text-label-sm text-light-primary hover:border-light-primary"
                  >
                    恢复画风原味
                  </button>
                </div>
              )}
            </div>

            <div className="flex flex-col gap-2 border-t border-light-outline-variant pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-label text-label-sm text-light-on-surface">{modelUnavailable ? '收藏的提示词' : '实时提示词'}</span>
                {!modelUnavailable && <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-mono-sm text-light-on-surface-variant">
                    {'resolution' in compiled.recommendedSettings
                      ? `${compiled.recommendedSettings.resolution} · ${mode === 'sticker' ? (compiled.recommendedSettings.backgroundMode === 'transparent-png' ? '透明背景' : '纯白背景') : '场景背景'}`
                      : 'size' in compiled.recommendedSettings
                        ? `${compiled.recommendedSettings.size} · ${compiled.recommendedSettings.quality === 'high' ? '高质量' : '中等质量'}`
                        : `${compiled.recommendedSettings.imageSize} · Thinking ${compiled.recommendedSettings.thinkingLevel}${compiled.recommendedSettings.background === 'transparent' ? ' · 透明背景' : ''}`}
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 font-mono text-mono-sm ${compiled.isOverLimit ? 'bg-amber-gold/30 text-[#8A4B00]' : 'bg-light-primary-container text-light-on-primary-container'}`}>
                    {compiled.charCount}{compiled.maxRecommendedChars !== null && ` / ${compiled.maxRecommendedChars}`} 字
                  </span>
                </div>}
              </div>
              <div aria-label="编译结果" aria-live="polite" className="max-h-56 overflow-y-auto whitespace-pre-wrap break-words rounded-sm border border-light-outline-variant bg-light-surface-container-low p-3 font-body text-body-sm leading-relaxed text-light-on-surface">
                {modelUnavailable ? displayedPrompt : compiled.segments.map((segment, index) => (
                  <span key={`${segment.kind}-${index}`} title={segment.label} className={`rounded-sm ${SEGMENT_COLORS[segment.kind]}`}>
                    {segment.text}
                  </span>
                ))}
              </div>
              {!modelUnavailable && compiled.strippedTokens.length > 0 && (
                <p className="font-body text-body-sm text-light-primary">
                  已自动过滤 {compiled.strippedTokens.map((token) => `\`${token}\``).join('、')} 等无效词
                </p>
              )}
              {!modelUnavailable && warnings}
            </div>
          </div>

          <div className={`p-3.5 bg-light-surface-container-lowest border-t border-light-outline-variant grid gap-2 ${showTrae ? 'grid-cols-2' : 'grid-cols-1'}`}>
            <button type="button" onClick={() => void handleCopy(displayedPrompt)} className="inline-flex w-full items-center justify-center gap-1.5 rounded bg-light-primary px-2.5 py-2 font-label text-label-sm leading-tight text-light-on-primary hover:opacity-90">
              <Icon name={promptCopied ? 'check' : 'content_copy'} />
              {promptCopied ? '已复制提示词' : '复制提示词'}
            </button>
            {showTrae && (
              <button type="button" onClick={() => void handleSend()} disabled={sendStatus === 'sending'} className="inline-flex w-full items-center justify-center gap-1.5 rounded bg-light-primary-container px-2.5 py-2 font-label text-label-sm leading-tight text-light-on-primary-container hover:opacity-90 disabled:opacity-60">
                <Icon name="arrow_forward" />
                {sendStatus === 'sending' ? '复制中…' : sendStatus === 'copied' ? '已复制，去粘贴' : sendStatus === 'failed' ? '复制失败，重试' : props.canSendToTrae ? '复制到 TRAE 输入框' : '复制出图指令'}
              </button>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}

export function PromptWorkbenchPage({ recipes, ...props }: PromptWorkbenchPageProps) {
  const { styleId } = useParams<{ styleId: string }>();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const cameFromInspiration = (location.state as { from?: string } | null)?.from === '/inspiration';
  const backTo = cameFromInspiration ? '/inspiration' : '/';
  const backLabel = cameFromInspiration ? '返回灵感库' : '返回风格库';
  const recipe = recipes.find((item) => item.id === searchParams.get('recipe') && item.styleId === styleId);
  const { content } = useContent();
  const style = content.styles.find((item) => item.id === styleId) ?? content.styles[0];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const unavailable = style && isOtherStyle(style) &&
    !props.selection.options.some(option => option.versions.some(v => v.id === 'gpt-image-2.6-flare'));
  if (!style || unavailable) {
    return (
      <main className="max-w-[1440px] mx-auto px-page-margin py-gutter-xl">
        <div className="rounded-md border border-light-outline-variant bg-light-surface-container-lowest p-gutter-xl text-center">
          <p className="font-title text-title-md text-light-on-surface">{unavailable ? 'GPT Image 2.6 Flare 暂未开放' : '暂无可用画风'}</p>
          <Link to={backTo} className="mt-gutter-sm inline-block font-body text-body-sm text-light-primary hover:underline">{backLabel}</Link>
        </div>
      </main>
    );
  }
  return <Workbench key={`${style.id}/${recipe?.id ?? searchParams.get('subject') ?? ''}`} style={style} recipe={recipe} {...props} />;
}
