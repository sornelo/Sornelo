import React from 'react';
import { Link } from 'react-router-dom';
import AppSectionIcon from '../../shared/AppSectionIcon';
import '../stylesheet/GuildNavigation.css';
import { GuildSectionIcon } from './GuildIcons';

const APP_SECTIONS = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/habits', label: 'Personal habits', shortLabel: 'Habits', icon: 'habits' },
  { to: '/guilds', label: 'Guilds', shortLabel: 'Guilds', icon: 'guilds', current: true },
  { to: '/achievements', label: 'Achievements & Skills', shortLabel: 'Achievements', icon: 'achievements' },
];

export function GuildNavigation() {
  return (
    <>
      <header className="sg-header">
        <Link to="/dashboard" className="sg-brand">SORNE<span>LO</span></Link>
        <nav className="sg-desktop-nav" aria-label="Main navigation">
          {APP_SECTIONS.map((item) => (
            <Link key={item.to} to={item.to} className={item.current ? 'is-current' : undefined} aria-current={item.current ? 'page' : undefined}>
              {item.label}
            </Link>
          ))}
        </nav>
      </header>
      <nav className="sg-mobile-nav" aria-label="App sections">
        {APP_SECTIONS.map((item) => (
          <Link key={item.to} to={item.to} className={item.current ? 'is-current' : undefined} aria-current={item.current ? 'page' : undefined}>
            <AppSectionIcon name={item.icon} className="sg-mobile-nav-icon" />
            <span>{item.shortLabel || item.label}</span>
          </Link>
        ))}
      </nav>
    </>
  );
}

const GUILD_SECTIONS = [
  { id: 'overview', label: 'Guild interface', shortLabel: 'Interface', icon: 'interface' },
  { id: 'habits', label: 'Guild habits', shortLabel: 'Habits', icon: 'habits' },
];

export function GuildSectionNav({ section, onChange }) {
  return (
    <nav className="sg-section-tabs" aria-label="Guild sections">
      {GUILD_SECTIONS.map((item) => (
        <button key={item.id} type="button" className={section === item.id ? 'is-active' : ''} aria-pressed={section === item.id} onClick={() => onChange(item.id)}>
          <GuildSectionIcon name={item.icon} />
          <span className="sg-section-label-long">{item.label}</span>
          <span className="sg-section-label-short">{item.shortLabel}</span>
        </button>
      ))}
    </nav>
  );
}

