import { Icon } from '../icons.js';
import { Link } from 'react-router-dom';
import { useContent } from '../content.js';
import { getRecipeModelVersion, resolveDeliverableMode, type SavedRecipe } from '../../shared/schema.js';
import { IMAGE_MODELS } from '../../shared/image-models.js';
import { StylePreview } from '../components/StylePreview.js';

const MODE_LABELS = { poster: '商业海报', sticker: '贴纸素材', reference: '参考图转绘' } as const;

interface MoodboardPageProps {
  savedRecipes: SavedRecipe[];
  onRemoveRecipe: (id: string) => Promise<void>;
}

export function MoodboardPage({ savedRecipes, onRemoveRecipe }: MoodboardPageProps) {
  const { content } = useContent();
  return (
    <main className="max-w-[1440px] mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
      <section className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
        <div className="flex flex-col gap-gutter-xs">
          <span className="font-mono text-mono-sm text-light-primary">
            SAVED PROMPT RECIPES &amp; MOODBOARD
          </span>
          <h1 className="font-headline text-headline-lg text-light-on-surface">
            我的收藏（{savedRecipes.length}）
          </h1>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            在画风卡片或创作台中点击收藏，即可在此处随时复用或导出您的定制提示词配方。
          </p>
        </div>
        <Link
          to="/"
          className="px-gutter-md py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
        >
          浏览更多画风
        </Link>
      </section>

      {savedRecipes.length === 0 ? (
        <div className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
          <Icon className="text-[30px] text-light-outline" name="bookmark" />
          <p className="font-title text-title-md text-light-on-surface">
            暂无收藏的提示词配方
          </p>
          <p className="font-body text-body-sm text-light-on-surface-variant">
            前往风格库挑选喜欢的风格，在创作台定制参数后即可收藏。
          </p>
        </div>
      ) : (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          {savedRecipes.map((recipe) => {
            const style = content.styles.find((s) => s.id === recipe.styleId);
            const family = IMAGE_MODELS[recipe.model];
            const version = family.versions.find((entry) => entry.id === getRecipeModelVersion(recipe));
            return (
              <article
                key={recipe.id}
                className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-md flex gap-gutter-md"
              >
                {style && (
                  <div className="w-24 h-32 rounded overflow-hidden border border-light-outline-variant shrink-0">
                    <StylePreview style={style} />
                  </div>
                )}
                <div className="flex-1 flex flex-col justify-between gap-gutter-sm min-w-0">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="font-title text-title-md text-light-on-surface truncate">
                        {recipe.styleTitle}
                      </h2>
                      <span className="font-mono text-mono-sm text-light-on-surface-variant shrink-0">
                        {recipe.savedAt}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      <span className="rounded-full bg-light-primary-container px-2 py-0.5 font-mono type-caption text-light-on-primary-container">
                        {MODE_LABELS[resolveDeliverableMode(recipe)]}
                      </span>
                      <span className="rounded-full border border-light-outline-variant px-2 py-0.5 font-mono type-caption text-light-on-surface-variant">
                        {version?.label ?? `${family.label} · 版本未知`}
                      </span>
                    </div>
                    <p className="line-clamp-3 whitespace-pre-wrap rounded border border-light-outline-variant bg-light-surface-container-low p-2 font-mono text-mono-sm text-light-on-surface-variant">
                      {recipe.compiledPrompt}
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      to={`/studio/${recipe.styleId}?recipe=${encodeURIComponent(recipe.id)}`}
                      className="px-3 py-1 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
                    >
                      继续编译
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        void onRemoveRecipe(recipe.id);
                      }}
                      className="px-3 py-1 rounded border border-light-outline-variant text-light-on-surface-variant hover:text-light-error font-label text-label-sm"
                    >
                      移除
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </main>
  );
}
