import React from 'react';
import { Link } from 'react-router-dom';
import AppSectionIcon from '../../shared/AppSectionIcon';
import '../stylesheet/GuildNavigation.css';
import { GuildSectionIcon } from './GuildIcons';

const APP_SECTIONS = [
  { to: '/dashboard', label: 'Dashboard', icon: 'dashboard' },
  { to: '/habits', label: 'Personal habits', shortLabel: 'Habits', icon: 'habits' },
  { to: '/guilds', label: 'Groups', shortLabel: 'Groups', icon: 'guilds', current: true },
  { to: '/achievements', label: 'Rewards', shortLabel: 'Rewards', icon: 'achievements' },
];

function InviteCountBadge({ count, className = '' }) {
  if (count <= 0) return null;
  return <span className={`sg-invite-badge ${className}`} aria-hidden="true">{count > 9 ? '9+' : count}</span>;
}

export function GuildNavigation({ pendingInviteCount = 0, hasUnclaimedLoginReward = false }) {
  return (
    <>
      <header className="sg-header">
        <Link to="/dashboard" className="sg-brand">SORNE<span>LO</span></Link>
        <nav className="sg-desktop-nav" aria-label="Main navigation">
          {APP_SECTIONS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`${item.current ? 'is-current ' : ''}${item.icon === 'guilds' ? 'sg-nav-link' : ''}`.trim() || undefined}
              aria-current={item.current ? 'page' : undefined}
              aria-label={item.icon === 'guilds' && pendingInviteCount > 0 ? `Groups, ${pendingInviteCount} pending invitations` : undefined}
            >
              <span>{item.label}</span>
              {item.icon === 'guilds' && <InviteCountBadge count={pendingInviteCount} className="sg-nav-invite-badge" />}
              {item.icon === 'achievements' && hasUnclaimedLoginReward && <span className="sornelo-as-unclaimed-dot" aria-label="Unclaimed login XP" />}
            </Link>
          ))}
        </nav>
      </header>
      <nav className="sg-mobile-nav" aria-label="App sections">
        {APP_SECTIONS.map((item) => (
          <Link
            key={item.to}
            to={item.to}
            className={`${item.current ? 'is-current ' : ''}${item.icon === 'guilds' ? 'sg-mobile-guild-link' : ''}`.trim() || undefined}
            aria-current={item.current ? 'page' : undefined}
            aria-label={item.icon === 'guilds' && pendingInviteCount > 0 ? `Groups, ${pendingInviteCount} pending invitations` : undefined}
          >
            <AppSectionIcon name={item.icon} className="sg-mobile-nav-icon" />
            <span>{item.shortLabel || item.label}</span>
            {item.icon === 'guilds' && <InviteCountBadge count={pendingInviteCount} className="sg-mobile-invite-badge" />}
            {item.icon === 'achievements' && hasUnclaimedLoginReward && <span className="sornelo-as-unclaimed-dot" aria-label="Unclaimed login XP" />}
          </Link>
        ))}
      </nav>
    </>
  );
}

const GUILD_SECTIONS = [
  { id: 'overview', label: 'Group Info', shortLabel: 'Group Info', icon: 'interface' },
  { id: 'habits', label: 'Habits', shortLabel: 'Habits', icon: 'habits' },
  { id: 'invitations', label: 'Invitation', shortLabel: 'Invitation', icon: 'invites' },
];

export function GuildSectionNav({ section, onChange, pendingInviteCount = 0 }) {
  return (
    <nav className="sg-section-tabs" aria-label="Group sections">
      {GUILD_SECTIONS.map((item) => {
        const hasInvites = item.id === 'invitations' && pendingInviteCount > 0;
        return (
          <button
            key={item.id}
            type="button"
            className={section === item.id ? 'is-active' : ''}
            aria-pressed={section === item.id}
            aria-label={hasInvites ? `${item.label}, ${pendingInviteCount} pending` : item.label}
            onClick={() => onChange(item.id)}
          >
            <GuildSectionIcon name={item.icon} />
            <span className="sg-section-label-long">{item.label}</span>
            <span className="sg-section-label-short">{item.shortLabel}</span>
            {hasInvites && <InviteCountBadge count={pendingInviteCount} className="sg-section-invite-badge" />}
          </button>
        );
      })}
    </nav>
  );
}

