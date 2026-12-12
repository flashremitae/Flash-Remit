import { ExpoConfig, ConfigContext } from "expo/config";

export default ({ config }: ConfigContext): ExpoConfig => {
  const variant = process.env.EXPO_APP_VARIANT === "admin" ? "admin" : "customer";
  const isAdmin = variant === "admin";
  return {
    ...config,
    name: isAdmin ? "Flash Remit Admin" : "Flash Remit",
    slug: isAdmin ? "flash-remit-admin" : "flash-remit",
    scheme: isAdmin ? "flashremitadmin" : "flashremit",
    android: {
      ...config.android,
      ...(process.env.GOOGLE_SERVICES_JSON ? { googleServicesFile: "./google-services.json" } : {}),
      package: isAdmin ? "com.flashremit.admin" : "com.flashremit.app",
      versionCode: config.android?.versionCode || 1,
    },
    extra: {
      ...config.extra,
      appVariant: variant,
      eas: { ...(config.extra?.eas || {}), projectId: "63bd169f-1da9-47c4-9703-6dd626b18688" },
    },
  };
};
