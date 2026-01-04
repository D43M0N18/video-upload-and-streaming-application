#!/usr/bin/env node
/**
 * Clean Old Logs Script
 * Removes log files older than specified retention period
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const LOGS_DIR = path.join(__dirname, '../logs');
const RETENTION_DAYS = parseInt(process.env.LOG_RETENTION_DAYS || 30);
const DRY_RUN = process.argv.includes('--dry-run');

function cleanOldLogs() {
  console.log('=== Clean Old Logs ===\n');
  console.log(`Logs directory: ${LOGS_DIR}`);
  console.log(`Retention period: ${RETENTION_DAYS} days`);
  console.log(`Dry run: ${DRY_RUN ? 'Yes' : 'No'}\n`);

  if (!fs.existsSync(LOGS_DIR)) {
    console.log('Logs directory does not exist. Nothing to clean.');
    return;
  }

  const now = Date.now();
  const retentionMs = RETENTION_DAYS * 24 * 60 * 60 * 1000;
  const cutoffDate = new Date(now - retentionMs);

  console.log(`Removing logs older than: ${cutoffDate.toISOString()}\n`);

  let removedCount = 0;
  let removedSize = 0;

  const files = fs.readdirSync(LOGS_DIR);

  files.forEach(file => {
    const filePath = path.join(LOGS_DIR, file);
    const stats = fs.statSync(filePath);

    if (stats.isFile() && stats.mtime < cutoffDate) {
      const fileSize = stats.size;
      const fileSizeMB = (fileSize / (1024 * 1024)).toFixed(2);

      console.log(`${DRY_RUN ? '[DRY RUN] Would remove' : 'Removing'}: ${file} (${fileSizeMB} MB, ${stats.mtime.toISOString()})`);

      if (!DRY_RUN) {
        fs.unlinkSync(filePath);
      }

      removedCount++;
      removedSize += fileSize;
    }
  });

  const removedSizeMB = (removedSize / (1024 * 1024)).toFixed(2);

  console.log(`\n=== Summary ===`);
  console.log(`Files ${DRY_RUN ? 'to be removed' : 'removed'}: ${removedCount}`);
  console.log(`Space ${DRY_RUN ? 'to be freed' : 'freed'}: ${removedSizeMB} MB`);

  if (DRY_RUN) {
    console.log('\nRun without --dry-run flag to actually remove files.');
  }
}

cleanOldLogs();
