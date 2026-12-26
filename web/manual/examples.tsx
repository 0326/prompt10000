import { useState } from 'react';
import { compilePrompt, getSubjectPreset, STYLE_ITEMS } from '../../shared/catalog.js';
import { GPT_IMAGE_MODEL_IDS } from '../../shared/image-models.js';
import type {
  AspectRatioOption,
  DeliverableMode,
  GptImageModelId,
  PromptInput,
  RecommendedSettings,
} from '../../shared/types.js';
import { useContent } from '../content.js';
import { BODY_TEXT, CopyBlock, ManualLink, Section } from './blocks.js';

export const SWISS_GRID_STYLE = 'swiss-grid';
export const SWISS_GRID_COPY = '4K 放映夜\n16:9，限时入场！';

interface Example {
  name: string;
  styleId: string;
  mode: DeliverableMode;
  aspectRatio: AspectRatioOption;
  gptModel: GptImageModelId;
  brief: string;
  check: string;
}

const EXAMPLES: readonly Example[] = [
  {
    name: '带字海报',
    styleId: SWISS_GRID_STYLE,
    mode: 'poster',
    aspectRatio: '3:4',
    gptModel: GPT_IMAGE_MODEL_IDS[1],
    brief: '给放映活动做一张竖版海报。用瑞士网格布局，主体放左下，保留右上空位，并排入两行活动文案。',
    check: '确认成片是 3:4。核对两行标题有没有少字、重复或错位。需要严格执行字体与网格时，可先出无字底图再排版。',
  },
  {
    name: '透明贴纸',
    styleId: 'flat-vector-sticker',
    mode: 'sticker',
    aspectRatio: '1:1',
    gptModel: GPT_IMAGE_MODEL_IDS[0],
    brief: '做成粗轮廓、纯色块的单枚贴纸，人物完整居中，轮廓外沿有白色模切边。',
    check: '左栏是 Seedream 5.0 的纯白底配方。右栏要在支持透明输出的工具中选透明及 PNG，再检查白边外的像素是否真的透明。',
  },
  {
    name: '参考图转绘',
    styleId: 'wool-felt-stopmotion',
    mode: 'reference',
    aspectRatio: '1:1',
    gptModel: GPT_IMAGE_MODEL_IDS[1],
    brief: '使用同一张方形角色原图，将角色转成羊毛毡定格风格，保留构图、主光方向和角色配色。',
    check: '把同一张待编辑原图附件作为图 1。对比面部、发饰、服饰与比例，再看毡毛纹理是否出现。需要精确保留的区域应与原图比对。',
  },
];

function formatSettings(settings: RecommendedSettings) {
  if ('size' in settings) {
    return `${settings.aspectRatio} · ${settings.size} · ${settings.quality === 'high' ? '高质量' : '中等质量'} · PNG${settings.background === 'transparent' ? ' · 透明背景' : ''}`;
  }
  if ('imageSize' in settings) {
    return `${settings.aspectRatio} · ${settings.imageSize} · Thinking ${settings.thinkingLevel} · PNG${settings.background === 'transparent' ? ' · 透明背景' : ''}`;
  }
  const background = {
    'solid-white': '纯白背景',
    'transparent-png': '透明 PNG',
    scene: '场景背景',
  }[settings.backgroundMode];
  return `${settings.aspectRatio} · 建议 ${settings.resolution} · ${background}`;
}

export function ExamplesChapter() {
  const { content } = useContent();
  const [selected, setSelected] = useState(0);
  const example = EXAMPLES[selected]!;
  const siteStyle = content.styles.find((entry) => entry.id === example.styleId);
  const style = siteStyle ?? STYLE_ITEMS.find((entry) => entry.id === example.styleId)!;
  const seed = getSubjectPreset('seed')!;
  const isEditing = example.mode === 'reference';
  const isSticker = example.mode === 'sticker';
  const shared: PromptInput = {
    style,
    mode: example.mode,
    subjectPresetId: seed.id,
    subject: seed.prompt,
    action: isEditing ? '' : style.kernel.actionAndExpression,
    scene: isEditing || isSticker ? '' : style.kernel.sceneAndProps,
    aspectRatio: example.aspectRatio,
    typography: example.mode === 'poster' ? SWISS_GRID_COPY : '',
    dieCutBorder: isSticker,
    overrides: isEditing ? {
      composition: '沿用图 1 的构图、机位和裁切',
      lighting: '沿用图 1 的主光方向和阴影范围',
      colorPalette: '图 1 原有角色配色',
    } : undefined,
  };
  const seedream = compilePrompt({ ...shared, seedreamVersion: '5.0' });
  const gpt = compilePrompt({ ...shared, model: 'gpt', modelId: example.gptModel });
  const gptName = example.gptModel === GPT_IMAGE_MODEL_IDS[0] ? 'GPT Image 2.6 Flare' : 'GPT Image 2.6 Sunburst';

  return (
    <div className="space-y-7">
      <div role="group" aria-label="实战案例" className="flex flex-wrap gap-2">
        {EXAMPLES.map((item, index) => (
          <button
            key={item.styleId}
            type="button"
            aria-pressed={selected === index}
            onClick={() => setSelected(index)}
            className={`rounded-full border px-3.5 py-2 font-label text-label-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary ${
              selected === index
                ? 'border-light-primary bg-light-primary text-light-on-primary'
                : 'border-light-outline-variant bg-white text-light-on-surface-variant hover:border-light-primary'
            }`}
          >
            {item.name}
          </button>
        ))}
      </div>
      <Section title="同一份创作需求">
        <p className={BODY_TEXT}>{example.brief}</p>
        <dl className="grid gap-3 rounded-md border border-light-outline-variant bg-light-surface-container-low/60 px-4 py-3 type-label leading-6 sm:grid-cols-2">
          <div>
            <dt className="type-caption text-light-on-surface-variant">画风</dt>
            <dd>{style.subCategory}</dd>
          </div>
          <div>
            <dt className="type-caption text-light-on-surface-variant">主体与画幅</dt>
            <dd>SEED娘 · {example.aspectRatio}</dd>
          </div>
          {shared.typography && (
            <div className="sm:col-span-2">
              <dt className="type-caption text-light-on-surface-variant">画面文案</dt>
              <dd className="whitespace-pre-wrap">{shared.typography}</dd>
            </div>
          )}
          {isEditing && (
            <div className="sm:col-span-2">
              <dt className="type-caption text-light-on-surface-variant">图 1</dt>
              <dd>出图时上传待编辑原图，作为角色、姿势和构图依据。</dd>
            </div>
          )}
        </dl>
      </Section>
      <Section title="编译结果">
        <p className={BODY_TEXT}>两栏使用同一份输入，由本站编译器生成，尺寸和格式可在目标出图工具中设置。</p>
        <div key={example.styleId} className="grid items-start gap-3 lg:grid-cols-2">
          <CopyBlock label="Seedream 5.0 提示词" text={seedream.full} settings={formatSettings(seedream.recommendedSettings)} />
          <CopyBlock label={`${gptName} 提示词`} text={gpt.full} settings={formatSettings(gpt.recommendedSettings)} />
        </div>
        {seedream.warnings.some((warning) => warning.code === 'over-300-chars') && (
          <p className="type-label leading-6 text-light-on-surface-variant">
            左栏触发 Seedream 的字数建议。可先删掉不影响成品的描述，再核对角色锚点和画面原文。
          </p>
        )}
      </Section>
      <Section title="出图后检查">
        <p className={BODY_TEXT}>{example.check}</p>
        {siteStyle && (
          <ManualLink to={`/studio/${siteStyle.id}?subject=seed`}>在创作台打开这个画风</ManualLink>
        )}
      </Section>
    </div>
  );
}
