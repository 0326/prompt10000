import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { copyText, promptManualCopy } from '../clipboard.js';
import { Icon } from '../icons.js';

export const BODY_TEXT = 'text-[14px] leading-7 text-light-on-surface-variant sm:text-[15px]';

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-title text-[20px] leading-snug tracking-tight text-light-on-surface">{title}</h2>
      {children}
    </section>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-r-md border-l-2 border-light-primary bg-light-primary-container/55 px-4 py-3 text-[14px] leading-6 text-light-on-surface">
      {children}
    </div>
  );
}

export function CopyBlock({
  label,
  text,
  settings,
}: {
  label: string;
  text: string;
  settings?: ReactNode;
}) {
  const [copiedText, setCopiedText] = useState<string | null>(null);
  const copied = copiedText === text;

  async function copy() {
    if (await copyText(text)) {
      setCopiedText(text);
    } else {
      promptManualCopy(text);
    }
  }

  return (
    <div className="min-w-0 overflow-hidden rounded-md border border-light-outline-variant bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-light-outline-variant px-3 py-2.5 sm:px-4">
        <span className="font-label text-label-sm text-light-on-surface">{label}</span>
        <button
          type="button"
          aria-label={`复制 ${label}`}
          onClick={() => void copy()}
          className="inline-flex items-center gap-1.5 rounded border border-light-outline-variant px-2.5 py-1.5 font-label text-label-sm text-light-primary hover:border-light-primary hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-light-primary"
        >
          <Icon name={copied ? 'check' : 'content_copy'} className="text-[15px]" />
          <span aria-live="polite">{copied ? '已复制' : '复制'}</span>
        </button>
      </div>
      {settings && <div className="border-b border-light-outline-variant bg-light-surface-container-low/50 px-3 py-2 text-[12px] leading-5 text-light-on-surface-variant sm:px-4">{settings}</div>}
      <pre className="whitespace-pre-wrap break-words px-3 py-3 font-body text-[13px] leading-6 text-light-on-surface sm:px-4">{text}</pre>
    </div>
  );
}

export function Sources({ links }: { links: { label: string; href: string }[] }) {
  return (
    <ul aria-label="相关文档" className="flex flex-wrap gap-x-4 gap-y-1 text-[13px] leading-6">
      {links.map(({ href, label }) => (
        <li key={href}>
          <a href={href} target="_blank" rel="noreferrer" className="text-light-primary underline decoration-light-primary/35 underline-offset-4 hover:decoration-light-primary">
            {label}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function ManualLink({
  to,
  children,
  primary = false,
}: {
  to: string;
  children: ReactNode;
  primary?: boolean;
}) {
  return (
    <Link
      to={to}
      className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2 font-label text-label-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary ${
        primary
          ? 'border-light-primary bg-light-primary text-light-on-primary hover:opacity-90'
          : 'border-light-outline-variant bg-white text-light-primary hover:border-light-primary'
      }`}
    >
      {children}
      <Icon name="arrow_forward" className="text-[16px]" />
    </Link>
  );
}
