import path from "node:path";
import { defineConfig } from "vitest/config";

// vite.config.ts のプラグイン（SSG・Cloudflare build）はテストに不要なため読み込まない。
// vitest.config.ts があると Vitest は vite.config.ts を読まないので、@ エイリアスだけをここで定義する。
export default defineConfig({
	resolve: {
		alias: {
			"@": path.resolve(import.meta.dirname, "."),
		},
	},
	test: {
		projects: [
			{
				test: {
					name: "unit",
					include: ["tests/unit/**/*.test.ts"],
				},
			},
			{
				test: {
					name: "build",
					include: ["tests/build/**/*.test.ts"],
				},
			},
		],
		coverage: {
			provider: "v8",
			include: ["app/lib/markdown/**"],
			thresholds: {
				lines: 90,
				functions: 90,
				branches: 90,
				statements: 90,
			},
		},
	},
});
