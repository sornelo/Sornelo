import React from 'react';
import './ProfilePhotoPlaceholder.css';

export default function ProfilePhotoPlaceholder({ name = 'player', className = '' }) {
  return (
    <span className={`sornelo-photo-placeholder ${className}`.trim()} role="img" aria-label={`${name}'s profile photo placeholder`}>
      <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
        <circle cx="24" cy="17" r="8" />
        <path d="M9 41c1.5-8.3 6.5-12.5 15-12.5S37.5 32.7 39 41" />
      </svg>
    </span>
  );
}
