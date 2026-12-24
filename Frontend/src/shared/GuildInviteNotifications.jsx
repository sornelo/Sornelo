import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest, clearApiCache, getCachedApiData } from './api';
import './GuildInviteNotifications.css';

export default function GuildInviteNotifications() {
  const navigate = useNavigate();
  const cachedInvites = getCachedApiData('/api/guilds/invites');
  const [invites, setInvites] = useState(cachedInvites?.invites || []);
  const [loading, setLoading] = useState(!cachedInvites);
  const [busyInviteId, setBusyInviteId] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    const loadInvites = () => apiRequest('/api/guilds/invites')
      .then((result) => { if (active) { setInvites(result.invites || []); setMessage(''); } })
      .catch((error) => { if (active) setMessage(error.message); })
      .finally(() => { if (active) setLoading(false); });
    loadInvites();
    const interval = window.setInterval(loadInvites, 30000);
    return () => { active = false; window.clearInterval(interval); };
  }, []);

  const respond = async (invite, accepted) => {
    setBusyInviteId(invite.id);
    setMessage('');
    try {
      if (accepted) {
        const result = await apiRequest(`/api/guilds/invites/${invite.id}/accept`, { method: 'POST', body: {} });
        clearApiCache();
        setInvites((current) => current.filter((item) => item.id !== invite.id));
        navigate('/guilds', { state: { acceptedGuildId: result.guildId } });
        return;
      }
      await apiRequest(`/api/guilds/invites/${invite.id}/decline`, { method: 'POST', body: {} });
      setInvites((current) => current.filter((item) => item.id !== invite.id));
      setMessage(`Invitation to ${invite.guildName} declined.`);
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusyInviteId('');
    }
  };

  if (loading) return <div className="sornelo-invite-skeleton" role="status" aria-label="Checking for guild invitations"><span /><span /></div>;
  if (invites.length === 0 && !message) return null;

  return (
    <aside className="sornelo-invite-notifications" aria-label="Guild invitation notifications">
      <div className="sornelo-invite-notification-heading">
        <span className="sornelo-invite-notification-dot" aria-hidden="true" />
        <strong>{invites.length ? `${invites.length} guild ${invites.length === 1 ? 'invitation' : 'invitations'}` : 'Guild invitations'}</strong>
      </div>
      {message && <p role="status">{message}</p>}
      {invites.map((invite) => (
        <div className="sornelo-invite-notification" key={invite.id}>
          <p><strong>{invite.invitedBy}</strong> invited you to <strong>{invite.guildName}</strong>.</p>
          <div>
            <button type="button" className="is-quiet" disabled={busyInviteId === invite.id} onClick={() => respond(invite, false)}>Decline</button>
            <button type="button" disabled={busyInviteId === invite.id} onClick={() => respond(invite, true)}>Accept invitation</button>
          </div>
        </div>
      ))}
    </aside>
  );
}
