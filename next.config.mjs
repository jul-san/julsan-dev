/** @type {import('next').NextConfig} */
const nextConfig = {
  // Everything lives on the wall now, so old links open that part of it.
  redirects: async () => [
    { source: "/projects", destination: "/#projects", permanent: false },
    { source: "/moments", destination: "/#all-moments", permanent: false },
  ],
};

export default nextConfig;
