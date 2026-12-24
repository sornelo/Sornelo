import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, getCachedApiData } from '../../shared/api';
import AppSectionIcon from '../../shared/AppSectionIcon';
import ConfirmActionDialog from '../../shared/ConfirmActionDialog';
import PageSkeleton from '../../shared/PageSkeleton';
import './stylesheet/AchievementsSkills.css';

const BADGE_RULES = [
  {
    id: 'guild',
    icon: 'guild',
    title: 'Join a Guild',
    description: 'Join a guild to earn a badge for your player profile.',
    badge: 'Guild badge',
    detail: 'Awarded after joining your first guild.',
    progress: 'First guild joined',
    progressValue: 100,
    unlocked: true,
  },
  {
    id: 'active',
    icon: 'active',
    title: 'Keep showing up',
    description: 'Build a daily login streak and earn an Active badge at each milestone.',
    badge: 'Active badge',
    detail: 'Current streak: 0 days',
    progress: '0 day streak',
    milestones: ['1 week', '1 month', '2 months', '3 months'],
  },
  {
    id: 'friend',
    icon: 'friend',
    title: 'Invite a friend',
    description: 'Invite a verified Sornelo player to a guild you lead. They earn the Guild badge when they accept.',
    badge: 'Friendly badge',
    detail: 'Create a guild or invite from a guild you lead. Your friend gets the Guild badge and you get Friendly after they accept.',
    progress: '0 / 1 friends',
  },
];

function BadgeIcon({ name }) {
  const shapes = {
    guild: <><path d="m12 3 2.2 5 5.4.5-4.1 3.5 1.2 5.3-4.7-2.8-4.7 2.8 1.2-5.3-4.1-3.5 5.4-.5L12 3Z" /></>,
    active: <><path d="M13.2 2.8 6.8 13h4.7l-.7 8.2L17.2 11h-4.7l.7-8.2Z" /></>,
    friend: <><circle cx="9" cy="8" r="3" /><circle cx="17" cy="9" r="2.5" /><path d="M3.5 19c.6-3.2 2.5-5 5.5-5s4.9 1.8 5.5 5M14 14.5c3.6-.7 6 1 6.5 4.5" /></>,
  };

  return (
    <span className={`sornelo-as-badge-icon is-${name}`} aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">{shapes[name]}</svg>
    </span>
  );
}

export default function AchievementsSkills() {
  const cachedSkills = getCachedApiData('/api/skills');
  const cachedAchievements = getCachedApiData('/api/personal-achievements');
  const cachedBadges = getCachedApiData('/api/badges');
  const [skills, setSkills] = useState(cachedSkills?.skills || []);
  const [customAchievements, setCustomAchievements] = useState(cachedAchievements?.achievements || []);
  const [badgeStatus, setBadgeStatus] = useState(Object.fromEntries((cachedBadges?.badges || []).map((badge) => [badge.id, badge])));
  const [isLoading, setIsLoading] = useState(!cachedSkills || !cachedAchievements || !cachedBadges);
  const [errorMessage, setErrorMessage] = useState('');
  const [mobileSection, setMobileSection] = useState('skills');
  const [showSkillForm, setShowSkillForm] = useState(false);
  const [showAchievementForm, setShowAchievementForm] = useState(false);
  const [skillName, setSkillName] = useState('');
  const [skillCategory, setSkillCategory] = useState('Personal');
  const [achievementTitle, setAchievementTitle] = useState('');
  const [achievementCondition, setAchievementCondition] = useState('');
  const [deletingSkillIds, setDeletingSkillIds] = useState(() => new Set());
  const [deletingAchievementIds, setDeletingAchievementIds] = useState(() => new Set());
  const [pendingDeletion, setPendingDeletion] = useState(null);

  const badges = BADGE_RULES.map((rule) => ({
    ...rule,
    ...(badgeStatus[rule.id] || {}),
    unlocked: badgeStatus[rule.id]?.unlocked ?? false,
  }));

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest('/api/skills'),
      apiRequest('/api/personal-achievements'),
      apiRequest('/api/badges'),
    ])
      .then(([skillData, achievementData, badgeData]) => {
        if (!active) return;
        setSkills(skillData.skills || []);
        setCustomAchievements(achievementData.achievements || []);
        setBadgeStatus(Object.fromEntries((badgeData.badges || []).map((badge) => [badge.id, badge])));
      })
      .catch((error) => {
        if (active) setErrorMessage(error.message);
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  if (isLoading) return <PageSkeleton label="Loading your skills and achievements" />;

  const addSkill = async (event) => {
    event.preventDefault();
    const name = skillName.trim();
    if (!name) return;
    setErrorMessage('');
    try {
      const { skill } = await apiRequest('/api/skills', {
        method: 'POST',
        body: { name, category: skillCategory },
      });
      setSkills((previous) => [...previous, skill]);
      setSkillName('');
      setSkillCategory('Personal');
      setShowSkillForm(false);
    } catch (error) {
      setErrorMessage(error.message);
    }
  };

  const addAchievement = async (event) => {
    event.preventDefault();
    const title = achievementTitle.trim();
    if (!title) return;
    setErrorMessage('');
    try {
      const { achievement } = await apiRequest('/api/personal-achievements', {
        method: 'POST',
        body: { title, condition: achievementCondition.trim() },
      });
      setCustomAchievements((previous) => [achievement, ...previous]);
      setAchievementTitle('');
      setAchievementCondition('');
      setShowAchievementForm(false);
    } catch (error) {
      setErrorMessage(error.message);
    }
  };

  const requestSkillDeletion = (skill) => {
    setErrorMessage('');
    setPendingDeletion({ type: 'skill', item: skill });
  };

  const requestAchievementDeletion = (achievement) => {
    setErrorMessage('');
    setPendingDeletion({ type: 'achievement', item: achievement });
  };

  const confirmDeletion = async () => {
    if (!pendingDeletion) return;
    const { type, item } = pendingDeletion;
    const isSkill = type === 'skill';
    const setDeletingIds = isSkill ? setDeletingSkillIds : setDeletingAchievementIds;
    setDeletingIds((previous) => new Set(previous).add(item.id));
    try {
      const path = isSkill
        ? `/api/skills/${item.id}`
        : `/api/personal-achievements/${item.id}`;
      await apiRequest(path, { method: 'DELETE' });
      if (isSkill) {
        setSkills((previous) => previous.filter((skill) => skill.id !== item.id));
      } else {
        setCustomAchievements((previous) => previous.filter((achievement) => achievement.id !== item.id));
      }
      setPendingDeletion(null);
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setDeletingIds((previous) => {
        const next = new Set(previous);
        next.delete(item.id);
        return next;
      });
    }
  };

  const cancelDeletion = () => {
    setPendingDeletion(null);
    setErrorMessage('');
  };

  const logSkillPractice = async (skillId) => {
    setErrorMessage('');
    try {
      const result = await apiRequest(`/api/skills/${skillId}/practice`, { method: 'POST', body: {} });
      setSkills((previous) => previous.map((skill) => skill.id === skillId
        ? { ...skill, level: result.level, progress: result.progress }
        : skill));
    } catch (error) {
      setErrorMessage(error.message);
    }
  };

  return (
    <main className="sornelo-as-page">
      <div className="sornelo-as-container">
        <header className="sornelo-as-header">
          <Link to="/dashboard" className="sornelo-as-brand">SORNE<span>LO</span></Link>
          <nav className="sornelo-as-nav" aria-label="Main navigation">
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/habits">Personal habits</Link>
            <Link to="/guilds">Guilds</Link>
            <Link to="/achievements" className="is-current" aria-current="page">Achievements &amp; Skills</Link>
          </nav>
        </header>
        <section className="sornelo-as-content" aria-labelledby="sornelo-as-title">
          <div className="sornelo-as-page-heading">
            <div>
              <span className="sornelo-as-eyebrow">Your progress, made visible</span>
              <h1 id="sornelo-as-title">Achievements <span>&amp; Skills</span></h1>
              <p>Build your skills and mark the moments you earn.</p>
            </div>
          </div>

          {errorMessage && <p role="alert" className="sornelo-as-error">{errorMessage}</p>}

          <nav className="sornelo-as-mobile-sections" aria-label="Achievements and skills sections">
            {[
              ['skills', 'Skills'],
              ['custom', 'My achievements'],
              ['app', 'App badges'],
            ].map(([section, label]) => (
              <button
                key={section}
                type="button"
                className={mobileSection === section ? 'is-active' : ''}
                aria-pressed={mobileSection === section}
                onClick={() => setMobileSection(section)}
              >
                {label}
              </button>
            ))}
          </nav>

          <div className="sornelo-as-builder-grid">
            <section className={`sornelo-as-panel sornelo-as-skills-panel ${mobileSection === 'skills' ? 'is-mobile-active' : ''}`} aria-labelledby="sornelo-skills-title">
              <div className="sornelo-as-panel-heading">
                <div>
                  <span className="sornelo-as-section-label">Your growth</span>
                  <h2 id="sornelo-skills-title">Set skills</h2>
                </div>
                <button className="sornelo-as-add-button" type="button" onClick={() => setShowSkillForm((open) => !open)}>
                  <span aria-hidden="true">+</span> Add skill
                </button>
              </div>

              {showSkillForm && (
                <form className="sornelo-as-form" onSubmit={addSkill}>
                  <label>
                    <span>Skill name</span>
                    <input autoFocus value={skillName} onChange={(event) => setSkillName(event.target.value)} placeholder="e.g. Public speaking" maxLength={60} />
                  </label>
                  <label>
                    <span>Category</span>
                    <select value={skillCategory} onChange={(event) => setSkillCategory(event.target.value)}>
                      <option>Personal</option><option>Career</option><option>Learning</option><option>Health</option>
                    </select>
                  </label>
                  <div className="sornelo-as-form-actions">
                    <button className="sornelo-as-quiet-button" type="button" onClick={() => setShowSkillForm(false)}>Cancel</button>
                    <button className="sornelo-as-submit-button" type="submit" disabled={!skillName.trim()}>Set skill</button>
                  </div>
                </form>
              )}

              <div className="sornelo-as-skill-list">
                {skills.map((skill) => (
                  <article className="sornelo-as-skill-card" key={skill.id}>
                    <div className="sornelo-as-skill-topline">
                      <span className="sornelo-as-skill-category">{skill.category}</span>
                      <span className="sornelo-as-skill-level">Level {skill.level}</span>
                    </div>
                    <h3>{skill.name}</h3>
                    <div className="sornelo-as-skill-progress-copy"><span>Next level</span><span>{skill.progress}%</span></div>
                    <div className="sornelo-as-progress" role="progressbar" aria-label={`${skill.name} progress to next level`} aria-valuemin="0" aria-valuemax="100" aria-valuenow={skill.progress}>
                      <span style={{ width: `${skill.progress}%` }} />
                    </div>
                    <div className="sornelo-as-skill-actions">
                      <button
                        className="sornelo-as-practice-button"
                        type="button"
                        onClick={() => logSkillPractice(skill.id)}
                        aria-label={`Log practice for ${skill.name}; add 10 percent progress`}
                      >
                        + Log practice <span>(10%)</span>
                      </button>
                      <button
                        className="sornelo-as-delete-button"
                        type="button"
                        onClick={() => requestSkillDeletion(skill)}
                        disabled={deletingSkillIds.has(skill.id)}
                        aria-label={`Delete ${skill.name} skill`}
                      >
                        {deletingSkillIds.has(skill.id) ? 'Deleting...' : 'Delete'}
                      </button>
                    </div>
                  </article>
                ))}
                {!skills.length && <p className="sornelo-as-empty">Set a skill you want to build.</p>}
              </div>
            </section>

            <section className={`sornelo-as-panel sornelo-as-set-achievements ${mobileSection === 'custom' ? 'is-mobile-active' : ''}`} aria-labelledby="sornelo-set-achievements-title">
              <div className="sornelo-as-panel-heading">
                <div>
                  <span className="sornelo-as-section-label">Make a milestone</span>
                  <h2 id="sornelo-set-achievements-title">Set achievements</h2>
                </div>
                <button className="sornelo-as-add-button" type="button" onClick={() => setShowAchievementForm((open) => !open)}>
                  <span aria-hidden="true">+</span> Set achievement
                </button>
              </div>

              {showAchievementForm && (
                <form className="sornelo-as-form" onSubmit={addAchievement}>
                  <label>
                    <span>Achievement name</span>
                    <input autoFocus value={achievementTitle} onChange={(event) => setAchievementTitle(event.target.value)} placeholder="e.g. Finish my first book" maxLength={60} />
                  </label>
                  <label>
                    <span>What earns it?</span>
                    <input value={achievementCondition} onChange={(event) => setAchievementCondition(event.target.value)} placeholder="e.g. Read 20 pages every day for a week" maxLength={120} />
                  </label>
                  <div className="sornelo-as-form-actions">
                    <button className="sornelo-as-quiet-button" type="button" onClick={() => setShowAchievementForm(false)}>Cancel</button>
                    <button className="sornelo-as-submit-button" type="submit" disabled={!achievementTitle.trim()}>Set achievement</button>
                  </div>
                </form>
              )}

              <div className="sornelo-as-custom-list">
                {customAchievements.map((item) => (
                  <article className="sornelo-as-custom-card" key={item.id}>
                    <span className="sornelo-as-custom-mark" aria-hidden="true">&#10022;</span>
                    <div><h3>{item.title}</h3><p>{item.condition}</p></div>
                    <span className="sornelo-as-locked-pill">Set</span>
                    <button
                      className="sornelo-as-delete-button"
                      type="button"
                      onClick={() => requestAchievementDeletion(item)}
                      disabled={deletingAchievementIds.has(item.id)}
                      aria-label={`Delete ${item.title} achievement`}
                    >
                      {deletingAchievementIds.has(item.id) ? 'Deleting...' : 'Delete'}
                    </button>
                  </article>
                ))}
                {!customAchievements.length && !showAchievementForm && (
                  <div className="sornelo-as-custom-empty">
                    <span className="sornelo-as-empty-mark" aria-hidden="true">+</span>
                    <p>Set a personal achievement to mark a milestone that matters to you.</p>
                  </div>
                )}
              </div>
            </section>
          </div>

          <section className={`sornelo-as-app-achievements ${mobileSection === 'app' ? 'is-mobile-active' : ''}`} aria-labelledby="sornelo-app-achievements-title">
            <div className="sornelo-as-app-heading">
              <div>
                <span className="sornelo-as-eyebrow">Earned by showing up</span>
                <h2 id="sornelo-app-achievements-title">Achievements from this app</h2>
              </div>
              <span className="sornelo-as-app-count">{badges.length} badge paths</span>
            </div>

            <div className="sornelo-as-badge-grid">
              {badges.map((item) => (
                <article className={`sornelo-as-badge-card ${item.unlocked ? 'is-earned' : ''}`} key={item.id}>
                  <div className="sornelo-as-badge-card-top">
                    <BadgeIcon name={item.icon} />
                    <span className="sornelo-as-locked-pill">{item.unlocked ? 'Earned' : 'In progress'}</span>
                  </div>
                  <h3>{item.title}</h3>
                  <p className="sornelo-as-badge-description">{item.description}</p>
                  <div className="sornelo-as-badge-reward">
                    <span>Reward</span>
                    <strong>{item.badge}</strong>
                  </div>
                  <p className="sornelo-as-badge-detail">{item.detail}</p>
                  {item.id === 'friend' && !item.unlocked && (
                    <Link className="sornelo-as-invite-friend-link" to="/guilds">Go to Guilds to invite a friend</Link>
                  )}
                  {item.milestones ? (
                    <div className="sornelo-as-streak-milestones" aria-label="Active badge streak milestones">
                      {item.milestones.map((milestone) => <span key={milestone}>{milestone}</span>)}
                    </div>
                  ) : (
                    <div className="sornelo-as-badge-progress">
                      <span>{item.progress}</span>
                      <div className="sornelo-as-progress" aria-hidden="true"><span style={{ width: `${item.progressValue || 0}%` }} /></div>
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        </section>
      </div>
      <nav className="sornelo-as-mobile-nav" aria-label="App sections">
        <Link to="/dashboard" className="sornelo-as-mobile-link"><AppSectionIcon name="dashboard" className="sornelo-as-mobile-icon" /><span>Dashboard</span></Link>
        <Link to="/habits" className="sornelo-as-mobile-link"><AppSectionIcon name="habits" className="sornelo-as-mobile-icon" /><span>Habits</span></Link>
        <Link to="/guilds" className="sornelo-as-mobile-link"><AppSectionIcon name="guilds" className="sornelo-as-mobile-icon" /><span>Guilds</span></Link>
        <Link to="/achievements" className="sornelo-as-mobile-link is-current" aria-current="page"><AppSectionIcon name="achievements" className="sornelo-as-mobile-icon" /><span>Achievements</span></Link>
      </nav>
      {pendingDeletion && (
        <ConfirmActionDialog
          eyebrow={pendingDeletion.type === 'skill' ? 'Skills' : 'Personal achievements'}
          title={`Delete ${pendingDeletion.type === 'skill' ? 'skill' : 'achievement'}?`}
          message={`"${pendingDeletion.item.name || pendingDeletion.item.title}" will be removed from your list.`}
          confirmText="Delete"
          cancelText="Keep it"
          errorMessage={errorMessage}
          isPending={pendingDeletion.type === 'skill'
            ? deletingSkillIds.has(pendingDeletion.item.id)
            : deletingAchievementIds.has(pendingDeletion.item.id)}
          onCancel={cancelDeletion}
          onConfirm={confirmDeletion}
        />
      )}
    </main>
  );
}
