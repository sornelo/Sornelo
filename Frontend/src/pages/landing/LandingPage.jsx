import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import './stylesheet/LandingPage.css';
import DavriloWordmark from '../../shared/brand/DavriloWordmark';

const SAMPLE_HABITS = [
  {
    id: 1,
    title: 'Read for 10 minutes',
    category: 'Today',
    xp: 3,
    completed: true,
  },
  {
    id: 2,
    title: 'Take a short walk',
    category: 'Today',
    xp: 2,
    completed: false,
  },
  {
    id: 3,
    title: 'Plan tomorrow',
    category: 'Today',
    xp: 1,
    completed: false,
  },
];

const SYSTEM_STEPS = [
  {
    step: '01',
    title: 'Choose one small habit',
    description:
      'Start with a daily action that fits an ordinary day, such as reading, moving, or planning.',
  },
  {
    step: '02',
    title: 'Check in today',
    description:
      'Mark what you did, earn habit XP, and build a useful record of your consistency.',
  },
  {
    step: '03',
    title: 'Keep going together',
    description:
      'Review your week and join a small group when shared accountability helps.',
  },
];

const PILLARS = [
  {
    tag: 'Daily habits',
    title: 'Small steps add up',
    description:
      'Choose a few repeatable actions, check in honestly, and earn XP for completed habits.',
    points: [
      'Set a small daily habit with a clear check-in',
      'See your recent completions and missed days',
      'Earn XP based on each habit’s points',
    ],
  },
  {
    tag: 'Your progress',
    title: 'See your week clearly',
    description:
      'Use a real weekly recap to see completed habits, group check-ins, and days you showed up.',
    points: [
      'Track your seven most recent UTC days',
      'See personal and group actions separately',
      'Build login streaks and claim daily rewards',
    ],
  },
  {
    tag: 'Groups & Accountability',
    title: 'Focused small groups',
    description:
      'Join a small group to check in on shared habits and support each other.',
    points: [
      'Share group habits with members',
      'See who checked in today',
      'Encourage each other to keep going',
    ],
  },
];

export default function MainPage() {
  const [habits, setHabits] = useState(SAMPLE_HABITS);

  const earnedPreviewXp = habits.reduce(
    (sum, item) => (item.completed ? sum + item.xp : sum),
    0
  );
  const xpPerLevel = 300;
  const xpInLevel = earnedPreviewXp;
  const progressPercent = Math.round((xpInLevel / xpPerLevel) * 100);
  const completedCount = habits.filter((habit) => habit.completed).length;

  const toggleHabit = (id) => {
    setHabits((prev) =>
      prev.map((habit) =>
        habit.id === id ? { ...habit, completed: !habit.completed } : habit
      )
    );
  };

  return (
    <div className="laag-page">
      {/* Top Navigation */}
      <header className="laag-nav">
        <div className="laag-container laag-nav-inner">
          <a href="#top" className="laag-brand">
            <img className="laag-brand-mark" src="/davrilo-mark.png" alt="" />
            <span className="laag-brand-wordmark" aria-label="Davrilo">
              <DavriloWordmark />
            </span>
          </a>

          <nav className="laag-nav-links" aria-label="Primary navigation">
            <a href="#how-it-works">How It Works</a>
            <a href="#progression">Progression</a>
            <a href="#guilds">Groups</a>
          </nav>

          <div className="laag-nav-actions">
            <Link to="/login" className="laag-nav-login" aria-label="Log in">
              Login
            </Link>
            <Link to="/signup" className="laag-btn-primary laag-nav-btn">
              Join Davrilo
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
                Pick one small daily habit, check in when you do it, and build a rhythm that lasts. Earn XP and keep going with a group.
              </p>

              <div className="laag-hero-highlights" aria-label="What you can build">
                <span>Habits</span>
                <span>Streaks</span>
                <span>XP</span>
                <span>Groups</span>
              </div>

              <div className="laag-hero-cta-row">
                <Link to="/signup" className="laag-btn-primary">
                  Join Davrilo
                </Link>
                <Link to="/login" className="laag-btn-secondary">
                  Login
                </Link>
              </div>

              <p className="laag-mobile-login">
                Already playing? <Link to="/login">Log in</Link>
              </p>

              <aside className="laag-mobile-preview" aria-label="Sample habit and XP progress">
                <div className="laag-mobile-preview-top">
                  <span>Sample habit</span>
                  <span className="laag-mobile-preview-xp">+3 XP</span>
                </div>
                <strong>Read for 10 minutes</strong>
                <div className="laag-mobile-preview-level">
                  <span>Sample progress</span>
                  <span>{xpInLevel} / {xpPerLevel} XP</span>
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
                      Example only · try the habit check-ins
                    </div>
                  </div>
                </div>
                <div className="laag-level-pill">SAMPLE</div>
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

              <div className="laag-hud-section-label">Sample data · try the check-ins</div>
              <div className="laag-mission-list">
                {habits.map((habit) => (
                  <div
                    key={habit.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => toggleHabit(habit.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        toggleHabit(habit.id);
                      }
                    }}
                    className={`laag-mission-item ${
                      habit.completed ? 'is-done' : ''
                    }`}
                  >
                    <div className="laag-mission-left">
                      <span className="laag-mission-check">
                        {habit.completed ? '✓' : ''}
                      </span>
                      <div>
                        <div className="laag-mission-title">{habit.title}</div>
                        <div className="laag-mission-meta">{habit.category}</div>
                      </div>
                    </div>
                    <span className="laag-mission-xp">+{habit.xp} XP</span>
                  </div>
                ))}
              </div>

              <div className="laag-hud-footer">
                <div className="laag-hud-stat">
                  <div className="laag-hud-stat-num">
                    {completedCount}/{habits.length}
                  </div>
                  <div className="laag-hud-stat-label">Sample habits checked</div>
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
                Choose a small habit, check in after you do it, and see your progress over the week.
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

        {/* Habits and group accountability */}
        <section id="progression" className="laag-section">
          <div className="laag-container">
            <div className="laag-section-header">
              <div className="laag-eyebrow">Core Mechanics</div>
              <h2 className="laag-section-title">
                Habits, Progress & <span>Accountability</span>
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
          <div>DAVRILO — Real-world progression system.</div>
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
