import './loadEnv';
import { prisma } from './infrastructure/db/prismaClient';
import { createApp } from './presentation/app';

const port = Number(process.env.PORT) || 5000;
const app = createApp();

if (!process.env.VERCEL) {
  const host = '0.0.0.0';
  const server = app.listen(port, host, () => {
    console.log(`Server running on http://${host}:${port}`);
  });

  const shutdown = (signal: string) => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

export default app;
