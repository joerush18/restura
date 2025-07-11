/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "2rem",
      screens: {
        "2xl": "1400px",
      },
    },
    extend: {
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        sidebar: {
          DEFAULT: "hsl(var(--sidebar-background))",
          foreground: "hsl(var(--sidebar-foreground))",
          primary: "hsl(var(--sidebar-primary))",
          "primary-foreground": "hsl(var(--sidebar-primary-foreground))",
          accent: "hsl(var(--sidebar-accent))",
          "accent-foreground": "hsl(var(--sidebar-accent-foreground))",
          border: "hsl(var(--sidebar-border))",
          ring: "hsl(var(--sidebar-ring))",
        },
        restura: {
          50: "#F1FCF2",
          100: "#E2F7E4",
          200: "#C3EECA",
          300: "#97DDA3",
          400: "#6FC97F",
          500: "#47B65A",
          600: "#339447",
          700: "#277537",
          800: "#21602E",
          900: "#1B5026",
          950: "#0E3517",
        },
        burgundy: {
          50: "#F5FCF7",
          100: "#E9F7EE",
          200: "#D3EEDC",
          300: "#AFDBC0",
          400: "#7DC99A",
          500: "#54B278",
          600: "#3A9858",
          700: "#2B7B45",
          800: "#26633A",
          900: "#245434",
          950: "#0F301B",
        },
        gold: {
          50: "#F2FCE2",
          100: "#E2F7C4",
          200: "#CEF092",
          300: "#B7E55B",
          400: "#A0D833",
          500: "#8DC118",
          600: "#729C09",
          700: "#577410",
          800: "#465E12",
          900: "#395011",
          950: "#1C2F05",
        },
        charcoal: {
          50: "#F6F9F7",
          100: "#EBF3ED",
          200: "#D2E3D6",
          300: "#A8C6B0",
          400: "#7AA985",
          500: "#5A8F67",
          600: "#467552",
          700: "#395F45",
          800: "#2F5239",
          900: "#2A4830",
          950: "#1A2E1E",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        // Custom loading animations
        "gradient-move": {
          "0%, 100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
        "pulse-slow": {
          "0%, 100%": { opacity: "0.3" },
          "50%": { opacity: "0.6" },
        },
        "pulse-fast": {
          "0%, 100%": { opacity: "0.7" },
          "50%": { opacity: "1" },
        },
        "bounce-slow": {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-16px)" },
        },
        "fade-in-up": {
          "0%": { opacity: "0", transform: "translateY(20px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "bounce-dot": {
          "0%, 80%, 100%": { transform: "scale(1)" },
          "40%": { transform: "scale(1.4)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.3s ease-out",
        "accordion-up": "accordion-up 0.3s ease-out",
        // Custom loading animations
        "gradient-move": "gradient-move 6s ease-in-out infinite",
        "pulse-slow": "pulse-slow 3s ease-in-out infinite",
        "pulse-fast": "pulse-fast 1.2s ease-in-out infinite",
        "bounce-slow": "bounce-slow 1.8s infinite",
        "fade-in-up":
          "fade-in-up 0.8s cubic-bezier(0.39, 0.575, 0.565, 1) both",
        "bounce-dot": "bounce-dot 1.2s infinite",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};
