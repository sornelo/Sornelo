const nodemailer = require("nodemailer");
const AppError = require("../../shared/app-error");
const { smtpPort } = require("../../config/environment");

function createTransporter() {
  const host = process.env.SMTP_HOST;
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  if (!host || !user || !pass) {
    throw new AppError(503, "Email delivery is not configured", "EMAIL_NOT_CONFIGURED");
  }

  return nodemailer.createTransport({
    host,
    port: smtpPort,
    secure: smtpPort === 465,
    requireTLS: smtpPort !== 465,
    connectionTimeout: 7000,
    greetingTimeout: 7000,
    socketTimeout: 10000,
    auth: { user, pass },
  });
}

async function sendAccountCode(email, code, purpose = "verification") {
  const isPasswordReset = purpose === "password-reset";
  const sender = process.env.SMTP_USER;
  const senderName = process.env.SMTP_FROM_NAME || "Sornelo";
  const action = isPasswordReset ? "reset your Sornelo password" : "verify your Sornelo account";
  const expiryNote = isPasswordReset
    ? "This code expires in 15 minutes. If you did not request a password reset, you can ignore this email."
    : "This code expires in 24 hours. If you did not create an account, you can ignore this email.";

  const transporter = createTransporter();
  const info = await transporter.sendMail({
    from: { name: senderName, address: sender },
    replyTo: sender,
    to: email,
    subject: isPasswordReset ? "Your Sornelo password reset code" : "Your Sornelo verification code",
    text: ["Hi,", "", `Use ${code} to ${action}.`, "", expiryNote, "", "Sornelo"].join("\n"),
    html: [
      "<p>Hi,</p>",
      `<p>Use <strong>${code}</strong> to ${action}.</p>`,
      `<p>${expiryNote}</p>`,
      "<p>Sornelo</p>",
    ].join(""),
  });

  const accepted = (info.accepted || []).some(
    (recipient) => typeof recipient === "string" && recipient.toLowerCase() === email.toLowerCase(),
  );
  if (!accepted) throw new Error("Email provider did not accept the recipient");
}

module.exports = { sendAccountCode };
