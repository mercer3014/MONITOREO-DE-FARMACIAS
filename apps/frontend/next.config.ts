import path from "node:path";
import type { NextConfig } from "next";

// `||` y no `??`: una variable declarada pero vacía también usa el valor local.
const API_INTERNA = (process.env.API_INTERNAL_URL || "http://localhost:3010").replace(/\/+$/, "");

const nextConfig: NextConfig = {
  // Servidor autocontenido para la imagen Docker; la raíz del monorepo permite incluir @farmacia/shared.
  output: "standalone",
  outputFileTracingRoot: path.resolve(process.cwd(), "../.."),
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // El mapa es la portada: los enlaces antiguos a /mapa conservan sus parámetros.
  async redirects() {
    return [{ source: "/mapa", destination: "/", permanent: true }];
  },
  /*
   * La API se sirve bajo el mismo dominio que el sitio, para que las cookies del
   * panel sean propias. El destino se fija al compilar.
   */
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_INTERNA}/api/:path*` }];
  },
};

export default nextConfig;
