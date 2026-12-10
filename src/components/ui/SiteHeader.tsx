import { experiments, type ExperimentId } from '../../app/experiments';

interface SiteHeaderProps {
  activeExperiment?: ExperimentId;
}

export function SiteHeader({ activeExperiment }: SiteHeaderProps) {
  return (
    <header className="site-header">
      <div className="site-width site-header__inner">
        <a className="site-brand" href="#/" aria-label="CipherLab home">
          <svg width="32" height="32" viewBox="0 0 32 32" fill="none" aria-hidden="true">
            <circle cx="16" cy="16" r="12" stroke="currentColor" strokeWidth="1.15" />
            <path d="M16 4 26.39 22 5.61 22Z" stroke="currentColor" strokeWidth="1.15" strokeLinejoin="round" />
            <circle cx="16" cy="4" r="2" fill="currentColor" />
          </svg>
          <span>CipherLab</span>
        </a>
        <nav className="site-nav" aria-label="Laboratories">
          {experiments.map((experiment) => (
            <a
              key={experiment.id}
              href={experiment.href}
              aria-current={activeExperiment === experiment.id ? 'page' : undefined}
            >
              {experiment.navLabel}
            </a>
          ))}
        </nav>
      </div>
    </header>
  );
}
