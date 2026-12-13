/** Inject self-hosted font faces resolved against the app's own HTTPS origin. */
export function applyFontFaces(assetBase: string): void {
  if (!assetBase) return;
  const id = 'app-font-faces';
  if (document.getElementById(id)) return;
  const style = document.createElement('style');
  style.id = id;
  style.textContent = [
    `@font-face{font-family:'Inter';font-style:normal;font-weight:400 700;font-display:swap;` +
      `src:url('${assetBase}/assets/fonts/inter-latin.woff2') format('woff2');}`,
    `@font-face{font-family:'JetBrains Mono';font-style:normal;font-weight:400 500;font-display:swap;` +
      `src:url('${assetBase}/assets/fonts/jetbrains-mono-latin.woff2') format('woff2');}`,
  ].join('');
  document.head.appendChild(style);
}
