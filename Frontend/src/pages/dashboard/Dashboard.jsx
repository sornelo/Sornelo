import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { apiRequest, clearApiCache, getCachedApiData } from '../../shared/api';
import AppSectionIcon from '../../shared/AppSectionIcon';
import ProfilePhotoPlaceholder from '../../shared/ProfilePhotoPlaceholder';
import GroupAvatar from '../../guild/components/GroupAvatar';
import PageSkeleton from '../../shared/PageSkeleton';
import LogoutButton from '../../shared/LogoutButton';
import { useGuildInvitations } from '../../shared/GuildInvitationContext';
import './stylesheet/Dashboard.css';

const XP_PER_LEVEL = 300;

function createEditedProfilePhoto(source, verticalPosition) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => {
      const canvas = document.createElement('canvas');
      const size = 512;
      canvas.width = size;
      canvas.height = size;
      const context = canvas.getContext('2d');
      if (!context) {
        reject(new Error('Photo editing is unavailable in this browser.'));
        return;
      }

      const scale = Math.max(size / image.width, size / image.height);
      const width = image.width * scale;
      const height = image.height * scale;
      const left = (size - width) / 2;
      const top = (size - height) * (verticalPosition / 100);
      context.drawImage(image, left, top, width, height);

      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('Could not edit that photo. Please choose another one.'));
          return;
        }
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('Could not read the edited photo. Please try again.'));
        reader.readAsDataURL(blob);
      }, 'image/webp', 0.9);
    };
    image.onerror = () => reject(new Error('Could not open that photo. Please choose another one.'));
    image.src = source;
  });
}

export default function Dashboard() {
  const location = useLocation();
  const navigate = useNavigate();
  const signedInPlayer = useOutletContext();
  const { invites } = useGuildInvitations();
  const pendingInviteCount = invites.length;
  const [showWelcome, setShowWelcome] = useState(location.state?.isFirstLogin === true);
  const verificationMessage = location.state?.verificationMessage;
  const cachedDashboard = getCachedApiData('/api/dashboard');
  const cachedBadges = getCachedApiData('/api/badges');
  const [dashboard, setDashboard] = useState(cachedDashboard || null);
  const [badges, setBadges] = useState(cachedBadges?.badges || []);
  const [usernameDraft, setUsernameDraft] = useState(cachedDashboard?.player?.username || signedInPlayer.username || '');
  const [isSavingUsername, setIsSavingUsername] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState(cachedDashboard?.player?.profilePhoto || '');
  const [showProfileActions, setShowProfileActions] = useState(false);
  const [photoDraft, setPhotoDraft] = useState('');
  const [photoVerticalPosition, setPhotoVerticalPosition] = useState(50);
  const [isSavingPhoto, setIsSavingPhoto] = useState(false);
  const [isRemovingPhoto, setIsRemovingPhoto] = useState(false);
  const [loading, setLoading] = useState(!cachedDashboard || !cachedBadges);
  const [errorMessage, setErrorMessage] = useState('');
  const photoInput = useRef(null);
  const welcomeDialogRef = useRef(null);
  const [todayStamp] = useState(() => new Intl.DateTimeFormat('en', {
    day: '2-digit',
    month: 'short',
  }).format(new Date()).toUpperCase());

  useEffect(() => {
    let active = true;
    Promise.all([apiRequest('/api/dashboard'), apiRequest('/api/badges')])
      .then(([dashboardData, badgeData]) => {
        if (!active) return;
        setDashboard(dashboardData);
        setBadges(badgeData.badges || []);
        setUsernameDraft(dashboardData.player.username || '');
        setProfilePhoto(dashboardData.player.profilePhoto || '');
      })
      .catch((error) => {
        if (active) setErrorMessage(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);


  useEffect(() => {
    if (!showWelcome || loading || !welcomeDialogRef.current) return undefined;

    const dialog = welcomeDialogRef.current;
    const previousFocus = document.activeElement;
    const focusable = Array.from(dialog.querySelectorAll('button:not([disabled])'));
    focusable[0]?.focus();

    const dismiss = () => {
      setShowWelcome(false);
      navigate('/dashboard', {
        replace: true,
        state: verificationMessage ? { verificationMessage } : null,
      });
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        dismiss();
        return;
      }
      if (event.key !== 'Tab' || focusable.length === 0) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      if (previousFocus instanceof HTMLElement && previousFocus.isConnected) previousFocus.focus();
    };
  }, [showWelcome, loading, navigate, verificationMessage]);

  useEffect(() => {
    if (!photoDraft) return undefined;
    return () => URL.revokeObjectURL(photoDraft);
  }, [photoDraft]);

  const saveUsername = async (event) => {
    event.preventDefault();
    const username = usernameDraft.trim();
    if (!/^[A-Za-z0-9._]{2,64}$/.test(username)) {
      setErrorMessage('Use 2-64 letters, numbers, periods, and underscores only.');
      return;
    }
    if (isSavingUsername) return;

    setIsSavingUsername(true);
    setErrorMessage('');
    try {
      const result = await apiRequest('/api/me/username', {
        method: 'PUT',
        body: { username },
      });
      setDashboard((current) => current
        ? { ...current, player: { ...current.player, username: result.player.username } }
        : current);
      setUsernameDraft(result.player.username);
      clearApiCache();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsSavingUsername(false);
    }
  };

  const selectProfilePhoto = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setErrorMessage('Choose a JPEG, PNG or WebP photo under 2 MB.');
      return;
    }
    setErrorMessage('');
    setPhotoVerticalPosition(50);
    setShowProfileActions(false);
    setPhotoDraft(URL.createObjectURL(file));
  };

  const uploadProfilePhoto = async () => {
    if (!photoDraft || isSavingPhoto) return;
    setIsSavingPhoto(true);
    setErrorMessage('');
    try {
      const photoData = await createEditedProfilePhoto(photoDraft, photoVerticalPosition);
      const result = await apiRequest('/api/me/profile-photo', {
        method: 'PUT',
        body: { profilePhoto: photoData },
      });
      setProfilePhoto(result.player.profilePhoto || '');
      clearApiCache();
      setPhotoDraft('');
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsSavingPhoto(false);
    }
  };

  const removeProfilePhoto = async () => {
    if (!profilePhoto || isRemovingPhoto) return;
    setIsRemovingPhoto(true);
    setErrorMessage('');
    try {
      await apiRequest('/api/me/profile-photo', {
        method: 'PUT',
        body: { profilePhoto: null },
      });
      setProfilePhoto('');
      clearApiCache();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsRemovingPhoto(false);
    }
  };

  if (loading) return <PageSkeleton label="Loading your dashboard" />;
  if (!dashboard) return <main role="alert" style={{ padding: '3rem 1.5rem', textAlign: 'center' }}><h1>Dashboard unavailable</h1><p>{errorMessage}</p><button type="button" onClick={() => window.location.reload()}>Try again</button></main>;

  const PLAYER = {
    name: dashboard.player.username,
    xp: dashboard.player.experiencePoints,
  };
  const GUILDS = dashboard.guilds;
  const HABITS = dashboard.habits;
  const weeklyRecap = dashboard.weeklyRecap || {
    scheduledHabits: 0,
    completedHabits: 0,
    partialCheckins: 0,
    groupCompletions: 0,
    activeDays: 0,
    completionRate: null,
    days: [],
  };
  const recapMax = Math.max(1, ...weeklyRecap.days.map((day) => day.scheduledHabits + day.groupCompletions));
  const hasAnyHabits = dashboard.hasAnyHabits ?? HABITS.length > 0;
  const onboarding = dashboard.onboarding || {
    hasPersonalHabit: hasAnyHabits,
    hasHabitCheckin: weeklyRecap.completedHabits > 0,
    hasGroup: GUILDS.length > 0,
  };
  const onboardingSteps = [
    {
      key: 'habit',
      title: 'Create one small habit',
      detail: 'Pick something you can finish today.',
      done: onboarding.hasPersonalHabit,
      to: '/habits',
      state: { startFirstHabit: true },
      action: 'Create a habit',
    },
    {
      key: 'checkin',
      title: 'Check it off',
      detail: 'Mark it Done when you finish.',
      done: onboarding.hasHabitCheckin,
      to: '/habits',
      state: { startFirstHabit: true },
      action: 'Open today’s habits',
    },
    {
      key: 'group',
      title: 'Join or invite someone',
      detail: 'Find a group, or start one and invite a friend.',
      done: onboarding.hasGroup,
      to: '/guilds',
      state: null,
      action: 'Go to groups',
    },
  ];
  const nextOnboardingStep = onboardingSteps.find((step) => !step.done);
  const ACHIEVEMENTS = badges;

  const level = Math.floor(PLAYER.xp / XP_PER_LEVEL) + 1;
  const xpInLevel = PLAYER.xp % XP_PER_LEVEL;
  const xpPercent = Math.round((xpInLevel / XP_PER_LEVEL) * 100);
  const unlockedCount = ACHIEVEMENTS.filter((item) => item.unlocked).length;
  const completedHabits = HABITS.filter((habit) => habit.status === 'done' || habit.status === 'avoided').length;
  const nextHabit = HABITS.find((habit) => habit.status !== 'done' && habit.status !== 'avoided');
  const firstStepSuggestion = signedInPlayer.primaryFocus
    ? `For your ${signedInPlayer.primaryFocus.toLowerCase()} focus, start with one five-minute action you can repeat tomorrow.`
    : 'Start with one five-minute action you can repeat tomorrow.';
  const dismissWelcome = () => {
    setShowWelcome(false);
    navigate('/dashboard', {
      replace: true,
      state: verificationMessage ? { verificationMessage } : null,
    });
  };
  const startFirstHabit = () => {
    setShowWelcome(false);
    navigate('/habits', { replace: true, state: { startFirstHabit: true } });
  };

  return (
    <>
    <div className="laag-dashboard-shell">
      <aside className="laag-date-rail" aria-label="Dashboard page details">
        <Link to="/" className="laag-rail-mark" aria-label="Davrilo home">
          <img src="/davrilo-mark.png" alt="" />
        </Link>

        <div className="laag-rail-rule" />

        <div className="laag-rail-date">
          <span className="laag-rail-caption">DATE</span>
          <strong>{todayStamp}</strong>
        </div>

        <div className="laag-rail-page">
          <span>PAGE</span>
          <strong>01</strong>
        </div>
      </aside>

      <div className="laag-dashboard-frame">
        <header className="laag-dashboard-topbar">
          <Link to="/dashboard" className="laag-dashboard-brand">
            DAVRI<span>LO</span>
          </Link>
          <nav className="laag-desktop-nav" aria-label="Main navigation">
            <Link to="/dashboard" className="laag-desktop-link is-active" aria-current="page">Dashboard</Link>
            <Link to="/habits" className="laag-desktop-link">Personal habits</Link>
            <Link
              to="/guilds"
              className="laag-desktop-link laag-guild-nav-link"
              aria-label={pendingInviteCount > 0 ? `Groups, ${pendingInviteCount} pending invitations` : undefined}
            >
              Groups
              {pendingInviteCount > 0 && <span className="laag-invite-count" aria-hidden="true">{pendingInviteCount > 9 ? '9+' : pendingInviteCount}</span>}
            </Link>
            <Link to="/achievements" className="laag-desktop-link">
              Rewards
              {signedInPlayer.pendingLoginReward?.pendingXp > 0 && <span className="davrilo-as-unclaimed-dot" aria-label="Unclaimed login XP" />}
            </Link>
            {signedInPlayer.isAdmin && <Link to="/admin" className="laag-desktop-link">Admin</Link>}
          </nav>
        </header>
        {verificationMessage && (
          <p className="laag-dashboard-message" role="status">
            {verificationMessage}
          </p>
        )}
        {errorMessage && <p className="laag-dashboard-message is-error" role="alert">{errorMessage}</p>}

        <div className="laag-dashboard-columns">
          <main className="laag-dashboard-main">
            <section className="laag-player-card" aria-labelledby="laag-player-title">
              <button
                type="button"
                className="laag-avatar-edit"
                onClick={() => navigate('/profile/edit')}
                aria-label="Edit profile"
                title="Edit profile"
              >
                <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3" />
                  <path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a7.7 7.7 0 0 1-1.6.9l-.3 1.8h-2.8l-.3-1.8a7.7 7.7 0 0 1-1.6-.9l-1.7.6-1.4-2.4 1.4-1.1a7.3 7.3 0 0 1 0-1.9l-1.4-1.1 1.4-2.4 1.7.6a7.7 7.7 0 0 1 1.6-.9l.3-1.8h2.8l.3 1.8a7.7 7.7 0 0 1 1.6.9l1.7-.6 1.4 2.4-1.4 1.1a7.3 7.3 0 0 1 0 1.8Z" />
                </svg>
              </button>
              <div className="laag-avatar-column">
                <div className="laag-avatar-row">
                  <div className="laag-avatar-stack">
                    <div className="laag-avatar-frame">
                      {profilePhoto
                        ? <img className="laag-profile-photo" src={profilePhoto} alt={`${PLAYER.name}'s profile`} />
                        : <ProfilePhotoPlaceholder name={PLAYER.name} />}
                    </div>
                    <Link
                      className={`laag-profile-streak ${signedInPlayer.pendingLoginReward?.pendingXp ? 'has-unclaimed-reward' : ''}`}
                      to="/achievements#app-badges"
                      aria-label={signedInPlayer.pendingLoginReward?.pendingXp
                        ? `${signedInPlayer.currentLoginStreak} day login streak, ${signedInPlayer.pendingLoginReward.pendingXp} XP waiting to claim`
                        : `${signedInPlayer.currentLoginStreak} day login streak`}
                      title={`${signedInPlayer.currentLoginStreak} day login streak`}
                    >
                      <span className="laag-profile-streak-flame" aria-hidden="true">
                        <span>&#128293;</span>
                        <span className="laag-profile-streak-count">{signedInPlayer.currentLoginStreak}</span>
                      </span>
                      {signedInPlayer.pendingLoginReward?.pendingXp > 0 && <span className="davrilo-streak-unclaimed-dot" aria-hidden="true" />}
                    </Link>
                    <h1 id="laag-player-title" className="laag-profile-name" title={PLAYER.name}>{PLAYER.name}</h1>
                  </div>
                </div>

                <div className="laag-profile-actions" id="laag-profile-actions" hidden={!showProfileActions}>
                  <form className="laag-profile-name-form" onSubmit={saveUsername}>
                    <label htmlFor="laag-profile-username">Player name</label>
                    <div>
                      <input
                        id="laag-profile-username"
                        type="text"
                        autoComplete="nickname"
                        minLength={2}
                        maxLength={64}
                        pattern="[A-Za-z0-9._]{2,64}"
                        value={usernameDraft}
                        onChange={(event) => setUsernameDraft(event.target.value)}
                        aria-describedby="laag-profile-username-help"
                        required
                      />
                      <button type="submit" disabled={isSavingUsername || usernameDraft.trim() === PLAYER.name}>
                        {isSavingUsername ? 'Saving...' : 'Save'}
                      </button>
                    </div>
                    <small id="laag-profile-username-help">Letters, numbers, periods, and underscores only.</small>
                  </form>
                <button type="button" className="laag-profile-action" onClick={() => photoInput.current?.click()}>
                  {profilePhoto ? 'Choose another photo' : 'Choose photo'}
                </button>
                <LogoutButton className="laag-profile-logout" />
                {profilePhoto && (
                  <button
                    type="button"
                    className="laag-profile-action is-danger"
                    onClick={removeProfilePhoto}
                    disabled={isRemovingPhoto || isSavingPhoto}
                  >
                    {isRemovingPhoto ? 'Removing...' : 'Remove photo'}
                  </button>
                )}
                <input
                  ref={photoInput}
                  className="laag-photo-input"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={selectProfilePhoto}
                  aria-label="Upload profile photo"
                />

                </div>
              </div>

              <div className="laag-player-info">
                {!hasAnyHabits && (
                  <>
                    <p className="laag-player-message">
                      Small promises kept become a life you can trust.
                    </p>
                    <button type="button" className="laag-guide-open" onClick={() => setShowWelcome(true)}>
                      View the getting started guide
                    </button>
                  </>
                )}

                <div className="laag-player-stats">
                  <div>
                    <span>LEVEL</span>
                    <strong>{String(level).padStart(2, '0')}</strong>
                  </div>
                  <div>
                    <span>TOTAL XP</span>
                    <strong>{PLAYER.xp.toLocaleString()}</strong>
                  </div>
                </div>

                <div className="laag-xp-heading">
                  <span>Next level</span>
                  <strong>
                    {xpInLevel} / {XP_PER_LEVEL} XP <span>({xpPercent}%)</span>
                  </strong>
                </div>
                <div
                  className="laag-xp-track"
                  role="progressbar"
                  aria-label="Progress to next level"
                  aria-valuemin="0"
                  aria-valuemax={XP_PER_LEVEL}
                  aria-valuenow={xpInLevel}
                >
                  <div className="laag-xp-fill" style={{ width: `${xpPercent}%` }} />
                </div>

                {photoDraft && (
                  <section className="laag-photo-editor" aria-label="Edit profile photo">
                    <div className="laag-photo-preview">
                      <img
                        src={photoDraft}
                        alt="Preview of the profile photo"
                        style={{ objectPosition: `center ${photoVerticalPosition}%` }}
                      />
                    </div>
                    <div className="laag-photo-editor-controls">
                      <label htmlFor="laag-photo-position">Position photo</label>
                      <input
                        id="laag-photo-position"
                        type="range"
                        min="0"
                        max="100"
                        step="1"
                        value={photoVerticalPosition}
                        onChange={(event) => setPhotoVerticalPosition(Number(event.target.value))}
                      />
                      <p>Move the framing from top to bottom.</p>
                    </div>
                    <div className="laag-photo-editor-actions">
                      <button
                        type="button"
                        className="laag-photo-cancel"
                        onClick={() => setPhotoDraft('')}
                        disabled={isSavingPhoto}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="laag-photo-save"
                        onClick={uploadProfilePhoto}
                        disabled={isSavingPhoto}
                      >
                        {isSavingPhoto ? 'Uploading...' : 'Upload photo'}
                      </button>
                    </div>
                  </section>
                )}
              </div>
            </section>

            {nextOnboardingStep && (
              <section className="laag-onboarding-card" aria-labelledby="laag-onboarding-title">
                <div className="laag-onboarding-heading">
                  <div>
                    <span className="laag-card-kicker">A SIMPLE WAY TO START</span>
                    <h2 id="laag-onboarding-title">Your first few minutes</h2>
                  </div>
                  <span className="laag-onboarding-progress">{onboardingSteps.filter((step) => step.done).length}/3 done</span>
                </div>
                <ol className="laag-onboarding-steps">
                  {onboardingSteps.map((step, index) => (
                    <li className={`${step.done ? 'is-done' : ''} ${step === nextOnboardingStep ? 'is-next' : ''}`} key={step.key}>
                      <span className="laag-onboarding-step-marker" aria-hidden="true">{step.done ? '✓' : index + 1}</span>
                      <div className="laag-onboarding-step-copy">
                        <strong>{step.title}</strong>
                        <span>{step.detail}</span>
                      </div>
                      {step === nextOnboardingStep && (
                        <Link to={step.to} state={step.state} className="laag-onboarding-action">{step.action}</Link>
                      )}
                    </li>
                  ))}
                </ol>
              </section>
            )}

            <section className="laag-mobile-focus" aria-label="Today's focus">
              <div className="laag-mobile-focus-heading">
                <span className="laag-card-kicker">Today&#39;s focus</span>
                <span>{HABITS.length ? `${completedHabits}/${HABITS.length} complete` : 'No habits yet'}</span>
              </div>
              <div className="laag-mobile-focus-content">
                <span className="laag-mobile-focus-marker" aria-hidden="true">
                  {nextHabit ? <>&#8594;</> : HABITS.length ? <>&#10003;</> : '+'}
                </span>
                <div className="laag-mobile-focus-copy">
                  <strong>{nextHabit ? nextHabit.title : HABITS.length ? 'All habits are checked off' : 'No habits planned today'}</strong>
                  <span>{nextHabit ? 'One small step at a time' : HABITS.length ? 'Nice work. Your list is clear for today.' : 'Add a small habit to start your first check-in.'}</span>
                </div>
                <Link to="/habits" className="laag-mobile-focus-link" aria-label={HABITS.length ? 'View today\'s habits' : 'Add a habit for today'}>
                  {HABITS.length ? <>&#8594;</> : '+'}
                </Link>
              </div>
            </section>

            <section className="laag-weekly-recap" aria-labelledby="laag-weekly-recap-title">
              <div className="laag-weekly-recap-heading">
                <div>
                  <span className="laag-card-kicker">REAL PROGRESS</span>
                  <h2 id="laag-weekly-recap-title">Your past 7 days</h2>
                </div>
                <span className="laag-weekly-period">UTC</span>
              </div>
              <div className="laag-weekly-recap-stats">
                <div><strong>{weeklyRecap.completedHabits}</strong><span>habits completed</span></div>
                <div><strong>{weeklyRecap.groupCompletions}</strong><span>group check-ins</span></div>
                <div><strong>{weeklyRecap.activeDays}/7</strong><span>days with progress</span></div>
              </div>
              <div className="laag-weekly-bars" role="img" aria-label={`Progress over the past 7 UTC days. ${weeklyRecap.days.map((day) => `${day.date}: ${day.completedHabits} habits and ${day.groupCompletions} group check-ins`).join('. ')}`}>
                {weeklyRecap.days.map((day) => {
                  const activity = day.completedHabits + day.partialCheckins + day.groupCompletions;
                  return (
                    <div className="laag-weekly-bar-column" key={day.date}>
                      <div className="laag-weekly-bar-track"><span style={{ height: `${activity ? Math.max(12, (activity / recapMax) * 100) : 0}%` }} /></div>
                      <small>{new Intl.DateTimeFormat('en', { weekday: 'short', timeZone: 'UTC' }).format(new Date(`${day.date}T00:00:00Z`))}</small>
                    </div>
                  );
                })}
              </div>
              {weeklyRecap.activeDays === 0 && <p className="laag-weekly-empty">Check off one small habit today to start your recap.</p>}
              {weeklyRecap.partialCheckins > 0 && <p className="laag-weekly-note">You also logged {weeklyRecap.partialCheckins} partial check-in{weeklyRecap.partialCheckins === 1 ? '' : 's'}.</p>}
            </section>

            <section className="laag-overview-grid" aria-label="Your groups and habits">
              <article className="laag-overview-card laag-guild-overview">
                <div className="laag-card-heading-row">
                  <div>
                    <span className="laag-card-kicker">Grow together</span>
                    <h2>Your Groups</h2>
                  </div>
                </div>

                <div className="laag-guild-preview-list">
                  {GUILDS.map((guild) => (
                    <div className="laag-guild-preview" key={guild.id}>
                      <span className="laag-guild-symbol" aria-hidden="true">
                        <GroupAvatar variant={guild.profileAvatar || 'orbit'} />
                      </span>
                      <div className="laag-preview-copy">
                        <strong>{guild.name}</strong>
                        <span>Open shared habits</span>
                      </div>
                      <Link
                        to="/guilds"
                        className="laag-row-arrow"
                        aria-label={`Open ${guild.name}`}
                      >
                        &#8594;
                      </Link>
                    </div>
                  ))}
                </div>

                <Link to="/guilds" className="laag-text-link">
                  View groups <span aria-hidden="true">&#8594;</span>
                </Link>
              </article>

              <article className="laag-overview-card laag-habits-overview">
                <div className="laag-card-heading-row">
                  <div>
                    <span className="laag-card-kicker">One step at a time</span>
                    <h2>Today&apos;s Habits</h2>
                  </div>
                  <span className="laag-habit-count">{String(HABITS.length).padStart(2, '0')}</span>
                </div>

                <div className="laag-habit-preview-list">
                  {HABITS.map((habit) => (
                    <div
                      className={`laag-habit-preview ${habit.status === 'done' || habit.status === 'avoided' ? 'is-done' : ''}`}
                      key={habit.id}
                    >
                      <span className="laag-habit-check" aria-hidden="true">
                        {habit.status === 'done' || habit.status === 'avoided' ? '\u2713' : ''}
                      </span>
                      <div className="laag-preview-copy">
                        <strong>{habit.title}</strong>
                        <span>{habit.status === 'done' ? 'Done' : habit.status === 'avoided' ? 'Avoided' : habit.status === 'partial' ? 'Partial' : habit.status === 'missed' ? 'Missed' : habit.status === 'slipped' ? 'Slipped' : habit.status === 'relapsed' ? 'Relapsed' : 'Next up'}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <Link to="/habits" className="laag-text-link">
                  Open habits <span aria-hidden="true">&#8594;</span>
                </Link>
              </article>
            </section>
          </main>

          <aside className="laag-achievements-panel" aria-labelledby="laag-achievements-title">
            <div className="laag-achievements-heading">
              <div>
                <span className="laag-card-kicker">Proof of your effort</span>
                <h2 id="laag-achievements-title">Achievements</h2>
              </div>
              <span className="laag-achievement-count">
                {unlockedCount}<span>/{ACHIEVEMENTS.length}</span>
              </span>
            </div>

            <p className="laag-achievements-note">
              Every milestone is a reminder of work you really did.
            </p>

            <div className="laag-achievement-list">
              {ACHIEVEMENTS.map((item) => (
                <div
                  className={`laag-achievement-item ${item.unlocked ? 'is-unlocked' : ''}`}
                  key={item.id}
                >
                  <span className="laag-achievement-mark" aria-hidden="true">
                    {item.unlocked ? '\u2713' : '\u00B7'}
                  </span>
                  <div>
                    <strong>{item.title}</strong>
                    <span>{item.unlocked ? 'Unlocked' : 'Keep building toward it'}</span>
                  </div>
                </div>
              ))}
            </div>

            <Link to="/achievements" className="laag-achievements-link">
              See all achievements <span aria-hidden="true">&#8594;</span>
            </Link>
          </aside>
        </div>
      </div>
      <nav className={'laag-mobile-nav' + (signedInPlayer.isAdmin ? ' has-admin-link' : '')} aria-label="App sections">
        <Link to="/dashboard" className="laag-mobile-link is-active" aria-current="page">
          <AppSectionIcon name="dashboard" className="laag-mobile-nav-icon" />
          <span>Dashboard</span>
        </Link>
        <Link to="/habits" className="laag-mobile-link">
          <AppSectionIcon name="habits" className="laag-mobile-nav-icon" />
          <span>Habits</span>
        </Link>
        <Link
          to="/guilds"
          className="laag-mobile-link laag-guild-nav-link"
          aria-label={pendingInviteCount > 0 ? `Groups, ${pendingInviteCount} pending invitations` : undefined}
        >
          <AppSectionIcon name="guilds" className="laag-mobile-nav-icon" />
          <span>Groups</span>
          {pendingInviteCount > 0 && <span className="laag-invite-count" aria-hidden="true">{pendingInviteCount > 9 ? '9+' : pendingInviteCount}</span>}
        </Link>
        <Link to="/achievements" className="laag-mobile-link">
          <AppSectionIcon name="achievements" className="laag-mobile-nav-icon" />
          <span>Rewards</span>
          {signedInPlayer.pendingLoginReward?.pendingXp > 0 && <span className="davrilo-as-unclaimed-dot" aria-label="Unclaimed login XP" />}
        </Link>
        {signedInPlayer.isAdmin && (
          <Link to="/admin" className="laag-mobile-link">
            <AppSectionIcon name="admin" className="laag-mobile-nav-icon" />
            <span>Admin</span>
          </Link>
        )}
      </nav>
      {showWelcome && (
        <div className="laag-welcome-backdrop">
          <section ref={welcomeDialogRef} className="laag-welcome-dialog" role="dialog" aria-modal="true" aria-labelledby="laag-welcome-title" aria-describedby="laag-welcome-description">
            <button type="button" className="laag-welcome-close" onClick={dismissWelcome} aria-label="Close welcome guide">&times;</button>
            <span className="laag-welcome-eyebrow">WELCOME TO DAVRILO</span>
            <h2 id="laag-welcome-title">Turn small actions into real progress.</h2>
            <p id="laag-welcome-description" className="laag-welcome-description">
              Hey, {PLAYER.name}. Davrilo helps you build habits around the life you want, track each check-in, and earn XP as your consistency grows.
            </p>

            <div className="laag-welcome-features laag-welcome-quick-start">
              <article><span className="laag-welcome-number">01</span><h3>Create one small habit</h3><p>Choose something you can do today.</p></article>
              <article><span className="laag-welcome-number">02</span><h3>Check it off</h3><p>Mark it Done after you finish.</p></article>
              <article><span className="laag-welcome-number">03</span><h3>Find your people</h3><p>Join a group or invite a friend.</p></article>
            </div>

            {!hasAnyHabits && (
              <aside className="laag-welcome-first-step">
                <span>YOUR FIRST STEP</span>
                <p>{firstStepSuggestion} Keep it small enough to do on an ordinary day.</p>
              </aside>
            )}

            <div className="laag-welcome-actions">
              <button type="button" className="laag-welcome-primary" onClick={startFirstHabit}>Start with one habit</button>
              <button type="button" className="laag-welcome-secondary" onClick={dismissWelcome}>Skip for now</button>
            </div>
          </section>
        </div>
      )}
    </div>

    </>
  );
}
