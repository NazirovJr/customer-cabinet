import { defineConfig } from '@playwright/test';
import base from './playwright.config';

// Воспроизводимые скриншоты для README: npm run screenshots -w @gector/web
export default defineConfig({ ...base, testDir: './e2e', testMatch: 'screenshots.shot.ts', projects: [{ name: 'shots' }], reporter: 'list' });
