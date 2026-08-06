/** @type {import('next').NextConfig} */
const nextConfig = {
  // `standalone` emits a self-contained server in `.next/standalone`
  // so the Docker image only needs to ship what the runtime actually
  // requires (deps referenced by the graph, app code, public/static).
  output: "standalone",
};

export default nextConfig;
