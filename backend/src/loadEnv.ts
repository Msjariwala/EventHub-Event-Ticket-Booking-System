if (!process.env.VERCEL) {
  try {
    // Load .env locally while avoiding requiring dotenv inside Vercel serverless bundles
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('dotenv/config');
  } catch {
    // Environment variables already provided by runtime
  }
}
