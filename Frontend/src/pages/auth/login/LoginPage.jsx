import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./stylesheet/LoginPage.css";
import DavriloWordmark from "../../../shared/brand/DavriloWordmark";
import AuthShowcase from "../components/AuthShowcase";

export default function LoginPage() {
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [verificationRequest, setVerificationRequest] = useState(null);

  const sendVerificationCode = async () => {
    setIsSubmitting(true);
    setErrorMsg("");
    try {
      const response = await fetch("/api/resend-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: verificationRequest.email }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (data.code === "RESEND_COOLDOWN" || data.code === "EMAIL_DELIVERY_FAILED") {
          navigate("/verify", {
            replace: true,
            state: {
              email: verificationRequest.email,
              statusMessage: data.message,
              resendAfterSeconds: data.details?.retryAfterSeconds || 30,
            },
          });
          return;
        }
        setErrorMsg(data.message || "Could not send a verification code. Please try again.");
        return;
      }

      navigate("/verify", {
        replace: true,
        state: {
          email: verificationRequest.email,
          statusMessage: data.message || "A fresh verification code was sent.",
          resendAfterSeconds: data.retryAfterSeconds || 30,
        },
      });
    } catch {
      setErrorMsg("Could not send a verification code. Check your connection and try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg("");

    if (verificationRequest) {
      await sendVerificationCode();
      return;
    }

    if (!identifier.trim()) {
      setErrorMsg("Email or mobile number is required");
      return;
    }
    if (!password) {
      setErrorMsg("Password is required");
      return;
    }

    setIsSubmitting(true);
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 25000);

    try {
      const response = await fetch("/api/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: identifier.trim(), password }),
        signal: controller.signal,
      });

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (data.code === "EMAIL_NOT_VERIFIED") {
          const email = data.details?.email || (identifier.includes("@") ? identifier.trim() : "");
          if (email) {
            setVerificationRequest({
              email,
              message: data.message || "A verification code is ready for your account.",
              retryAfterSeconds: data.details?.retryAfterSeconds || 0,
            });
            setErrorMsg("");
          } else {
            setErrorMsg(data.message || "Verify your email before logging in.");
          }
          return;
        }
        throw new Error(data.message || "Could not log in");
      }

      window.sessionStorage.setItem("player", JSON.stringify(data.player));
      window.localStorage.removeItem("player");
      navigate("/dashboard", {
        replace: true,
        state: { isFirstLogin: data.isFirstLogin === true },
      });
    } catch (error) {
      setErrorMsg(
        error.name === "AbortError"
          ? "Login timed out. Check your connection and try again."
          : error.message || "Could not log in. Please try again."
      );
    } finally {
      window.clearTimeout(timeoutId);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="laag-auth-page">
      <header className="laag-auth-header">
        <div className="laag-auth-container laag-auth-header-inner">
          <Link to="/" className="laag-auth-brand" aria-label="Davrilo landing page">
            <img className="laag-auth-brand-mark" src="/davrilo-mark.png" alt="" />
            <span className="laag-auth-brand-wordmark" aria-hidden="true">
              <DavriloWordmark />
            </span>
          </Link>
          <Link to="/" className="laag-auth-back">Back to landing</Link>
        </div>
      </header>

      <main className="laag-auth-main">
        <div className="laag-auth-container laag-auth-grid">
          <AuthShowcase variant="login" />
          <section className="laag-auth-card" aria-labelledby="player-login-title">
            <h1 id="player-login-title" className="laag-auth-heading">Player Login</h1>

            {errorMsg && <div role="alert" className="laag-auth-alert laag-auth-alert--error">{errorMsg}</div>}
            {verificationRequest && (
              <div role="status" className="laag-auth-alert laag-auth-alert--verification">
                <strong>Verify your account</strong>
                <span>{verificationRequest.message}</span>
                <small>A fresh code will be sent to {verificationRequest.email}</small>
              </div>
            )}

            <form onSubmit={handleSubmit} className="laag-auth-form" noValidate>
              <div className="laag-field">
                <label htmlFor="login-identifier" className="laag-field-label">Email or player name</label>
                <input
                  id="login-identifier"
                  name="identifier"
                  type="text"
                  autoComplete="username"
                  placeholder="Email address or player name"
                  className="laag-input"
                  value={identifier}
                  onChange={(event) => {
                    setIdentifier(event.target.value);
                    setVerificationRequest(null);
                    setErrorMsg("");
                  }}
                  required
                />
              </div>

              <div className="laag-field">
                <label htmlFor="login-password" className="laag-field-label">Password</label>
                <div className="laag-login-password-control">
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    className="laag-input"
                    value={password}
                    onChange={(event) => {
                      setPassword(event.target.value);
                      setVerificationRequest(null);
                      setErrorMsg("");
                    }}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    aria-pressed={showPassword}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
                <div className="laag-auth-recovery-row">
                  <Link to="/forgot-password" className="laag-forgot-link">Forgot password?</Link>
                </div>
              </div>

              <button type="submit" className="laag-submit-btn" disabled={isSubmitting}>
                {isSubmitting
                  ? verificationRequest ? "Sending code..." : "Logging in..."
                  : verificationRequest ? "Verify your account" : "Login"}
              </button>
            </form>

            <p className="laag-auth-footer-note">
              New player? <Link to="/signup" className="laag-auth-footer-link">Register player ID</Link>
            </p>
          </section>
        </div>
      </main>
    </div>
  );
}
