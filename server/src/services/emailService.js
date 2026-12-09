import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';

let cachedTransporter = null;

function getTransporter() {
  if (!env.smtp.enabled) return null;
  if (!cachedTransporter) {
    cachedTransporter = nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: {
        user: env.smtp.user,
        pass: env.smtp.pass,
      },
    });
  }
  return cachedTransporter;
}

export async function sendEmail({ to, subject, text, html }) {
  const transporter = getTransporter();
  if (!transporter) {
    return {
      sent: false,
      status: 'smtp_not_configured',
    };
  }

  try {
    const info = await transporter.sendMail({
      from: env.smtp.from,
      to,
      subject,
      text,
      html,
    });
    return {
      sent: true,
      status: 'sent',
      messageId: info.messageId,
    };
  } catch (err) {
    logger.warn('Email delivery failed', { to, subject, error: err.message });
    return {
      sent: false,
      status: 'delivery_failed',
      error: err.message,
    };
  }
}
