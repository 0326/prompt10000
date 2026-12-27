import { useEffect, useState } from 'react';
import { HashRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Header, type HeaderUser } from './components/Header.js';
import { AssetBaseContext } from './asset.js';
import { MoodboardPage } from './pages/MoodboardPage.js';
import { InspirationPage } from './pages/InspirationPage.js';
import { PromptWorkbenchPage } from './pages/PromptWorkbenchPage.js';
import { StyleGalleryPage, useGalleryFilters } from './pages/StyleGalleryPage.js';
import { WorkflowChainsPage } from './pages/WorkflowChainsPage.js';
import { AdminPage } from './pages/AdminPage.js';
import { ManualPage } from './pages/ManualPage.js';
import { ContentContext, type StyleImageKind } from './content.js';
import { getDisabledImageModels, getSelectableImageModels, pickImageModelFamily } from './image-model-availability.js';
import type { ImageModelSelection } from './components/ModelSwitcher.js';
import type { DeliverableMode, ImageModelTarget, ModelKey, SiteContent } from '../shared/types.js';
import { getRecipeModelVersion, resolveDeliverableMode, type AppState, type ContentPatchValue, type RecipeInput } from '../shared/schema.js';
import type { GenerationRequest, CopyGenerationResult } from './generation.js';
import type { InspirationPage as InspirationPageData } from '../shared/inspiration.js';
import type { AnalyticsDashboard } from '../shared/analytics.js';
import { AnalyticsPageViewTracker, trackAnalytics } from './analytics.js';

const SITE_URL = 'https://wanciwang.traesite.cn';

const ROUTE_METAS: { prefix: string; title: string; description: string }[] = [
  {
    prefix: '/inspiration',
    title: '灵感库 · 50 种 AI 画风同主体样例 | 千图万词王',
    description: '瀑布流浏览千图万词王的全部画风样例，支持 SEED娘与 TRAE宝双主体，点击即可进入创作台编译提示词。',
  },
  {
    prefix: '/studio',
    title: '创作台 · 多模型提示词编译 | 千图万词王',
    description: '选择画风、主体、交付模式与目标模型，编译 Seedream 5.0/5.5、GPT Image 2.6 或 Nano Banana 3 提示词，并复制或收藏配方。',
  },
  {
    prefix: '/manual',
    title: '说明书 · 画风与提示词使用指南 | 千图万词王',
    description: '从第一次出图到模型选择、提示词写法、海报贴纸转绘与常见问题，查看千图万词王的完整使用说明。',
  },
  {
    prefix: '/moodboard',
    title: '我的收藏 · 提示词配方 | 千图万词王',
    description: '查看已保存的提示词配方，继续编译、复用或移除收藏。',
  },
  {
    prefix: '/workflows',
    title: '商业工作流 · 从画风实验到交付 | 千图万词王',
    description: '查看经过真实项目验证的生图链路：IP 贴纸流水线、Riso 快闪主视觉与潮玩材质打样。',
  },
  {
    prefix: '/admin',
    title: '管理后台 | 千图万词王',
    description: '管理画风、分类、模型样图与站点数据统计。',
  },
];

function setMetaContent(selector: string, content: string): void {
  document.querySelector<HTMLMetaElement>(selector)?.setAttribute('content', content);
}

function RouteMeta() {
  const location = useLocation();

  useEffect(() => {
    const path = location.pathname;
    const meta = ROUTE_METAS.find((entry) => path.startsWith(entry.prefix)) ?? {
      title: '千图万词王 · AI 画风图鉴与多模型提示词编译器',
      description: '50 种 AI 画风图鉴，支持 Seedream 5.0/5.5、GPT Image 2.6 与 Nano Banana 3 提示词编译；SEED娘与 TRAE宝同主体对比，一键复制可用提示词。',
    };
    document.title = meta.title;
    setMetaContent('meta[name="description"]', meta.description);
    setMetaContent('meta[property="og:title"]', meta.title);
    setMetaContent('meta[property="og:description"]', meta.description);
    setMetaContent('meta[property="og:url"]', path === '/' ? `${SITE_URL}/` : `${SITE_URL}/#${path}`);
    setMetaContent('meta[name="twitter:title"]', meta.title);
    setMetaContent('meta[name="twitter:description"]', meta.description);
  }, [location.pathname]);

  return null;
}

export interface AppProps {
  data: AppState;
  assetBase: string;
  user?: HeaderUser | null;
  content: SiteContent;
  onReadInspirationPage: (offset: number, limit: number) => Promise<InspirationPageData>;
  canSendToTrae: boolean;
  onSaveContent: (content: SiteContent) => Promise<SiteContent>;
  onSaveContentPatch: (patch: ContentPatchValue) => Promise<SiteContent>;
  onSaveImageModels: (imageModels: NonNullable<SiteContent['imageModels']>) => Promise<SiteContent>;
  onUploadImage: (styleId: string, kind: StyleImageKind, file: File) => Promise<SiteContent>;
  onDeleteImage: (styleId: string, kind: StyleImageKind) => Promise<SiteContent>;
  onSave: (recipe: RecipeInput) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
  onCopyToTrae: (request: GenerationRequest) => Promise<CopyGenerationResult>;
  onReadAnalyticsDashboard: (days: number) => Promise<AnalyticsDashboard>;
}

export function App({
  data,
  assetBase,
  user,
  content,
  onReadInspirationPage,
  canSendToTrae,
  onSaveContent,
  onSaveContentPatch,
  onSaveImageModels,
  onUploadImage,
  onDeleteImage,
  onSave,
  onRemove,
  onCopyToTrae,
  onReadAnalyticsDashboard,
}: AppProps) {
  const galleryFilters = useGalleryFilters();
  const [searchQuery, setSearchQuery] = useState('');
  const [modelFamily, setModelFamily] = useState<ModelKey | undefined>();
  const [modelVersions, setModelVersions] = useState<Partial<Record<ModelKey, string>>>({});
  const options = getSelectableImageModels(content.imageModels, content.styles);
  const disabledModels = getDisabledImageModels(content.imageModels, content.styles, options.map((entry) => entry.model));
  const family = pickImageModelFamily(options, modelFamily)!;
  const selection: ImageModelSelection = {
    options,
    disabledModels,
    family,
    version: family.versions.find((entry) => entry.id === modelVersions[family.model]) ?? family.defaultVersion,
    onSelect(model, version) {
      setModelFamily(model);
      if (version) setModelVersions((previous) => ({ ...previous, [model]: version }));
      trackAnalytics({
        eventName: 'model_select',
        path: window.location.hash.replace(/^#/, '').split('?')[0] || '/',
        model,
      });
    },
  };

  useEffect(() => {
    if (!searchQuery.trim()) return;
    const timer = window.setTimeout(() => {
      trackAnalytics({ eventName: 'search', path: '/', source: 'search' });
    }, 800);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  function isStyleSaved(styleId: string, target: ImageModelTarget, mode: DeliverableMode = 'poster') {
    return data.recipes.some((recipe) =>
      recipe.styleId === styleId &&
      recipe.model === target.model &&
      getRecipeModelVersion(recipe) === getRecipeModelVersion(target) &&
      resolveDeliverableMode(recipe) === mode
    );
  }

  return (
    <ContentContext.Provider
      value={{
        content,
        saveContent: onSaveContent,
        saveContentPatch: onSaveContentPatch,
        saveImageModels: onSaveImageModels,
        uploadImage: onUploadImage,
        deleteImage: onDeleteImage,
      }}
    >
      <AssetBaseContext.Provider value={assetBase}>
      <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <AnalyticsPageViewTracker />
        <RouteMeta />
        <div className="min-h-screen bg-light-surface text-light-on-surface font-body">
          <Header
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            savedCount={data.recipes.length}
            user={user}
          />
          <Routes>
            <Route path="/inspiration" element={<InspirationPage onReadPage={onReadInspirationPage} onSelectModel={selection.onSelect} />} />
            <Route
              path="/"
              element={
                <StyleGalleryPage
                  filters={galleryFilters}
                  searchQuery={searchQuery}
                  selection={selection}
                  canSendToTrae={canSendToTrae}
                  isStyleSaved={isStyleSaved}
                  onSaveRecipe={onSave}
                  onCopyToTrae={onCopyToTrae}
                />
              }
            />
            <Route
              path="/studio"
              element={
                <PromptWorkbenchPage
                  selection={selection}
                  recipes={data.recipes}
                  onSaveRecipe={onSave}
                  isStyleSaved={isStyleSaved}
                  canSendToTrae={canSendToTrae}
                  onCopyToTrae={onCopyToTrae}
                />
              }
            />
            <Route
              path="/studio/:styleId"
              element={
                <PromptWorkbenchPage
                  selection={selection}
                  recipes={data.recipes}
                  onSaveRecipe={onSave}
                  isStyleSaved={isStyleSaved}
                  canSendToTrae={canSendToTrae}
                  onCopyToTrae={onCopyToTrae}
                />
              }
            />
            <Route path="/manual/:chapter?" element={<ManualPage />} />
            <Route path="/workflows" element={<WorkflowChainsPage />} />
            <Route path="/admin" element={user?.isAdmin ? <AdminPage onReadAnalytics={onReadAnalyticsDashboard} /> : <Navigate to="/" replace />} />
            <Route
              path="/moodboard"
              element={
                <MoodboardPage savedRecipes={data.recipes} onRemoveRecipe={onRemove} />
              }
            />
            <Route
              path="*"
              element={
                <StyleGalleryPage
                  filters={galleryFilters}
                  searchQuery={searchQuery}
                  selection={selection}
                  canSendToTrae={canSendToTrae}
                  isStyleSaved={isStyleSaved}
                  onSaveRecipe={onSave}
                  onCopyToTrae={onCopyToTrae}
                />
              }
            />
          </Routes>
        </div>
      </HashRouter>
      </AssetBaseContext.Provider>
    </ContentContext.Provider>
  );
}
