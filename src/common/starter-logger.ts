import { ConfigService } from '@nestjs/config';
import { AppLogger } from './app.logger';
import * as os from 'os';
import { getClientOrigins } from '../config/cors.config';

const getLocalIpAddress = (): string => {
  const interfaces = os.networkInterfaces();
  for (const networkInterfaces of Object.values(interfaces)) {
    if (!networkInterfaces) continue;
    for (const networkInterface of networkInterfaces) {
      if (
        networkInterface.family === 'IPv4' &&
        !networkInterface.internal &&
        networkInterface.address
      ) {
        return networkInterface.address;
      }
    }
  }
  return 'Not found';
};

export const logStartupInfo = (logger: AppLogger, config: ConfigService) => {
  const port = config.getOrThrow<number>('app.port');

  const env = config.getOrThrow<string>('app.env');

  const apiPrefix = config.getOrThrow<string>('app.apiPrefix');

  const corsOrigins = getClientOrigins(config);

  const datbaseName = config.getOrThrow<string>('mongo.databaseName');

  const mongoUrl = config.getOrThrow<string>('mongo.url');

  const localIp = getLocalIpAddress();

  const lines = [
    ['🚀 Portfolio Server', 'Running'],
    ['🌐 Localhost', `http://localhost:${port}`],
    ['🖥️  Loopback', `http://127.0.0.1:${port}`],
    [
      '📡 Network',
      localIp !== 'Not found' ? `http://${localIp}:${port}` : 'Not found',
    ],
    ['🌍 Environment', env],
    ['📦 Port', String(port)],
    ['🔗 API Prefix', apiPrefix],
    ['🗄️  Db Name', datbaseName],
    ['🗄️  Db URL', mongoUrl],
    ['🔐 CORS Origins', corsOrigins.join(', ') || 'None'],
  ].map(([key, value]) => `${key}: ${value}`);

  const contentWidth = Math.max(...lines.map((line) => line.length), 30);

  const horizontal = '-'.repeat(contentWidth + 2);

  logger.log(`┌${horizontal}┐`, 'Bootstrap');
  logger.log(`│ ${' '.repeat(contentWidth)} │`, 'Bootstrap');

  for (const line of lines) {
    logger.log(`│ ${line.padEnd(contentWidth)} │`, 'Bootstrap');
  }

  logger.log(`│ ${' '.repeat(contentWidth)} │`, 'Bootstrap');
  logger.log(`└${horizontal}┘`, 'Bootstrap');
};
