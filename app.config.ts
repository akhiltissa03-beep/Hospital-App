import appJson from "./app.json";

const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, "");

if (!apiUrl) {
  throw new Error(
    "EXPO_PUBLIC_API_URL is required. Set it in .env for local builds or in EAS environment variables for EAS builds.",
  );
}

if (!/^https?:\/\/[^\s]+$/i.test(apiUrl)) {
  throw new Error("EXPO_PUBLIC_API_URL must be an http:// or https:// URL.");
}

export default {
  ...appJson.expo,
  extra: {
    ...appJson.expo.extra,
  },
};
