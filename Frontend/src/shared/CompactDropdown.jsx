import React, { useEffect, useRef, useState } from 'react';
import './CompactDropdown.css';

function normalizeOption(option) {
  return typeof option === 'object' && option !== null
    ? option
    : { value: option, label: String(option) };
}

export default function CompactDropdown({ id, label, options, value, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);
  const triggerRef = useRef(null);
  const normalizedOptions = options.map(normalizeOption);
  const selected = normalizedOptions.find((option) => String(option.value) === String(value));

  useEffect(() => {
    if (!isOpen) return undefined;

    const closeOnOutsidePointer = (event) => {
      if (!dropdownRef.current?.contains(event.target)) setIsOpen(false);
    };
    const handleDropdownKeys = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
        triggerRef.current?.focus();
        return;
      }

      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      const optionButtons = [...(dropdownRef.current?.querySelectorAll('[role="option"]') || [])];
      if (!optionButtons.length) return;
      event.preventDefault();
      const currentIndex = optionButtons.indexOf(document.activeElement);
      let nextIndex = currentIndex;
      if (event.key === 'ArrowDown') nextIndex = currentIndex < 0 ? 0 : (currentIndex + 1) % optionButtons.length;
      if (event.key === 'ArrowUp') nextIndex = currentIndex < 0 ? optionButtons.length - 1 : (currentIndex - 1 + optionButtons.length) % optionButtons.length;
      if (event.key === 'Home') nextIndex = 0;
      if (event.key === 'End') nextIndex = optionButtons.length - 1;
      optionButtons[nextIndex]?.focus();
    };

    document.addEventListener('pointerdown', closeOnOutsidePointer);
    document.addEventListener('keydown', handleDropdownKeys);
    return () => {
      document.removeEventListener('pointerdown', closeOnOutsidePointer);
      document.removeEventListener('keydown', handleDropdownKeys);
    };
  }, [isOpen]);

  const selectOption = (option) => {
    onChange(option.value);
    setIsOpen(false);
    triggerRef.current?.focus();
  };

  return (
    <div className="sornelo-compact-dropdown" ref={dropdownRef}>
      <button
        ref={triggerRef}
        className="sornelo-compact-dropdown-trigger"
        id={id}
        type="button"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={`${id}-options`}
        onClick={() => setIsOpen((open) => !open)}
      >
        <span>{selected?.label ?? String(value)}</span>
        <span className="sornelo-compact-dropdown-chevron" aria-hidden="true" />
      </button>
      {isOpen && (
        <div
          className="sornelo-compact-dropdown-options"
          id={`${id}-options`}
          role="listbox"
          aria-label={label}
        >
          {normalizedOptions.map((option) => (
            <button
              className="sornelo-compact-dropdown-option"
              key={String(option.value)}
              type="button"
              role="option"
              aria-selected={String(value) === String(option.value)}
              onClick={() => selectOption(option)}
            >
              <span>{option.label}</span>
              {String(value) === String(option.value) && <span aria-hidden="true">&#10003;</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
