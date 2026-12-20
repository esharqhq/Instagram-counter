export class ConfigError extends Error {}

export function cfg() {
  const appId = process.env.META_APP_ID?.trim();
  const secret = process.env.META_APP_SECRET?.trim();
  const configId = process.env.META_CONFIG_ID?.trim();
  const appUrl = process.env.APP_URL?.trim().replace(/\/+$/, "");
  const sessionSecret = process.env.SESSION_SECRET ?? "";

  const missing = [
    !appId && "META_APP_ID",
    !secret && "META_APP_SECRET",
    !configId && "META_CONFIG_ID",
    !appUrl && "APP_URL",
    sessionSecret.length < 32 && "SESSION_SECRET (kamida 32 belgi)",
  ].filter(Boolean);
  if (missing.length) {
    throw new ConfigError(`Sozlanmagan environment variable: ${missing.join(", ")}`);
  }

  return {
    appId: appId!,
    secret: secret!,
    configId: configId!,
    appUrl: appUrl!,
    redirect: `${appUrl}/api/auth/callback`,
    sessionSecret,
  };
}
