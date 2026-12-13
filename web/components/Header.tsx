import { useEffect, useRef, useState } from "react";
import { Icon } from "../icons.js";
import { useAsset } from "../asset.js";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";

export interface HeaderUser {
  uid?: string;
  nickname?: string;
  avatar?: string;
  isAdmin?: boolean;
}

interface HeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  savedCount: number;
  user?: HeaderUser | null;
}

const MAIN_LINKS = [
  { to: "/", label: "风格库", end: true },
  { to: "/inspiration", label: "灵感库", end: false },
  { to: "/manual", label: "说明书", end: false },
];

export function Header({
  searchQuery,
  onSearchChange,
  savedCount,
  user,
}: HeaderProps) {
  const asset = useAsset();
  const searchInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);

  const nickname = user?.nickname?.trim() || "";
  const showRealAvatar =
    Boolean(user?.avatar) && failedAvatarUrl !== user?.avatar;

  const avatarContent = (
    <>
      <img
        src={
          showRealAvatar
            ? (user?.avatar as string)
            : asset("/assets/images/user_avatar.webp")
        }
        key={user?.avatar ?? "fallback-avatar"}
        onError={() => setFailedAvatarUrl(user?.avatar ?? null)}
        referrerPolicy="no-referrer"
        alt={nickname ? `${nickname} 的头像` : "用户头像"}
        className="w-8 h-8 rounded-full object-cover border border-light-outline-variant"
      />
      {nickname && (
        <span className="hidden sm:inline max-w-[120px] truncate font-body text-body-sm text-light-on-surface">
          {nickname}
        </span>
      )}
    </>
  );

  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  function handleSearchInput(value: string) {
    onSearchChange(value);
    if (value.trim() && location.pathname !== "/") {
      navigate("/");
    }
  }

  return (
    <>
      <header className="sticky top-0 z-40 h-16 bg-light-surface-container-lowest border-b border-light-outline-variant">
        <div className="max-w-[1440px] mx-auto h-full px-3 sm:px-page-margin flex items-center justify-between gap-2 md:gap-gutter-lg">
          {/* Left: Brand Logo + Name + Nav */}
          <div className="flex items-center gap-gutter-xl shrink-0">
            <Link
              to="/"
              className="flex items-center gap-gutter-sm text-light-on-surface"
            >
              <div className="w-10 h-10 rounded-sm border border-light-outline-variant/60 bg-gradient-to-br from-light-primary-container via-light-surface-container-lowest to-light-surface-container-low flex items-center justify-center shrink-0 overflow-hidden">
                <img
                  src={asset("/assets/images/logo.webp")}
                  alt="千图万词王品牌 Logo"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-display text-title-md text-light-on-surface leading-tight">
                  千图万词王
                </span>
                <span className="font-body text-label-sm font-normal text-light-on-surface-variant leading-tight">
                  AI创作者的审美风格库
                </span>
              </div>
            </Link>

            <nav
              aria-label="主导航"
              className="hidden md:flex items-center gap-gutter-xs"
            >
              {MAIN_LINKS.map(({ to, label, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `px-gutter-md py-gutter-xs rounded-full font-body text-body-sm whitespace-nowrap transition-colors duration-state-change ${
                      isActive
                        ? "bg-light-primary-container text-light-on-primary-container"
                        : "text-light-on-surface-variant hover:bg-light-surface-container-low"
                    }`
                  }
                >
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Center: Global Search */}
          <div className="flex-1 max-w-md hidden lg:block">
            <label className="w-full relative flex items-center">
              <span className="sr-only font-label text-label-sm">全局搜索</span>
              <Icon
                className="text-[18px] text-light-primary absolute left-3 pointer-events-none"
                name="search"
              />
              <input
                ref={searchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchInput(e.target.value)}
                placeholder="搜索分类、画风或标签..."
                className="w-full pl-9 pr-12 py-1.5 rounded-full bg-light-surface-container-low border border-light-outline-variant font-body text-body-sm text-light-on-surface placeholder:text-light-on-surface-variant focus:outline-none focus:bg-light-surface-container-lowest focus:border-light-primary focus:ring-1 focus:ring-light-primary"
              />
              <kbd className="absolute right-3 px-1.5 py-0.5 rounded-sm bg-light-surface-container-lowest border border-light-outline-variant font-mono text-mono-sm text-light-on-surface-variant">
                ⌘K
              </kbd>
            </label>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-1.5 sm:gap-gutter-sm shrink-0">
            <NavLink
              to="/manual"
              className={({ isActive }) =>
                `inline-flex items-center rounded border px-2 py-1.5 font-body text-body-sm whitespace-nowrap md:hidden ${
                  isActive
                    ? "border-light-primary/25 bg-light-primary-container text-light-on-primary-container"
                    : "border-light-outline-variant text-light-on-surface-variant hover:border-light-primary"
                }`
              }
            >
              说明书
            </NavLink>
            <Link
              to="/moodboard"
              aria-label={
                savedCount > 0 ? `我的收藏，共 ${savedCount} 条` : "我的收藏"
              }
              className="inline-flex items-center gap-gutter-xs px-gutter-sm py-1.5 rounded bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:border-light-primary transition-colors duration-state-change whitespace-nowrap"
            >
              <Icon className="text-[16px]" name="bookmark" />
              <span className="hidden min-[440px]:inline font-body text-body-sm">
                我的收藏
              </span>
              {savedCount > 0 && (
                <span
                  aria-hidden="true"
                  className="ml-0.5 hidden min-[440px]:inline px-1.5 py-0.2 rounded-full bg-light-primary-container text-light-on-primary-container font-mono text-mono-sm"
                >
                  {savedCount}
                </span>
              )}
            </Link>
            {user?.isAdmin ? (
              <button
                type="button"
                onClick={() => navigate("/admin")}
                title="进入管理后台"
                aria-label="进入管理后台"
                className="flex items-center gap-gutter-xs rounded-full p-0.5 hover:bg-light-surface-container-low focus:outline-none focus:ring-2 focus:ring-light-primary"
              >
                {avatarContent}
              </button>
            ) : (
              <div className="flex items-center gap-gutter-xs">
                {avatarContent}
              </div>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
