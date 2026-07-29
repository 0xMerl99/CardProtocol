/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: ["@card-protocol/sdk"],
  webpack: (config) => {
    // wagmi's Coinbase "Base Account" connector eagerly imports Coinbase's
    // x402 payment SDK, whose @x402/* subpackages aren't published/needed
    // for our use case (we never invoke x402 payments). Treat them as
    // empty modules instead of dragging in an unresolvable optional chain.
    config.resolve.alias = {
      ...config.resolve.alias,
      "@x402/evm": false,
      "@x402/core": false,
      "@x402/svm": false,
      // React Native / server-only optional deps pulled in by
      // MetaMask SDK and WalletConnect's logger - unused in the browser.
      "@react-native-async-storage/async-storage": false,
      "pino-pretty": false,
    };
    return config;
  },
};

export default nextConfig;
