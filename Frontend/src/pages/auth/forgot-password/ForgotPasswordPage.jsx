import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import "./stylesheet/ForgotPasswordPage.css";
import DavriloWordmark from "../../../shared/brand/DavriloWordmark";

export default function ForgotPassword() {
  const navigate = useNavigate();

  const [step, setStep] = useState("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [statusMsg, setStatusMsg] = useState("");

  const handleRequestCode = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");

    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg("Enter a valid email address linked to your player account.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/forgot-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: cleanEmail.toLowerCase() }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Could not send a recovery code");
      }

      setStatusMsg(data.message || "Check your inbox for a recovery code.");
      setStep("reset");
    } catch (error) {
      setErrorMsg(error.message || "Could not send a recovery code. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setStatusMsg("");

    const cleanCode = code.trim();
    if (!/^\d{6}$/.test(cleanCode)) {
      setErrorMsg("Enter the 6-digit recovery code.");
      return;
    }

    if (newPassword.length < 8 || newPassword.length > 72) {
      setErrorMsg("New password must be between 8 and 72 characters.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setErrorMsg("New passwords do not match.");
      return;
    }

    setIsSubmitting(true);

    try {
      const response = await fetch("/api/reset-password", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          code: cleanCode,
          newPassword,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        throw new Error(data.message || "Could not reset your password");
      }

      setStatusMsg("Password updated. Redirecting to login...");
      window.setTimeout(() => {
        navigate("/login");
      }, 1500);
    } catch (error) {
      setErrorMsg(error.message || "Could not reset your password. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="laag-reset-page">
      <header className="laag-reset-header">
        <div className="laag-reset-container laag-reset-header-inner">
          <Link to="/" className="laag-reset-brand">
            <img className="laag-reset-brand-mark" src="/davrilo-mark.png" alt="" />
            <span className="laag-reset-brand-wordmark" aria-label="Davrilo">
              <DavriloWordmark />
            </span>
          </Link>

          <Link to="/login" className="laag-reset-back">
            ← Back To Login
          </Link>
        </div>
      </header>

      <main className="laag-reset-main">
        <section className="laag-reset-card" aria-label="Password recovery">
          <div className="laag-reset-eyebrow">
            <span className="laag-reset-dot" />
            Account Recovery
          </div>

          <h1 className="laag-reset-title">
            Reset Your <span>Password.</span>
          </h1>

          <p className="laag-reset-desc">
            {step === "request"
              ? "Enter the email address linked to your player account. We will send you a recovery code."
              : `Enter the recovery code sent to ${email} along with your new password.`}
          </p>

          {errorMsg && (
            <div
              role="alert"
              className="laag-reset-alert laag-reset-alert--error"
            >
              {errorMsg}
            </div>
          )}

          {statusMsg && (
            <div
              role="status"
              className="laag-reset-alert laag-reset-alert--success"
            >
              {statusMsg}
            </div>
          )}

          {step === "request" ? (
            <form
              onSubmit={handleRequestCode}
              className="laag-reset-form"
              noValidate
            >
              <div className="laag-reset-field">
                <label htmlFor="reset-email" className="laag-reset-label">
                  Account Email
                </label>
                <input
                  id="reset-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="player@domain.com"
                  className="laag-reset-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="laag-reset-submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Sending Code..." : "Send Recovery Code"}
              </button>
            </form>
          ) : (
            <form
              onSubmit={handleResetPassword}
              className="laag-reset-form"
              noValidate
            >
              <div className="laag-reset-field">
                <label htmlFor="reset-code" className="laag-reset-label">
                  6-Digit Recovery Code
                </label>
                <input
                  id="reset-code"
                  name="code"
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  placeholder="123456"
                  className="laag-reset-input"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                />
              </div>

              <div className="laag-reset-field">
                <label
                  htmlFor="reset-new-password"
                  className="laag-reset-label"
                >
                  New Password
                </label>
                <div className="laag-reset-input-wrap">
                  <input
                    id="reset-new-password"
                    name="newPassword"
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="8 to 72 characters"
                    className="laag-reset-input laag-reset-input--pass"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                  />
                  <button
                    type="button"
                    className="laag-reset-pass-btn"
                    onClick={() => setShowPassword((prev) => !prev)}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </div>
              </div>

              <div className="laag-reset-field">
                <label
                  htmlFor="reset-confirm-password"
                  className="laag-reset-label"
                >
                  Confirm New Password
                </label>
                <input
                  id="reset-confirm-password"
                  name="confirmPassword"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
                  placeholder="Re-enter new password"
                  className="laag-reset-input"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                />
              </div>

              <button
                type="submit"
                className="laag-reset-submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Updating Password..." : "Save New Password"}
              </button>
            </form>
          )}

          <div className="laag-reset-footer">
            {step === "reset" ? (
              <button
                type="button"
                className="laag-reset-link"
                onClick={() => {
                  setStep("request");
                  setErrorMsg("");
                  setStatusMsg("");
                }}
              >
                ← Change email
              </button>
            ) : (
              <span>
                Remembered it?{" "}
                <Link to="/login" className="laag-reset-link">
                  Back to login
                </Link>
              </span>
            )}

            <Link to="/signup" className="laag-reset-link">
              Create account
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
