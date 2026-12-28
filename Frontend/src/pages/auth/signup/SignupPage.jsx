import React, { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./stylesheet/SignupPage.css";
import DavriloWordmark from "../../../shared/brand/DavriloWordmark";
import AuthShowcase from "../components/AuthShowcase";

const FOCUS_CATEGORIES = [
  "Learning",
  "Health",
  "Productivity",
  "Creativity",
  "Personal Development",
  "Career",
  "Others",
];

export default function SignupPage() {
  const navigate = useNavigate();
  const [playerName, setPlayerName] = useState("");
  const [primaryFocus, setPrimaryFocus] = useState(FOCUS_CATEGORIES[0]);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isFocusMenuOpen, setIsFocusMenuOpen] = useState(false);
  const focusPickerRef = useRef(null);
  const [usernameCheck, setUsernameCheck] = useState({ name: "", status: "" });
  const [suggestedUsernames, setSuggestedUsernames] = useState([]);
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  useEffect(() => {
    if (!isFocusMenuOpen) return undefined;

    const closeOnOutsideClick = (event) => {
      if (!focusPickerRef.current?.contains(event.target)) {
        setIsFocusMenuOpen(false);
      }
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") {
        setIsFocusMenuOpen(false);
        focusPickerRef.current
          ?.querySelector(".laag-signup-focus-trigger")
          ?.focus();
      }
    };

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [isFocusMenuOpen]);
  const normalizedPlayerName = playerName.trim();
  const usernameStatus =
    normalizedPlayerName.length < 2
      ? ""
      : !/^[A-Za-z0-9._]+$/.test(normalizedPlayerName)
        ? "invalid"
        : usernameCheck.name === normalizedPlayerName
          ? usernameCheck.status
          : "checking";

  useEffect(() => {
    const username = playerName.trim();
    if (username.length < 2) return undefined;
    if (!/^[A-Za-z0-9._]+$/.test(username)) {
      return undefined;
    }

    const controller = new AbortController();
    const timeoutId = window.setTimeout(async () => {
      try {
        const response = await fetch("/api/username-availability", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username }),
          signal: controller.signal,
        });
        const data = await response.json().catch(() => ({}));
        if (!response.ok)
          throw new Error(
            data.message || "Could not check player name availability",
          );
        setUsernameCheck({
          name: username,
          status: data.available ? "available" : "unavailable",
        });
        setSuggestedUsernames(data.suggestions || []);
      } catch (error) {
        if (error.name !== "AbortError") {
          setUsernameCheck({ name: username, status: "error" });
        }
      }
    }, 450);

    return () => {
      window.clearTimeout(timeoutId);
      controller.abort();
    };
  }, [playerName]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg("");

    if (!playerName.trim()) {
      setErrorMsg("Player name is required");
      return;
    }
    if (!/^[A-Za-z0-9._]{2,64}$/.test(playerName.trim())) {
      setErrorMsg(
        "Player names can contain only 2–64 letters, numbers, periods, and underscores.",
      );
      return;
    }
    if (!email.trim()) {
      setErrorMsg("Email is required");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setErrorMsg("Enter a valid email address");
      return;
    }
    if (password.length < 8 || password.length > 72) {
      setErrorMsg("Password must be between 8 and 72 characters");
      return;
    }
    if (password !== confirmPassword) {
      setErrorMsg("Passwords do not match");
      return;
    }
    if (!acceptedPolicies) {
      setErrorMsg(
        "Accept the Terms of Service and Privacy Notice to continue.",
      );
      return;
    }

    setIsSubmitting(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 25000);

    try {
      const response = await fetch("/api/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: playerName.trim(),
          email: email.trim().toLowerCase(),
          primaryFocus,
          password,
          acceptedPolicies: true,
        }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (data.code === "USERNAME_TAKEN") {
          setUsernameStatus("unavailable");
          setSuggestedUsernames(data.details?.suggestions || []);
          setErrorMsg(
            data.message || "This username is already in use. Choose another.",
          );
          return;
        }
        throw new Error(data.message || "Could not create your account");
      }

      navigate("/verify", {
        state: {
          email: email.trim().toLowerCase(),
          playerName: playerName.trim(),
          primaryFocus,
        },
      });
    } catch (error) {
      setErrorMsg(
        error.name === "AbortError"
          ? "Signup timed out. Check your connection and try again."
          : error.message || "Something went wrong. Try again.",
      );
    } finally {
      window.clearTimeout(timeoutId);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="laag-signup-page">
      <header className="laag-signup-header">
        <div className="laag-signup-container laag-signup-header-inner">
          <Link
            to="/"
            className="laag-signup-brand"
            aria-label="Davrilo landing page"
          >
            <img className="laag-signup-brand-mark" src="/davrilo-mark.png" alt="" />
            <span className="laag-signup-brand-wordmark" aria-hidden="true">
              <DavriloWordmark />
            </span>
          </Link>
          <Link to="/" className="laag-signup-back">
            Back to landing
          </Link>
        </div>
      </header>

      <main className="laag-signup-main">
        <div className="laag-signup-container laag-signup-layout">
          <AuthShowcase variant="signup" />
          <section className="laag-signup-card" aria-labelledby="signup-title">
            <div className="laag-signup-steps" aria-label="Registration steps">
              <span className="is-current">Register player ID</span>
            </div>

            <h1 id="signup-title" className="laag-signup-heading">
              Create your Davrilo account
            </h1>

            {errorMsg && (
              <div
                role="alert"
                className="laag-signup-alert laag-signup-alert--error"
              >
                {errorMsg}
              </div>
            )}
            <form
              onSubmit={handleSubmit}
              className="laag-signup-form"
              noValidate
            >
              <div className="laag-signup-row-2">
                <div className="laag-signup-field">
                  <label htmlFor="signup-name" className="laag-signup-label">
                    Player name
                  </label>
                  <input
                    id="signup-name"
                    name="playerName"
                    type="text"
                    autoComplete="nickname"
                    placeholder="Choose a player name"
                    className="laag-signup-input"
                    pattern="[A-Za-z0-9._]{2,64}"
                    title="Use 2–64 letters, numbers, periods, and underscores."
                    maxLength={64}
                    value={playerName}
                    onChange={(event) => {
                      const nextPlayerName = event.target.value;
                      setPlayerName(nextPlayerName);
                      setSuggestedUsernames([]);
                      setErrorMsg("");
                    }}
                    required
                  />
                  <div className="laag-signup-username-hint">
                    Letters, numbers, periods, and underscores only.
                  </div>
                  {usernameStatus === "checking" && (
                    <div className="laag-signup-username-status" role="status">
                      Checking username availability…
                    </div>
                  )}
                  {usernameStatus === "invalid" && (
                    <div
                      className="laag-signup-username-status is-unavailable"
                      role="status"
                    >
                      Use letters, numbers, periods, and underscores only.
                    </div>
                  )}
                  {usernameStatus === "available" && (
                    <div
                      className="laag-signup-username-status is-available"
                      role="status"
                    >
                      Username is available.
                    </div>
                  )}
                  {usernameStatus === "unavailable" && (
                    <div
                      className="laag-signup-username-status is-unavailable"
                      role="status"
                    >
                      <span>
                        This username is already in use. Try one of these:
                      </span>
                      {suggestedUsernames.length > 0 ? (
                        <div className="laag-signup-suggestions">
                          {suggestedUsernames.map((suggestion) => (
                            <button
                              key={suggestion}
                              type="button"
                              onClick={() => {
                                setPlayerName(suggestion);
                                setSuggestedUsernames([]);
                                setErrorMsg("");
                              }}
                            >
                              {suggestion}
                            </button>
                          ))}
                        </div>
                      ) : (
                        <span>Choose another username.</span>
                      )}
                    </div>
                  )}
                  {usernameStatus === "error" && (
                    <div className="laag-signup-username-status" role="status">
                      Could not check availability. It will be checked when you
                      continue.
                    </div>
                  )}
                </div>

                <div className="laag-signup-field">
                  <label
                    id="signup-focus-label"
                    htmlFor="signup-focus"
                    className="laag-signup-label"
                  >
                    Starting focus
                  </label>
                  <select
                    id="signup-focus"
                    name="primaryFocus"
                    className="laag-signup-select laag-signup-select--desktop"
                    value={primaryFocus}
                    onChange={(event) => setPrimaryFocus(event.target.value)}
                  >
                    {FOCUS_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                  <div
                    className="laag-signup-focus-picker"
                    ref={focusPickerRef}
                  >
                    <button
                      type="button"
                      className="laag-signup-focus-trigger"
                      aria-labelledby="signup-focus-label signup-focus-value"
                      aria-haspopup="listbox"
                      aria-expanded={isFocusMenuOpen}
                      aria-controls="signup-focus-options"
                      onClick={() => setIsFocusMenuOpen((open) => !open)}
                    >
                      <span id="signup-focus-value">{primaryFocus}</span>
                      <span aria-hidden="true">⌄</span>
                    </button>
                    {isFocusMenuOpen && (
                      <div
                        id="signup-focus-options"
                        className="laag-signup-focus-options"
                        role="listbox"
                        aria-labelledby="signup-focus-label"
                      >
                        {FOCUS_CATEGORIES.map((category) => (
                          <button
                            key={category}
                            type="button"
                            role="option"
                            aria-selected={primaryFocus === category}
                            className={
                              primaryFocus === category ? "is-selected" : ""
                            }
                            onClick={() => {
                              setPrimaryFocus(category);
                              setIsFocusMenuOpen(false);
                              focusPickerRef.current
                                ?.querySelector(".laag-signup-focus-trigger")
                                ?.focus();
                            }}
                          >
                            {category}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="laag-signup-field">
                <label htmlFor="signup-email" className="laag-signup-label">
                  Email address
                </label>
                <input
                  id="signup-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="Email address"
                  className="laag-signup-input"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  required
                />
              </div>

              <div className="laag-signup-field">
                <label htmlFor="signup-password" className="laag-signup-label">
                  Password
                </label>
                <div className="laag-signup-password-control">
                  <input
                    id="signup-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={72}
                    placeholder="Choose a password"
                    className="laag-signup-input"
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    aria-pressed={showPassword}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <div className="laag-signup-field">
                <label
                  htmlFor="signup-confirm-password"
                  className="laag-signup-label"
                >
                  Confirm password
                </label>
                <div className="laag-signup-password-control">
                  <input
                    id="signup-confirm-password"
                    name="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    autoComplete="new-password"
                    minLength={8}
                    maxLength={72}
                    placeholder="Enter your password again"
                    className="laag-signup-input"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setShowConfirmPassword((visible) => !visible)
                    }
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirmation password"
                        : "Show confirmation password"
                    }
                    aria-pressed={showConfirmPassword}
                  >
                    {showConfirmPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <label className="laag-signup-policy-consent">
                <input
                  type="checkbox"
                  checked={acceptedPolicies}
                  onChange={(event) =>
                    setAcceptedPolicies(event.target.checked)
                  }
                />
                <span>
                  I agree to the{" "}
                  <Link to="/terms" target="_blank" rel="noreferrer">
                    Terms of Service
                  </Link>{" "}
                  and acknowledge the{" "}
                  <Link to="/privacy" target="_blank" rel="noreferrer">
                    Privacy Notice
                  </Link>
                  .
                </span>
              </label>

              <button
                type="submit"
                className="laag-signup-submit"
                disabled={
                  isSubmitting ||
                  usernameStatus === "checking" ||
                  usernameStatus === "unavailable"
                }
              >
                {isSubmitting
                  ? "Creating player ID..."
                  : "Continue verification"}
              </button>
            </form>

            <p className="laag-signup-footer">
              Already a player?{" "}
              <Link to="/login" className="laag-signup-link">
                Login
              </Link>
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
