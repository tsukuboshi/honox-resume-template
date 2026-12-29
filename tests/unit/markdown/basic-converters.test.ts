import { fc, test } from "@fast-check/vitest";
import { describe, expect } from "vitest";
import {
	convertBasicMarkdown,
	convertTableToHtml,
} from "@/app/lib/markdown/basic-converters";

// 改行を含まない、前後に空白のない 1 行の文字列
const lineArb = fc
	.string({ minLength: 1 })
	.map((s) => s.replace(/[\n\r]/g, "").trim())
	.filter((s) => s.length > 0);

describe("convertBasicMarkdown", () => {
	test.prop([fc.string()])("任意の文字列で例外を投げない", (content) => {
		expect(() => convertBasicMarkdown(content)).not.toThrow();
	});

	test.prop([fc.string().filter((s) => !s.includes("*") && !s.includes("`"))])(
		"* と ` を含まない文字列は変化しない",
		(content) => {
			expect(convertBasicMarkdown(content)).toBe(content);
		},
	);

	test("太字・斜体・インラインコードを変換する", () => {
		const html = convertBasicMarkdown("**b** *i* `c`");
		expect(html).toContain('<strong class="font-bold">b</strong>');
		expect(html).toContain('<em class="italic">i</em>');
		expect(html).toMatch(/<code class="[^"]+">c<\/code>/);
	});
});

describe("convertTableToHtml", () => {
	test.prop([fc.string()])("任意の文字列で例外を投げない", (content) => {
		expect(() => convertTableToHtml(content)).not.toThrow();
	});

	test.prop([fc.array(fc.string().filter((s) => !s.includes("```")))])(
		"コードブロックの中身に生の < > \" ' が残らない",
		(lines) => {
			const code = lines.join("\n");
			const html = convertTableToHtml(`\`\`\`\n${code}\n\`\`\``);
			const inner = html.match(/<code[^>]*>([\s\S]*)<\/code>/)?.[1] ?? "";
			expect(inner).not.toMatch(/[<>"']/);
		},
	);

	test.prop([fc.array(lineArb, { minLength: 1 })])(
		"番号付きリストの番号は 1 からの連番になる",
		(items) => {
			const markdown = items.map((item, i) => `${i + 5}. ${item}`).join("\n");
			const markers = [
				...convertTableToHtml(markdown).matchAll(
					/<span class="mr-2 text-blue-500">(\d+)\.<\/span>/g,
				),
			].map((m) => Number(m[1]));
			expect(markers).toEqual(items.map((_, i) => i + 1));
		},
	);

	test.prop([
		fc.array(
			lineArb.filter((s) => !s.includes("|")),
			{ minLength: 1 },
		),
	])("表のヘッダーのセル数と th の数が一致する", (headers) => {
		const markdown = [
			`| ${headers.join(" | ")} |`,
			`|${headers.map(() => "---").join("|")}|`,
		].join("\n");
		const thCount = convertTableToHtml(markdown).match(/<th /g)?.length ?? 0;
		expect(thCount).toBe(headers.length);
	});

	test("表を table 要素に変換する", () => {
		const html = convertTableToHtml("| A | B |\n|---|---|\n| 1 | 2 |");
		expect(html).toContain("<table");
		expect(html.match(/<th /g)).toHaveLength(2);
		expect(html.match(/<td /g)).toHaveLength(2);
		expect(html).toContain('<tr class="hover:bg-gray-50">');
	});

	test("コードブロックを pre 要素に変換し中身をエスケープする", () => {
		const html = convertTableToHtml('```ts\nconst a = "<b>";\n```');
		expect(html).toContain("<pre");
		expect(html).toContain("const a = &quot;&lt;b&gt;&quot;;");
	});

	test("閉じていないコードブロックは末尾までをコードとして扱う", () => {
		expect(convertTableToHtml("```\na < b")).toContain(
			'<code class="text-sm text-gray-800 font-mono leading-6 whitespace-pre-wrap">a &lt; b</code>',
		);
	});

	test("セルのない行は表の行にしない", () => {
		const html = convertTableToHtml("| A |\n|---|\n|\n| 1 |");
		expect(html.match(/<tr class="hover:bg-gray-50">/g)).toHaveLength(1);
	});

	test("区切り線・引用・箇条書き・リンク・空行を変換する", () => {
		const html = convertTableToHtml(
			"---\n> quote\n- item\n\n[link](https://example.com)",
		);
		expect(html).toContain("<hr");
		expect(html).toContain("<blockquote");
		expect(html).toContain('<span class="mr-2 text-blue-500">•</span>');
		expect(html).toContain('<a href="https://example.com"');
		expect(html).toContain("<br><a");
	});
});
