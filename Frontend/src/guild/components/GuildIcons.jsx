import React from 'react';
import '../stylesheet/GuildIcons.css';

const SECTION_SHAPES = {
  interface: <><circle cx="12" cy="8" r="3" /><path d="M5 20c.7-3.3 3-5 7-5s6.3 1.7 7 5" /><path d="M19 4v4m-2-2h4" /></>,
  habits: <><path d="M8 5h12M8 12h12M8 19h12" /><path d="m3.5 5 .8.8L6 4M3.5 12l.8.8L6 11M3.5 19l.8.8L6 18" /></>,
  invites: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m4 7 8 6 8-6" /></>,
  dashboard: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  appHabits: <><path d="M8 5h12M8 12h12M8 19h12" /><path d="m3.5 5 .8.8L6 4M3.5 12l.8.8L6 11M3.5 19l.8.8L6 18" /></>,
  guilds: <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M3.5 19c.6-3.2 2.5-5 5.5-5s4.9 1.8 5.5 5M14 14.5c3.6-.7 6 1 6.5 4.5" /></>,
  awards: <><path d="M8 4h8v5a4 4 0 0 1-8 0V4Z" /><path d="M8 6H5v2a4 4 0 0 0 4 4M16 6h3v2a4 4 0 0 1-4 4M12 13v4M8.5 20h7" /></>,
};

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
