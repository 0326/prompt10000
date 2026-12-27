import { Link } from 'react-router-dom';
import { IMAGE_MODELS } from '../../shared/image-models.js';
import type { ModelKey } from '../../shared/types.js';
import { useAsset } from '../asset.js';
import { StylePreview } from '../components/StylePreview.js';
import { useContent } from '../content.js';
import { buildGenerationMessage } from '../generation.js';
import { Icon } from '../icons.js';
import { getSelectableImageModels } from '../image-model-availability.js';
import { BODY_TEXT, CopyBlock, ManualLink, Note, Section, Sources } from './blocks.js';
import { SWISS_GRID_COPY, SWISS_GRID_STYLE } from './examples.js';

const SEEDREAM_PROMPTS = 'https://console.volcengine.com/ark/region%3Acn-beijing/docs/seedream-4-0-5-0-prompt-guide';
const SEEDREAM_OUTPUT = 'https://console.volcengine.com/ark/region%3Acn-beijing/docs/image-generation-tutorial';
const GPT_PROMPTS = 'https://developers.openai.com/api/docs/guides/image-prompting?model=gpt-image-2.6';
const GPT_OUTPUT = 'https://developers.openai.com/api/docs/guides/image-generation';
const GPT_GENERATE_API = 'https://developers.openai.com/api/reference/resources/images/methods/generate';
const NANO_PROMPTS = 'https://ai.google.dev/gemini-api/docs/image-generation?model=gemini-nano-banana-3';
const NANO_MODEL = 'https://ai.google.dev/gemini-api/docs/models/gemini-nano-banana-3';
const NANO_MODEL_CARD = 'https://deepmind.google/models/model-cards/nano-banana-3/';

const LIST = `list-disc space-y-2 pl-5 marker:text-light-primary ${BODY_TEXT}`;
const TEXT_LINK = 'text-light-primary underline decoration-light-primary/35 underline-offset-4 hover:decoration-light-primary';

const SUBJECT_REFERENCES = [
  {
    name: 'TRAE 宝',
    image: '/assets/images/manual/trae-mascot.webp',
    width: 1944,
    height: 1432,
    alt: '「打工人的日常」六格图，黑色方块机器人用青色像素眼演绎职场日常',
    description: 'TRAE 的吉祥物，标志是黑色方块机身和青色像素眼。图中的「打工人的日常」用六格呈现它开会、加班和下班等场景。',
  },
  {
    name: 'SEED 娘',
    image: '/assets/images/manual/seed-fan-character.webp',
    width: 1536,
    height: 1024,
    alt: '紫蓝渐变马尾、蓝白服装的 SEED 娘正面、侧面与背面设定图',
    description: '由字节跳动 Seed 模型绘制的同人形象。紫蓝渐变马尾和蓝白服装是她的辨识特征。',
  },
];

export function OverviewChapter() {
  const { content } = useContent();
  const asset = useAsset();
  const previews = ['art-nouveau-poster', 'art-deco-luxury'].flatMap((id) => {
    const style = content.styles.find((item) => item.id === id && item.ipImage);
    return style ? [style] : [];
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap gap-2">
        <ManualLink to="/manual/quickstart" primary>第一次出图</ManualLink>
        <ManualLink to="/">去风格库选画风</ManualLink>
      </div>
      <Section title="同一个主体，看清画风差异">
        <p className={BODY_TEXT}>
          首页默认选中「全部」，会混排当前模型可用的主体。想专注比较材质、光线和构图，可先选 SEED娘或 TRAE宝，再选两张样图对比。GPT Image 2.6 Flare 的「其他」筛选可查看采用原样图主体的画风。
        </p>
        {previews.length === 2 && (
          <div className="grid max-w-lg grid-cols-2 gap-3">
            {previews.map((style) => (
              <figure key={style.id} className="min-w-0 overflow-hidden rounded-md border border-light-outline-variant bg-white">
                <div className="aspect-[3/4] overflow-hidden sm:aspect-square">
                  <StylePreview style={style} variant="gallery" className="[&_img]:object-contain" />
                </div>
                <figcaption className="px-3 py-2 type-label leading-5 text-light-on-surface-variant">{style.subCategory} · SEED娘</figcaption>
              </figure>
            ))}
          </div>
        )}
      </Section>
      <Section title="示例主体的来历">
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-4">
          {SUBJECT_REFERENCES.map((subject) => (
            <figure key={subject.name} className="min-w-0 overflow-hidden rounded-md border border-light-outline-variant bg-white">
              <a
                href={asset(subject.image)}
                target="_blank"
                rel="noreferrer"
                aria-label={`查看 ${subject.name} 原图`}
                className="block aspect-[4/3] px-2 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-light-primary"
              >
                <img
                  src={asset(subject.image)}
                  alt={subject.alt}
                  width={subject.width}
                  height={subject.height}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-contain"
                />
              </a>
              <figcaption className="space-y-1 border-t border-light-outline-variant px-3 py-3 sm:px-4">
                <h3 className="font-title type-body leading-6 text-light-on-surface">{subject.name}</h3>
                <p className={BODY_TEXT}>{subject.description}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </Section>
      <div className="grid gap-4 border-t border-light-outline-variant pt-5 sm:grid-cols-2 sm:gap-6">
        <Section title="填一次，按模型编译">
          <p className={BODY_TEXT}>主体、场景、画面文案和画幅共用一套输入。切换可用模型时，创作台会用原始内容重新生成提示词和建议参数。</p>
        </Section>
        <Section title="收藏后继续改">
          <p className={BODY_TEXT}>收藏会保存模型版本和原始输入。回到「我的收藏」就能接着调整，同一画风也可以分别保存多个模型版本的配方。</p>
        </Section>
      </div>
    </div>
  );
}

export function QuickstartChapter() {
  const { content } = useContent();
  const available = content.styles.some((style) => style.id === SWISS_GRID_STYLE);
  return (
    <div className="space-y-7">
      <Section title="选一张有参考的版式">
        <p className={BODY_TEXT}>
          在风格库搜索「瑞士国际网格」，打开画风卡片进入创作台。在有样图的模型下选择 SEED娘，画幅设为 3:4。卡片样图可以用来观察画风和留白。
        </p>
        <ManualLink to={available ? `/studio/${SWISS_GRID_STYLE}?subject=seed&model=seedream` : '/'} primary>
          {available ? '在创作台打开瑞士网格' : '去风格库选画风'}
        </ManualLink>
      </Section>
      <Section title="把想印在图上的文字填进去">
        <p className={BODY_TEXT}>
          将下方两行粘贴到「画面文案」。画幅仍选 3:4。第二行的 16:9 是海报上要印出来的字符。
        </p>
        <CopyBlock label="瑞士网格示例文案" text={SWISS_GRID_COPY} />
      </Section>
      <Section title="选模型并复制">
        <ul className={LIST}>
          <li><strong className="text-light-on-surface">Seedream</strong>{' '}可复制提示词用于对应工具。在 TRAE 中也可以用「复制到 TRAE 输入框」带出图指令，粘贴到对话后发送。</li>
          <li><strong className="text-light-on-surface">GPT Image</strong>{' '}可从创作台选择站点已开放的版本。复制提示词到支持 GPT Image 的工具，再按建议设置尺寸与质量。</li>
          <li><strong className="text-light-on-surface">Nano Banana 3</strong>{' '}本站开放并上传样图后可选。复制提示词到 Gemini API 或支持该模型的工具，按建议设置画幅、分辨率和 Thinking。</li>
        </ul>
        <Note>先核对图片比例和两行文案，再检查主体和留白。希望逐字可控时，可先出一张无字底图，再自行排版。</Note>
        <ManualLink to="/manual/examples">对比两个模型的编译结果</ManualLink>
      </Section>
    </div>
  );
}

const SKILL_EXAMPLES = [
  { label: '查找画风', text: '用千图万词王找适合做快闪活动海报的画风，优先有明确的标题留白。' },
  { label: 'Seedream 出图指令', text: buildGenerationMessage({
    styleId: 'riso-overprint',
    subjectPresetId: 'seed',
    typography: '夏日限定',
    aspectRatio: '3:4',
  }) },
  { label: 'GPT Image 编译指令', text: '用千图万词王将 swiss-grid 编译成 GPT Image 海报提示词，主体参考 seed，文案为「夏日限定」，画幅 3:4。请交付提示词和建议参数。' },
  { label: 'Nano Banana 3 编译指令', text: '用千图万词王将 swiss-grid 编译成 Nano Banana 3 海报提示词，主体参考 seed，文案为「夏日限定」，画幅 3:4。请交付提示词和建议参数。' },
];

export function SkillChapter() {
  return (
    <div className="space-y-7">
      <Section title="在 TRAE 对话中使用">
        <p className={BODY_TEXT}>
          在已启用千图万词王 Skill 的 TRAE 环境中，提到「千图万词王」、站内画风 ID，或粘贴网站复制的 Seedream 出图短指令。描述同一句话里最关心的主体、画幅和精确文案即可。
        </p>
        <Note>想让 Agent 交付提示词时，直接说「只给提示词和参数」。想在 TRAE 内出图时，可指定 Seedream，也可以使用网站的出图短指令。</Note>
      </Section>
      <Section title="可直接粘贴的指令">
        <div className="grid gap-3">
          {SKILL_EXAMPLES.map((entry) => <CopyBlock key={entry.label} {...entry} />)}
        </div>
      </Section>
      <Section title="Skill 会走哪些步骤">
        <ol className={`list-decimal space-y-2 pl-5 marker:font-medium marker:text-light-primary ${BODY_TEXT}`}>
          <li>按描述查找画风，或用画风 ID 读取完整配置。</li>
          <li>将主体、动作、构图和逐字文案传入编译器，返回提示词及建议参数。</li>
          <li>需要 Seedream 出图时，再调用 TRAE 的 <code>GenerateImage</code>。请求 GPT Image 或 Nano Banana 3 时，交付编译后的提示词和参数，由你带到对应工具使用。</li>
        </ol>
        <p className={BODY_TEXT}>也可以对 Agent 说「把这份配方保存到我的收藏」。登录 TRAE 后，可查询、继续使用或移除收藏。</p>
      </Section>
    </div>
  );
}

const MODEL_GUIDE: { key: ModelKey; use: string; link?: string }[] = [
  { key: 'seedream', use: '试画风、单行标题、沿用 TRAE 的生图工作流。', link: '/manual/seedream' },
  { key: 'gpt', use: '需要清晰的版式指令、分段文案、透明素材或参考编辑。', link: '/manual/gpt-image' },
  { key: 'nano', use: '原生透明 PNG、多轮局部编辑、多图参考与最高 8K 输出。', link: '/manual/nano-banana-3' },
];

export function ModelsChapter() {
  const { content } = useContent();
  const available = getSelectableImageModels(content.imageModels, content.styles);
  return (
    <div className="space-y-7">
      <Section title="模型开放状态">
        <div className="divide-y divide-light-outline-variant overflow-hidden rounded-md border border-light-outline-variant bg-white">
          {MODEL_GUIDE.map(({ key, use, link }) => {
            const family = IMAGE_MODELS[key];
            const active = available.find((model) => model.model === key);
            const unavailableStatus = family.versions.length > 0 ? '待上传样图' : '待接入';
            const status = active ? '已开放' : unavailableStatus;
            return (
              <div key={key} className="grid gap-2 px-4 py-4 sm:grid-cols-[minmax(0,9rem)_1fr] sm:gap-4">
                <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 sm:flex-col">
                  {link ? <Link to={link} className={`font-title type-body ${TEXT_LINK}`}>{family.label}</Link> : <span className="font-title type-body">{family.label}</span>}
                  <span className={`type-caption ${active ? 'text-light-primary' : 'text-light-on-surface-variant'}`}>{status}</span>
                </div>
                <div className="space-y-1">
                  <p className={BODY_TEXT}>{use}</p>
                  {active && <p className="type-label leading-5 text-light-on-surface-variant">{active.versions.map((item) => item.label).join(' · ')}</p>}
                </div>
              </div>
            );
          })}
        </div>
        <p className={BODY_TEXT}>风格库和创作台的下拉菜单会标出暂无样图的模型，这些模型暂时不可选；后台上传该模型样图后刷新页面即可选择。</p>
      </Section>
      <Section title="从最终交付倒推">
        <ul className={LIST}>
          <li>先看画风是否合适时，选熟悉的出图通道，固定主体和画幅进行对比。</li>
          <li>需要多行字或复杂版式时，给出逐字原文、字体特征、行序与位置，并准备检查成片。</li>
          <li>需要透明底或参考图时，先确认实际出图工具支持透明文件或图片附件，再选择相应提示词与参数。</li>
        </ul>
      </Section>
    </div>
  );
}

const SEEDREAM_SAMPLE = '做一张 Riso 孔版叠印海报。SEED娘站在暖白纸背景前，正面微笑。采用朱红与钴蓝双专色，保留油墨网点和轻微套印偏移。主体居中，画面上方用粗黑无衬线字仅印一次“夏日限定”。';

export function SeedreamChapter() {
  return (
    <div className="space-y-7">
      <Section title="版本与出图方式">
        <ul className={LIST}>
          <li><strong className="text-light-on-surface">Seedream 5.0</strong>{' '}本站的默认编译版本，适合试画风、单行标题和纯白底贴纸。</li>
          <li><strong className="text-light-on-surface">Seedream 5.5</strong>{' '}可用于更依赖多轮编辑一致性的任务。真正的透明交付需使用支持透明参数的工具。</li>
        </ul>
        <Note>在 TRAE 里使用的出图短指令走文本生图通道。参考转绘时，把提示词和图片交给支持图片输入的 Seedream 工具。选了 5.5 之后也要确认实际出图通道的能力。</Note>
        <Sources links={[{ label: '火山方舟图片生成教程', href: SEEDREAM_OUTPUT }]} />
      </Section>
      <Section title="提示词怎么写">
        <ul className={LIST}>
          <li>用连贯短句写清主体、动作和环境，再补具体材质、色彩、光线与构图。比如用「粗网点、轻微错版、棉纸纤维」固定 Riso 质感。</li>
          <li>中文提示词可从 300 字内起步，优先留下会改变成片的要求。5.0 的画面文案可用一个短标题，写在引号里并明确位置。</li>
          <li>将画幅与分辨率设在出图工具的参数区。文案中属于作品内容的数字、标点和换行按原文输入。</li>
        </ul>
        <CopyBlock label="Seedream 海报示例" text={SEEDREAM_SAMPLE} settings="可先按 3:4 出一张预览" />
        <Sources links={[
          { label: 'Seedream 提示词指南', href: SEEDREAM_PROMPTS },
          { label: '方舟提示词与参数建议', href: SEEDREAM_OUTPUT },
        ]} />
      </Section>
      <Section title="画幅、参考图和透明文件">
        <p className={BODY_TEXT}>
          在火山方舟，5.5 与 5.0 Pro／Flash 支持 1K、1.5K、2K 档位或指定宽高像素。精确指定 3:4 时，可用 864×1152 像素试稿。
        </p>
        <p className={BODY_TEXT}>参考转绘先说明图 1 的用途，再写要换的材质、光线或文字，以及要保留的角色特征和构图。</p>
        <p className={BODY_TEXT}>
          火山方舟的 Seedream 5.5 可纯文生透明图。透明输出选 <code>background=transparent</code> 与 PNG。5.0 Pro／Flash 的普通透明出图需输入一张带透明通道的 PNG。
        </p>
        <Sources links={[{ label: '方舟尺寸与透明输出要求', href: SEEDREAM_OUTPUT }]} />
        <ManualLink to="/manual/examples">查看贴纸与转绘示例</ManualLink>
      </Section>
    </div>
  );
}

const GPT_SAMPLE = [
  '【创作目标】制作一张用于放映活动的 3:4 海报。',
  '【主体与布局】让 SEED娘站在左下，右上为标题区。用瑞士网格对齐文字和几何色块。',
  '【风格】冷白纸面，红蓝黄色块，保留角色的紫青配色。',
  '【画面文字】右上第一行粗体写「4K 放映夜」，第二行较小一号写「16:9，限时入场！」。两行各出现一次，保持标点和字序，不印引号。',
].join('\n');

export function GptImageChapter() {
  return (
    <div className="space-y-7">
      <Section title="版本与出图方式">
        <ul className={LIST}>
          <li><strong className="text-light-on-surface">GPT Image 2.6 Flare</strong>{' '}适合快速试画风和迭代。</li>
          <li><strong className="text-light-on-surface">GPT Image 2.6 Sunburst</strong>{' '}适合细节要求较高的版式、复杂构图和精细编辑。</li>
        </ul>
        <p className={BODY_TEXT}>在本站复制提示词后，到支持对应 GPT Image 版本的出图工具使用。通过 OpenAI Image API 操作时，纯文本生成走 <code>/v1/images/generations</code>，带图编辑或参考生成走 <code>/v1/images/edits</code>。</p>
        <Sources links={[
          { label: 'OpenAI 图像提示指南', href: GPT_PROMPTS },
          { label: 'OpenAI 图像生成文档', href: GPT_OUTPUT },
        ]} />
      </Section>
      <Section title="提示词怎么写">
        <ul className={LIST}>
          <li>先说明作品类型和用途，再具体写主体、构图、材质和约束。简单任务用短句，复杂海报可以分段。</li>
          <li>文案给出原文、位置、字体特征、行序和出现次数。正式成品逐行核对，尤其是数字、标点与小字。</li>
          <li>多图输入按上传顺序编号。标明图 1 是原图，图 2 仅参考材质。编辑时列清改动范围和保留项，每轮优先修改一件事。</li>
        </ul>
        <p className={BODY_TEXT}>GPT Image 的 Image API 允许最多 32,000 个提示词字符。把用途、布局和必须保留的内容写清后，就可以先出一轮比较。</p>
        <CopyBlock label="GPT Image 海报示例" text={GPT_SAMPLE} settings="建议试用 Sunburst · 1152×1536 · 高质量 · PNG" />
        <Sources links={[
          { label: 'OpenAI 提示词与参考图示例', href: GPT_PROMPTS },
          { label: '图像生成 API 请求规范', href: GPT_GENERATE_API },
        ]} />
      </Section>
      <Section title="尺寸、质量与透明底">
        <dl className="divide-y divide-light-outline-variant overflow-hidden rounded-md border border-light-outline-variant bg-white">
          <div className="px-4 py-3">
            <dt className="font-title type-label">尺寸 <code className="font-mono type-caption text-light-primary">size</code></dt>
            <dd className={BODY_TEXT}>使用创作台推荐的像素尺寸。自定义尺寸的两边须为 16 的倍数，比例介于 1:3 与 3:1，最长边不超过 3840 像素，总像素在 655,360 至 8,294,400 之间。</dd>
          </div>
          <div className="px-4 py-3">
            <dt className="font-title type-label">渲染质量 <code className="font-mono type-caption text-light-primary">quality</code></dt>
            <dd className={BODY_TEXT}>
              草稿可先用 <code>low</code>，有小字或纹理时对比 <code>medium</code> 和 <code>high</code>。复杂版式可在质量相同的情况下比较规划强度 <code>complexity</code>。
            </dd>
          </div>
          <div className="px-4 py-3">
            <dt className="font-title type-label">透明背景 <code className="font-mono type-caption text-light-primary">background</code></dt>
            <dd className={BODY_TEXT}>使用 <code>transparent</code>，选择 PNG 或 WebP。保存后把图放在深浅不同的底色上，检查边缘和真实透明通道。</dd>
          </div>
        </dl>
        <Sources links={[
          { label: 'OpenAI 图像输出参数', href: GPT_OUTPUT },
          { label: 'GPT Image 2.6 规划强度说明', href: GPT_PROMPTS },
        ]} />
        <ManualLink to="/manual/examples">查看本站双模型编译对照</ManualLink>
      </Section>
    </div>
  );
}

const NANO_SAMPLE = [
  '【创作目标】创作一张瑞士网格海报，画幅 3:4。',
  '【画面主体】SEED娘站在左下，右上保留标题区。',
  '【构图与留白】文字与几何色块沿十二栏网格对齐，主体完整不裁切。',
  '【画风材质】冷白纸面，包豪斯红蓝黄色块，粗体无衬线构成。',
  '【画面文字】右上第一行写“4K 放映夜”，第二行写“16:9，限时入场！”。逐字保留数字、空格和标点，每行只出现一次，不印引号。',
].join('\n');

export function NanoBananaChapter() {
  return (
    <div className="space-y-7">
      <Section title="版本与出图方式">
        <p className={BODY_TEXT}>
          Nano Banana 3 的正式模型 ID 是 <code>gemini-nano-banana-3</code>。本站按该模型编译提示词与建议参数，复制后到 Gemini API、Google AI Studio 或其他支持此版本的工具使用；TRAE 的 <code>GenerateImage</code> 不会执行 Nano 请求。
        </p>
        <ul className={LIST}>
          <li>普通草稿从 <code>1K + medium Thinking</code> 开始；带文案、细纹理或参考编辑时优先 <code>2K + high Thinking</code>。</li>
          <li>模型支持 1K、2K、4K、8K 档位。官方将 1K / 2K 视为原生输出，4K / 8K 属于高分辨率放大能力，不应宣传为原生 8K 细节。</li>
          <li>所有生成图片包含 SynthID。模型卡也说明 C2PA 内容凭证可用于验证来源与编辑历史。</li>
        </ul>
        <Sources links={[
          { label: 'Nano Banana 3 官方模型页', href: NANO_MODEL },
          { label: 'Gemini API 图像生成文档', href: NANO_PROMPTS },
        ]} />
      </Section>
      <Section title="提示词怎么写">
        <ul className={LIST}>
          <li>先写作品类型或编辑目标，再写主体、动作、场景、材质、构图、光影与色彩。复杂海报可分段，简单任务用连贯短句。</li>
          <li>画面文案保留原文、行序、数字和标点，并写清位置、字体特征与出现次数。1K 小字、长段落和整页文字仍需重点校对。</li>
          <li>编辑时把图 1 明确标为待编辑原图，列清只改什么和必须保留什么。单次最多 14 张参考图，其中物体参考最多 10 张、角色参考最多 4 张。</li>
          <li>多轮修改优先沿用上一轮结果，每轮集中修改一组要求。角色一致性和左右空间关系仍可能出错，成品要与原图对照。</li>
        </ul>
        <CopyBlock label="Nano Banana 3 海报示例" text={NANO_SAMPLE} settings="建议 3:4 · 2K · Thinking high · PNG" />
        <Sources links={[{ label: '官方提示词策略与参考图示例', href: NANO_PROMPTS }]} />
      </Section>
      <Section title="分辨率、Thinking 与透明背景">
        <dl className="divide-y divide-light-outline-variant overflow-hidden rounded-md border border-light-outline-variant bg-white">
          <div className="px-4 py-3">
            <dt className="font-title type-label">分辨率 <code className="font-mono type-caption text-light-primary">imageSize</code></dt>
            <dd className={BODY_TEXT}>使用大写 <code>1K / 2K / 4K / 8K</code>。8K 需要 <code>v1beta</code>，并为 4K / 8K 请求配置至少 300 秒客户端超时。</dd>
          </div>
          <div className="px-4 py-3">
            <dt className="font-title type-label">思考强度 <code className="font-mono type-caption text-light-primary">thinkingLevel</code></dt>
            <dd className={BODY_TEXT}>支持 <code>minimal / medium / high</code>，默认 medium，不可完全关闭。图像请求不要设置 <code>max_output_tokens</code>。</dd>
          </div>
          <div className="px-4 py-3">
            <dt className="font-title type-label">透明背景 <code className="font-mono type-caption text-light-primary">background</code></dt>
            <dd className={BODY_TEXT}>使用 <code>v1beta + transparent + PNG</code>。提示词不要同时要求白底、纯色底或棋盘格；验收时检查实际 Alpha 数值，而不只看文件是否为 RGBA。</dd>
          </div>
        </dl>
      </Section>
      <Section title="高级编辑能力与普通编译的边界">
        <p className={BODY_TEXT}>
          Nano Banana 3 还支持 3–6 层栅格拆分、对象分割、直接放大、可编辑分层 SVG 与二值 PNG 硬遮罩编辑。这些任务需要各自的 <code>task</code>、图片或遮罩输入，不能靠普通海报提示词自动获得。
        </p>
        <ul className={LIST}>
          <li>直接放大只接收 1–14 张图片，不附加用户文本，也不要传画幅；1K 图不能直接放大到 8K，应先升到 2K。</li>
          <li>分层 SVG 仅支持单轮，返回 SVG 与 PNG 预览；硬遮罩必须与 EXIF 校正后的原图尺寸完全一致，白色区域可编辑、黑色区域保留。</li>
        </ul>
        <Note>本站当前交付提示词、参数和配方，不代表已经调用上述高级任务。严格品牌字体、像素级不变区域和印刷小字仍需文件级检查或后期处理。</Note>
        <Sources links={[
          { label: '高级任务 API 规范', href: NANO_PROMPTS },
          { label: '官方模型卡与已知限制', href: NANO_MODEL_CARD },
        ]} />
      </Section>
    </div>
  );
}

const FAQ = [
  ['为什么切到 GPT Image 或 Nano Banana 后没有「复制到 TRAE 输入框」？', '本站为这两个模型编译并复制提示词，由支持对应模型的工具执行。TRAE 内的出图指令适用于 Seedream 工作流。'],
  ['页面为什么只显示 Seedream？', '本站默认开通 Seedream。管理员开放多个可用模型家族后，首页和创作台会显示切换下拉。'],
  ['文案出现错字、重复或位置跑偏怎么办？', '把文案原文单独录入，写清位置和出现次数。成片逐行校对。正式交付可以先出无字底图，再在排版工具里叠字。'],
  ['提示词写了 3:4，出图比例为什么还是不对？', '在出图工具的画幅或尺寸控件里设置比例。GPT Image 可使用创作台给出的像素尺寸，例如 3:4 对应 1152×1536。'],
  ['参考图转绘后角色走样怎么办？', '先确认原图是随请求一起上传的。明确哪张图提供角色身份，只改哪一处，并列出要保留的脸部、发型、配饰与姿势。每次修改后都和原图对照。'],
  ['透明贴纸看起来像棋盘格，怎样验收？', '选择支持透明通道的格式与背景参数，再把文件叠到另一张纯色背景上检查。如果棋盘格仍留在图里，重新请求透明输出，或用抠图流程清理背景。'],
];

export function FaqChapter() {
  return (
    <div className="space-y-2.5">
      {FAQ.map(([question, answer]) => (
        <details key={question} className="group overflow-hidden rounded-md border border-light-outline-variant bg-white">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 font-label type-label leading-6 text-light-on-surface hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-light-primary [&::-webkit-details-marker]:hidden">
            {question}
            <Icon name="expand_more" className="text-[18px] text-light-on-surface-variant group-open:rotate-180" />
          </summary>
          <p className={`px-4 pb-4 ${BODY_TEXT}`}>{answer}</p>
        </details>
      ))}
    </div>
  );
}
