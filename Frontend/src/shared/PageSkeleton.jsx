import React from 'react';
import './PageSkeleton.css';

export default function PageSkeleton({ label = 'Loading page content' }) {
  return (
    <main className="davrilo-skeleton-page" role="status" aria-label={label}>
      <div className="davrilo-skeleton-shell">
        <header className="davrilo-skeleton-header">
          <span className="davrilo-skeleton-block davrilo-skeleton-brand" />
          <div className="davrilo-skeleton-nav">
            <span className="davrilo-skeleton-block" />
            <span className="davrilo-skeleton-block" />
            <span className="davrilo-skeleton-block" />
          </div>
        </header>
        <section className="davrilo-skeleton-profile">
          <span className="davrilo-skeleton-block davrilo-skeleton-avatar" />
          <div className="davrilo-skeleton-profile-copy">
            <span className="davrilo-skeleton-block is-short" />
            <span className="davrilo-skeleton-block is-title" />
            <span className="davrilo-skeleton-block is-copy" />
            <span className="davrilo-skeleton-block is-meter" />
          </div>
        </section>
        <div className="davrilo-skeleton-grid">
          <section className="davrilo-skeleton-card">
            <span className="davrilo-skeleton-block is-title" />
            <span className="davrilo-skeleton-block is-copy" />
            <span className="davrilo-skeleton-block is-row" />
            <span className="davrilo-skeleton-block is-row" />
          </section>
          <section className="davrilo-skeleton-card">
            <span className="davrilo-skeleton-block is-title" />
            <span className="davrilo-skeleton-block is-row" />
            <span className="davrilo-skeleton-block is-row" />
            <span className="davrilo-skeleton-block is-row" />
          </section>
        </div>
      </div>
    </main>
  );
}
