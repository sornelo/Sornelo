import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import { apiRequest } from '../../shared/api';
import AppSectionIcon from '../../shared/AppSectionIcon';
import LogoutButton from '../../shared/LogoutButton';
import './AdminPage.css';

const numberFormat = new Intl.NumberFormat('en');

function formatDate(value, options = { month: 'short', day: 'numeric' }) {
  if (!value) return 'Never';
  const date = new Date(value.includes?.(' ') ? `${value.replace(' ', 'T')}Z` : value);
  if (Number.isNaN(date.getTime())) return '—';
  return new Intl.DateTimeFormat('en', { ...options, timeZone: 'UTC' }).format(date);
}

function formatRelative(value) {
  if (!value) return 'No activity yet';
  const date = new Date(value.includes?.(' ') ? `${value.replace(' ', 'T')}Z` : value);
  const difference = Date.now() - date.getTime();
  if (Number.isNaN(difference)) return '—';
  const minutes = Math.max(0, Math.floor(difference / 60000));
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

function MetricIcon({ kind }) {
  const paths = {
    users: <><circle cx="9" cy="8" r="3" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0M16 5.5a3 3 0 0 1 0 5.8M17 14a4.5 4.5 0 0 1 3.5 4.4" /></>,
    signup: <><path d="M12 5v14M5 12h14" /><circle cx="12" cy="12" r="9" /></>,
    daily: <><path d="M4 17 9 12l3 3 8-8" /><path d="M14 7h6v6" /></>,
    weekly: <><rect x="3" y="4" width="18" height="17" rx="3" /><path d="M16 2v4M8 2v4M3 9h18M8 14h3M8 17h7" /></>,
  };
  return <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[kind]}</svg>;
}

function AdminSidebar({ view, onChange, adminEmail }) {
  const items = [
    { id: 'overview', label: 'Overview', glyph: '◫' },
    { id: 'users', label: 'All users', glyph: '♙' },
    { id: 'spam', label: 'Spam checks', glyph: '⌁' },
  ];
  return (
    <aside className="davrilo-admin-sidebar">
      <Link to="/dashboard" className="davrilo-admin-brand" aria-label="Davrilo dashboard">
        <img className="davrilo-admin-brand-mark" src="/davrilo-mark.png" alt="" />
        <span>DAVRILO<small>ADMIN CONSOLE</small></span>
      </Link>
      <span className="davrilo-admin-nav-label">WORKSPACE</span>
      <nav className="davrilo-admin-nav" aria-label="Admin sections">
        {items.map((item) => (
          <button key={item.id} type="button" className={view === item.id ? 'is-active' : ''} onClick={() => onChange(item.id)} aria-current={view === item.id ? 'page' : undefined}>
            <AppSectionIcon name={item.id === 'overview' ? 'dashboard' : item.id} className="davrilo-admin-nav-glyph" />{item.label}
          </button>
        ))}
      </nav>
      <div className="davrilo-admin-sidebar-bottom">
        <div className="davrilo-admin-admin-card">
          <span className="davrilo-admin-admin-avatar">{adminEmail?.slice(0, 1).toUpperCase() || 'A'}</span>
          <span className="davrilo-admin-admin-copy"><strong>Administrator</strong><small>{adminEmail}</small></span>
          <span className="davrilo-admin-online-dot" aria-label="Signed in" />
        </div>
        <Link to="/dashboard" className="davrilo-admin-back-link">← Back to Davrilo</Link>
      </div>
    </aside>
  );
}

function SectionHeading({ eyebrow, title, detail, action }) {
  return (
    <div className="davrilo-admin-heading">
      <div><span className="davrilo-admin-eyebrow">{eyebrow}</span><h1>{title}</h1><p>{detail}</p></div>
      {action}
    </div>
  );
}

function RetentionTrendChart({ cohorts }) {
  const width = 880;
  const height = 220;
  const left = 38;
  const right = 12;
  const top = 12;
  const bottom = 28;
  const plotWidth = width - left - right;
  const plotHeight = height - top - bottom;
  const series = [
    { key: 'day1', label: 'Day 1', color: '#fa7957' },
    { key: 'day2', label: 'Day 2', color: '#5387d8' },
    { key: 'day7', label: 'Day 7', color: '#5eae7b' },
    { key: 'day30', label: 'Day 30', color: '#8b73d6' },
  ];
  const pathForSeries = (key) => {
    let path = '';
    let hasStarted = false;
    cohorts.forEach((cohort, index) => {
      const metric = cohort[key];
      if (metric?.percentage === null || metric?.percentage === undefined) {
        hasStarted = false;
        return;
      }
      const x = left + (cohorts.length <= 1 ? plotWidth / 2 : (index / (cohorts.length - 1)) * plotWidth);
      const y = top + ((100 - metric.percentage) / 100) * plotHeight;
      path += `${hasStarted ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)} `;
      hasStarted = true;
    });
    return path.trim();
  };
  const pointsForSeries = (key) => cohorts.flatMap((cohort, index) => {
    const percentage = cohort[key]?.percentage;
    if (percentage === null || percentage === undefined) return [];
    return [{
      x: left + (cohorts.length <= 1 ? plotWidth / 2 : (index / (cohorts.length - 1)) * plotWidth),
      y: top + ((100 - percentage) / 100) * plotHeight,
      date: cohort.date,
      percentage,
    }];
  });

  return (
    <section className="davrilo-admin-panel davrilo-admin-retention-chart-panel" aria-labelledby="retention-chart-title">
      <div className="davrilo-admin-panel-heading">
        <div><span className="davrilo-admin-panel-kicker">COHORT RETENTION</span><h2 id="retention-chart-title">Retention by first-login date</h2></div>
        <span className="davrilo-admin-period-pill">Recent 90 days</span>
      </div>
      {!cohorts.length ? (
        <p className="davrilo-admin-empty-inline">Retention trends will appear as tracked cohorts become eligible.</p>
      ) : (
        <>
          <div className="davrilo-admin-retention-legend" aria-hidden="true">
            {series.map((item) => <span key={item.key}><i style={{ backgroundColor: item.color }} />{item.label}</span>)}
          </div>
          <svg className="davrilo-admin-retention-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Retention percentage by first-login cohort for the recent 90 days. ${cohorts.map((cohort) => `${cohort.date}: Day 1 ${cohort.day1.percentage ?? 'not eligible'} percent, Day 2 ${cohort.day2.percentage ?? 'not eligible'} percent, Day 7 ${cohort.day7.percentage ?? 'not eligible'} percent, Day 30 ${cohort.day30.percentage ?? 'not eligible'} percent`).join('. ')}`}>
            {[0, 25, 50, 75, 100].map((value) => {
              const y = top + ((100 - value) / 100) * plotHeight;
              return <g key={value}><line x1={left} y1={y} x2={width - right} y2={y} /><text x={left - 8} y={y + 3} textAnchor="end">{value}%</text></g>;
            })}
            {series.map((item) => <g key={item.key}><path d={pathForSeries(item.key)} stroke={item.color} />{pointsForSeries(item.key).map((point) => <circle key={point.date} cx={point.x} cy={point.y} r="2.4" fill={item.color}><title>{`${item.label} ${point.percentage}% for ${point.date}`}</title></circle>)}</g>)}
            {cohorts.length > 0 && <><text x={left} y={height - 5}>{formatDate(cohorts[0].date)}</text><text x={width - right} y={height - 5} textAnchor="end">{formatDate(cohorts.at(-1).date)}</text></>}
          </svg>
          <p className="davrilo-admin-chart-note">Each point uses users who have reached that exact UTC calendar day after their first successful login.</p>
        </>
      )}
    </section>
  );
}

function Overview({ data, onOpenUsers, loading }) {
  const metrics = data?.metrics || {};
  const chart = data?.signupsByDay || [];
  const recent = data?.recentSignups || [];
  const retention = data?.retention || { returningUsers: 0, days: {} };
  const retentionCohorts = data?.retentionByCohort || [];
  const productUsage = data?.productUsage || {};
  const maxCount = Math.max(1, ...chart.map((day) => day.count));
  const stats = [
    { key: 'totalUsers', title: 'Registered users', icon: 'users', hint: `${numberFormat.format(metrics.pendingVerifications || 0)} awaiting verification`, tone: 'violet' },
    { key: 'newSignups7d', title: 'New signups', icon: 'signup', hint: `${numberFormat.format(metrics.newSignupsToday || 0)} joined today`, tone: 'orange' },
    { key: 'dailyActiveUsers', title: 'Daily active users', icon: 'daily', hint: 'Active today, UTC', tone: 'lime' },
    { key: 'weeklyActiveUsers', title: 'Weekly active users', icon: 'weekly', hint: 'Active in the last 7 UTC days', tone: 'blue' },
  ];
  return (
    <>
      <SectionHeading eyebrow="MONITORING / OVERVIEW" title="Your community, at a glance." detail="A live pulse check on the people building better habits with Davrilo." />
      <div className="davrilo-admin-metrics">
        {stats.map((stat) => (
          <article key={stat.key} className={`davrilo-admin-metric is-${stat.tone}`}>
            <div className="davrilo-admin-metric-top"><span>{stat.title}</span><span className="davrilo-admin-metric-icon"><MetricIcon kind={stat.icon} /></span></div>
            <strong>{loading && !data ? '—' : numberFormat.format(metrics[stat.key] || 0)}</strong>
            <small>{stat.key === 'newSignups7d' ? 'in the last 7 days' : stat.hint}</small>
          </article>
        ))}
      </div>
      <section className="davrilo-admin-product-usage" aria-labelledby="product-usage-title">
        <div className="davrilo-admin-retention-heading">
          <div><span className="davrilo-admin-panel-kicker">MEANINGFUL USE</span><h2 id="product-usage-title">What players do in Davrilo</h2></div>
          <span>Test accounts excluded</span>
        </div>
        <div className="davrilo-admin-usage-grid">
          {[
            ['accountsCreatedHabits', 'Added a habit', 'Verified accounts, all time'],
            ['accountsCompletedHabits', 'Checked in on a habit', 'Verified accounts, all time'],
            ['accountsJoinedGroups', 'Joined a group', 'Verified accounts, all time'],
            ['accountsSentInvites', 'Invited someone', 'Verified accounts, all time'],
          ].map(([key, title, hint]) => (
            <article className="davrilo-admin-usage-card" key={key}>
              <strong>{loading && !data ? '—' : numberFormat.format(productUsage[key] || 0)}</strong>
              <span>{title}</span>
              <small>{hint}</small>
            </article>
          ))}
        </div>
        <p className="davrilo-admin-usage-weekly">
          Past 7 days: <strong>{numberFormat.format(productUsage.personalCheckins7d || 0)}</strong> personal check-ins and <strong>{numberFormat.format(productUsage.groupCheckins7d || 0)}</strong> group habit check-ins.
        </p>
      </section>
      <section className="davrilo-admin-retention-section" aria-labelledby="retention-metrics-title">
        <div className="davrilo-admin-retention-heading"><div><span className="davrilo-admin-panel-kicker">RETURNING USERS</span><h2 id="retention-metrics-title">Retention by cohort day</h2></div><span>{numberFormat.format(retention.returningUsers || 0)} users returned on a later day</span></div>
        <div className="davrilo-admin-retention-metrics">
          {[1, 2, 7, 30].map((day) => {
            const metric = retention.days?.[`day${day}`] || { eligibleUsers: 0, returningUsers: 0, percentage: null };
            return (
              <article className="davrilo-admin-retention-metric" key={day}>
                <span>Day {day}</span>
                <strong>{metric.percentage === null ? '—' : `${metric.percentage.toFixed(1)}%`}</strong>
                <small>{numberFormat.format(metric.returningUsers)} returned of {numberFormat.format(metric.eligibleUsers)} eligible</small>
              </article>
            );
          })}
        </div>
      </section>
      <div className="davrilo-admin-overview-grid">
        <section className="davrilo-admin-panel davrilo-admin-chart-panel" aria-labelledby="signup-chart-title">
          <div className="davrilo-admin-panel-heading"><div><span className="davrilo-admin-panel-kicker">GROWTH</span><h2 id="signup-chart-title">Signup activity</h2></div><span className="davrilo-admin-period-pill">Last 14 days</span></div>
          <div className="davrilo-admin-chart-summary"><strong>{numberFormat.format(chart.reduce((sum, day) => sum + day.count, 0))}</strong><span>new accounts</span><span className="davrilo-admin-chart-legend"><i /> Signups</span></div>
          <div className="davrilo-admin-chart" role="img" aria-label={`Daily signups over the past 14 days. ${chart.map((day) => `${formatDate(day.date, { weekday: 'short' })}: ${day.count}`).join(', ')}`}>
            {chart.map((day, index) => <div key={day.date} className="davrilo-admin-chart-column"><span className="davrilo-admin-chart-value">{day.count || ''}</span><div className="davrilo-admin-chart-track"><span style={{ height: `${Math.max(day.count > 0 ? 7 : 2, (day.count / maxCount) * 100)}%` }} /></div><small>{index % 2 === 0 || index === chart.length - 1 ? formatDate(day.date, { weekday: 'short' }) : ''}</small></div>)}
          </div>
        </section>
        <section className="davrilo-admin-panel davrilo-admin-signups-panel" aria-labelledby="recent-signups-title">
          <div className="davrilo-admin-panel-heading"><div><span className="davrilo-admin-panel-kicker">JUST JOINED</span><h2 id="recent-signups-title">Recent signups</h2></div><button type="button" className="davrilo-admin-text-button" onClick={onOpenUsers}>View all <span aria-hidden="true">↗</span></button></div>
          <div className="davrilo-admin-recent-list">
            {!recent.length && <p className="davrilo-admin-empty-inline">New members will show up here.</p>}
            {recent.map((user, index) => <div className="davrilo-admin-recent-row" key={user.id}><span className={`davrilo-admin-user-avatar tone-${index % 4}`}>{user.username.slice(0, 1).toUpperCase()}</span><span className="davrilo-admin-recent-copy"><strong>{user.username}</strong><small>{user.email}</small></span><span className={`davrilo-admin-status ${user.accountStatus === 'suspended' ? 'is-suspended' : user.emailVerifiedAt ? 'is-verified' : 'is-pending'}`}>{user.accountStatus === 'suspended' ? 'Suspended' : user.emailVerifiedAt ? 'Verified' : 'Pending'}</span></div>)}
          </div>
        </section>
      </div>
      <RetentionTrendChart cohorts={retentionCohorts} />
      <div className="davrilo-admin-overview-foot">
        <article><span className="davrilo-admin-foot-icon is-yellow">◌</span><span><small>WAITING ON EMAIL</small><strong>{numberFormat.format(metrics.pendingVerifications || 0)} pending verifications</strong></span><button type="button" onClick={onOpenUsers}>Review users <span aria-hidden="true">→</span></button></article>
        <article><span className="davrilo-admin-foot-icon is-red">!</span><span><small>ACCOUNT SAFETY</small><strong>{numberFormat.format(metrics.suspendedUsers || 0)} suspended accounts</strong></span><button type="button" onClick={onOpenUsers}>Manage accounts <span aria-hidden="true">→</span></button></article>
      </div>
    </>
  );
}

function UsersView({ data, loading, query, setQuery, status, setStatus, page, setPage, onStatusChange, onTestStatusChange }) {
  const filterOptions = [['all', 'All accounts'], ['active', 'Verified'], ['unverified', 'Pending verification'], ['suspended', 'Suspended']];
  return (
    <>
      <SectionHeading eyebrow="PEOPLE / DIRECTORY" title="All users" detail={`${numberFormat.format(data?.total || 0)} accounts in your Davrilo community.`} />
      <section className="davrilo-admin-panel davrilo-admin-users-panel">
        <div className="davrilo-admin-user-toolbar"><label className="davrilo-admin-search"><span aria-hidden="true">⌕</span><input id="davrilo-admin-user-search" value={query} onChange={(event) => { setQuery(event.target.value); setPage(1); }} placeholder="Search name or email" aria-label="Search users by name or email" /><kbd>⌘ K</kbd></label><label className="davrilo-admin-filter"><span className="davrilo-admin-sr-only">Filter accounts</span><select value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}>{filterOptions.map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label></div>
        <div className="davrilo-admin-table-wrap"><table className="davrilo-admin-table"><thead><tr><th>USER</th><th>ACCOUNT STATUS</th><th>JOINED</th><th>LAST ACTIVE</th><th>FOCUS</th><th><span className="davrilo-admin-sr-only">Actions</span></th></tr></thead><tbody>
          {!loading && !data?.users?.length && <tr><td className="davrilo-admin-no-results" colSpan="6">No users match this search.</td></tr>}
          {data?.users?.map((user, index) => (
            <tr key={user.id}>
              <td><div className="davrilo-admin-table-user"><span className={`davrilo-admin-user-avatar tone-${index % 4}`}>{user.username.slice(0, 1).toUpperCase()}</span><span><strong>{user.username}</strong><small>{user.email}{user.isTest && <em className="davrilo-admin-test-badge">Test account</em>}</small></span></div></td>
              <td><span className={`davrilo-admin-status ${user.accountStatus === 'suspended' ? 'is-suspended' : user.emailVerifiedAt ? 'is-verified' : 'is-pending'}`}><i />{user.accountStatus === 'suspended' ? 'Suspended' : user.emailVerifiedAt ? 'Verified' : 'Pending'}</span></td>
              <td>{formatDate(user.createdAt, { month: 'short', day: 'numeric', year: 'numeric' })}</td>
              <td>{formatRelative(user.lastActiveAt)}</td>
              <td><span className="davrilo-admin-focus">{user.primaryFocus || '—'}</span></td>
              <td><div className="davrilo-admin-row-actions"><button type="button" className={`davrilo-admin-row-action ${user.isTest ? 'is-restore' : 'is-test'}`} onClick={() => onTestStatusChange(user)}>{user.isTest ? 'Include in analytics' : 'Mark test'}</button><button type="button" className={`davrilo-admin-row-action ${user.accountStatus === 'suspended' ? 'is-restore' : 'is-suspend'}`} onClick={() => onStatusChange(user)}>{user.accountStatus === 'suspended' ? 'Restore' : 'Suspend'}</button></div></td>
            </tr>
          ))}
          {loading && <tr><td className="davrilo-admin-no-results" colSpan="6">Loading accounts…</td></tr>}
        </tbody></table></div>
        <div className="davrilo-admin-pagination"><span>Showing {data?.users?.length ? (page - 1) * (data?.pageSize || 12) + 1 : 0}–{Math.min(page * (data?.pageSize || 12), data?.total || 0)} of {numberFormat.format(data?.total || 0)}</span><div><button type="button" disabled={page <= 1 || loading} onClick={() => setPage((value) => value - 1)}>← Previous</button><span>Page {page} of {data?.totalPages || 1}</span><button type="button" disabled={page >= (data?.totalPages || 1) || loading} onClick={() => setPage((value) => value + 1)}>Next →</button></div></div>
      </section>
    </>
  );
}

function SpamView({ data, loading, onReview, onStatusChange }) {
  const candidates = data?.candidates || [];
  return (
    <>
      <SectionHeading eyebrow="TRUST & SAFETY / REVIEW" title="Spam checks" detail="Review accounts that matched one or more signup risk signals." action={<span className="davrilo-admin-review-count"><i /> {numberFormat.format(data?.total || 0)} to review</span>} />
      <div className="davrilo-admin-review-note"><span aria-hidden="true">✳</span><p><strong>Use these as clues, not a verdict.</strong> A flag is only a signal from signup data. Check the details before suspending an account.</p></div>
      <section className="davrilo-admin-spam-list" aria-label="Flagged accounts">
        {loading && <div className="davrilo-admin-empty-state"><span className="davrilo-admin-empty-symbol">⌁</span><strong>Checking accounts…</strong></div>}
        {!loading && !candidates.length && <div className="davrilo-admin-empty-state"><span className="davrilo-admin-empty-symbol is-good">✓</span><strong>All caught up</strong><p>There are no accounts waiting for spam review right now.</p></div>}
        {!loading && candidates.map((user, index) => <article className="davrilo-admin-spam-card" key={user.id}><span className={`davrilo-admin-user-avatar tone-${index % 4}`}>{user.username.slice(0, 1).toUpperCase()}</span><div className="davrilo-admin-spam-main"><div className="davrilo-admin-spam-user"><div><h2>{user.username}</h2><span>{user.email}</span></div><span className={`davrilo-admin-status ${user.accountStatus === 'suspended' ? 'is-suspended' : user.emailVerifiedAt ? 'is-verified' : 'is-pending'}`}><i />{user.accountStatus === 'suspended' ? 'Suspended' : user.emailVerifiedAt ? 'Verified' : 'Unverified'}</span></div><div className="davrilo-admin-reasons">{user.reasons.map((reason) => <span key={reason}><i />{reason}</span>)}</div><div className="davrilo-admin-spam-meta"><span>Joined {formatDate(user.createdAt, { month: 'short', day: 'numeric', year: 'numeric' })}</span><span>Last active {formatRelative(user.lastActiveAt)}</span><span>Focus: {user.primaryFocus || '—'}</span></div></div><div className="davrilo-admin-spam-actions"><button type="button" className="davrilo-admin-review-button" onClick={() => onReview(user)}>Mark reviewed</button><button type="button" className={`davrilo-admin-row-action ${user.accountStatus === 'suspended' ? 'is-restore' : 'is-suspend'}`} onClick={() => onStatusChange(user)}>{user.accountStatus === 'suspended' ? 'Restore' : 'Suspend account'}</button></div></article>)}
        {data?.truncated && <p className="davrilo-admin-truncated">Showing the first 100 matches. Mark reviewed accounts to see additional matches.</p>}
      </section>
    </>
  );
}

export default function AdminPage() {
  const player = useOutletContext();
  const [view, setView] = useState('overview');
  const [overview, setOverview] = useState(null);
  const [usersData, setUsersData] = useState(null);
  const [spamData, setSpamData] = useState(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [theme, setTheme] = useState(() => {
    try {
      return window.localStorage.getItem('davrilo-admin-theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const usersRequestId = useRef(0);
  const spamRequestId = useRef(0);

  useEffect(() => {
    try {
      window.localStorage.setItem('davrilo-admin-theme', theme);
    } catch {
      // The selected theme still works for this visit when storage is unavailable.
    }
  }, [theme]);

  const loadOverview = useCallback(async () => {
    return apiRequest('/api/admin/overview', { useCache: false });
  }, []);

  const loadUsers = useCallback(async () => {
    const params = new URLSearchParams({ q: query, status, page: String(page) });
    const requestId = ++usersRequestId.current;
    setLoading(true);
    try {
      const result = await apiRequest('/api/admin/users?' + params.toString(), { useCache: false });
      if (requestId === usersRequestId.current) setUsersData(result);
    } finally {
      if (requestId === usersRequestId.current) setLoading(false);
    }
  }, [query, status, page]);

  const loadSpam = useCallback(async () => {
    const requestId = ++spamRequestId.current;
    try {
      const result = await apiRequest('/api/admin/spam', { useCache: false });
      if (requestId === spamRequestId.current) setSpamData(result);
    } finally {
      if (requestId === spamRequestId.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    loadOverview()
      .then((result) => { if (active) setOverview(result); })
      .catch((requestError) => { if (active) setError(requestError.message); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [loadOverview]);

  useEffect(() => {
    if (view !== 'users') return undefined;
    let active = true;
    const timer = window.setTimeout(() => loadUsers().catch((requestError) => { if (active) setError(requestError.message); }), query ? 180 : 0);
    return () => { active = false; window.clearTimeout(timer); };
  }, [view, loadUsers, query]);

  useEffect(() => {
    if (view !== 'spam') return undefined;
    let active = true;
    loadSpam().catch((requestError) => { if (active) setError(requestError.message); });
    return () => { active = false; };
  }, [view, loadSpam]);

  useEffect(() => {
    const handleShortcut = (event) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k' && view === 'users') {
        event.preventDefault();
        document.getElementById('davrilo-admin-user-search')?.focus();
      }
    };
    window.addEventListener('keydown', handleShortcut);
    return () => window.removeEventListener('keydown', handleShortcut);
  }, [view]);

  const handleViewChange = (nextView) => {
    setMessage('');
    setError('');
    setLoading(nextView !== 'overview');
    setView(nextView);
  };

  const handleStatusChange = async (user) => {
    const nextStatus = user.accountStatus === 'suspended' ? 'active' : 'suspended';
    const action = nextStatus === 'suspended' ? 'suspend' : 'restore';
    if (!window.confirm(`Are you sure you want to ${action} ${user.username}?`)) return;
    setError('');
    try {
      await apiRequest(`/api/admin/users/${encodeURIComponent(user.id)}/status`, { method: 'PUT', body: { status: nextStatus } });
      setMessage(`${user.username} was ${nextStatus === 'active' ? 'restored' : 'suspended'}.`);
      const [overviewResult] = await Promise.all([loadOverview(), view === 'users' ? loadUsers() : Promise.resolve(), view === 'spam' ? loadSpam() : Promise.resolve()]);
      setOverview(overviewResult);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const handleTestStatusChange = async (user) => {
    const isTest = !user.isTest;
    setError('');
    try {
      await apiRequest(`/api/admin/users/${encodeURIComponent(user.id)}/test-status`, { method: 'PUT', body: { isTest } });
      setMessage(isTest ? `${user.username} is now excluded from analytics.` : `${user.username} is included in analytics again.`);
      const [overviewResult] = await Promise.all([loadOverview(), view === 'users' ? loadUsers() : Promise.resolve()]);
      setOverview(overviewResult);
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const handleReview = async (user) => {
    setError('');
    try {
      await apiRequest(`/api/admin/users/${encodeURIComponent(user.id)}/review`, { method: 'POST' });
      setMessage(`${user.username} was removed from the review queue.`);
      await loadSpam();
    } catch (requestError) {
      setError(requestError.message);
    }
  };

  const identity = useMemo(() => player?.email || 'Admin account', [player?.email]);

  return (
    <div className="davrilo-admin-shell" data-theme={theme}>
      <AdminSidebar view={view} onChange={handleViewChange} adminEmail={identity} />
      <main className="davrilo-admin-main">
        <header className="davrilo-admin-topbar">
          <div className="davrilo-admin-breadcrumb"><span>Workspace</span><b>/</b><strong>{view === 'overview' ? 'Overview' : view === 'users' ? 'All users' : 'Spam checks'}</strong></div>
          <div className="davrilo-admin-top-actions">
            <button
              type="button"
              className="davrilo-admin-theme-toggle"
              onClick={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                {theme === 'dark'
                  ? <><circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" /></>
                  : <><path d="M20.2 15.4A8.5 8.5 0 0 1 8.6 3.8 8.7 8.7 0 1 0 20.2 15.4Z" /><path d="m17.5 3 .3 1.2L19 4.5l-1.2.3-.3 1.2-.3-1.2-1.2-.3 1.2-.3.3-1.2Z" /></>}
              </svg>
              <span>{theme === 'dark' ? 'Light' : 'Dark'}</span>
            </button>
            <span className="davrilo-admin-live"><i /> Connected</span>
            <LogoutButton className="davrilo-admin-logout" />
          </div>
        </header>
        <div className="davrilo-admin-content">
          {message && <p className="davrilo-admin-alert is-success" role="status"><span>✓</span>{message}<button type="button" onClick={() => setMessage('')} aria-label="Dismiss message">×</button></p>}
          {error && <p className="davrilo-admin-alert is-error" role="alert"><span>!</span>{error}<button type="button" onClick={() => setError('')} aria-label="Dismiss error">×</button></p>}
          {view === 'overview' && <Overview data={overview} loading={loading} onOpenUsers={() => handleViewChange('users')} />}
          {view === 'users' && <UsersView data={usersData} loading={loading} query={query} setQuery={setQuery} status={status} setStatus={setStatus} page={page} setPage={setPage} onStatusChange={handleStatusChange} onTestStatusChange={handleTestStatusChange} />}
          {view === 'spam' && <SpamView data={spamData} loading={loading} onReview={handleReview} onStatusChange={handleStatusChange} />}
          <footer className="davrilo-admin-footer"><span>◈ DAVRILO ADMIN</span><span>Activity metrics count signed-in app use. All timestamps use UTC.</span></footer>
        </div>
      </main>
    </div>
  );
}
