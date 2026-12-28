import React, { useEffect, useState } from 'react';
import { Link, useLocation, useOutletContext } from 'react-router-dom';
import TodayHabits from './TodayHabits';
import TomorrowHabits from './TomorrowHabits';
import HabitHistory from './HabitHistory';
import WeeklyHabits from './WeeklyHabits';
import { apiRequest, clearApiCache, getCachedApiData } from '../shared/api';
import AppSectionIcon from '../shared/AppSectionIcon';
import { useGuildInvitations } from '../shared/GuildInvitationContext';
import PageSkeleton from '../shared/PageSkeleton';
import './stylesheet/PersonalHabits.css';

const MAX_HABITS = 8;

const VIEWS = [
  { id: 'today', label: 'Today', icon: 'sun' },
  { id: 'tomorrow', label: 'Tomorrow', icon: 'moon' },
  { id: 'history', label: 'History', icon: 'clock' },
  { id: 'week', label: 'Week', icon: 'chart' },
];

function ViewIcon({ name }) {
  const shared = {
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  };

  const icons = {
    sun: <><circle cx="12" cy="12" r="3.5" /><path d="M12 2.5v2M12 19.5v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2.5 12h2m15 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>,
    moon: <path d="M20.2 15.4A8.5 8.5 0 0 1 8.6 3.8 8.5 8.5 0 1 0 20.2 15.4Z" />,
    clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
    chart: <><path d="M4 19V5M4 19h17" /><path d="M8 16v-4m5 4V8m5 8V4" /></>,
  };

  return <svg className="davrilo-habits-tab-icon" {...shared}>{icons[name]}</svg>;
}

function formatDate(date) {
  return new Intl.DateTimeFormat('en', { weekday: 'short', month: 'short', day: 'numeric' }).format(date);
}

function dateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function startOfWeek(date, offset = 0) {
  const start = new Date(date);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - start.getDay() + offset * 7);
  return start;
}

export default function PersonalHabits() {
  const location = useLocation();
  const signedInPlayer = useOutletContext();
  const { invites } = useGuildInvitations();
  const pendingInviteCount = invites.length;
  const [today] = useState(() => new Date());
  const todayKey = dateKey(today);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowKey = dateKey(tomorrow);
  const cachedToday = getCachedApiData(`/api/personal-habits?date=${todayKey}`);
  const cachedTomorrow = getCachedApiData(`/api/personal-habits?date=${tomorrowKey}`);
  const cachedHistory = getCachedApiData('/api/personal-habits/history?limit=500');
  const [view, setView] = useState('today');
  const [firstHabitFlow] = useState(location.state?.startFirstHabit === true);
  const [habits, setHabits] = useState(cachedToday?.habits || []);
  const [tomorrowRoutine, setTomorrowRoutine] = useState(cachedTomorrow?.habits || []);
  const [logs, setLogs] = useState(cachedHistory?.logs || []);
  const [weekHabits, setWeekHabits] = useState([]);
  const [weekLogs, setWeekLogs] = useState([]);
  const [weekOffset, setWeekOffset] = useState(0);
  const [isLoading, setIsLoading] = useState(!cachedToday || !cachedTomorrow || !cachedHistory);
  const [errorMessage, setErrorMessage] = useState('');
  const currentWeekStart = startOfWeek(today, weekOffset);
  const weekDays = Array.from({ length: 7 }, (_, index) => {
    const date = new Date(currentWeekStart);
    date.setDate(currentWeekStart.getDate() + index);
    return date;
  });
  const weekFrom = dateKey(weekDays[0]);
  const weekTo = dateKey(weekDays[6]);
  const todayLogs = logs.filter((entry) => entry.date === todayKey);
  const firstHabitChecked = todayLogs.some((entry) => entry.status === 'done' || entry.status === 'avoided');
  const totalPoints = habits.reduce((total, habit) => total + habit.weight, 0);
  const completedPoints = habits.reduce((total, habit) => {
    const entry = todayLogs.find((item) => item.habitId === habit.id);
    if (!entry) return total;
    const completion = entry.status === 'done' || entry.status === 'avoided' ? 1 : entry.status === 'partial' || entry.status === 'slipped' ? 0.5 : 0;
    return total + habit.weight * completion;
  }, 0);
  const score = totalPoints ? Math.round((completedPoints / totalPoints) * 100) : 0;

  useEffect(() => {
    let active = true;
    Promise.all([
      apiRequest(`/api/personal-habits?date=${todayKey}`),
      apiRequest(`/api/personal-habits?date=${tomorrowKey}`),
      apiRequest('/api/personal-habits/history?limit=500'),
    ])
      .then(([todayData, tomorrowData, historyData]) => {
        if (!active) return;
        setHabits(todayData.habits || []);
        setTomorrowRoutine(tomorrowData.habits || []);
        setLogs(historyData.logs || []);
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
  }, [todayKey, tomorrowKey]);

  useEffect(() => {
    if (view !== 'week') return undefined;
    let active = true;
    apiRequest(`/api/personal-habits?from=${weekFrom}&to=${weekTo}`)
      .then((data) => {
        if (!active) return;
        setWeekHabits(data.habits || []);
        setWeekLogs(data.logs || []);
      })
      .catch((error) => {
        if (active) setErrorMessage(error.message);
      });

    return () => {
      active = false;
    };
  }, [view, weekFrom, weekTo]);

  if (isLoading) return <PageSkeleton label="Loading your habits" />;

  const setHabitStatus = async (habit, status) => {
    setErrorMessage('');
    try {
      const result = await apiRequest(`/api/personal-habits/${habit.id}/log`, {
        method: 'PUT',
        body: { date: todayKey, status },
      });
      clearApiCache();
      setLogs((previous) => {
        const remaining = previous.filter((entry) => !(entry.date === todayKey && entry.habitId === habit.id));
        if (result.status === 'unset') return remaining;
        return [{ ...result, title: habit.title, kind: habit.kind, updatedAt: new Date().toISOString() }, ...remaining];
      });
    } catch (error) {
      setErrorMessage(error.message);
    }
  };

  const addHabitForDate = async (plannedFor, title, kind, weight, targetTime, updateHabits) => {
    setErrorMessage('');
    try {
      const data = await apiRequest('/api/personal-habits', {
        method: 'POST',
        body: { plannedFor, title, kind, weight, targetTime },
      });
      clearApiCache();
      updateHabits((previous) => [...previous, data.habit]);
      return true;
    } catch (error) {
      setErrorMessage(error.message);
      return false;
    }
  };

  const addTodayHabit = (title, kind, weight, targetTime) =>
    addHabitForDate(todayKey, title, kind, weight, targetTime, setHabits);

  const addTomorrowHabit = (title, kind, weight, targetTime) =>
    addHabitForDate(tomorrowKey, title, kind, weight, targetTime, setTomorrowRoutine);

  const removeHabitFromDate = async (id, updateHabits) => {
    setErrorMessage('');
    try {
      await apiRequest(`/api/personal-habits/${id}`, { method: 'DELETE' });
      clearApiCache();
      updateHabits((previous) => previous.filter((habit) => habit.id !== id));
    } catch (error) {
      setErrorMessage(error.message);
    }
  };

  const resetTomorrow = async () => {
    setErrorMessage('');
    try {
      const data = await apiRequest('/api/personal-habits/copy', {
        method: 'POST',
        body: { fromDate: todayKey, toDate: tomorrowKey, replace: true },
      });
      setTomorrowRoutine(data.habits || []);
    } catch (error) {
      setErrorMessage(error.message);
    }
  };

  const weekRange = `${formatDate(weekDays[0])} – ${formatDate(weekDays[6])}`;

  return (
    <main className="davrilo-habits-page">
      <div className="davrilo-habits-container">
        <header className="davrilo-habits-header">
          <Link to="/dashboard" className="davrilo-habits-brand">DAVRI<span>LO</span></Link>
          <nav className="davrilo-habits-primary-nav" aria-label="Main navigation">
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/habits" className="is-current" aria-current="page">Personal habits</Link>
            <Link
              to="/guilds"
              className="davrilo-habits-guild-link"
              aria-label={pendingInviteCount > 0 ? `Groups, ${pendingInviteCount} pending invitations` : undefined}
            >
              Groups
              {pendingInviteCount > 0 && <span className="davrilo-habits-invite-badge" aria-hidden="true">{pendingInviteCount > 9 ? '9+' : pendingInviteCount}</span>}
            </Link>
            <Link to="/achievements">
              Rewards
              {signedInPlayer.pendingLoginReward?.pendingXp > 0 && <span className="davrilo-as-unclaimed-dot" aria-label="Unclaimed login XP" />}
            </Link>
          </nav>
        </header>
        <section className="davrilo-habits-workspace" aria-labelledby="personal-habits-title">
          <div className="davrilo-habits-heading">
            <div>
              <span className="davrilo-habits-kicker">Build a rhythm that feels like yours</span>
              <h1 id="personal-habits-title">Personal habits</h1>
              <p>{formatDate(today)}</p>
            </div>
            <div className="davrilo-habits-local-status" aria-label="Habits are saved to your account">
              <span aria-hidden="true" /> Saved to your account
            </div>
          </div>

          {errorMessage && <p className="davrilo-habits-error" role="alert">{errorMessage}</p>}

          <div className="davrilo-habits-tabs" role="tablist" aria-label="Personal habit views">
            {VIEWS.map((item) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={view === item.id}
                aria-controls="personal-habits-panel"
                className={`davrilo-habits-tab davrilo-habits-tab--${item.id} ${view === item.id ? 'is-active' : ''}`}
                onClick={() => setView(item.id)}
              >
                <ViewIcon name={item.icon} />
                {item.label}
              </button>
            ))}
          </div>

          <div id="personal-habits-panel" role="tabpanel" className="davrilo-habits-panel">
            {view === 'today' && (
              <>
                {firstHabitFlow && (
                  <section className={`davrilo-first-habit-guide ${firstHabitChecked ? 'is-complete' : ''}`} aria-live="polite">
                    <span className="davrilo-first-habit-guide-step">STEP {firstHabitChecked ? '3' : habits.length ? '2' : '1'} OF 3</span>
                    <div>
                      <strong>{firstHabitChecked ? 'Nice work. Your first check-in is done.' : habits.length ? 'Now check off the habit you finished.' : 'Start with one small habit.'}</strong>
                      <p>{firstHabitChecked ? 'Next, join a group or invite a friend to keep each other going.' : habits.length ? 'Tap Done on your habit when you complete it today.' : 'Give it a clear name and choose a time if that helps.'}</p>
                    </div>
                    {firstHabitChecked && <Link to="/guilds" className="davrilo-first-habit-guide-link">Find a group <span aria-hidden="true">→</span></Link>}
                  </section>
                )}
              <TodayHabits
                habits={habits}
                logs={todayLogs}
                score={score}
                onStatusChange={setHabitStatus}
                onAdd={addTodayHabit}
                onRemove={(id) => removeHabitFromDate(id, setHabits)}
                maxHabits={MAX_HABITS}
                startWithForm={firstHabitFlow && habits.length === 0}
              />
              </>
            )}
            {view === 'tomorrow' && (
              <TomorrowHabits
                habits={tomorrowRoutine}
                onAdd={addTomorrowHabit}
                onRemove={(id) => removeHabitFromDate(id, setTomorrowRoutine)}
                onReset={resetTomorrow}
                maxHabits={MAX_HABITS}
              />
            )}
            {view === 'history' && <HabitHistory logs={logs} />}
            {view === 'week' && (
              <WeeklyHabits
                habits={weekHabits}
                logs={weekLogs}
                days={weekDays}
                range={weekRange}
                onPrevious={() => setWeekOffset((offset) => offset - 1)}
                onNext={() => setWeekOffset((offset) => Math.min(0, offset + 1))}
              />
            )}
          </div>
        </section>
      </div>
      <nav className="davrilo-habits-mobile-nav" aria-label="App sections">
        <Link to="/dashboard" className="davrilo-habits-mobile-link"><AppSectionIcon name="dashboard" className="davrilo-habits-mobile-icon" /><span>Dashboard</span></Link>
        <Link to="/habits" className="davrilo-habits-mobile-link is-current" aria-current="page"><AppSectionIcon name="habits" className="davrilo-habits-mobile-icon" /><span>Habits</span></Link>
        <Link
          to="/guilds"
          className="davrilo-habits-mobile-link davrilo-habits-guild-link"
          aria-label={pendingInviteCount > 0 ? `Groups, ${pendingInviteCount} pending invitations` : undefined}
        >
          <AppSectionIcon name="guilds" className="davrilo-habits-mobile-icon" />
          <span>Groups</span>
          {pendingInviteCount > 0 && <span className="davrilo-habits-invite-badge" aria-hidden="true">{pendingInviteCount > 9 ? '9+' : pendingInviteCount}</span>}
        </Link>
        <Link to="/achievements" className="davrilo-habits-mobile-link davrilo-habits-rewards-link">
          <AppSectionIcon name="achievements" className="davrilo-habits-mobile-icon" />
          <span>Rewards</span>
          {signedInPlayer.pendingLoginReward?.pendingXp > 0 && <span className="davrilo-as-unclaimed-dot" aria-label="Unclaimed login XP" />}
        </Link>
      </nav>
    </main>
  );
}
