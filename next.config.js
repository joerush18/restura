const webpack = require("webpack");

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    domains: ["res.cloudinary.com"],
  },
  experimental: {
    // Server-only SDK: load it from node_modules at runtime; webpack can't bundle its ESM build.
    serverComponentsExternalPackages: ["openai"],
  },
  webpack: (config, { isServer }) => {
    if (!isServer) {
      config.resolve.fallback = {
        ...config.resolve.fallback,
        canvas: false,
        fs: false,
        path: false,
        stream: false,
        crypto: false,
        os: false,
        util: false,
        buffer: false,
        process: false,
      };
      config.plugins.push(
        new webpack.IgnorePlugin({
          resourceRegExp: /^canvas$/,
        })
      );
    }

    // Disable webpack caching to fix build issues
    config.cache = false;

    return config;
  },
};

module.exports = nextConfig;
