// OAuth downloads may be present in the project root during local setup.
export default {
  plugins: [
    {
      name: "dashboard-entry",
      apply: "build",
      // The standalone activity library has its own single entry.
      config({ build }) {
        if (!build?.lib && !build?.rollupOptions?.input)
          return {
            build: { rollupOptions: { input: ["index.html", "admin.html"] } },
          };
      },
    },
  ],
  server: {
    fs: {
      deny: [
        ".env",
        ".env.*",
        "*.{crt,pem}",
        "**/*.p8",
        "**/.git/**",
        "**/client_secret_*.json",
      ],
    },
  },
};
