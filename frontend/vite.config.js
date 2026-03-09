import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173
    },
    build: {
        rollupOptions: {
            output: {
                manualChunks: {
                    framework: ["react", "react-dom", "react-router-dom"],
                    data: ["@tanstack/react-query"],
                    motion: ["framer-motion"],
                    icons: ["lucide-react"],
                    toast: ["sonner"]
                }
            }
        }
    }
});
