import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { apiRequest, clearApiCache, getCachedApiData } from '../../shared/api';
import AppSectionIcon from '../../shared/AppSectionIcon';
import PageSkeleton from '../../shared/PageSkeleton';
import LogoutButton from '../../shared/LogoutButton';
import './stylesheet/Dashboard.css';

const XP_PER_LEVEL = 300;

export function DashboardAvatar({ gender, name }) {
  const hairColor = gender === 'girl' ? '#61364F' : '#26384B';
  const shirtColor = gender === 'girl' ? '#D78075' : '#5D9C91';

  return (
    <svg
      className="laag-avatar-art"
      viewBox="0 0 180 200"
      role="img"
      aria-label={`${name}'s ${gender} avatar`}
    >
      <ellipse cx="90" cy="188" rx="57" ry="10" fill="rgba(4, 7, 12, 0.28)" />

      {gender === 'girl' ? (
        <path
          d="M35 99C25 73 28 39 51 23 69 10 111 9 132 27c22 18 23 52 13 77l-4 42c-8 15-17 22-28 19l-2-72c-11-10-26-14-40-7l-4 78c-14 3-26-5-31-20L35 99Z"
          fill={hairColor}
        />
      ) : (
        <path
          d="M39 83C31 59 38 34 56 23c10-13 27-16 39-9 15-7 34 2 40 16 16 10 18 31 9 53l-13-8c-14 5-38 2-57-10-8 10-20 16-35 18Z"
          fill={hairColor}
        />
      )}

      <path
        d="M51 155c7-14 21-20 39-20s32 6 39 20l11 34H40l11-34Z"
        fill={shirtColor}
      />
      <path d="M78 128h24v25c-7 8-17 8-24 0v-25Z" fill="#D9A47F" />
      <ellipse cx="45" cy="97" rx="8" ry="12" fill="#D9A47F" />
      <ellipse cx="135" cy="97" rx="8" ry="12" fill="#D9A47F" />
      <path
        d="M47 83c0-29 17-49 43-49s43 20 43 49v24c0 29-19 48-43 48s-43-19-43-48V83Z"
        fill="#E9B894"
      />

      {gender === 'girl' ? (
        <>
          <path
            d="M46 81c3-35 22-57 48-57 24 0 41 17 44 42-10-8-16-15-20-23-14 16-36 23-70 24l-2 14Z"
            fill={hairColor}
          />
          <path d="M132 47c9 16 11 35 8 54l-5 35c-3 12-8 20-14 24l-2-62c12-12 15-31 13-51Z" fill={hairColor} />
          <circle cx="126" cy="39" r="5" fill="#F0B648" />
        </>
      ) : (
        <path
          d="M47 78c0-31 16-51 43-51 22 0 38 14 43 37-14-1-25-7-33-16-12 12-30 19-53 20v10Z"
          fill={hairColor}
        />
      )}

      <path d="M65 93c5-4 12-4 17 0" fill="none" stroke="#44302D" strokeWidth="3" strokeLinecap="round" />
      <path d="M99 93c5-4 12-4 17 0" fill="none" stroke="#44302D" strokeWidth="3" strokeLinecap="round" />
      <ellipse cx="74" cy="101" rx="3.5" ry="4.5" fill="#302522" />
      <ellipse cx="107" cy="101" rx="3.5" ry="4.5" fill="#302522" />
      <circle cx="75" cy="100" r="1" fill="#fff" />
      <circle cx="108" cy="100" r="1" fill="#fff" />
      <path d="M89 103c-1 8-4 12-1 14 2 2 5 2 7 0" fill="none" stroke="#C58B70" strokeWidth="2" strokeLinecap="round" />
      <path d="M77 125c8 8 19 8 27 0" fill="none" stroke="#874B4B" strokeWidth="3" strokeLinecap="round" />
      <circle cx="59" cy="115" r="7" fill="#DE9C89" opacity=".36" />
      <circle cx="121" cy="115" r="7" fill="#DE9C89" opacity=".36" />
    </svg>
  );
}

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
  const [showWelcome, setShowWelcome] = useState(location.state?.isFirstLogin === true);
  const verificationMessage = location.state?.verificationMessage;
  const cachedDashboard = getCachedApiData('/api/dashboard');
  const cachedBadges = getCachedApiData('/api/badges');
  const [dashboard, setDashboard] = useState(cachedDashboard || null);
  const [badges, setBadges] = useState(cachedBadges?.badges || []);
  const [usernameDraft, setUsernameDraft] = useState(cachedDashboard?.player?.username || signedInPlayer.username || '');
  const [isSavingUsername, setIsSavingUsername] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState(cachedDashboard?.player?.profilePhoto || '');
  const [avatarGender, setAvatarGender] = useState(cachedDashboard?.player?.avatar || signedInPlayer.avatarStyle || 'girl');
  const [showAvatarOptions, setShowAvatarOptions] = useState(false);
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
        setAvatarGender(dashboardData.player.avatar || 'girl');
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

  const saveAvatar = async (avatarStyle) => {
    try {
      const result = await apiRequest('/api/me/avatar', {
        method: 'PUT',
        body: { avatarStyle },
      });
      setAvatarGender(result.player.avatarStyle);
      setShowAvatarOptions(false);
    } catch (error) {
      setErrorMessage(error.message);
    }
  };

  const saveUsername = async (event) => {
    event.preventDefault();
    const username = usernameDraft.trim();
    if (!/^[A-Za-z0-9._]{2,64}$/.test(username)) {
      setErrorMessage('Use 2–64 letters, numbers, periods, and underscores only.');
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
    setShowAvatarOptions(false);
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
  const hasAnyHabits = dashboard.hasAnyHabits ?? HABITS.length > 0;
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
    navigate('/habits', { replace: true });
  };

  return (
    <div className="laag-dashboard-shell">
      <aside className="laag-date-rail" aria-label="Dashboard page details">
        <Link to="/" className="laag-rail-mark" aria-label="Sornelo home">
          S<span>O</span>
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
            SORNE<span>LO</span>
          </Link>
          <nav className="laag-desktop-nav" aria-label="Main navigation">
            <Link to="/dashboard" className="laag-desktop-link is-active" aria-current="page">Dashboard</Link>
            <Link to="/habits" className="laag-desktop-link">Personal habits</Link>
            <Link to="/guilds" className="laag-desktop-link">Guilds</Link>
            <Link to="/achievements" className="laag-desktop-link">Achievements &amp; Skills</Link>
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
              <div className="laag-avatar-column">
                <div className={`laag-avatar-frame is-${avatarGender}`}>
                  {profilePhoto
                    ? <img className="laag-profile-photo" src={profilePhoto} alt={`${PLAYER.name}'s profile`} />
                    : <DashboardAvatar gender={avatarGender} name={PLAYER.name} />}
                </div>

                <button
                  type="button"
                  className="laag-avatar-edit"
                  onClick={() => navigate('/profile/edit')}
                  aria-label="Edit profile"
                  title="Edit profile"
                >
                  {showProfileActions
                    ? <span aria-hidden="true">×</span>
                    : <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3" /><path d="m19.4 15 .1.1 1.4 1.1-1.4 2.4-1.7-.6a7.7 7.7 0 0 1-1.6.9l-.3 1.8h-2.8l-.3-1.8a7.7 7.7 0 0 1-1.6-.9l-1.7.6-1.4-2.4 1.4-1.1a7.3 7.3 0 0 1 0-1.9l-1.4-1.1 1.4-2.4 1.7.6a7.7 7.7 0 0 1 1.6-.9l.3-1.8h2.8l.3 1.8a7.7 7.7 0 0 1 1.6.9l1.7-.6 1.4 2.4-1.4 1.1a7.3 7.3 0 0 1 0 1.8Z" /></svg>}
                </button>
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
                        {isSavingUsername ? 'Saving…' : 'Save'}
                      </button>
                    </div>
                    <small id="laag-profile-username-help">Letters, numbers, periods, and underscores only.</small>
                  </form>
                  <button
                    type="button"
                    className="laag-profile-action"
                    onClick={() => setShowAvatarOptions((visible) => !visible)}
                    aria-expanded={showAvatarOptions}
                  >
                    {showAvatarOptions ? 'Close avatar choices' : 'Choose avatar'}
                  </button>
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
                    {isRemovingPhoto ? 'Removing…' : 'Remove photo'}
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

                {showAvatarOptions && (
                  <div className="laag-avatar-options" id="laag-avatar-options">
                    <span>Choose a face</span>
                    <div>
                      {['girl', 'boy'].map((option) => (
                        <button
                          key={option}
                          type="button"
                          className={avatarGender === option ? 'is-selected' : ''}
                          aria-pressed={avatarGender === option}
                          onClick={() => saveAvatar(option)}
                        >
                          {option === 'girl' ? 'Girl' : 'Boy'}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                </div>
              </div>

              <div className="laag-player-info">
                <div className="laag-eyebrow">
                  <span className="laag-live-dot" />
                  YOUR PLAYER PROFILE
                </div>

                <h1 id="laag-player-title">Hey, {PLAYER.name}.</h1>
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
                    {xpInLevel} / {XP_PER_LEVEL} XP <span>· {xpPercent}%</span>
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
                        {isSavingPhoto ? 'Uploading…' : 'Upload photo'}
                      </button>
                    </div>
                  </section>
                )}
              </div>
            </section>

            {!hasAnyHabits && (
              <section className="laag-first-step-card" aria-labelledby="laag-first-step-title">
                <div className="laag-first-step-copy">
                  <span className="laag-card-kicker">A GOOD PLACE TO START</span>
                  <h2 id="laag-first-step-title">Choose one small action for today.</h2>
                  <p>{firstStepSuggestion} Keep it small enough to do on an ordinary day.</p>
                </div>
                <Link to="/habits" className="laag-first-step-link">Create my first habit</Link>
              </section>
            )}

            <section className="laag-mobile-focus" aria-label="Today's focus">
              <div className="laag-mobile-focus-heading">
                <span className="laag-card-kicker">Today’s focus</span>
                <span>{completedHabits}/{HABITS.length} complete</span>
              </div>
              <div className="laag-mobile-focus-content">
                <span className="laag-mobile-focus-marker" aria-hidden="true">
                  {nextHabit ? '→' : '✓'}
                </span>
                <div className="laag-mobile-focus-copy">
                  <strong>{nextHabit ? nextHabit.title : 'All habits done for today'}</strong>
                  <span>{nextHabit ? 'One small step at a time' : 'Great work keeping your momentum'}</span>
                </div>
                <Link to="/habits" className="laag-mobile-focus-link" aria-label="Open habits">
                  →
                </Link>
              </div>
            </section>

            <section className="laag-overview-grid" aria-label="Your guilds and habits">
              <article className="laag-overview-card laag-guild-overview">
                <div className="laag-card-heading-row">
                  <div>
                    <span className="laag-card-kicker">Grow together</span>
                    <h2>Your Guilds</h2>
                  </div>
                  <span className="laag-slot-count">{GUILDS.length} / 2</span>
                </div>

                <div className="laag-guild-preview-list">
                  {GUILDS.map((guild, index) => (
                    <div className="laag-guild-preview" key={guild.id}>
                      <span className={`laag-guild-symbol symbol-${index + 1}`} aria-hidden="true">
                        {index === 0 ? '✦' : '◈'}
                      </span>
                      <div className="laag-preview-copy">
                        <strong>{guild.name}</strong>
                        <span>{guild.xp} Guild XP</span>
                      </div>
                      <Link
                        to="/guilds"
                        className="laag-row-arrow"
                        aria-label={`Open ${guild.name}`}
                      >
                        →
                      </Link>
                    </div>
                  ))}
                </div>

                <Link to="/guilds" className="laag-text-link">
                  View guilds <span aria-hidden="true">→</span>
                </Link>
              </article>

              <article className="laag-overview-card laag-habits-overview">
                <div className="laag-card-heading-row">
                  <div>
                    <span className="laag-card-kicker">One step at a time</span>
                    <h2>Today’s Habits</h2>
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
                        {habit.status === 'done' || habit.status === 'avoided' ? '✓' : ''}
                      </span>
                      <div className="laag-preview-copy">
                        <strong>{habit.title}</strong>
                        <span>{habit.status === 'done' ? 'Done' : habit.status === 'avoided' ? 'Avoided' : habit.status === 'partial' ? 'Partial' : habit.status === 'missed' ? 'Missed' : habit.status === 'slipped' ? 'Slipped' : habit.status === 'relapsed' ? 'Relapsed' : 'Next up'}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <Link to="/habits" className="laag-text-link">
                  Open habits <span aria-hidden="true">→</span>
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
                    {item.unlocked ? '✦' : '·'}
                  </span>
                  <div>
                    <strong>{item.title}</strong>
                    <span>{item.unlocked ? 'Unlocked' : 'Keep building toward it'}</span>
                  </div>
                </div>
              ))}
            </div>

            <Link to="/achievements" className="laag-achievements-link">
              See all achievements <span aria-hidden="true">↗</span>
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
        <Link to="/guilds" className="laag-mobile-link">
          <AppSectionIcon name="guilds" className="laag-mobile-nav-icon" />
          <span>Guilds</span>
        </Link>
        <Link to="/achievements" className="laag-mobile-link">
          <AppSectionIcon name="achievements" className="laag-mobile-nav-icon" />
          <span>Achievements</span>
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
            <button type="button" className="laag-welcome-close" onClick={dismissWelcome} aria-label="Close welcome guide">×</button>
            <span className="laag-welcome-eyebrow">WELCOME TO SORNELO</span>
            <h2 id="laag-welcome-title">Turn small actions into real progress.</h2>
            <p id="laag-welcome-description" className="laag-welcome-description">
              Hey, {PLAYER.name}. Sornelo helps you build habits around the life you want, track each check-in, and earn XP as your consistency grows.
            </p>

            <div className="laag-welcome-features">
              <article>
                <span className="laag-welcome-number">01</span>
                <h3>Personal habits</h3>
                <p>Choose a small daily action and keep an honest record of how it goes.</p>
              </article>
              <article>
                <span className="laag-welcome-number">02</span>
                <h3>Guilds</h3>
                <p>Create or join a team to build shared habits and encourage each other.</p>
              </article>
              <article>
                <span className="laag-welcome-number">03</span>
                <h3>Achievements &amp; skills</h3>
                <p>See the milestones and skills your effort helps you grow.</p>
              </article>
            </div>

            {!hasAnyHabits && (
              <aside className="laag-welcome-first-step">
                <span>YOUR FIRST STEP</span>
                <p>{firstStepSuggestion} Keep it small enough to do on an ordinary day.</p>
              </aside>
            )}

            <div className="laag-welcome-actions">
              <button type="button" className="laag-welcome-primary" onClick={startFirstHabit}>Pick my first habit</button>
              <button type="button" className="laag-welcome-secondary" onClick={dismissWelcome}>Explore my dashboard</button>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
