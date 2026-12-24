import React from 'react';
import '../stylesheet/GuildIcons.css';
import { AVATAR_OPTIONS } from '../guildModel';

const AVATAR_SHAPES = {
  ember: <><path d="M12 3.2 13.6 9l5.6 2-5.6 2-1.6 5.8L10.4 13 4.8 11l5.6-2L12 3.2Z" /><path d="m19.2 16.6.6 2.1 2 .7-2 .7-.6 2-.7-2-2-.7 2-.7.7-2.1Z" /></>,
  leaf: <><path d="M19.8 4.4C12.2 4.3 6.5 7 5.4 12c-.7 3 1.5 5.6 4.2 5.1 5.4-1 8.2-6.5 10.2-12.7Z" /><path d="M4.3 20c3.2-4.4 6.2-6.7 10.8-9.4" /></>,
  orbit: <><circle cx="12" cy="12" r="2.7" /><ellipse cx="12" cy="12" rx="9" ry="4.1" transform="rotate(-28 12 12)" /><circle cx="19.2" cy="7.5" r="1" /></>,
  spark: <path d="m13.4 2.8-8 10h6l-.8 8.4 8-10h-6l.8-8.4Z" />,
};

const SECTION_SHAPES = {
  interface: <><circle cx="12" cy="8" r="3" /><path d="M5 20c.7-3.3 3-5 7-5s6.3 1.7 7 5" /><path d="M19 4v4m-2-2h4" /></>,
  habits: <><path d="M8 5h12M8 12h12M8 19h12" /><path d="m3.5 5 .8.8L6 4M3.5 12l.8.8L6 11M3.5 19l.8.8L6 18" /></>,
  dashboard: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  appHabits: <><path d="M8 5h12M8 12h12M8 19h12" /><path d="m3.5 5 .8.8L6 4M3.5 12l.8.8L6 11M3.5 19l.8.8L6 18" /></>,
  guilds: <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M3.5 19c.6-3.2 2.5-5 5.5-5s4.9 1.8 5.5 5M14 14.5c3.6-.7 6 1 6.5 4.5" /></>,
  awards: <><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" /><path d="M8 6H5v2a4 4 0 0 0 4 4M16 6h3v2a4 4 0 0 1-4 4M12 13v4M8.5 20h7" /></>,
};

export function GuildAvatar({ name = 'ember' }) {
  const avatar = AVATAR_OPTIONS.find((item) => item.id === name) || AVATAR_OPTIONS[0];
  return (
    <span className={`sg-avatar-mark is-${avatar.id}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.55" strokeLinecap="round" strokeLinejoin="round">{AVATAR_SHAPES[avatar.id]}</svg>
    </span>
  );
}

export function GuildSectionIcon({ name }) {
  return (
    <svg className="sg-section-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {SECTION_SHAPES[name]}
    </svg>
  );
}

export function AppIcon({ name }) {
  const pathName = name === 'habits' ? 'appHabits' : name;
  return (
    <svg className="sg-app-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
      {SECTION_SHAPES[pathName]}
    </svg>
  );
}
