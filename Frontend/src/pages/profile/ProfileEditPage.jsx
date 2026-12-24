import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { apiRequest, clearApiCache, getCachedApiData } from '../../shared/api';
import LogoutButton from '../../shared/LogoutButton';
import PageSkeleton from '../../shared/PageSkeleton';
import { DashboardAvatar } from '../dashboard/Dashboard';
import './ProfileEditPage.css';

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
      context.drawImage(image, (size - width) / 2, (size - height) * (verticalPosition / 100), width, height);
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

export default function ProfileEditPage() {
  const signedInPlayer = useOutletContext();
  const navigate = useNavigate();
  const cachedDashboard = getCachedApiData('/api/dashboard');
  const [username, setUsername] = useState(cachedDashboard?.player?.username || signedInPlayer.username || '');
  const [usernameDraft, setUsernameDraft] = useState(cachedDashboard?.player?.username || signedInPlayer.username || '');
  const [avatarStyle, setAvatarStyle] = useState(cachedDashboard?.player?.avatar || signedInPlayer.avatarStyle || 'girl');
  const [profilePhoto, setProfilePhoto] = useState(cachedDashboard?.player?.profilePhoto || '');
  const [photoDraft, setPhotoDraft] = useState('');
  const [photoVerticalPosition, setPhotoVerticalPosition] = useState(50);
  const [loading, setLoading] = useState(!cachedDashboard);
  const [isSavingUsername, setIsSavingUsername] = useState(false);
  const [isSavingAvatar, setIsSavingAvatar] = useState(false);
  const [isSavingPhoto, setIsSavingPhoto] = useState(false);
  const [isRemovingPhoto, setIsRemovingPhoto] = useState(false);
  const [deletionPassword, setDeletionPassword] = useState('');
  const [deletionConfirmation, setDeletionConfirmation] = useState('');
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const photoInput = useRef(null);

  useEffect(() => {
    let active = true;
    apiRequest('/api/dashboard')
      .then((data) => {
        if (!active) return;
        setUsername(data.player.username || '');
        setUsernameDraft(data.player.username || '');
        setAvatarStyle(data.player.avatar || 'girl');
        setProfilePhoto(data.player.profilePhoto || '');
      })
      .catch((error) => {
        if (active) setErrorMessage(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!photoDraft) return undefined;
    return () => URL.revokeObjectURL(photoDraft);
  }, [photoDraft]);

  const saveUsername = async (event) => {
    event.preventDefault();
    const nextUsername = usernameDraft.trim();
    if (!/^[A-Za-z0-9._]{2,64}$/.test(nextUsername)) {
      setErrorMessage('Use 2–64 letters, numbers, periods, and underscores only.');
      setStatusMessage('');
      return;
    }
    if (isSavingUsername || nextUsername === username) return;
    setIsSavingUsername(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const result = await apiRequest('/api/me/username', { method: 'PUT', body: { username: nextUsername } });
      setUsername(result.player.username);
      setUsernameDraft(result.player.username);
      setStatusMessage('Player name saved.');
      clearApiCache();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsSavingUsername(false);
    }
  };

  const chooseAvatar = async (nextAvatar) => {
    if (isSavingAvatar || nextAvatar === avatarStyle) return;
    setIsSavingAvatar(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const result = await apiRequest('/api/me/avatar', { method: 'PUT', body: { avatarStyle: nextAvatar } });
      setAvatarStyle(result.player.avatarStyle);
      setStatusMessage('Avatar saved.');
      clearApiCache();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsSavingAvatar(false);
    }
  };

  const selectPhoto = (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 2 * 1024 * 1024) {
      setErrorMessage('Choose a JPEG, PNG or WebP photo under 2 MB.');
      setStatusMessage('');
      return;
    }
    setErrorMessage('');
    setStatusMessage('');
    setPhotoVerticalPosition(50);
    setPhotoDraft(URL.createObjectURL(file));
  };

  const savePhoto = async () => {
    if (!photoDraft || isSavingPhoto) return;
    setIsSavingPhoto(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const profilePhotoData = await createEditedProfilePhoto(photoDraft, photoVerticalPosition);
      const result = await apiRequest('/api/me/profile-photo', { method: 'PUT', body: { profilePhoto: profilePhotoData } });
      setProfilePhoto(result.player.profilePhoto || '');
      setPhotoDraft('');
      setStatusMessage('Profile photo saved.');
      clearApiCache();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsSavingPhoto(false);
    }
  };

  const removePhoto = async () => {
    if (!profilePhoto || isRemovingPhoto) return;
    setIsRemovingPhoto(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      await apiRequest('/api/me/profile-photo', { method: 'PUT', body: { profilePhoto: null } });
      setProfilePhoto('');
      setStatusMessage('Profile photo removed.');
      clearApiCache();
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsRemovingPhoto(false);
    }
  };

  const deleteAccount = async (event) => {
    event.preventDefault();
    if (isDeletingAccount || deletionConfirmation !== 'DELETE') return;
    if (!window.confirm('Permanently delete your Sornelo account and associated data? This cannot be undone.')) return;
    setIsDeletingAccount(true);
    setErrorMessage('');
    setStatusMessage('');
    try {
      await apiRequest('/api/me', { method: 'DELETE', body: { password: deletionPassword } });
      clearApiCache();
      window.sessionStorage.removeItem('player');
      window.localStorage.removeItem('player');
      navigate('/account-deleted', { replace: true });
    } catch (error) {
      setErrorMessage(error.message);
      setIsDeletingAccount(false);
    }
  };

  if (loading) return <PageSkeleton label="Loading profile settings" />;

  return (
    <main className="laag-profile-edit-page">
      <header className="laag-edit-topbar">
        <Link to="/dashboard" className="laag-edit-brand">SORNE<span>LO</span></Link>
        <Link to="/dashboard" className="laag-edit-close" aria-label="Close profile editor and return to dashboard" title="Back to dashboard">×</Link>
      </header>

      <section className="laag-edit-panel" aria-labelledby="laag-edit-title">
        <div className="laag-edit-panel-heading">
          <div>
            <span className="laag-edit-eyebrow">YOUR PLAYER PROFILE</span>
            <h1 id="laag-edit-title">Edit profile</h1>
          </div>
          <Link to="/dashboard" className="laag-edit-back">Done</Link>
        </div>

        {errorMessage && <p className="laag-edit-feedback is-error" role="alert">{errorMessage}</p>}
        {statusMessage && <p className="laag-edit-feedback" role="status">{statusMessage}</p>}

        <section className="laag-edit-section" aria-labelledby="laag-edit-photo-title">
          <h2 id="laag-edit-photo-title">Profile photo</h2>
          <div className="laag-edit-photo-area">
            <div className="laag-edit-avatar" aria-label="Current profile photo">
              {photoDraft
                ? <img src={photoDraft} alt="Preview of the new profile photo" style={{ objectPosition: `center ${photoVerticalPosition}%` }} />
                : profilePhoto
                  ? <img src={profilePhoto} alt={`${username}'s profile`} />
                  : <DashboardAvatar gender={avatarStyle} name={username} />}
            </div>
            <div className="laag-edit-photo-actions">
              <input ref={photoInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={selectPhoto} aria-label="Choose a profile photo" />
              <button type="button" className="laag-edit-secondary" onClick={() => photoInput.current?.click()}>
                {profilePhoto ? 'Choose another photo' : 'Upload photo'}
              </button>
              {profilePhoto && <button type="button" className="laag-edit-text-button is-danger" onClick={removePhoto} disabled={isRemovingPhoto}>{isRemovingPhoto ? 'Removing…' : 'Remove photo'}</button>}
            </div>
            <div className="laag-edit-avatar-picker">
              <span>Or choose an avatar</span>
              <div>
                {['girl', 'boy'].map((option) => (
                  <button key={option} type="button" className={avatarStyle === option ? 'is-selected' : ''} aria-pressed={avatarStyle === option} disabled={isSavingAvatar} onClick={() => chooseAvatar(option)}>
                    {option === 'girl' ? 'Girl' : 'Boy'}
                  </button>
                ))}
              </div>
            </div>
            {photoDraft && (
              <div className="laag-edit-photo-crop">
                <label htmlFor="laag-edit-photo-position">Adjust photo position</label>
                <input id="laag-edit-photo-position" type="range" min="0" max="100" value={photoVerticalPosition} onChange={(event) => setPhotoVerticalPosition(Number(event.target.value))} />
                <div>
                  <button type="button" className="laag-edit-secondary" onClick={() => setPhotoDraft('')} disabled={isSavingPhoto}>Cancel</button>
                  <button type="button" className="laag-edit-primary" onClick={savePhoto} disabled={isSavingPhoto}>{isSavingPhoto ? 'Saving…' : 'Save photo'}</button>
                </div>
              </div>
            )}
          </div>
        </section>

        <form className="laag-edit-section laag-edit-name-section" onSubmit={saveUsername}>
          <label htmlFor="laag-edit-username">Player name</label>
          <div className="laag-edit-field">
            <input id="laag-edit-username" type="text" autoComplete="nickname" minLength={2} maxLength={64} pattern="[A-Za-z0-9._]{2,64}" value={usernameDraft} onChange={(event) => setUsernameDraft(event.target.value)} aria-describedby="laag-edit-username-help" required />
            <small id="laag-edit-username-help">Use 2–64 letters, numbers, periods, and underscores.</small>
          </div>
          <button type="submit" className="laag-edit-primary" disabled={isSavingUsername || usernameDraft.trim() === username}>{isSavingUsername ? 'Saving…' : 'Save'}</button>
        </form>

        <section className="laag-edit-section laag-edit-account-section" aria-label="Account actions">
          <h2>Account</h2>
          <LogoutButton />
        </section>

        <section className="laag-edit-danger-section" aria-labelledby="laag-delete-account-title">
          <div>
            <h2 id="laag-delete-account-title">Delete account</h2>
            <p>This permanently deletes your account, habits, progress, profile photo, sessions, and related records from the live database. Guild leadership moves to the earliest joined remaining member; an empty guild is deleted. Copies in backups may remain until the published retention period ends.</p>
          </div>
          <form onSubmit={deleteAccount} className="laag-edit-danger-form">
            <label htmlFor="laag-delete-password">Current password</label>
            <input id="laag-delete-password" type="password" autoComplete="current-password" minLength={8} maxLength={72} value={deletionPassword} onChange={(event) => setDeletionPassword(event.target.value)} required />
            <label htmlFor="laag-delete-confirmation">Type DELETE to confirm</label>
            <input id="laag-delete-confirmation" type="text" autoComplete="off" value={deletionConfirmation} onChange={(event) => setDeletionConfirmation(event.target.value)} required />
            <button type="submit" className="laag-edit-danger-button" disabled={isDeletingAccount || deletionPassword.length < 8 || deletionConfirmation !== 'DELETE'}>
              {isDeletingAccount ? 'Deleting account…' : 'Permanently delete account'}
            </button>
          </form>
        </section>
      </section>
    </main>
  );
}
