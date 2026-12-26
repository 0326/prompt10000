import { useEffect, useState } from "react";

export function GalleryBannerCopy({ model, usesTrae }: { model: string; usesTrae: boolean }) {
  const slides = [
    ["AI 决定效率，审美决定上限。", "从复古印刷到电影光影，看图挑选风格，用专业提示词配方做出自己的味道。"],
    ["喜欢这种画风，却说不出它好在哪？", "打开喜欢的示例，看看配色、光影和材质在提示词里怎么写。"],
    ["还没想好画什么？先来逛逛。", "切换主体，看看同一种画风换个主角是什么效果。遇到心动的，先收藏。"],
    ["把写提示词，变成做选择题。", "去创作台，选画风、搭构图、调光影，把脑海里的画面装配成完整提示词。"],
    ["看上哪种画风，就用哪种。", usesTrae
      ? "选好风格，复制为 Seedream 调校的出图指令，粘贴到 TRAE 开始创作。"
      : `选好风格，直接复制适用于 ${model} 的提示词，换上你的创作主题。`],
  ];
  const [current, setCurrent] = useState(0);
  const count = slides.length;

  useEffect(() => {
    const timer = window.setTimeout(() => setCurrent((value) => (value + 1) % count), 7000);
    return () => window.clearTimeout(timer);
  }, [current, count]);

  return (
    <div role="group" aria-label="创作灵感轮播">
      <div className="grid">
        {slides.map(([title, description], index) => (
          <div
            key={title}
            aria-hidden={index !== current}
            className={`col-start-1 row-start-1 transition-opacity duration-300 ${
              index === current ? "opacity-100" : "pointer-events-none select-none opacity-0"
            }`}
          >
            <h1 className="max-w-3xl text-balance font-headline text-headline-lg tracking-tight text-[color:var(--banner-ink)] md:type-display md:leading-9">
              {title}
            </h1>
            <p className="mt-1 max-w-2xl font-body text-body-sm leading-relaxed text-[color:var(--banner-muted)]">
              {description}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-0.5 flex items-center gap-0.5">
        {slides.map(([title], index) => (
          <button
            key={title}
            type="button"
            aria-label={`第 ${index + 1} 条，${title}`}
            aria-pressed={current === index}
            className="flex h-6 w-7 items-center justify-center rounded"
            onClick={() => setCurrent(index)}
          >
            <span
              className={`h-1 rounded-full transition-all ${
                current === index ? "w-6 bg-[var(--banner-accent)]" : "w-3 bg-[var(--banner-dot)]"
              }`}
            />
          </button>
        ))}
      </div>
    </div>
  );
}
