import { Icon } from './icons.js';

export function LoadingScreen() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-gutter-sm bg-light-surface text-light-on-surface">
      <span className="font-title text-title-md">正在连接千图万词王…</span>
      <span className="font-body text-body-sm text-light-on-surface-variant">
        正在读取画风图鉴与我的收藏
      </span>
    </div>
  );
}

export function LoginScreen() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-gutter-md bg-light-surface px-page-margin text-center">
      <div className="w-12 h-12 rounded bg-light-primary-container text-light-on-primary-container flex items-center justify-center">
        <Icon name="bookmark" className="text-[24px]" />
      </div>
      <h1 className="font-headline text-headline-lg text-light-on-surface">千图万词王</h1>
      <p className="font-body text-body-sm text-light-on-surface-variant max-w-md">
        登录后即可跨设备同步「我的收藏」，并让对话中的 Agent 代你检索画风、编译与收藏提示词。
      </p>
      <a
        href="/__trae_app_oauth/login"
        className="inline-flex items-center gap-gutter-xs px-gutter-lg py-2.5 rounded bg-light-primary text-light-on-primary font-label text-label-lg"
      >
        使用 TRAE 账号登录
      </a>
    </div>
  );
}

export function ErrorScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-gutter-md bg-light-surface px-page-margin text-center">
      <h1 className="font-title text-title-md text-light-on-surface">连接失败，请重试</h1>
      <p className="font-body text-body-sm text-light-on-surface-variant">
        未能读取应用数据，稍后重试或重新打开应用。
      </p>
      <button
        type="button"
        onClick={onRetry}
        className="px-gutter-lg py-2 rounded bg-light-primary text-light-on-primary font-label text-label-sm"
      >
        重新连接
      </button>
    </div>
  );
}
