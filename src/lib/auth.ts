import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { db, schema } from "@/lib/db";
import { mailConfigured, sendMail } from "./server/mailer";
import {
  EMAIL_VERIFICATION_EXPIRY_SECONDS,
  PASSWORD_MIN_LENGTH,
  PASSWORD_RESET_EXPIRY_SECONDS,
} from "./product-facts";

const isProduction = process.env.NODE_ENV === "production";

function normaliseOrigin(value: string | undefined): string | null {
  const trimmed = value?.trim();
  if (!trimmed) return null;
  try {
    return new URL(trimmed).origin;
  } catch {
    return null;
  }
}

const primaryOrigin = normaliseOrigin(process.env.BETTER_AUTH_URL);
const extraOrigins = (process.env.TRUSTED_ORIGINS ?? "")
  .split(",")
  .map((entry) => normaliseOrigin(entry))
  .filter((entry): entry is string => Boolean(entry));

const productionOrigins = Array.from(
  new Set([primaryOrigin, ...extraOrigins].filter((entry): entry is string => Boolean(entry))),
);

/**
 * Production trusts only the configured origins. Outside production every
 * origin is allowed so the cross-origin preview iframe keeps working. If
 * BETTER_AUTH_URL is somehow missing in production we fall back to `*` rather
 * than locking every request out — set it, it is required.
 */
const trustedOrigins = isProduction && productionOrigins.length > 0 ? productionOrigins : ["*"];

const allowedHosts =
  isProduction && productionOrigins.length > 0
    ? productionOrigins.map((origin) => new URL(origin).host)
    : ["*"];

const emailReady = mailConfigured();

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: PASSWORD_MIN_LENGTH,
    resetPasswordTokenExpiresIn: PASSWORD_RESET_EXPIRY_SECONDS,
    requireEmailVerification: emailReady,
    sendResetPassword: async ({ user, url }) => {
      await sendMail({
        to: user.email,
        subject: "Reset your DOCNYX password",
        text: `We received a request to reset your DOCNYX password.\n\nOpen this link to choose a new password:\n${url}\n\nIf you did not ask for this, you can ignore this email.`,
      });
    },
  },
  emailVerification: {
    expiresIn: EMAIL_VERIFICATION_EXPIRY_SECONDS,
    sendOnSignUp: emailReady,
    autoSignInAfterVerification: true,
    sendVerificationEmail: async ({ user, url }) => {
      await sendMail({
        to: user.email,
        subject: "Verify your DOCNYX email",
        text: `Welcome to DOCNYX.\n\nConfirm your email address to activate your account:\n${url}\n\nIf you did not create this account, you can ignore this email.`,
      });
    },
  },
  session: {
    // Explicit rather than implicit: 7-day sessions, refreshed daily.
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
  },
  baseURL: {
    allowedHosts,
    fallback: process.env.BETTER_AUTH_URL,
  },
  trustedOrigins,
  advanced: {
    defaultCookieAttributes: {
      // Same-origin production uses Lax. The dev/preview build is embedded in a
      // cross-origin iframe, which needs SameSite=None.
      sameSite: isProduction ? "lax" : "none",
      secure: true,
    },
  },
  plugins: [nextCookies()],
});

export type Session = typeof auth.$Infer.Session;
export type SessionUser = Session["user"];
