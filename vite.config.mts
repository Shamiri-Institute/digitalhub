import vinext from "vinext";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [vinext()],
  server: { port: Number(process.env.PORT ?? 3000), strictPort: true },
});
