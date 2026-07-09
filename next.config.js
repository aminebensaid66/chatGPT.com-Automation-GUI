/** @type {import('next').NextConfig} */
const nextConfig = {
  // Static export for Electron
  output: 'export',
  distDir: 'dist',

  // Use relative paths for assets (required for Electron)
  assetPrefix: '.',

  // Disable image optimization (not needed for static export)
  images: {
    unoptimized: true,
  },

  // Ensure trailing slashes for consistent paths
  trailingSlash: true,
}

module.exports = nextConfig
