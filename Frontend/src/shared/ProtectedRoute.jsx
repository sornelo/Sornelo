import React, { useEffect, useState } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { apiRequest } from './api';
import PageSkeleton from './PageSkeleton';
import { GuildInvitationProvider } from './GuildInvitationContext';
import './ProtectedRoute.css';

export default function ProtectedRoute() {
  const location = useLocation();
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState({ status: 'loading', player: null, error: '' });
  useEffect(() => {
    let active = true;

    apiRequest('/api/me')
      .then((result) => {
        if (active) setState({ status: 'ready', player: result.player, error: '' });
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 401) {
          setState({ status: 'signed-out', player: null, error: '' });
          return;
        }
        setState({ status: 'error', player: null, error: error.message });
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  useEffect(() => {
    const handleLoginRewardClaimed = (event) => {
      const claimedXp = Number(event.detail?.claimedXp || 0);
      const clearedXp = event.detail?.clearedXp === undefined
        ? claimedXp
        : Number(event.detail.clearedXp || 0);
      setState((current) => {
        if (current.status !== 'ready') return current;
        const currentPending = current.player.pendingLoginReward || {};
        const claimedDays = event.detail?.claimedDays === undefined
          ? Number(currentPending.pendingDays || 0)
          : Number(event.detail.claimedDays || 0);
        return {
          ...current,
          player: {
            ...current.player,
            experiencePoints: current.player.experiencePoints + claimedXp,
            pendingLoginReward: {
              pendingDays: Math.max(0, Number(currentPending.pendingDays || 0) - claimedDays),
              pendingXp: Math.max(0, Number(currentPending.pendingXp || 0) - clearedXp),
            },
          },
        };
      });
    };
    window.addEventListener('davrilo:login-reward-claimed', handleLoginRewardClaimed);
    return () => window.removeEventListener('davrilo:login-reward-claimed', handleLoginRewardClaimed);
  }, []);

  const retry = () => {
    setState({ status: 'loading', player: null, error: '' });
    setAttempt((current) => current + 1);
  };

  if (state.status === 'loading') {
    return <PageSkeleton label="Loading your player data" />;
  }

  if (state.status === 'signed-out') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (state.status === 'error') {
    return (
      <main role="alert" style={{ maxWidth: 560, margin: '5rem auto', padding: '1.5rem' }}>
        <h1>Your account could not load</h1>
        <p>{state.error}</p>
        <button type="button" onClick={retry}>Try again</button>
      </main>
    );
  }

  return (
    <div className="davrilo-protected-shell">

      <GuildInvitationProvider>
        <Outlet context={state.player} />
      </GuildInvitationProvider>
    </div>
  );
}
