import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest, clearApiCache, getCachedApiData } from '../../shared/api';
import AppSectionIcon from '../../shared/AppSectionIcon';
import CompactDropdown from '../../shared/CompactDropdown';
import ConfirmActionDialog from '../../shared/ConfirmActionDialog';
import { useGuildInvitations } from '../../shared/GuildInvitationContext';
import PageSkeleton from '../../shared/PageSkeleton';
import './stylesheet/AchievementsSkills.css';

function formatRewardDate(value) {
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00.000Z`);
  return new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', timeZone: 'UTC' }).format(date);
}

const SKILL_CATEGORIES = ['Personal', 'Career', 'Learning', 'Health', 'Others'];

export default function AchievementsSkills() {
  const { invites } = useGuildInvitations();
  const pendingInviteCount = invites.length;
  const cachedSkills = getCachedApiData('/api/skills');
  const cachedBadges = getCachedApiData('/api/badges');
  const [skills, setSkills] = useState(cachedSkills?.skills || []);
  const [badgeStatus, setBadgeStatus] = useState(Object.fromEntries((cachedBadges?.badges || []).map((badge) => [badge.id, badge])));
  const [isLoading, setIsLoading] = useState(!cachedSkills || !cachedBadges);
  const [errorMessage, setErrorMessage] = useState('');
  const [statusMessage, setStatusMessage] = useState('');
  const [showSkillForm, setShowSkillForm] = useState(false);
  const [skillName, setSkillName] = useState('');
  const [skillCategory, setSkillCategory] = useState('Personal');
  const [deletingSkillIds, setDeletingSkillIds] = useState(() => new Set());
  const [pendingDeletion, setPendingDeletion] = useState(null);
  const [isClaimingLoginXp, setIsClaimingLoginXp] = useState('');

  const loginReward = badgeStatus.loginXp || { rewards: [] };
  const hasUnclaimedLoginXp = Number(badgeStatus.loginXp?.pendingXp || 0) > 0;

  useEffect(() => {
    let active = true;
    Promise.all([apiRequest('/api/skills'), apiRequest('/api/badges')])
      .then(([skillData, badgeData]) => {
        if (!active) return;
        setSkills(skillData.skills || []);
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

  if (isLoading) return <PageSkeleton label="Loading your skills and rewards" />;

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

  const requestSkillDeletion = (skill) => {
    setErrorMessage('');
    setPendingDeletion(skill);
  };

  const confirmDeletion = async () => {
    if (!pendingDeletion) return;
    const skill = pendingDeletion;
    setDeletingSkillIds((previous) => new Set(previous).add(skill.id));
    try {
      await apiRequest(`/api/skills/${skill.id}`, { method: 'DELETE' });
      setSkills((previous) => previous.filter((item) => item.id !== skill.id));
      setPendingDeletion(null);
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setDeletingSkillIds((previous) => {
        const next = new Set(previous);
        next.delete(skill.id);
        return next;
      });
    }
  };

  const cancelDeletion = () => {
    setPendingDeletion(null);
    setErrorMessage('');
  };

  const claimLoginXp = async (rewardDate) => {
    if (isClaimingLoginXp) return;
    const selectedReward = badgeStatus.loginXp?.rewards?.find((reward) => reward.date === rewardDate);
    if (!selectedReward) return;
    setIsClaimingLoginXp(rewardDate);
    setErrorMessage('');
    setStatusMessage('');
    try {
      const result = await apiRequest('/api/login-rewards/claim', { method: 'POST', body: { date: rewardDate } });
      clearApiCache();
      const remainingRewards = (badgeStatus.loginXp?.rewards || []).filter((reward) => reward.date !== rewardDate);
      const remainingXp = remainingRewards.reduce((total, reward) => total + Number(reward.totalXp || 0), 0);
      setBadgeStatus((current) => ({
        ...current,
        loginXp: {
          ...(current.loginXp || {}),
          claimAvailable: remainingRewards.length > 0,
          pendingDays: remainingRewards.length,
          pendingXp: remainingXp,
          rewards: remainingRewards,
          progress: remainingRewards.length ? `${remainingRewards.length} reward${remainingRewards.length === 1 ? '' : 's'} ready` : 'No unclaimed login XP',
        },
      }));
      window.dispatchEvent(new CustomEvent('sornelo:login-reward-claimed', {
        detail: {
          claimedXp: result.claimedXp,
          claimedDays: result.claimedDays,
          clearedXp: selectedReward.totalXp,
        },
      }));
      if (result.claimedXp > 0) setStatusMessage(`Claimed ${result.claimedXp} XP for ${formatRewardDate(rewardDate)}.`);
      else setStatusMessage('That login reward was already claimed.');
    } catch (error) {
      setErrorMessage(error.message);
    } finally {
      setIsClaimingLoginXp(false);
    }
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
            <Link
              to="/guilds"
              className="sornelo-as-guild-link"
              aria-label={pendingInviteCount > 0 ? `Groups, ${pendingInviteCount} pending invitations` : undefined}
            >
              Groups
              {pendingInviteCount > 0 && <span className="sornelo-as-invite-badge" aria-hidden="true">{pendingInviteCount > 9 ? '9+' : pendingInviteCount}</span>}
            </Link>
            <Link to="/achievements" className="is-current" aria-current="page">
              Rewards &amp; Progress
              {hasUnclaimedLoginXp && <span className="sornelo-as-unclaimed-dot" aria-label="Unclaimed login XP" />}
            </Link>
          </nav>
        </header>
        <section className="sornelo-as-content" aria-labelledby="sornelo-as-title">
          <div className="sornelo-as-page-heading">
            <div>
              <span className="sornelo-as-eyebrow">Your progress, made visible</span>
              <h1 id="sornelo-as-title">Rewards</h1>
              <p>Claim daily XP and streak bonuses.</p>
            </div>
          </div>

          {errorMessage && <p role="alert" className="sornelo-as-error">{errorMessage}</p>}
          {statusMessage && <p role="status" className="sornelo-as-login-xp-status">{statusMessage}</p>}

          <section id="app-badges" className="sornelo-as-login-rewards" aria-labelledby="sornelo-login-rewards-title">
            <div className="sornelo-as-login-rewards-heading">
              <div>
                <span className="sornelo-as-eyebrow">DAILY REWARD</span>
                <h2 id="sornelo-login-rewards-title">Daily login</h2>
              </div>
              <span className="sornelo-as-login-rewards-timezone">UTC</span>
            </div>
            <p className="sornelo-as-login-rewards-intro">Earn 10 XP each UTC day. Streaks add bonuses.</p>
            {loginReward?.rewards?.length ? (
              <div className="sornelo-as-login-reward-rows">
                {loginReward.rewards.map((reward) => (
                  <article className="sornelo-as-login-reward-row" key={reward.date}>
                    <div className="sornelo-as-login-reward-copy">
                      <strong>Day {reward.streak} - {formatRewardDate(reward.date)}</strong>
                      <span>{reward.streakBonusXp ? `Daily + ${reward.streakBonusXp} streak bonus` : 'Daily login'}</span>
                    </div>
                    <div className="sornelo-as-login-reward-action">
                      <strong>+{reward.totalXp} XP</strong>
                      <button
                        className="sornelo-as-claim-login-xp"
                        type="button"
                        onClick={() => claimLoginXp(reward.date)}
                        disabled={Boolean(isClaimingLoginXp)}
                        aria-label={`Claim ${reward.totalXp} XP for day ${reward.streak}`}
                      >
                        {isClaimingLoginXp === reward.date ? 'Claiming...' : 'Claim'}
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="sornelo-as-login-xp-empty">No XP to claim. Check in tomorrow to earn 10 XP.</p>
            )}
          </section>

          <details className="sornelo-as-secondary-tools">
            <summary>
              <span className="sornelo-as-tools-summary-copy">
                <strong>More tools</strong>
                <small className="sornelo-as-tools-summary-hint">
                  <span className="is-closed">Tap to view your skills</span>
                  <span className="is-open">Tap to hide your skills</span>
                </small>
              </span>
              <span className="sornelo-as-tools-chevron" aria-hidden="true" />
            </summary>
            <div className="sornelo-as-builder-grid">
              <section className="sornelo-as-about-skills" aria-labelledby="sornelo-about-skills-title">
                <span className="sornelo-as-section-label">About skills</span>
                <h2 id="sornelo-about-skills-title">Build skills through practice</h2>
                <p>Add a skill, log practice, and gain 10% progress each time.</p>
              </section>
            <section className="sornelo-as-panel sornelo-as-skills-panel" aria-labelledby="sornelo-skills-title">
              <div className="sornelo-as-panel-heading">
                <div>
                  <span className="sornelo-as-section-label">Your growth</span>
                  <h2 id="sornelo-skills-title">Your skills</h2>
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
                  <div className="sornelo-as-form-field">
                    <span>Category</span>
                    <CompactDropdown id="sornelo-skill-category" label="Skill category" options={SKILL_CATEGORIES} value={skillCategory} onChange={setSkillCategory} />
                  </div>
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

            </div>
          </details>
        </section>
      </div>
      <nav className="sornelo-as-mobile-nav" aria-label="App sections">
        <Link to="/dashboard" className="sornelo-as-mobile-link"><AppSectionIcon name="dashboard" className="sornelo-as-mobile-icon" /><span>Dashboard</span></Link>
        <Link to="/habits" className="sornelo-as-mobile-link"><AppSectionIcon name="habits" className="sornelo-as-mobile-icon" /><span>Habits</span></Link>
        <Link
          to="/guilds"
          className="sornelo-as-mobile-link sornelo-as-guild-link"
          aria-label={pendingInviteCount > 0 ? `Groups, ${pendingInviteCount} pending invitations` : undefined}
        >
          <AppSectionIcon name="guilds" className="sornelo-as-mobile-icon" />
          <span>Groups</span>
          {pendingInviteCount > 0 && <span className="sornelo-as-invite-badge" aria-hidden="true">{pendingInviteCount > 9 ? '9+' : pendingInviteCount}</span>}
        </Link>
        <Link to="/achievements" className="sornelo-as-mobile-link is-current" aria-current="page">
          <AppSectionIcon name="achievements" className="sornelo-as-mobile-icon" />
          <span>Rewards</span>
          {hasUnclaimedLoginXp && <span className="sornelo-as-unclaimed-dot" aria-label="Unclaimed login XP" />}
        </Link>
      </nav>
      {pendingDeletion && (
        <ConfirmActionDialog
          eyebrow="Skills"
          title="Delete skill?"
          message={`"${pendingDeletion.name}" will be removed from your list.`}
          confirmText="Delete"
          cancelText="Keep it"
          errorMessage={errorMessage}
          isPending={deletingSkillIds.has(pendingDeletion.id)}
          onCancel={cancelDeletion}
          onConfirm={confirmDeletion}
        />
      )}
    </main>
  );
}
