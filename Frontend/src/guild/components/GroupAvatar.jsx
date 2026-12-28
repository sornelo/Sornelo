import React from 'react';
import '../stylesheet/GroupAvatar.css';

export const GROUP_AVATAR_OPTIONS = [
  { id: 'orbit', label: 'Orbit' },
  { id: 'ember', label: 'Ember' },
  { id: 'grove', label: 'Grove' },
  { id: 'summit', label: 'Summit' },
  { id: 'tide', label: 'Tide' },
];

const MARKS = {
  orbit: <><circle cx="32" cy="32" r="15" /><ellipse cx="32" cy="32" rx="26" ry="10" transform="rotate(-28 32 32)" /><path d="m32 22 2.6 6.6 6.4 2.4-6.4 2.6-2.6 6.4-2.4-6.4-6.6-2.6 6.6-2.4L32 22Z" /><circle cx="51" cy="13" r="2.5" /></>,
  ember: <><path d="M33 7c2 9-4 12-1 18 2-4 6-6 8-11 8 7 14 14 14 23a22 22 0 1 1-44 0c0-9 5-17 15-25-1 9 2 12 4 14 3-5 3-11 4-19Z" /><path d="M32 34c5 5 7 8 7 12a7 7 0 0 1-14 0c0-4 2-7 7-12Z" /></>,
  grove: <><path d="M32 54V30" /><path d="M31 35C17 35 12 26 13 13c13-1 23 4 23 18M33 29c0-13 8-21 21-21 1 13-5 23-21 23M31 45c-11 0-17-6-17-16 11-1 19 4 19 15" /><path d="M24 48c2-7 5-11 10-15M39 24l-6 8M28 29l5 7" /></>,
  summit: <><path d="m7 49 16-25 9 13 7-11 18 23H7Z" /><path d="m17 34 6-10 6 9-4-2-3 4-2-3-3 2ZM34 34l5-8 5 8-3-2-2 3-2-3-3 2Z" /><path d="M13 55h38" /></>,
  tide: <><circle cx="43" cy="20" r="8" /><path d="M9 38c6 0 6-5 12-5s6 5 12 5 6-5 12-5 6 5 12 5M9 49c6 0 6-5 12-5s6 5 12 5 6-5 12-5 6 5 12 5" /><path d="m16 22 2-5m8 5 2-5" /></>,
};

export default function GroupAvatar({ variant = 'orbit', className = '' }) {
  const selected = GROUP_AVATAR_OPTIONS.some((option) => option.id === variant) ? variant : 'orbit';
  return (
    <span className={`davrilo-group-avatar-art is-${selected} ${className}`.trim()} aria-hidden="true">
      <svg viewBox="0 0 64 64" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {MARKS[selected]}
      </svg>
    </span>
  );
}
