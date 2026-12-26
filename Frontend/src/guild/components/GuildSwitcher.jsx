import React, { useEffect, useRef } from 'react';
import '../stylesheet/GuildSwitcher.css';
import GroupAvatar from './GroupAvatar';

export default function GuildSwitcher({
  guilds,
  activeGuild,
  currentPlayerId,
  isLeader,
  isOpen,
  canCreate,
  onToggle,
  onClose,
  onSelect,
  onCreate,
}) {
  const pickerRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const closeOnOutsidePointer = (event) => {
      if (!pickerRef.current?.contains(event.target)) onClose();
    };
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') {
        onClose();
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('pointerdown', closeOnOutsidePointer);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen, onClose]);

  if (!activeGuild) return null;

  const groupCountLabel = `${guilds.length} ${guilds.length === 1 ? 'group' : 'groups'}`;
  const currentRole = isLeader ? 'Leader' : 'Member';
  const selectGroup = (groupId) => {
    onSelect(groupId);
    triggerRef.current?.focus();
  };

  return (
    <div className="sg-group-switcher" ref={pickerRef}>
      {guilds.length > 1 ? (
        <>
          <button
            ref={triggerRef}
            type="button"
            className={`sg-group-switcher-trigger ${isOpen ? 'is-open' : ''}`}
            aria-haspopup="listbox"
            aria-expanded={isOpen}
            aria-controls={isOpen ? 'sg-group-options' : undefined}
            onClick={onToggle}
          >
            <span className="sg-group-switcher-icon" aria-hidden="true">
              <GroupAvatar variant={activeGuild.profileAvatar || 'orbit'} />
            </span>
            <span className="sg-group-switcher-copy">
              <span className="sg-group-switcher-label">Current group</span>
              <strong>{activeGuild.name}</strong>
              <small>{currentRole} · {activeGuild.members.length} players</small>
            </span>
            <span className="sg-group-switcher-count">{groupCountLabel}</span>
            <span className="sg-group-switcher-chevron" aria-hidden="true">⌄</span>
          </button>

          {isOpen && (
            <div className="sg-group-switcher-menu">
              <div id="sg-group-options" className="sg-group-switcher-options" role="listbox" aria-label="Choose a group">
                {guilds.map((group) => {
                  const selected = activeGuild.id === group.id;
                  const role = group.leaderId === currentPlayerId ? 'Leader' : 'Member';
                  return (
                    <button
                      key={group.id}
                      type="button"
                      role="option"
                      aria-selected={selected}
                      className={`sg-group-option ${selected ? 'is-active' : ''}`}
                      onClick={() => selectGroup(group.id)}
                    >
                      <span className="sg-group-option-icon" aria-hidden="true">
                        <GroupAvatar variant={group.profileAvatar || 'orbit'} />
                      </span>
                      <span className="sg-group-option-copy">
                        <strong>{group.name}</strong>
                        <small>{role} · {group.members.length} of 5 players</small>
                      </span>
                      <span className="sg-group-option-check" aria-hidden="true">{selected ? '✓' : ''}</span>
                    </button>
                  );
                })}
              </div>
              {canCreate && (
                <button type="button" className="sg-group-create-option" onClick={onCreate}>
                  <span aria-hidden="true">+</span> Create another group
                </button>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="sg-group-switcher-current" aria-label={`Current group: ${activeGuild.name}`}>
          <span className="sg-group-switcher-icon" aria-hidden="true">
            <GroupAvatar variant={activeGuild.profileAvatar || 'orbit'} />
          </span>
          <span className="sg-group-switcher-copy">
            <span className="sg-group-switcher-label">Current group</span>
            <strong>{activeGuild.name}</strong>
            <small>{currentRole} · {activeGuild.members.length} players</small>
          </span>
        </div>
      )}
    </div>
  );
}
