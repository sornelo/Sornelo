import React from 'react';
import { Link } from 'react-router-dom';
import './PolicyPages.css';

const PRIVACY_VERSION = 'draft-2';
const TERMS_VERSION = 'draft-1';

function PolicyLayout({ title, version, children }) {
  return (
    <main className="sornelo-policy-page">
      <header className="sornelo-policy-header">
        <Link to="/" className="sornelo-policy-brand">SORNE<span>LO</span></Link>
        <Link to="/signup" className="sornelo-policy-signup">Create an account</Link>
      </header>
      <article className="sornelo-policy-content">
        <div className="sornelo-policy-draft" role="note">
          <strong>Launch draft — finish before public release.</strong>
          <span>Replace every bracketed item and have the final text reviewed for the countries where Sornelo is offered.</span>
        </div>
        <p className="sornelo-policy-version">Version {version}</p>
        <h1>{title}</h1>
        {children}
        <div className="sornelo-policy-contact">
          <h2>Contact</h2>
          <p>Questions or requests: <a href="mailto:hello.sornelo@gmail.com">hello.sornelo@gmail.com</a>.</p>
          <p>Legal owner: <strong>Bishal Thapa</strong><br />Location: <strong>Butwal, Lumbini Province, Nepal</strong></p>
        </div>
        <nav className="sornelo-policy-bottom-links" aria-label="Other policies">
          <Link to="/privacy">Privacy Notice</Link>
          <Link to="/terms">Terms of Service</Link>
          <Link to="/">Back to Sornelo</Link>
        </nav>
      </article>
    </main>
  );
}

export function PrivacyPolicyPage() {
  return (
    <PolicyLayout title="Privacy Notice" version={PRIVACY_VERSION}>
      <p className="sornelo-policy-lead">This notice describes how Sornelo collects and uses information when you create an account and use its habit, skill, achievement, and group features.</p>
      <h2>Information Sornelo stores</h2>
      <ul>
        <li><strong>Account details:</strong> player name, email address, starting focus, password hash, verification and recovery state, account status, and account timestamps.</li>
        <li><strong>Profile and progress:</strong> optional profile photo, experience points, skills, achievements, and related progress records.</li>
        <li><strong>Signed-in activity:</strong> first successful authenticated visit time, most recent active time, and one UTC calendar date for each day you use an authenticated part of Sornelo.</li>
        <li><strong>Habit information:</strong> personal habit names, categories, planned dates and times, and completion logs. Personal habits are account data and are not shown to group members through the group screens.</li>
        <li><strong>Group activity:</strong> group memberships, the selected group profile picture, shared group habit names/details, and completion records. Group members can see player names, profile photos, and activity shown in their group.</li>
        <li><strong>Session and security data:</strong> a random session token is stored in a browser cookie while the server keeps its hash. The app also uses verification codes and rate limits to protect accounts. Confirm the hosting provider’s IP and access-log collection here: <strong>[HOST LOGGING AND RETENTION DETAILS]</strong>.</li>
      </ul>
      <h2>Why it is used</h2>
      <p>Account and progress information is used to operate Sornelo, verify email addresses, recover accounts, show requested features, maintain groups, prevent abuse, and respond to support requests. Signed-in activity dates are used to calculate daily and weekly active users and first-login cohort retention for authorized administrators. Accounts marked as test accounts are excluded from these metrics. Sornelo does not use an advertising tracker or an analytics cookie for this reporting.</p>
      <h2>Cookies</h2>
      <p>Sornelo uses a first-party session cookie named <code>sornelo_session</code> to keep you signed in. It is HttpOnly, uses SameSite=Lax, and is Secure in production. Its lifetime is seven days; logging out or deleting the account clears it. The app does not set an analytics cookie.</p>
      <h2>Service providers and other people</h2>
      <p>Information is processed by the providers needed to host the app and database and deliver account emails. Identify each provider, its role, and processing location before launch: <strong>[APP HOST], [DATABASE HOST], [EMAIL PROVIDER], [REGIONS AND INTERNATIONAL TRANSFER DETAILS]</strong>. The interface loads fonts from Google Fonts; disclose the applicable provider terms and data handling or self-host the fonts before launch. Group information is shared with members of each group as described above.</p>
      <h2>Retention and account deletion</h2>
      <p>Account records are kept while the account is active. You can request permanent account deletion from Profile settings; Sornelo asks for your password, revokes the session, and deletes the account’s related records from the live database. If you lead a group with other members, leadership is transferred to the earliest joined remaining member; a group with no remaining member is deleted.</p>
      <p>Deletion from backups and provider logs may take longer. Set and publish the actual backup and log retention period, deletion schedule, and any records kept for legal or security reasons: <strong>[BACKUP AND LOG RETENTION PERIODS, DELETION SCHEDULE, AND EXCEPTIONS]</strong>.</p>
      <h2>Your choices and requests</h2>
      <p>You can edit your player name and photo in Profile settings, and you can delete your account there. You can contact Sornelo to ask about information associated with your account or raise a privacy concern. Applicable rights and response requirements depend on the law that applies to you and the service operator.</p>
      <h2>Age and changes</h2>
      <p>Sornelo does not set a minimum age. Users may sign up subject to applicable laws and any parental or guardian consent requirements where they live. If this notice changes, publish the new version and explain how material changes will be communicated.</p>
    </PolicyLayout>
  );
}

export function TermsPage() {
  return (
    <PolicyLayout title="Terms of Service" version={TERMS_VERSION}>
      <p className="sornelo-policy-lead">These draft terms cover use of the Sornelo account, personal progress tools, and group features. They need a jurisdiction-specific review before public release.</p>
      <h2>Operator and eligibility</h2>
      <p>Sornelo is operated by <strong>Bishal Thapa</strong> and based in <strong>Butwal, Lumbini Province, Nepal</strong>. Sornelo does not set a minimum age. Use is subject to applicable laws and any guardian-consent requirements where you live.</p>
      <h2>Your account</h2>
      <p>Give a valid email address, verify it, keep your password private, and tell Sornelo if you suspect unauthorized access. You are responsible for activity through your account, subject to applicable law. Do not impersonate another person or create accounts to evade restrictions.</p>
      <h2>Acceptable use</h2>
      <p>Do not misuse Sornelo, interfere with its operation, attempt unauthorized access, submit spam or harmful content, or use group features to harass or deceive people. Sornelo may investigate reported abuse and restrict an account when reasonably needed for security or service operation, subject to applicable law.</p>
      <h2>Your content and groups</h2>
      <p>You keep your rights in content you submit. You allow Sornelo to store and display it as needed to provide the features you use. Personal habit records are intended for your account; group names, shared group habits, group progress, the selected group picture, your player name, and profile photo may be visible to group members. Do not post information you do not want visible to those members.</p>
      <h2>Account deletion</h2>
      <p>You can delete your account in Profile settings after confirming your password. Deletion removes the account and associated records from the live database. Group leadership moves to the earliest joined remaining member; a group with no remaining member is deleted. Copies in backups or provider logs may remain until the published retention period ends.</p>
      <h2>Service changes and availability</h2>
      <p>Sornelo may change or discontinue features to maintain or improve the service. The service may be unavailable during maintenance or due to events outside the operator's control. Sornelo currently has no in-app paid features. If paid features are introduced, publish the applicable payment, refund, warranty, and country-specific terms before offering them.</p>
      <h2>Applicable law and updates</h2>
      <p>Applicable law, dispute process, and any required consumer protections: <strong>[GOVERNING LAW, VENUE, AND REQUIRED LOCAL TERMS]</strong>. The operator may update these terms; publish an effective date and explain how users will be notified of material changes.</p>
    </PolicyLayout>
  );
}

export function AccountDeletedPage() {
  return (
    <main className="sornelo-policy-page">
      <header className="sornelo-policy-header">
        <Link to="/" className="sornelo-policy-brand">SORNE<span>LO</span></Link>
      </header>
      <section className="sornelo-policy-content sornelo-account-deleted" aria-labelledby="account-deleted-title">
        <p className="sornelo-policy-version">Account request complete</p>
        <h1 id="account-deleted-title">Your account was deleted</h1>
        <p>Your Sornelo account and associated records were removed from the live database. Copies in backups or provider logs may remain until their retention periods end.</p>
        <Link className="sornelo-policy-return" to="/">Return to Sornelo</Link>
      </section>
    </main>
  );
}
