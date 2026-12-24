import React from 'react';
import '../stylesheet/CreateGuildForm.css';

export default function CreateGuildForm({ name, setName, error, onSubmit, onClose }) {
  return (
    <form className="sg-create-form" onSubmit={onSubmit}>
      <div className="sg-form-heading">
        <div><span className="sg-eyebrow">You will be the leader</span><h2>Create a guild</h2></div>
        <button className="sg-icon-button" type="button" onClick={onClose} aria-label="Close create guild form">×</button>
      </div>
      <label className="sg-field"><span>Guild name</span><input value={name} onChange={(event) => setName(event.target.value)} maxLength={36} placeholder="e.g. Steady Builders" autoFocus /></label>
      <p className="sg-form-hint">The name is locked after creation. A guild can have up to five players.</p>
      {error && <p className="sg-error" role="alert">{error}</p>}
      <div className="sg-form-actions"><button type="button" className="sg-secondary-button" onClick={onClose}>Cancel</button><button type="submit" className="sg-primary-button" disabled={!name.trim()}>Create guild</button></div>
    </form>
  );
}
