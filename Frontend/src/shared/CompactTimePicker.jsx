import React, { useEffect, useRef, useState } from 'react';
import './CompactTimePicker.css';

function parseTime(value) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(value || '')) return { hour: '9', minute: '00', period: 'AM' };
  const [hourText, minute] = value.split(':');
  const hour24 = Number(hourText);
  return {
    hour: String(hour24 % 12 || 12),
    minute,
    period: hour24 >= 12 ? 'PM' : 'AM',
  };
}

function toTimeValue(hourText, minuteText, period) {
  const hour = Number(hourText);
  const minute = Number(minuteText);
  if (!hourText || !minuteText || hour < 1 || hour > 12 || minute < 0 || minute > 59) return '';
  const hour24 = (hour % 12) + (period === 'PM' ? 12 : 0);
  return `${String(hour24).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

function formatTime(value) {
  if (!value) return '';
  const [hourText, minute] = value.split(':');
  const hour24 = Number(hourText);
  return `${hour24 % 12 || 12}:${minute} ${hour24 >= 12 ? 'PM' : 'AM'}`;
}

export default function CompactTimePicker({ id, value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const [parts, setParts] = useState(() => parseTime(value));
  const pickerRef = useRef(null);
  const triggerRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const closeOnOutsidePointer = (event) => {
      if (!pickerRef.current?.contains(event.target)) setIsOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setIsOpen(false);
      triggerRef.current?.focus();
    };

    document.addEventListener('pointerdown', closeOnOutsidePointer);
    document.addEventListener('keydown', closeOnEscape);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
      document.removeEventListener('keydown', closeOnEscape);
    };
  }, [isOpen]);

  const updateTime = (nextParts) => {
    setParts(nextParts);
    const nextValue = toTimeValue(nextParts.hour, nextParts.minute, nextParts.period);
    if (nextValue) onChange(nextValue);
  };

  const openPicker = () => {
    setParts(parseTime(value));
    setIsOpen(true);
  };

  const clearTime = () => {
    onChange('');
    setParts(parseTime(''));
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  const finishPicking = () => {
    const nextValue = toTimeValue(parts.hour, parts.minute, parts.period);
    if (nextValue) onChange(nextValue);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div className="davrilo-compact-time-picker" ref={pickerRef}>
      <button
        ref={triggerRef}
        className="davrilo-compact-time-trigger"
        id={id}
        type="button"
        aria-label={value ? `Target time ${formatTime(value)}` : 'Choose target time'}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={`${id}-panel`}
        onClick={() => (isOpen ? finishPicking() : openPicker())}
      >
        <span className="davrilo-compact-time-clock" aria-hidden="true">&#9716;</span>
        <span>{value ? formatTime(value) : 'Choose a time'}</span>
        <span className="davrilo-compact-time-chevron" aria-hidden="true" />
      </button>
      {isOpen && (
        <div className="davrilo-compact-time-panel" id={`${id}-panel`} role="dialog" aria-label="Choose target time">
          <div className="davrilo-compact-time-panel-heading">
            <strong>Target time</strong>
            {value && <button type="button" onClick={clearTime}>Clear</button>}
          </div>
          <div className="davrilo-compact-time-inputs">
            <label>
              <span>Hour</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={parts.hour}
                aria-label="Hour"
                onFocus={(event) => event.currentTarget.select()}
                onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault(); }}
                onChange={(event) => updateTime({ ...parts, hour: event.target.value.replace(/\D/g, '').slice(0, 2) })}
              />
            </label>
            <label>
              <span>Minute</span>
              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                value={parts.minute}
                aria-label="Minute"
                onFocus={(event) => event.currentTarget.select()}
                onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault(); }}
                onChange={(event) => updateTime({ ...parts, minute: event.target.value.replace(/\D/g, '').slice(0, 2) })}
              />
            </label>
            <div className="davrilo-compact-time-period" role="group" aria-label="AM or PM">
              {['AM', 'PM'].map((period) => (
                <button
                  key={period}
                  type="button"
                  aria-pressed={parts.period === period}
                  onClick={() => updateTime({ ...parts, period })}
                >
                  {period}
                </button>
              ))}
            </div>
          </div>
          <div className="davrilo-compact-time-actions">
            <span>{formatTime(toTimeValue(parts.hour, parts.minute, parts.period)) || 'Enter a valid time'}</span>
            <button type="button" onClick={finishPicking}>Done</button>
          </div>
        </div>
      )}
    </div>
  );
}
