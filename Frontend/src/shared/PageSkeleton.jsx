import React from 'react';
import './PageSkeleton.css';

export default function PageSkeleton({ label = 'Loading page content' }) {
  return (
    <main className="sornelo-skeleton-page" role="status" aria-label={label}>
      <div className="sornelo-skeleton-shell">
        <header className="sornelo-skeleton-header">
          <span className="sornelo-skeleton-block sornelo-skeleton-brand" />
          <div className="sornelo-skeleton-nav">
            <span className="sornelo-skeleton-block" />
            <span className="sornelo-skeleton-block" />
            <span className="sornelo-skeleton-block" />
          </div>
        </header>
        <section className="sornelo-skeleton-profile">
          <span className="sornelo-skeleton-block sornelo-skeleton-avatar" />
          <div className="sornelo-skeleton-profile-copy">
            <span className="sornelo-skeleton-block is-short" />
            <span className="sornelo-skeleton-block is-title" />
            <span className="sornelo-skeleton-block is-copy" />
            <span className="sornelo-skeleton-block is-meter" />
          </div>
        </section>
        <div className="sornelo-skeleton-grid">
          <section className="sornelo-skeleton-card">
            <span className="sornelo-skeleton-block is-title" />
            <span className="sornelo-skeleton-block is-copy" />
            <span className="sornelo-skeleton-block is-row" />
            <span className="sornelo-skeleton-block is-row" />
          </section>
          <section className="sornelo-skeleton-card">
            <span className="sornelo-skeleton-block is-title" />
            <span className="sornelo-skeleton-block is-row" />
            <span className="sornelo-skeleton-block is-row" />
            <span className="sornelo-skeleton-block is-row" />
          </section>
        </div>
      </div>
    </main>
  );
}
