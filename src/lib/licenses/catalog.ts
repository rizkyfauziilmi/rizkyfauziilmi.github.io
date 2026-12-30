import { APP_COPYRIGHT, APP_LICENSE, APP_LICENSE_TEXT } from "@/lib/app-info"
import { TRACKS } from "@/lib/music/tracks"

export type ProjectLicense = {
  name: string
  spdx: string
  summary: string
  copyright: string
  text: string
}

export type CreditEntry = {
  name: string
  purpose: string
  license: string
}

/** License applying to the Kyra OS project and its original bundled assets. */
export const PROJECT_LICENSE: ProjectLicense = {
  name: APP_LICENSE,
  spdx: APP_LICENSE,
  summary: "Kyra OS is free and open source under the MIT License.",
  copyright: APP_COPYRIGHT,
  text: APP_LICENSE_TEXT,
}

/** Direct runtime dependencies from `package.json`. */
export const RUNTIME_DEPENDENCIES: readonly CreditEntry[] = [
  {
    name: "@base-ui/react",
    purpose: "Accessible, unstyled UI primitives behind the shadcn components",
    license: "MIT",
  },
  {
    name: "@fontsource-variable/geist",
    purpose: "Geist variable font files and styles",
    license: "OFL-1.1",
  },
  {
    name: "@fontsource-variable/geist-mono",
    purpose: "Geist Mono variable font files and styles",
    license: "OFL-1.1",
  },
  {
    name: "@hookform/resolvers",
    purpose: "React Hook Form validation resolvers",
    license: "MIT",
  },
  {
    name: "@ridemountainpig/svgl-react",
    purpose: "SVG logo and icon rendering components",
    license: "MIT",
  },
  {
    name: "@tailwindcss/vite",
    purpose: "Tailwind CSS integration for Vite",
    license: "MIT",
  },
  {
    name: "@xterm/addon-fit",
    purpose: "Fits the terminal viewport to its container",
    license: "MIT",
  },
  {
    name: "@xterm/xterm",
    purpose: "In-browser terminal emulator",
    license: "MIT",
  },
  {
    name: "class-variance-authority",
    purpose: "Variant-based class composition for UI primitives",
    license: "Apache-2.0",
  },
  {
    name: "cmdk",
    purpose: "Searchable command menu and app drawer",
    license: "MIT",
  },
  {
    name: "cn",
    purpose: "Class name helper used by UI primitives",
    license: "MIT",
  },
  {
    name: "date-fns",
    purpose: "Date formatting and manipulation",
    license: "MIT",
  },
  {
    name: "github-slugger",
    purpose: "GitHub-style heading anchor slugs",
    license: "ISC",
  },
  {
    name: "ky",
    purpose: "Fetch-based HTTP client with timeout and abort handling",
    license: "MIT",
  },
  {
    name: "lucide-react",
    purpose: "Icon set used across the desktop interface",
    license: "ISC",
  },
  {
    name: "motion",
    purpose: "Window, dock, and interface animations",
    license: "MIT",
  },
  {
    name: "pdfjs-dist",
    purpose: "Read-only PDF rendering in the Viewer window",
    license: "Apache-2.0",
  },
  {
    name: "react",
    purpose: "UI component runtime",
    license: "MIT",
  },
  {
    name: "react-day-picker",
    purpose: "Calendar date picker component",
    license: "MIT",
  },
  {
    name: "react-dom",
    purpose: "React renderer for the browser DOM",
    license: "MIT",
  },
  {
    name: "react-error-boundary",
    purpose: "Error boundaries for crash isolation",
    license: "MIT",
  },
  {
    name: "react-hook-form",
    purpose: "Form state and validation",
    license: "MIT",
  },
  {
    name: "react-markdown",
    purpose: "Markdown rendering for documents and project READMEs",
    license: "MIT",
  },
  {
    name: "react-resizable-panels",
    purpose: "Resizable split panes in Code",
    license: "MIT",
  },
  {
    name: "rehype-raw",
    purpose: "Parses embedded HTML in Markdown",
    license: "MIT",
  },
  {
    name: "rehype-sanitize",
    purpose: "Sanitizes rendered Markdown HTML",
    license: "MIT",
  },
  {
    name: "remark-gfm",
    purpose: "GitHub Flavored Markdown support",
    license: "MIT",
  },
  {
    name: "shadcn",
    purpose: "shadcn component CLI and registry metadata",
    license: "MIT",
  },
  {
    name: "shiki",
    purpose: "Syntax highlighting for Code and Markdown",
    license: "MIT",
  },
  {
    name: "slice-ansi",
    purpose: "ANSI-aware slicing for terminal spectrum rendering",
    license: "MIT",
  },
  {
    name: "string-width",
    purpose: "Display width measurement for terminal spectrum rendering",
    license: "MIT",
  },
  {
    name: "suncalc",
    purpose: "Sunrise and sunset calculations for Night Light",
    license: "BSD-2-Clause",
  },
  {
    name: "tailwindcss",
    purpose: "Utility-first CSS framework",
    license: "MIT",
  },
  {
    name: "tw-animate-css",
    purpose: "Animation utilities for Tailwind CSS",
    license: "MIT",
  },
  {
    name: "zod",
    purpose: "Runtime schema validation",
    license: "MIT",
  },
  {
    name: "zustand",
    purpose: "Client-side state management",
    license: "MIT",
  },
]

/** Direct development dependencies from `package.json`. */
export const DEVELOPMENT_DEPENDENCIES: readonly CreditEntry[] = [
  {
    name: "@eslint/js",
    purpose: "ESLint recommended JavaScript rules",
    license: "MIT",
  },
  {
    name: "@testing-library/jest-dom",
    purpose: "DOM matchers for tests",
    license: "MIT",
  },
  {
    name: "@testing-library/react",
    purpose: "React testing utilities",
    license: "MIT",
  },
  {
    name: "@testing-library/user-event",
    purpose: "Simulated user interactions for tests",
    license: "MIT",
  },
  {
    name: "@types/node",
    purpose: "TypeScript definitions for Node.js",
    license: "MIT",
  },
  {
    name: "@types/react",
    purpose: "TypeScript definitions for React",
    license: "MIT",
  },
  {
    name: "@types/react-dom",
    purpose: "TypeScript definitions for React DOM",
    license: "MIT",
  },
  {
    name: "@vitejs/plugin-react",
    purpose: "React support for Vite",
    license: "MIT",
  },
  {
    name: "@vitest/coverage-v8",
    purpose: "V8 coverage reporting for Vitest",
    license: "MIT",
  },
  {
    name: "eslint",
    purpose: "JavaScript and TypeScript linting",
    license: "MIT",
  },
  {
    name: "eslint-plugin-react-hooks",
    purpose: "React Hooks lint rules",
    license: "MIT",
  },
  {
    name: "eslint-plugin-react-refresh",
    purpose: "React Refresh lint rules",
    license: "MIT",
  },
  {
    name: "globals",
    purpose: "Global variable definitions for ESLint",
    license: "MIT",
  },
  {
    name: "jsdom",
    purpose: "DOM environment for component tests",
    license: "MIT",
  },
  {
    name: "prettier",
    purpose: "Code formatting",
    license: "MIT",
  },
  {
    name: "prettier-plugin-tailwindcss",
    purpose: "Tailwind class ordering for Prettier",
    license: "MIT",
  },
  {
    name: "typescript",
    purpose: "TypeScript compiler and language tooling",
    license: "Apache-2.0",
  },
  {
    name: "typescript-eslint",
    purpose: "TypeScript support for ESLint",
    license: "MIT",
  },
  {
    name: "vite",
    purpose: "Development server and production bundler",
    license: "MIT",
  },
  {
    name: "vitest",
    purpose: "Unit and component test runner",
    license: "MIT",
  },
]

const MUSIC_RESOURCES: readonly CreditEntry[] = TRACKS.map((track) => ({
  name: track.title,
  purpose: `Lofi music track by ${track.artist} (${track.mood})`,
  license: "CC0-1.0",
}))

/** Bundled images, branding, and music resources. */
export const RESOURCES: readonly CreditEntry[] = [
  {
    name: "orb-light.webp",
    purpose: "Default light desktop wallpaper",
    license: APP_LICENSE,
  },
  {
    name: "orb-dark.png",
    purpose: "Default dark desktop wallpaper",
    license: APP_LICENSE,
  },
  {
    name: "kse-logo.png",
    purpose: "Kyra Search Engine (KSE) logo",
    license: APP_LICENSE,
  },
  {
    name: "vite.svg",
    purpose: "Vite logo from the Iconify logos collection",
    license: "CC0-1.0",
  },
  ...MUSIC_RESOURCES,
]
