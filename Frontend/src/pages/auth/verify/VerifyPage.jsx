import React, { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import "./stylesheet/VerifyPage.css";
import DavriloWordmark from "../../../shared/brand/DavriloWordmark";

const CODE_LENGTH = 6;

export default function Verify() {
  const location = useLocation();
  const navigate = useNavigate();
  const email = location.state?.email || "";

  const [digits, setDigits] = useState(Array(CODE_LENGTH).fill(""));
  const [errorMsg, setErrorMsg] = useState("");
  const [statusMsg, setStatusMsg] = useState(location.state?.statusMessage || "");
  const [isVerifying, setIsVerifying] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [cooldown, setCooldown] = useState(() => Math.max(0, Number(location.state?.resendAfterSeconds) || 0));
  const inputRefs = useRef([]);

  useEffect(() => {
    if (cooldown <= 0) return undefined;

    const timer = window.setTimeout(() => {
      setCooldown((seconds) => seconds - 1);
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [cooldown]);

  const handleChange = (index, value) => {
    const digit = value.replace(/\D/g, "").slice(-1);
    setDigits((current) =>
      current.map((item, itemIndex) => (itemIndex === index ? digit : item))
    );

    if (digit && index < CODE_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, event) => {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (event) => {
    const pastedDigits = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, CODE_LENGTH);

    if (!pastedDigits) return;

    event.preventDefault();
    setDigits((current) =>
      current.map((_, index) => pastedDigits[index] || "")
    );
    inputRefs.current[Math.min(pastedDigits.length, CODE_LENGTH - 1)]?.focus();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setErrorMsg("");
    setStatusMsg("");

    if (!email) {
      setErrorMsg("Missing signup email. Please start signup again.");
      return;
    }
    const otp = digits.join("");
    if (!/^\d{6}$/.test(otp)) {
      setErrorMsg("Enter the complete 6-digit verification code.");
      return;
    }

    setIsVerifying(true);
    try {
      const response = await fetch("/api/verify", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          otp,
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || "Could not verify the code.");
      }

      navigate("/dashboard", {
        replace: true,
        state: {
          verificationMessage: data.message || "OTP verified successfully.",
          isFirstLogin: data.isFirstLogin === true,
        },
      });
    } catch (error) {
      setErrorMsg(
        error instanceof Error
          ? error.message
          : "Could not verify the account. Please try again."
      );
    } finally {
      setIsVerifying(false);
    }
  };

  const handleResend = async () => {
    if (!email || cooldown > 0 || isResending) return;

    setErrorMsg("");
    setStatusMsg("");
    setIsResending(true);
    try {
      const response = await fetch("/api/resend-otp", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        if (data.code === "RESEND_COOLDOWN") {
          setStatusMsg(data.message || "A verification code was sent recently. Check your inbox.");
          setCooldown(Math.max(1, Number(data.details?.retryAfterSeconds) || 30));
          return;
        }
        throw new Error(data.message || "Could not resend verification code");
      }

      setStatusMsg(data.message || "Verification code sent");
      setCooldown(30);
    } catch (error) {
      setErrorMsg(
        error instanceof Error
          ? error.message
          : "Could not resend verification code"
      );
    } finally {
      setIsResending(false);
    }
  };

  return (
    <div className="laag-verify-page">
      <header className="laag-verify-header">
        <div className="laag-verify-container laag-verify-header-inner">
          <Link to="/" className="laag-verify-brand">
            <img className="laag-verify-brand-mark" src="/davrilo-mark.png" alt="" />
            <span className="laag-verify-brand-wordmark" aria-label="Davrilo">
              <DavriloWordmark />
            </span>
          </Link>

          <Link to="/signup" className="laag-verify-back">
            ← Back To Signup
          </Link>
        </div>
      </header>

      <main className="laag-verify-main">
        <section className="laag-verify-card" aria-label="Verification form">
          <div className="laag-verify-eyebrow">
            <span className="laag-verify-dot" />
            Identity Check
          </div>

          <h1 className="laag-verify-title">
            Verify Your <span>Account.</span>
          </h1>

          <p className="laag-verify-desc">
            Enter the 6-digit verification code sent to{" "}
            <span className="laag-verify-email">
              {email || "your email address"}
            </span>
            . Check your spam or junk folder if it does not arrive. You can request another code below.
          </p>

          {errorMsg && (
            <div
              role="alert"
              className="laag-verify-alert laag-verify-alert--error"
            >
              {errorMsg}
            </div>
          )}

          {statusMsg && (
            <div
              role="status"
              className="laag-verify-alert laag-verify-alert--success"
            >
              {statusMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate>
            <div className="laag-otp-grid" onPaste={handlePaste}>
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  maxLength={1}
                  aria-label={`Verification digit ${index + 1}`}
                  className={`laag-otp-box ${digit ? "has-value" : ""}`}
                  value={digit}
                  onChange={(e) => handleChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                />
              ))}
            </div>

            <button
              type="submit"
              className="laag-verify-submit"
              disabled={isVerifying}
            >
              {isVerifying ? "Verifying Code..." : "Verify and Continue"}
            </button>
          </form>

          <div className="laag-verify-actions">
            <button
              type="button"
              className="laag-resend-btn"
              onClick={handleResend}
              disabled={cooldown > 0 || !email || isResending}
            >
              {isResending
                ? "Sending..."
                : cooldown > 0
                  ? `Resend Code (${cooldown}s)`
                  : "Resend Code"}
            </button>

            <Link to="/login" className="laag-verify-link">
              Switch account / Login
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}
