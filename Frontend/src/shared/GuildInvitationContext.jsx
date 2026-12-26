import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest, clearApiCache, getCachedApiData } from './api';

const GuildInvitationContext = createContext(null);

export function GuildInvitationProvider({ children }) {
  const navigate = useNavigate();
  const cachedInvites = getCachedApiData('/api/guilds/invites');
  const [invites, setInvites] = useState(cachedInvites?.invites || []);
  const [loading, setLoading] = useState(!cachedInvites);
  const [busyInviteId, setBusyInviteId] = useState('');
  const [message, setMessage] = useState('');

  useEffect(() => {
    let active = true;
    const loadInvites = () => apiRequest('/api/guilds/invites', { useCache: false })
      .then((result) => {
        if (!active) return;
        setInvites(result.invites || []);
        setMessage('');
      })
      .catch((error) => {
        if (active) setMessage(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    loadInvites();
    const interval = window.setInterval(loadInvites, 30000);
    return () => {
      active = false;
      window.clearInterval(interval);
    };
  }, []);

  const respondToInvite = useCallback(async (invite, accepted) => {
    setBusyInviteId(invite.id);
    setMessage('');
    try {
      if (accepted) {
        const result = await apiRequest(`/api/guilds/invites/${invite.id}/accept`, { method: 'POST', body: {} });
        clearApiCache();
        setInvites((current) => current.filter((item) => item.id !== invite.id));
        navigate('/guilds', { state: { acceptedGuildId: result.guildId } });
        return true;
      }

      await apiRequest(`/api/guilds/invites/${invite.id}/decline`, { method: 'POST', body: {} });
      clearApiCache();
      setInvites((current) => current.filter((item) => item.id !== invite.id));
      setMessage(`Invitation to ${invite.guildName} declined.`);
      return true;
    } catch (error) {
      setMessage(error.message);
      return false;
    } finally {
      setBusyInviteId('');
    }
  }, [navigate]);

  return (
    <GuildInvitationContext.Provider value={{ invites, loading, busyInviteId, message, respondToInvite }}>
      {children}
    </GuildInvitationContext.Provider>
  );
}

export function useGuildInvitations() {
  const context = useContext(GuildInvitationContext);
  if (!context) throw new Error('useGuildInvitations must be used inside GuildInvitationProvider');
  return context;
}
