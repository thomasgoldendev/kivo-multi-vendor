import 'dotenv/config';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { PrismaClient } from '../generated/prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { createAuthMiddleware, APIError } from 'better-auth/api';
import { sendEmail } from './mailer';
import { getPlatformName } from '../common/platform-name';
import { buildDatabaseUrl } from '../common/database-url';

const adapter = new PrismaMariaDb(buildDatabaseUrl());
const prisma = new PrismaClient({ adapter } as any);

const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:5173';

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: 'mysql',
  }),
  session: {
    expiresIn: Number(process.env.SESSION_EXPIRES_IN) || 60 * 60,
    updateAge: Number(process.env.SESSION_UPDATE_AGE) || 60 * 30,
  },
  user: {
    additionalFields: {
      role: {
        type: 'string',
        required: false,
        input: false,
        defaultValue: 'CUSTOMER',
      },
      isBanned: {
        type: 'boolean',
        required: false,
        input: false,
        defaultValue: false,
      },
      // Exposed in the session so the frontend editor can lock premium
      // customization features without an extra API roundtrip.
      isPremium: {
        type: 'boolean',
        required: false,
        input: false,
        defaultValue: false,
      },
      premiumExpiresAt: {
        type: 'date',
        required: false,
        input: false,
      },
    },
  },
  hooks: {
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path !== '/sign-in/email') return;
      const body = ctx.body as { email?: string };
      if (!body?.email) return;
      const user = await prisma.user.findUnique({
        where: { email: body.email },
      });
      if (user?.isBanned) {
        throw new APIError('FORBIDDEN', {
          message: 'Your account has been banned. Please contact support.',
        });
      }
    }),
  },
  secret: process.env.BETTER_AUTH_SECRET!,
  baseURL: process.env.BETTER_AUTH_URL ?? 'http://localhost:3000',
  trustedOrigins: [frontendUrl],
  emailAndPassword: {
    enabled: true,
    minPasswordLength: Number(process.env.MIN_PASSWORD_LENGTH) || 8,
    requireEmailVerification: true,
    // A forgotten password may mean a compromised account, so a successful
    // reset signs out every existing session for that user.
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn:
      Number(process.env.RESET_PASSWORD_TOKEN_EXPIRES_IN) || 60 * 60,
    sendResetPassword: async ({ user, url }) => {
      console.log(`[auth] Sending password reset email to ${user.email}`);
      const platformName = await getPlatformName(prisma);
      await sendEmail({
        to: user.email,
        subject: `Reset your ${platformName} password`,
        html: `
          <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px">
            <h2 style="margin-bottom:8px">Reset your password</h2>
            <p style="color:#555">We received a request to reset your ${platformName} password. Click the button below to choose a new one.</p>
            <a href="${url}" style="display:inline-block;margin-top:16px;padding:12px 24px;background:#000;color:#fff;border-radius:6px;text-decoration:none;font-weight:600">
              Reset Password
            </a>
            <p style="margin-top:24px;font-size:12px;color:#999">
              If you did not request a password reset, you can safely ignore this email — your password will not change.
            </p>
          </div>
        `,
      });
    },
  },
  emailVerification: {
    expiresIn: Number(process.env.EMAIL_VERIFICATION_EXPIRES_IN) || 60 * 15,
    sendVerificationEmail: async ({ user, url }) => {
      console.log(`[auth] Sending verification email to ${user.email}`);
      const platformName = await getPlatformName(prisma);
      await sendEmail({
        to: user.email,
        subject: `Verify your ${platformName} account`,
        html: `
          <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:32px">
            <h2 style="margin-bottom:8px">Welcome to ${platformName}!</h2>
            <p style="color:#555">Thanks for signing up. Click the button below to verify your email address.</p>
            <a href="${url}" style="display:inline-block;margin-top:16px;padding:12px 24px;background:#000;color:#fff;border-radius:6px;text-decoration:none;font-weight:600">
              Verify Email
            </a>
            <p style="margin-top:24px;font-size:12px;color:#999">
              If you did not create a ${platformName} account, you can safely ignore this email.
            </p>
          </div>
        `,
      });
    },
    autoSignInAfterVerification: true,
  },
});
