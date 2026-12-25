/** @type {import('next').NextConfig} */
const nextConfig = {
  // Projects now live on the wall, so old links open that part of it.
  redirects: async () => [{ source: "/projects", destination: "/#projects", permanent: false }],
};

export default nextConfig;
