var config = {
    content: ["./index.html", "./src/**/*.{ts,tsx}"],
    darkMode: "class",
    theme: {
        extend: {
            colors: {
                bg: "hsl(var(--bg) / <alpha-value>)",
                panel: "hsl(var(--panel) / <alpha-value>)",
                panelAlt: "hsl(var(--panel-alt) / <alpha-value>)",
                text: "hsl(var(--text) / <alpha-value>)",
                muted: "hsl(var(--muted) / <alpha-value>)",
                border: "hsl(var(--border) / <alpha-value>)",
                brand: "hsl(var(--brand) / <alpha-value>)",
                brandStrong: "hsl(var(--brand-strong) / <alpha-value>)",
                accent: "hsl(var(--accent) / <alpha-value>)",
                success: "hsl(var(--success) / <alpha-value>)",
                warning: "hsl(var(--warning) / <alpha-value>)",
                danger: "hsl(var(--danger) / <alpha-value>)"
            },
            fontFamily: {
                body: ["IBM Plex Sans", "sans-serif"],
                display: ["Space Grotesk", "sans-serif"]
            },
            boxShadow: {
                panel: "0 20px 60px -24px rgba(15, 23, 42, 0.28)"
            },
            backgroundImage: {
                "hero-mesh": "radial-gradient(circle at top left, rgba(13, 148, 136, 0.16), transparent 30%), radial-gradient(circle at top right, rgba(245, 158, 11, 0.12), transparent 28%), linear-gradient(180deg, rgba(255,255,255,0.72), rgba(255,255,255,0))"
            }
        }
    },
    plugins: []
};
export default config;
