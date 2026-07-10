import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '..',
  roots: ['<rootDir>/tests'],
  setupFiles: ['<rootDir>/tests/jest.setup.ts'],
  testMatch: [
    '<rootDir>/tests/unit/**/*.test.ts',
    '<rootDir>/tests/integration/**/*.test.ts',
  ],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: '<rootDir>/tsconfig.json',
    }],
  },
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/ai/dev.ts',
  ],
  coverageDirectory: '<rootDir>/tests/reports/coverage',
  reporters: [
    'default',
    ['jest-html-reporter', {
      outputPath: '<rootDir>/tests/reports/jest-report.html',
      pageTitle: 'WankaFood - Reporte de Pruebas Unitarias',
    }],
  ],
};

export default config;
