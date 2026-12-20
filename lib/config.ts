export class ConfigError extends Error {}

export function cfg() {
  const appId = process.env.INSTAGRAM_APP_ID?.trim();
  const secret = process.env.INSTAGRAM_APP_SECRET?.trim();
  const appUrl = process.env.APP_URL?.trim().replace(/\/+$/, "");
  const sessionSecret = process.env.SESSION_SECRET ?? "";

  const missing = [
    !appId && "INSTAGRAM_APP_ID",
    !secret && "INSTAGRAM_APP_SECRET",
    !appUrl && "APP_URL",
    sessionSecret.length < 32 && "SESSION_SECRET (kamida 32 belgi)",
  ].filter(Boolean);
  if (missing.length) {
    throw new ConfigError(`Sozlanmagan environment variable: ${missing.join(", ")}`);
  }

  return {
    appId: appId!,
    secret: secret!,
    appUrl: appUrl!,
    redirect: `${appUrl}/api/auth/callback`,
    sessionSecret,
  };
}

export const SCOPES = "instagram_business_basic,instagram_business_manage_comments";
