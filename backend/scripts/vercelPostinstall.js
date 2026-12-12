const { execSync } = require('node:child_process');

execSync('npx prisma generate', { stdio: 'inherit' });

if (process.env.VERCEL && process.env.DATABASE_URL) {
  execSync('npx prisma migrate deploy', { stdio: 'inherit' });
}
