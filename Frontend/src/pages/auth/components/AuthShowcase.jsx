import React from "react";
import "./AuthShowcase.css";

const COPY = {
  login: {
    eyebrow: "PLAYER SYSTEM",
    title: "Your progress,\nready when you are.",
    description:
      "Pick up where you left off. Keep your missions, habits, skills, and guild progress moving forward.",
    progressLabel: "PLAYER LEVEL",
    progressValue: "07",
    progressPercent: 68,
    items: ["Real-world missions", "Skills that grow with practice", "Guild progress with your team"],
  },
  signup: {
    eyebrow: "START YOUR PLAYER PROFILE",
    title: "Make real life\nyour next level.",
    description:
      "Choose a focus, build steady habits, and turn the work you do every day into visible progress.",
    progressLabel: "YOUR FIRST STEP",
    progressValue: "01",
    progressPercent: 34,
    items: ["Set a starting focus", "Create habits that fit your day", "Earn XP as your skills improve"],
  },
};

export default function AuthShowcase({ variant }) {
  const content = COPY[variant] ?? COPY.login;

  return (
    <aside className={`auth-showcase auth-showcase--${variant}`} aria-label="About Sornelo">
      <div className="auth-showcase-orbit auth-showcase-orbit--one" aria-hidden="true" />
      <div className="auth-showcase-orbit auth-showcase-orbit--two" aria-hidden="true" />

      <div className="auth-showcase-content">
        <div className="auth-showcase-eyebrow">
          <span />
          {content.eyebrow}
        </div>
        <h2>{content.title}</h2>
        <p className="auth-showcase-description">{content.description}</p>

        <div className="auth-showcase-progress">
          <div className="auth-showcase-progress-top">
            <span>{content.progressLabel}</span>
            <strong>{content.progressValue}</strong>
          </div>
          <div className="auth-showcase-progress-track" aria-hidden="true">
            <span style={{ width: `${content.progressPercent}%` }} />
          </div>
          <span className="auth-showcase-progress-note">A little progress adds up.</span>
        </div>

        <ul className="auth-showcase-list">
          {content.items.map((item) => (
            <li key={item}><span aria-hidden="true">✓</span>{item}</li>
          ))}
        </ul>
      </div>
    </aside>
  );
}
