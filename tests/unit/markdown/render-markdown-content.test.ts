import { fc, test } from "@fast-check/vitest";
import { describe, expect } from "vitest";
import { renderMarkdownContent } from "@/app/lib/markdown";

describe("renderMarkdownContent", () => {
	test.prop([fc.string(), fc.option(fc.string(), { nil: undefined })])(
		"任意の文字列で例外を投げない",
		(content, sectionTitle) => {
			expect(() => renderMarkdownContent(content, sectionTitle)).not.toThrow();
		},
	);

	test.prop([fc.stringMatching(/^\s*$/)])(
		"空白だけの入力は空文字列を返す",
		(content) => {
			expect(renderMarkdownContent(content)).toBe("");
		},
	);

	test("埋め込み・バッジ・ブロック要素・インライン要素を順に変換する", () => {
		const html = renderMarkdownContent(
			[
				"- [動画](https://www.youtube.com/embed/abc)",
				"- [GitHub](https://github.com/octocat)",
				"**太字** と `code`",
			].join("\n"),
			"Accounts",
		);
		expect(html).toContain('src="https://www.youtube.com/embed/abc"');
		expect(html).toContain('<img src="https://img.shields.io/badge/GitHub-');
		expect(html).toContain('<strong class="font-bold">太字</strong>');
		expect(html).toMatch(/<code class="[^"]+">code<\/code>/);
	});
});
