module.exports = {
  testEnvironment: "node",
  testMatch: ["**/*.test.tsx"],
  transform: {
    "^.+\\.[jt]sx?$": [
      "babel-jest",
      { presets: [["babel-preset-expo", { jsxRuntime: "automatic" }]] },
    ],
  },
  moduleNameMapper: {
    "^expo/virtual/env$": "<rootDir>/tests/env.cjs",
    "^react-native$": "<rootDir>/tests/native.cjs",
    "^(expo-.*|react-native-.*)$": "<rootDir>/tests/devices.cjs",
  },
};
