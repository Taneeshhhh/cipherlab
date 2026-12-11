import { useEffect, useRef } from 'react';
import { availableExperimentGroups } from '../../app/experiments';
import { ThemeToggle } from './ThemeToggle';
import './siteHeader.css';

interface SiteHeaderProps {
  route: string;
  inCatalog: boolean;
}

export function SiteHeader({ route, inCatalog }: SiteHeaderProps) {
  const directory = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (directory.current?.open) directory.current.close();
  }, [route]);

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
        <ThemeToggle />
        <nav className="site-nav" aria-label="Laboratories">
          <button type="button" aria-haspopup="dialog" onClick={() => directory.current?.showModal()}>
            All laboratories <span aria-hidden="true">↘</span>
          </button>
          <a href="#/learn" aria-current={route === '#/learn' ? 'page' : undefined}>Learn</a>
          <a href="#/experiments" aria-current={inCatalog ? 'location' : undefined}>Index</a>
        </nav>
      </div>
      <dialog className="lab-directory" ref={directory} aria-labelledby="lab-directory-title">
        <div className="lab-directory-heading">
          <h2 id="lab-directory-title">All laboratories</h2>
          <button type="button" className="lab-button lab-button--quiet" onClick={() => directory.current?.close()}>Close</button>
        </div>
        <nav className="lab-directory-grid" aria-label="All laboratory links">
          {availableExperimentGroups.map(({ id, title, labs }) => (
            <section key={id} aria-labelledby={`directory-${id}`}>
              <h3 id={`directory-${id}`}>{title}</h3>
              <ul>{labs.map((lab) => <li key={lab.id}>
                <a href={lab.href} aria-current={route === lab.href ? 'page' : undefined}
                  onClick={() => directory.current?.close()}>{lab.title}</a>
              </li>)}</ul>
            </section>
          ))}
        </nav>
      </dialog>
    </header>
  );
}
