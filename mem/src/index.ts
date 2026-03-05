#!/usr/bin/env node

import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { createServer } from './server';
import { getDatabase, closeDatabase } from './db/connection';
import { createHttpServer } from './http/api';
import { startTtlCleanup, stopTtlCleanup } from './utils/ttl';
import { startAutoBackup, stopAutoBackup } from './utils/backup';
import { getHttpPort, isHttpEnabled, isNetworkMode } from './utils/config';
import { parseCliArgs, runCliCommand } from './cli';
import { logger } from './utils/logger';

async function main(): Promise<void> {
  // Parse CLI arguments
  const cliArgs = process.argv.slice(2);
  const { command, args, flags } = parseCliArgs(cliArgs);

  // Handle --network and --port flags
  if (flags.network) process.env.OPENMEMORY_NETWORK = 'true';
  if (flags.port) process.env.OPENMEMORY_HTTP_PORT = String(flags.port);

  // Run CLI command if it's not 'start'
  const handled = await runCliCommand(command, args, flags);
  if (handled) return;

  // ---- Start server mode ----

  logger.info('Starting OpenMemory v3.0.0...');

  // Initialize database
  getDatabase();

  // Start TTL cleanup + auto-backup
  startTtlCleanup();
  startAutoBackup();

  // Start HTTP server if enabled
  if (isHttpEnabled()) {
    const httpApp = createHttpServer();
    const port = getHttpPort();
    const host = isNetworkMode() ? '0.0.0.0' : 'localhost';

    httpApp.listen(port, host, () => {
      logger.info(`HTTP API + Dashboard running at http://${host}:${port}`);
      if (isNetworkMode()) {
        // Get local IP for display
        const os = require('os');
        const interfaces = os.networkInterfaces();
        for (const name of Object.keys(interfaces)) {
          for (const iface of interfaces[name]) {
            if (iface.family === 'IPv4' && !iface.internal) {
              logger.info(`LAN access: http://${iface.address}:${port}`);
            }
          }
        }
      }
    });
  }

  // Create and start MCP server
  const server = createServer();
  const transport = new StdioServerTransport();

  // Graceful shutdown
  const shutdown = () => {
    logger.info('Shutting down...');
    stopTtlCleanup();
    stopAutoBackup();
    closeDatabase();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);

  await server.connect(transport);
  logger.info('OpenMemory MCP server is running.');
}

main().catch((error) => {
  logger.error('Fatal error starting server:', error);
  closeDatabase();
  process.exit(1);
});
