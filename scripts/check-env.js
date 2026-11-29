const apiUrl = process.env.EXPO_PUBLIC_API_URL?.trim().replace(/\/+$/, "");

if (!apiUrl) {
  console.error("Build failed: EXPO_PUBLIC_API_URL is required in .env or EAS environment variables.");
  process.exit(1);
}

if (!/^https?:\/\/[^\s]+$/i.test(apiUrl)) {
  console.error("Build failed: EXPO_PUBLIC_API_URL must be an http:// or https:// URL.");
  process.exit(1);
}

console.log(`Build environment verified: ${apiUrl}`);
