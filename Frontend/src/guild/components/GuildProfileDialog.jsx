import React from 'react';
import '../stylesheet/GuildProfileDialog.css';
import ProfilePhotoPlaceholder from '../../shared/ProfilePhotoPlaceholder';

export default function GuildProfileDialog({ member, guild, onClose }) {
  if (!member || !guild) return null;

  return (
    <div className="sg-modal-scrim" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="sg-profile-modal" role="dialog" aria-modal="true" aria-labelledby="sg-profile-title">
        <div className="sg-profile-modal-heading">
          <div><span className="sg-eyebrow">{guild.name}</span><h2 id="sg-profile-title">Player profile</h2></div>
          <button type="button" className="sg-icon-button" onClick={onClose} aria-label="Close player profile">×</button>
        </div>
        <div className="sg-profile-identity">
          <span className="sg-avatar sg-avatar-large" role="img" aria-label={`${member.name}'s profile photo`}>
            {member.profilePhoto ? <img className="sg-avatar-photo" src={member.profilePhoto} alt="" /> : <ProfilePhotoPlaceholder name={member.name} />}
          </span>
          <div><h3>{member.name}</h3>{member.id === guild.leaderId && <span className="sg-leader-badge">Group leader</span>}</div>
        </div>
        <p className="sg-profile-note">See today’s shared habit check-ins in the group.</p>
      </section>
    </div>
  );
}
