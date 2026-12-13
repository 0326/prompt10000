import { useEffect, useRef, type ComponentType } from 'react';
import { Navigate, NavLink, useNavigate, useParams } from 'react-router-dom';
import { Icon } from '../icons.js';
import { BODY_TEXT } from '../manual/blocks.js';
import {
  FaqChapter,
  GptImageChapter,
  ModelsChapter,
  NanoBananaChapter,
  OverviewChapter,
  QuickstartChapter,
  SeedreamChapter,
  SkillChapter,
} from '../manual/chapters.js';
import { ExamplesChapter } from '../manual/examples.js';

interface Chapter {
  id: string;
  title: string;
  introduction: string;
  Content: ComponentType;
}

const CHAPTER_GROUPS: { label: string; chapters: Chapter[] }[] = [
  {
    label: '开始使用',
    chapters: [
      {
        id: '',
        title: '本站介绍',
        introduction: '千图万词王是一座 AI 画风图鉴，也是一间提示词创作台。先看图选画风，再把主体、构图和文案编译成适合目标模型的提示词。',
        Content: OverviewChapter,
      },
      {
        id: 'quickstart',
        title: '第一次出图',
        introduction: '从瑞士网格海报开始，走一遍选画风、填文案和复制出图的流程。',
        Content: QuickstartChapter,
      },
    ],
  },
  {
    label: 'TRAE Skill',
    chapters: [
      {
        id: 'skill',
        title: '如何调用',
        introduction: '在对话里让千图万词王查找画风、编译提示词或保存配方。',
        Content: SkillChapter,
      },
    ],
  },
  {
    label: '模型出图规范',
    chapters: [
      {
        id: 'models',
        title: '模型怎么选',
        introduction: '从交付要求出发，查看当前站点可选的模型和版本。',
        Content: ModelsChapter,
      },
      {
        id: 'seedream',
        title: 'Seedream',
        introduction: 'Seedream 5.0 与 5.5 的版本选择、提示词写法和出图要求。',
        Content: SeedreamChapter,
      },
      {
        id: 'gpt-image',
        title: 'GPT Image',
        introduction: 'GPT Image 2.6 的版本选择、分段提示词、尺寸和图片编辑要求。',
        Content: GptImageChapter,
      },
      {
        id: 'nano-banana-3',
        title: 'Nano Banana 3',
        introduction: 'Nano Banana 3 的提示词、分辨率、Thinking、透明背景与高级编辑规范。',
        Content: NanoBananaChapter,
      },
    ],
  },
  {
    label: '提示词实战',
    chapters: [
      {
        id: 'examples',
        title: '海报、贴纸与转绘',
        introduction: '切换案例，比较 Seedream 和 GPT Image 如何编译相同的创作需求。',
        Content: ExamplesChapter,
      },
      {
        id: 'faq',
        title: '常见问题',
        introduction: '排查模型切换、画面文字、画幅、参考图与透明文件的问题。',
        Content: FaqChapter,
      },
    ],
  },
];

function chapterPath(id: string) {
  return id ? `/manual/${id}` : '/manual';
}

export function ManualPage() {
  const { chapter: id = '' } = useParams<{ chapter: string }>();
  const navigate = useNavigate();
  const heading = useRef<HTMLHeadingElement>(null);
  const chapter = CHAPTER_GROUPS.flatMap((group) => group.chapters).find((entry) => entry.id === id);

  useEffect(() => {
    if (!chapter) return;
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, [chapter]);

  if (!chapter) return <Navigate to="/manual" replace />;
  const { Content } = chapter;

  return (
    <main className="mx-auto grid w-full max-w-[1280px] grid-cols-1 gap-5 px-4 pb-section pt-4 sm:px-page-margin md:grid-cols-[11.5rem_minmax(0,1fr)] md:gap-8 md:pt-9 lg:grid-cols-[13rem_minmax(0,1fr)] lg:gap-10">
      <aside className="min-w-0 md:border-r md:border-light-outline-variant md:pr-5" aria-label="说明书导航">
        <div className="md:sticky md:top-24 md:max-h-[calc(100dvh-7rem)] md:overflow-y-auto">
          <div className="hidden md:block">
            <p className="mb-5 px-2 font-title text-[18px] leading-tight text-light-on-surface">说明书</p>
            <nav aria-label="章节目录" className="space-y-5">
              {CHAPTER_GROUPS.map(({ label, chapters }) => (
                <div key={label}>
                  <p className="mb-1.5 px-2 font-label text-[13px] font-semibold leading-5 text-light-on-surface">{label}</p>
                  <ul className="ml-2.5 space-y-0.5">
                    {chapters.map((entry) => (
                      <li key={entry.id}>
                        <NavLink
                          to={chapterPath(entry.id)}
                          end
                          className={({ isActive }) => `flex min-h-9 items-center rounded-md px-2.5 py-1.5 font-body text-[13px] leading-5 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-light-primary ${
                            isActive
                              ? 'bg-light-primary-container font-medium text-light-on-primary-container'
                              : 'text-light-on-surface-variant hover:bg-light-surface-container-low hover:text-light-on-surface'
                          }`}
                        >
                          {entry.title}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </nav>
          </div>
          <div className="relative md:hidden">
            <label className="sr-only" htmlFor="manual-chapter">说明书目录</label>
            <select
              id="manual-chapter"
              value={id}
              onChange={(event) => navigate(chapterPath(event.target.value))}
              className="min-h-11 w-full appearance-none rounded-md border border-light-outline-variant bg-white px-3 pr-10 font-label text-body-sm text-light-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
            >
              {CHAPTER_GROUPS.map(({ label, chapters }) => (
                <optgroup key={label} label={label}>
                  {chapters.map((entry) => <option key={entry.id} value={entry.id}>{entry.title}</option>)}
                </optgroup>
              ))}
            </select>
            <Icon name="expand_more" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[18px] text-light-primary" />
          </div>
        </div>
      </aside>
      <article aria-labelledby="manual-title" className="w-full min-w-0 max-w-[60rem] space-y-6 break-words md:space-y-8">
        <header className="border-b border-light-outline-variant pb-4 md:pb-6">
          <h1 id="manual-title" ref={heading} tabIndex={-1} className="font-headline text-[27px] leading-tight tracking-tight outline-none sm:text-[34px]">
            {chapter.title}
          </h1>
          <p className={`mt-2 max-w-[44rem] ${BODY_TEXT}`}>{chapter.introduction}</p>
        </header>
        <Content />
      </article>
    </main>
  );
}
