import { createContext, useContext } from 'react';

/** Absolute origin of the app's own HTTPS site, used for images and fonts. */
export const AssetBaseContext = createContext('');

export function useAssetBase(): string {
  return useContext(AssetBaseContext);
}

/** Build an absolute asset URL from a root-relative path such as /assets/images/x.webp. */
export function useAsset(): (path: string) => string {
  const base = useAssetBase();
  return (path: string) => (base ? `${base}${path}` : path);
}
