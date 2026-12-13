import { Link } from 'react-router-dom';
import { Icon } from '../icons.js';
import { WORKFLOW_CHAINS } from '../../shared/catalog.js';


export function WorkflowChainsPage() {
  return (
    <main className="max-w-[1440px] mx-auto px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
      <section className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col gap-gutter-sm">
        <span className="font-mono text-mono-sm text-light-primary">
          COMMERCIAL WORKFLOW CHAINS
        </span>
        <h1 className="font-headline text-headline-lg text-light-on-surface">
          商业工作流 · 从画风实验到印前交付
        </h1>
        <p className="font-body text-body-sm text-light-on-surface-variant">
          所有链路默认遵循 Seedream 5.0 基线：贴纸使用纯白底模切，画幅与分辨率在建议参数区独立配置。
        </p>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
        {WORKFLOW_CHAINS.map((wf) => (
          <article
            key={wf.id}
            className="rounded-md bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg flex flex-col justify-between gap-gutter-md hover:border-light-primary transition-colors duration-state-change"
          >
            <div className="flex flex-col gap-gutter-sm">
              <div className="flex items-center gap-gutter-xs">
                <span className={`w-2 h-2 rounded-full ${wf.accent}`} />
                <span className="font-mono text-mono-sm text-light-on-surface-variant">
                  {wf.badge}
                </span>
              </div>
              <h2 className="font-title text-title-md text-light-on-surface">
                {wf.title}
              </h2>
              <p className="font-body text-body-sm text-light-on-surface-variant">
                {wf.description}
              </p>
              <div className="flex flex-wrap gap-1.5 pt-2">
                {wf.steps.map((step, i) => (
                  <span
                    key={step}
                    className="px-2 py-0.5 rounded-sm bg-light-surface-container-low font-mono text-mono-sm text-light-on-surface-variant"
                  >
                    {i + 1}. {step}
                  </span>
                ))}
              </div>
            </div>

            <Link
              to={`/studio/${wf.targetStyleId}`}
              className="inline-flex items-center justify-center gap-1 py-2 px-3 rounded bg-light-primary text-light-on-primary font-label text-label-sm hover:opacity-95"
            >
              <span>在创作台中打开</span>
              <Icon className="material-symbols-outlined text-[16px]" name="arrow_forward" />
            </Link>
          </article>
        ))}
      </section>
    </main>
  );
}
