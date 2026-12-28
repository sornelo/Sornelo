import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiRequest, clearApiCache } from './api';
import './LogoutButton.css';

export default function LogoutButton({ className = '' }) {
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    setErrorMessage('');

    try {
      await apiRequest('/api/logout', { method: 'POST' });
    } catch (error) {
      if (error.status !== 401) {
        setErrorMessage(error.message || 'Could not log out. Please try again.');
        setIsLoggingOut(false);
        return;
      }
    }

    clearApiCache();
    window.sessionStorage.removeItem('player');
    window.localStorage.removeItem('player');
    navigate('/login', { replace: true });
  };

  return (
    <span className="davrilo-logout-control">
      <button
        type="button"
        className={`davrilo-logout-button${className ? ` ${className}` : ''}`}
        onClick={handleLogout}
        disabled={isLoggingOut}
        aria-label={isLoggingOut ? 'Logging out' : 'Log out'}
      >
        {isLoggingOut ? 'Logging out' : 'Log out'}
      </button>
      {errorMessage && <span className="davrilo-logout-error" role="alert">{errorMessage}</span>}
    </span>
  );
}
