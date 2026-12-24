import nextJest from 'next/jest.js';

// next/jest usa el mismo compilador (SWC) que la app: sin Babel aparte.
const createJestConfig = nextJest({ dir: './' });

export default createJestConfig({
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^src/(.*)$': '<rootDir>/src/$1',
    '^@public/(.*)$': '<rootDir>/public/$1',
  },
  testMatch: ['<rootDir>/src/**/*.test.{ts,tsx}'],
  // Los formularios grandes de MUI tardan con toda la suite en paralelo: 5 s daba falsas alarmas.
  testTimeout: 30000,
  // Los e2e los corre Playwright; los .test.mjs, node --test.
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/e2e/'],
});
