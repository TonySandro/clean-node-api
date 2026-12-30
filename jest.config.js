// The test scripts run Jest with --experimental-vm-modules because the MongoDB driver 7
// loads "os" through a dynamic import(), which the Jest sandbox rejects without it.
module.exports = {
  roots: ["<rootDir>/src"],
  // clearMocks: true,
  // collectCoverage: true,
  collectCoverageFrom: ["<rootDir>/src/**/*.ts", "!<rootDir>/src/main/**"],
  coverageDirectory: "coverage",
  // coverageProvider: "v8",
  testEnvironment: "node",
  preset: "@shelf/jest-mongodb",
  transform: {
    ".+\\.ts$": "ts-jest",
  },
};
