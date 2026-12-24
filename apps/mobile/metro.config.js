const path = require("node:path");
const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
// Read shared inputs in place. The repository root may contain OAuth downloads.
const shared = [
  "src",
  "public",
  "docs/phase-0a/levels",
  "docs/phase-1f/levels",
  "docs/phase-1h/levels",
  "docs/phase-1i/levels",
  "docs/phase-1j/levels",
  "docs/phase-1k/levels",
  "docs/phase-1k/resistance/levels",
  "docs/phase-2/mail/levels",
  "docs/phase-2/mail/v5",
];
config.watchFolders.push(
  ...shared.map((dir) => path.resolve(__dirname, "../..", dir)),
);
config.resolver.nodeModulesPaths.push(path.join(__dirname, "node_modules"));

module.exports = config;
