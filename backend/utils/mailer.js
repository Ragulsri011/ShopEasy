const nodemailer = require("nodemailer");

function isMailerConfigured() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.EMAIL_FROM);
}

async function sendPasswordResetEmail({ to, name, resetUrl }) {
  if (!isMailerConfigured()) {
    const error = new Error("Password reset email is not configured. Set the SMTP values in backend/.env.");
    error.statusCode = 503;
    throw error;
  }
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: process.env.SMTP_SECURE === "true",
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to,
    subject: "Reset your ShopEase password",
    text: `Hi ${name},\n\nUse this link within 30 minutes to reset your ShopEase password:\n${resetUrl}\n\nIf you did not request this, you can ignore this email.`,
  });
}

module.exports = { sendPasswordResetEmail };
