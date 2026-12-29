import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { beforeAll, describe, expect, test } from "vitest";
import { parseMarkdownSimple } from "@/app/lib/markdown";
import type { SectionItem } from "@/types";

// npm run build の後に実行し、dist/ の中身を検証する。
// 経歴書の文面には依存させず、期待値は public/README.md から導く。

const rootDir = path.resolve(import.meta.dirname, "../..");
const distDir = path.join(rootDir, "dist");
const indexHtmlPath = path.join(distDir, "index.html");

// vite.config.ts と同じ規則でベースパスを決める
const repositoryName = process.env.REPOSITORY_NAME;
const assetPrefix = repositoryName ? `/${repositoryName}/` : "/";

function decodeHtmlAttribute(value: string): string {
	return value
		.replace(/&quot;/g, '"')
		.replace(/&#39;/g, "'")
		.replace(/&lt;/g, "<")
		.replace(/&gt;/g, ">")
		.replace(/&amp;/g, "&");
}

type IslandProps =
	| { title: string }
	| { section: SectionItem; subsections: SectionItem[] };

// 各セクションはアイランドのシリアライズされた props として HTML に埋め込まれる
function renderedSectionTitles(html: string): string[] {
	const islandPattern =
		/<honox-island component-name="\/app\/islands\/(CollapsibleSection|SectionGroup)\.tsx" data-serialized-props="([^"]*)"/g;
	return [...html.matchAll(islandPattern)].flatMap(([, , rawProps]) => {
		const props = JSON.parse(decodeHtmlAttribute(rawProps)) as IslandProps;
		if ("title" in props) return [props.title];
		return [props.section.title, ...props.subsections.map((s) => s.title)];
	});
}

describe("dist/", () => {
	let html: string;

	beforeAll(() => {
		if (!existsSync(indexHtmlPath)) {
			throw new Error(
				"dist/index.html がありません。先に npm run build を実行してください",
			);
		}
		html = readFileSync(indexHtmlPath, "utf-8");
	});

	test("index.html に h1 の「職務経歴書」がある", () => {
		expect(html).toMatch(/<h1[^>]*>職務経歴書<\/h1>/);
	});

	test("public/README.md の見出しがすべて順に描画されている", () => {
		const markdown = readFileSync(
			path.join(rootDir, "public/README.md"),
			"utf-8",
		);
		const expected = parseMarkdownSimple(markdown)
			.filter((section) => section.id !== "intro")
			.map((section) => section.title);

		expect(expected.length).toBeGreaterThan(0);
		expect(renderedSectionTitles(html)).toEqual(expected);
	});

	test("CSS と JS の参照先がベースパスで始まり、dist/ に存在する", () => {
		const assetUrls = [
			...html.matchAll(/<link[^>]*href="([^"]+\.css)"/g),
			...html.matchAll(/<script[^>]*src="([^"]+\.js)"/g),
		].map((m) => m[1]);

		expect(assetUrls.some((url) => url.endsWith(".css"))).toBe(true);
		expect(assetUrls.some((url) => url.endsWith(".js"))).toBe(true);
		for (const url of assetUrls) {
			expect(url.startsWith(assetPrefix)).toBe(true);
			expect(
				existsSync(path.join(distDir, url.slice(assetPrefix.length))),
			).toBe(true);
		}
	});

	test("Markdown ダウンロード用の README.md が public/README.md と同じ内容で存在する", () => {
		expect(readFileSync(path.join(distDir, "README.md"), "utf-8")).toBe(
			readFileSync(path.join(rootDir, "public/README.md"), "utf-8"),
		);
	});
});
