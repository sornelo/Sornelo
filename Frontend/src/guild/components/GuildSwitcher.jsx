import React from 'react';
import '../stylesheet/GuildSwitcher.css';
import { GuildSectionIcon } from './GuildIcons';

export default function GuildSwitcher({ guilds, activeGuild, currentPlayerId, isLeader, isOpen, canCreate, onToggle, onSelect, onCreate }) {
  return (
    <>
      <div className="sg-desktop-guild-tabs" role="tablist" aria-label="Your guilds">
        {guilds.map((guild) => (
          <button key={guild.id} type="button" role="tab" aria-selected={activeGuild?.id === guild.id} className={activeGuild?.id === guild.id ? 'is-active' : ''} onClick={() => onSelect(guild.id)}>
            <span className="sg-guild-tab-dot" aria-hidden="true" />
            <span className="sg-desktop-guild-name">{guild.name}</span>
            {activeGuild?.id === guild.id && <span className="sg-current-chip">Current</span>}
            <span className="sg-tab-count">{guild.members.length}/5</span>
          </button>
        ))}
        {!guilds.length && <span className="sg-no-guilds">No guilds joined yet</span>}
      </div>

      {activeGuild && (
        <div className={`sg-mobile-guild-switcher ${isOpen ? 'is-open' : ''}`}>
          <button type="button" className="sg-mobile-current-guild" aria-label={`Current guild: ${activeGuild.name}. Switch guild`} aria-expanded={isOpen} onClick={onToggle}>
            <span className="sg-current-guild-mark"><GuildSectionIcon name="interface" /></span>
            <span className="sg-current-guild-copy"><span className="sg-current-guild-label">Current guild</span><strong>{activeGuild.name}</strong><span className="sg-current-guild-meta">{isLeader ? 'Leader' : 'Member'} · {activeGuild.members.length} / 5 players</span></span>
            <span className="sg-switch-guild-action">Switch</span>
            <span className="sg-switch-chevron" aria-hidden="true">⌄</span>
          </button>
          {isOpen && (
            <div className="sg-mobile-guild-options" role="listbox" aria-label="Choose active guild">
              {guilds.map((guild) => (
                <button key={guild.id} type="button" role="option" aria-selected={activeGuild.id === guild.id} className={activeGuild.id === guild.id ? 'is-active' : ''} onClick={() => onSelect(guild.id)}>
                  <span className="sg-option-check" aria-hidden="true">{activeGuild.id === guild.id ? '✓' : ''}</span>
                  <span><strong>{guild.name}</strong><small>{guild.members.length} / 5 players · {guild.leaderId === currentPlayerId ? 'Leader' : 'Member'}</small></span>
                </button>
              ))}
              {canCreate && <button type="button" className="sg-add-guild-option" onClick={onCreate}><span aria-hidden="true">+</span> Create another guild</button>}
            </div>
          )}
        </div>
      )}
    </>
  );
}
