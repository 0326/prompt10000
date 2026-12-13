/** Copy text with a fallback for sandboxed hosts that block the clipboard API. */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Fall through to the selection based fallback.
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', 'true');
    area.style.position = 'fixed';
    area.style.top = '-1000px';
    document.body.appendChild(area);
    area.select();
    const copied = document.execCommand('copy');
    document.body.removeChild(area);
    return copied;
  } catch {
    return false;
  }
}

/** Let users copy manually when programmatic clipboard access is unavailable. */
export function promptManualCopy(text: string): void {
  window.prompt('当前环境不允许自动复制，请手动复制以下提示词：', text);
}
