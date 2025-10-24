/** @type {import('next').NextConfig} */
const { withSentryConfig } = require('@sentry/nextjs');

const nextConfig = {
  experimental: {
    instrumentationHook: true,
  },
};

const sentryWebpackPluginOptions = {
  silent: true,
  org: "your-org",
  project: "your-project",
};

module.exports = withSentryConfig(nextConfig, sentryWebpackPluginOptions);