module.exports = ({ config }) => {
  // Expo Go uses the same public client configuration as the store build.
  const env = require("./eas.json").build.production.env;
  for (const key of [
    "EXPO_PUBLIC_SUPABASE_URL",
    "EXPO_PUBLIC_SUPABASE_ANON_KEY",
  ]) {
    process.env[key] ??= env[key];
  }
  const domain = process.env.EXPO_PUBLIC_DOMAIN;
  if (domain && /^[a-z0-9.-]+$/.test(domain)) {
    config.ios.associatedDomains = ["applinks:" + domain];
    config.android.intentFilters = [
      {
        action: "VIEW",
        autoVerify: true,
        category: ["BROWSABLE", "DEFAULT"],
        data: ["/d/", "/duel/", "/vs/", "/clan/"].map((pathPrefix) => ({
          scheme: "https",
          host: domain,
          pathPrefix,
        })),
      },
    ];
  }
  return config;
};
