import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import './stylesheet/LandingPage.css';
import SorneLoText from '../../shared/brand/SorneLoText';

const SAMPLE_MISSIONS = [
  {
    id: 1,
    title: 'Complete 90-min deep study block',
    category: 'Learning',
    xp: 120,
    completed: true,
  },
  {
    id: 2,
    title: 'Finish 40-min strength & mobility session',
    category: 'Health',
    xp: 90,
    completed: false,
  },
  {
    id: 3,
    title: 'Ship API endpoint with tests & commit',
    category: 'Career',
    xp: 150,
    completed: false,
  },
];

const SYSTEM_STEPS = [
  {
    step: '01',
    title: 'Accept Real Missions',
    description:
      'Set concrete tasks across Learning, Health, Productivity, Creativity, Personal Development, or Career with clear difficulty and deadlines.',
  },
  {
    step: '02',
    title: 'Execute & Verify',
    description:
      'Complete work in the real world—not inside endless feeds. Higher-value missions support proof so XP stays earned and meaningful.',
  },
  {
    step: '03',
    title: 'Level Up & Build Skills',
    description:
      'Earn balanced XP, unlock milestone achievements, track real skill progression, and stay accountable inside up to two guilds.',
  },
];

const PILLARS = [
  {
    tag: 'Missions & XP',
    title: 'Structured Execution',
    description:
      'Difficulty scales XP rewards fairly so meaningful effort counts without letting repetitive filler inflate your rank.',
    points: [
      'Custom missions with category, difficulty, and deadline',
      'Fast daily habits that keep momentum without busywork',
      'Clear XP bar and level progression visibility',
    ],
  },
  {
    tag: 'Skills & Achievements',
    title: 'Proof Over Points',
    description:
      'Connect real-world tasks and project links to skills so your profile reflects actual capability over time.',
    points: [
      'Track skill levels, descriptions, and related missions',
      'Attach project or work links to demonstrate progress',
      'Earn milestone achievements for real consistency',
    ],
  },
  {
    tag: 'Guilds & Accountability',
    title: 'Focused Small Groups',
    description:
      'Join up to two guilds for shared momentum and leaderboards—with isolated guild XP so every group tracks its own score.',
    points: [
      'Maximum of 2 active guilds per player',
      'Separate XP pools: Guild A actions never boost Guild B',
      'Compare progress with peers without toxic noise',
    ],
  },
];

export default function MainPage() {
  const [missions, setMissions] = useState(SAMPLE_MISSIONS);

  const baseXp = 1420;
  const earnedPreviewXp = missions.reduce(
    (sum, item) => (item.completed ? sum + item.xp : sum),
    0
  );
  const totalXp = baseXp + earnedPreviewXp;
  const xpPerLevel = 300;
  const level = Math.floor(totalXp / xpPerLevel) + 1;
  const xpInLevel = totalXp % xpPerLevel;
  const progressPercent = Math.round((xpInLevel / xpPerLevel) * 100);
  const completedCount = missions.filter((m) => m.completed).length;

  const toggleMission = (id) => {
    setMissions((prev) =>
      prev.map((mission) =>
        mission.id === id ? { ...mission, completed: !mission.completed } : mission
      )
    );
  };

  return (
    <div className="laag-page">
      {/* Top Navigation */}
      <header className="laag-nav">
        <div className="laag-container laag-nav-inner">
          <a href="#top" className="laag-brand">
            <img className="laag-brand-mark" src="/logo.png" alt="" />
            <span className="laag-brand-wordmark" aria-label="Sornelo">
              <SorneLoText />
            </span>
          </a>

          <nav className="laag-nav-links" aria-label="Primary navigation">
            <a href="#how-it-works">How It Works</a>
            <a href="#progression">Progression</a>
            <a href="#guilds">Guilds</a>
          </nav>

          <div className="laag-nav-actions">
            <Link to="/login" className="laag-nav-login" aria-label="Log in">
              Login
            </Link>
            <Link to="/signup" className="laag-btn-primary laag-nav-btn">
              Join Sornelo
            </Link>
          </div>
        </div>
      </header>

      {/* Hero + Interactive Dashboard Preview */}
      <main id="top">
        <section className="laag-hero">
          <div className="laag-container laag-hero-grid">
            <div>
              <div className="laag-eyebrow">
                <span className="laag-eyebrow-dot" />
                Real-World Progression System
              </div>

              <h1 className="laag-hero-title">
                Now you can
                <span>play your life.</span>
              </h1>

              <p className="laag-hero-copy">
                Turn your real-world goal into a mission. Earn XP, develop skill,
                build consistency, and become a better version of yourself.
              </p>

              <div className="laag-hero-highlights" aria-label="What you can build">
                <span>Missions</span>
                <span>XP</span>
                <span>Skills</span>
                <span>Guilds</span>
              </div>

              <div className="laag-hero-cta-row">
                <Link to="/signup" className="laag-btn-primary">
                  Join Sornelo
                </Link>
                <Link to="/login" className="laag-btn-secondary">
                  Login
                </Link>
              </div>

              <p className="laag-mobile-login">
                Already playing? <Link to="/login">Log in</Link>
              </p>

              <aside className="laag-mobile-preview" aria-label="Sample mission and level progress">
                <div className="laag-mobile-preview-top">
                  <span>Today's mission</span>
                  <span className="laag-mobile-preview-xp">+60 XP</span>
                </div>
                <strong>Read for 30 minutes</strong>
                <div className="laag-mobile-preview-level">
                  <span>Level {String(level).padStart(2, '0')}</span>
                  <span>Next level</span>
                </div>
                <div className="laag-mobile-preview-track" aria-hidden="true">
                  <span style={{ width: `${progressPercent}%` }} />
                </div>
              </aside>

              <div className="laag-philosophy-bar">
                <strong>Your competition is who you were yesterday.</strong>
                <span>Use the app to plan and log—win in the real world.</span>
              </div>
            </div>

            {/* Interactive Dashboard Preview */}
            <aside className="laag-hud-card" aria-label="Player dashboard preview">
              <div className="laag-hud-top">
                <div className="laag-player-meta">
                  <div className="laag-player-avatar">P1</div>
                  <div>
                    <div className="laag-player-name">Player Preview</div>
                    <div className="laag-player-sub">
                      Click missions below to preview XP flow
                    </div>
                  </div>
                </div>
                <div className="laag-level-pill">LVL {String(level).padStart(2, '0')}</div>
              </div>

              <div className="laag-xp-row">
                <span className="laag-xp-label">Level Progress</span>
                <span className="laag-xp-value">
                  {xpInLevel} / {xpPerLevel} XP ({progressPercent}%)
                </span>
              </div>
              <div className="laag-xp-bar" role="progressbar" aria-label="Preview progress to next level" aria-valuemin="0" aria-valuemax={xpPerLevel} aria-valuenow={xpInLevel}>
                <div
                  className="laag-xp-fill"
                  style={{ width: `${progressPercent}%`, minWidth: progressPercent ? '4px' : 0 }}
                />
              </div>

              <div className="laag-hud-section-label">Active Missions (Sample)</div>
              <div className="laag-mission-list">
                {missions.map((mission) => (
                  <div
                    key={mission.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleMission(mission.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleMission(mission.id);
                      }
                    }}
                    className={`laag-mission-item ${
                      mission.completed ? 'is-done' : ''
                    }`}
                  >
                    <div className="laag-mission-left">
                      <span className="laag-mission-check">
                        {mission.completed ? '✓' : ''}
                      </span>
                      <div>
                        <div className="laag-mission-title">{mission.title}</div>
                        <div className="laag-mission-meta">{mission.category}</div>
                      </div>
                    </div>
                    <span className="laag-mission-xp">+{mission.xp} XP</span>
                  </div>
                ))}
              </div>

              <div className="laag-hud-footer">
                <div className="laag-hud-stat">
                  <div className="laag-hud-stat-num">
                    {completedCount}/{missions.length}
                  </div>
                  <div className="laag-hud-stat-label">Missions Done</div>
                </div>
                <div className="laag-hud-stat">
                  <div className="laag-hud-stat-num">4</div>
                  <div className="laag-hud-stat-label">Tracked Skills</div>
                </div>
                <div className="laag-hud-stat">
                  <div className="laag-hud-stat-num">1 / 2</div>
                  <div className="laag-hud-stat-label">Guilds Joined</div>
                </div>
              </div>
            </aside>
          </div>
        </section>

        {/* How The System Works */}
        <section id="how-it-works" className="laag-section">
          <div className="laag-container">
            <div className="laag-section-header">
              <div className="laag-eyebrow">How The System Works</div>
              <h2 className="laag-section-title">
                Built For Real Action, <span>Not Screen Time.</span>
              </h2>
              <p className="laag-section-desc">
                Open your missions, do the work offline, log meaningful completion,
                and track real growth over weeks and months.
              </p>
            </div>

            <div className="laag-steps-grid">
              {SYSTEM_STEPS.map((item) => (
                <article key={item.step} className="laag-step-card">
                  <div className="laag-step-num">{item.step}</div>
                  <h3 className="laag-step-title">{item.title}</h3>
                  <p className="laag-step-desc">{item.description}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Progression, Skills & Guilds */}
        <section id="progression" className="laag-section">
          <div className="laag-container">
            <div className="laag-section-header">
              <div className="laag-eyebrow">Core Mechanics</div>
              <h2 className="laag-section-title">
                Missions, Skills & <span>Accountability</span>
              </h2>
              <p className="laag-section-desc">
                Every system is designed to reward genuine progress and keep
                competition focused and fair.
              </p>
            </div>

            <div id="guilds" className="laag-pillars-grid">
              {PILLARS.map((pillar) => (
                <article key={pillar.title} className="laag-pillar-card">
                  <div>
                    <div className="laag-pillar-tag">{pillar.tag}</div>
                    <h3 className="laag-pillar-title">{pillar.title}</h3>
                    <p className="laag-pillar-desc">{pillar.description}</p>
                  </div>

                  <ul className="laag-pillar-list">
                    {pillar.points.map((pt) => (
                      <li key={pt}>{pt}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Closing Call To Action */}
        <section className="laag-final-cta">
          <div className="laag-container">
            <div className="laag-cta-box">
              <div>
                <h2 className="laag-cta-title">
                  Stop Just Existing.
                  <span>Start Progressing.</span>
                </h2>
              </div>

              <div className="laag-hero-cta-row" style={{ marginBottom: 0 }}>
                <Link to="/signup" className="laag-btn-primary">
                  Enter the Game
                </Link>
                <Link to="/login" className="laag-btn-secondary">
                  Player Login
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="laag-footer">
        <div className="laag-container laag-footer-inner">
          <div>SORNELO — Real-world progression system.</div>
          <div className="laag-footer-links">
            <Link to="/login">Login</Link>
            <Link to="/signup">Sign Up</Link>
            <Link to="/verify">Verification</Link>
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
