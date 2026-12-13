import { useEffect, useState } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Header, type HeaderUser } from './components/Header.js';
import { AssetBaseContext } from './asset.js';
import { MoodboardPage } from './pages/MoodboardPage.js';
import { InspirationPage } from './pages/InspirationPage.js';
import { PromptWorkbenchPage } from './pages/PromptWorkbenchPage.js';
import { StyleGalleryPage } from './pages/StyleGalleryPage.js';
import { WorkflowChainsPage } from './pages/WorkflowChainsPage.js';
import { AdminPage } from './pages/AdminPage.js';
import { ManualPage } from './pages/ManualPage.js';
import { ContentContext, type StyleImageKind } from './content.js';
import { getDisabledImageModels, getSelectableImageModels } from './image-model-availability.js';
import type { ImageModelSelection } from './components/ModelSwitcher.js';
import type { DeliverableMode, ImageModelTarget, ModelKey, SiteContent } from '../shared/types.js';
import { getRecipeModelVersion, resolveDeliverableMode, type AppState, type ContentPatchValue, type RecipeInput } from '../shared/schema.js';
import type { GenerationRequest, CopyGenerationResult } from './generation.js';
import type { InspirationPage as InspirationPageData } from '../shared/inspiration.js';
import type { AnalyticsDashboard } from '../shared/analytics.js';
import { AnalyticsPageViewTracker, trackAnalytics } from './analytics.js';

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
  const [searchQuery, setSearchQuery] = useState('');
  const [modelFamily, setModelFamily] = useState<ModelKey | undefined>();
  const [modelVersions, setModelVersions] = useState<Partial<Record<ModelKey, string>>>({});
  const options = getSelectableImageModels(content.imageModels, content.styles);
  const disabledModels = getDisabledImageModels(content.imageModels, content.styles, options.map((entry) => entry.model));
  const family = options.find((entry) => entry.model === modelFamily)
    ?? options.find((entry) => entry.model === 'seedream')
    ?? options[0]!;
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
        <div className="min-h-screen bg-light-surface text-light-on-surface font-body">
          <Header
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            savedCount={data.recipes.length}
            user={user}
          />
          <Routes>
            <Route path="/inspiration" element={<InspirationPage onReadPage={onReadInspirationPage} />} />
            <Route
              path="/"
              element={
                <StyleGalleryPage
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
