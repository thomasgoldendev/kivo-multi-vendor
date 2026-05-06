import 'dotenv/config';
import nodemailer from 'nodemailer';

export async function sendEmail({
  to,
  subject,
  html,
}: {
  to: string;
  subject: string;
  html: string;
}) {
  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 15_000,
  });

  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM ?? '"Cheebo" <no-reply@cheebo.app>',
      to,
      subject,
      html,
    });
    console.log(`[mailer] Email sent to ${to} — messageId: ${info.messageId}`);
  } catch (err) {
    console.error('[mailer] Failed to send email:', err);
    throw err;
  }
}
