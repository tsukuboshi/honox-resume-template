import { fc, test } from "@fast-check/vitest";
import { describe, expect } from "vitest";
import { parseMarkdownSimple } from "@/app/lib/markdown";

const HEADING_LINE = /^(#+)\s+(.+)/;

// 見出しを含みうる複数行の Markdown を生成する
const headingArb = fc
	.tuple(
		fc.integer({ min: 1, max: 6 }),
		fc.string({ minLength: 1 }).filter((s) => !s.includes("\n")),
	)
	.map(([level, title]) => `${"#".repeat(level)} ${title}`);
const plainLineArb = fc.string().filter((s) => !s.includes("\n"));
const markdownArb = fc
	.array(fc.oneof(headingArb, plainLineArb))
	.map((lines) => lines.join("\n"));

describe("parseMarkdownSimple", () => {
	test.prop([fc.string()])("任意の文字列で例外を投げない", (markdown) => {
		expect(() => parseMarkdownSimple(markdown)).not.toThrow();
	});

	test.prop([markdownArb])(
		"セクション数は見出し行の数（見出しより前に行があれば +1）と一致する",
		(markdown) => {
			const lines = markdown.split("\n");
			const headingCount = lines.filter((l) => HEADING_LINE.test(l)).length;
			const hasIntro = !HEADING_LINE.test(lines[0]);
			expect(parseMarkdownSimple(markdown)).toHaveLength(
				headingCount + (hasIntro ? 1 : 0),
			);
		},
	);

	test.prop([markdownArb])("id が重複しない", (markdown) => {
		const ids = parseMarkdownSimple(markdown).map((s) => s.id);
		expect(new Set(ids).size).toBe(ids.length);
	});

	test.prop([markdownArb])("level は見出しの # の数と一致する", (markdown) => {
		const levels = markdown
			.split("\n")
			.map((l) => l.match(HEADING_LINE))
			.filter((m) => m !== null)
			.map((m) => m[1].length);
		const sections = parseMarkdownSimple(markdown).filter(
			(s) => s.id !== "intro",
		);
		expect(sections.map((s) => s.level)).toEqual(levels);
	});

	test.prop([markdownArb])(
		"見出し以外の行は順序を保ってセクションの content に入る",
		(markdown) => {
			const bodyLines = markdown
				.split("\n")
				.filter((l) => !HEADING_LINE.test(l));
			const contents = parseMarkdownSimple(markdown)
				.map((s) => s.content)
				.join("");
			expect(contents).toBe(bodyLines.map((l) => `${l}\n`).join(""));
		},
	);

	test("見出しのリンクは a 要素に変換される", () => {
		const sections = parseMarkdownSimple(
			"intro\n## [Blog](https://example.com)\nbody",
		);
		expect(sections).toEqual([
			{ title: "", content: "intro\n", level: 0, id: "intro" },
			{
				title:
					'<a href="https://example.com" class="text-blue-600 hover:underline" target="_blank" rel="noopener">Blog</a>',
				content: "body\n",
				level: 2,
				id: "section-1",
			},
		]);
	});
});
