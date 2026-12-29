import { fc, test } from "@fast-check/vitest";
import { describe, expect } from "vitest";
import {
	convertBlogURLToHatenaCard,
	convertSlideToEmbed,
	convertYouTubeEmbedToIframe,
} from "@/app/lib/markdown/embed-converters";

const idArb = fc.stringMatching(/^[a-zA-Z0-9_-]{1,20}$/);
const titleArb = fc.stringMatching(/^[^[\]\n]{1,30}$/);

const blogUrlArb = fc
	.tuple(idArb, idArb)
	.chain(([user, slug]) =>
		fc.constantFrom(
			`https://dev.classmethod.jp/articles/${slug}`,
			`https://qiita.com/${user}/items/${slug}`,
			`https://zenn.dev/${user}/articles/${slug}`,
		),
	);

describe("convertSlideToEmbed", () => {
	test.prop([fc.string()])("任意の文字列で例外を投げない", (content) => {
		expect(() => convertSlideToEmbed(content)).not.toThrow();
	});

	test.prop([fc.string()])(
		"スライドのリンクを含まない入力は変化しない",
		(content) => {
			fc.pre(
				!/speakerdeck\.com\/player\/|docswell\.com\/slide\//.test(content),
			);
			expect(convertSlideToEmbed(content)).toBe(content);
		},
	);

	test.prop([titleArb, idArb, fc.stringMatching(/^[a-zA-Z0-9]{0,4}$/)])(
		"Docswell は /embed で始まるパスだけを埋め込む",
		(title, id, rest) => {
			fc.pre(!`embe${rest}`.startsWith("embed"));
			const content = `- [${title}](https://www.docswell.com/slide/${id}/embe${rest})`;
			expect(convertSlideToEmbed(content)).toBe(content);
		},
	);

	test.prop([titleArb, idArb, fc.constantFrom("", "?page=2", "/")])(
		"Docswell の /embed の URL は後ろに何があっても埋め込む",
		(title, id, rest) => {
			const url = `https://www.docswell.com/slide/${id}/embed${rest}`;
			expect(convertSlideToEmbed(`- [${title}](${url})`)).toContain(
				`src="${url}"`,
			);
		},
	);

	test("SpeakerDeck のリンクを iframe に変換しタイトルの接尾辞を外す", () => {
		const html = convertSlideToEmbed(
			"- [CI/CD構成解説 - Speaker Deck](https://speakerdeck.com/player/abc123)",
		);
		expect(html).toMatch(/^<iframe class="speakerdeck-iframe" /);
		expect(html).toContain('src="https://speakerdeck.com/player/abc123"');
		expect(html).toContain('title="CI/CD構成解説"');
	});

	test("Docswell のリンクを iframe に変換しタイトルの接尾辞を外す", () => {
		const html = convertSlideToEmbed(
			"- [ハンズオン | ドクセル](https://www.docswell.com/slide/ZXE8GN/embed)",
		);
		expect(html).toMatch(/^<iframe class="docswell-iframe" /);
		expect(html).toContain('src="https://www.docswell.com/slide/ZXE8GN/embed"');
		expect(html).toContain('title="ハンズオン"');
	});
});

describe("convertYouTubeEmbedToIframe", () => {
	test.prop([fc.string()])("任意の文字列で例外を投げない", (content) => {
		expect(() => convertYouTubeEmbedToIframe(content)).not.toThrow();
	});

	test.prop([fc.string()])(
		"YouTube の埋め込みリンクを含まない入力は変化しない",
		(content) => {
			fc.pre(!content.includes("https://www.youtube.com/embed/"));
			expect(convertYouTubeEmbedToIframe(content)).toBe(content);
		},
	);

	test.prop([titleArb, idArb, fc.boolean()])(
		"リスト内外どちらのリンクも src が元の URL の iframe 1 つになる",
		(title, id, inList) => {
			const url = `https://www.youtube.com/embed/${id}`;
			const html = convertYouTubeEmbedToIframe(
				`${inList ? "- " : ""}[${title}](${url})`,
			);
			expect(html.match(/<iframe /g)).toHaveLength(1);
			expect(html).toContain(`src="${url}"`);
			expect(html.startsWith("<iframe ")).toBe(true);
		},
	);
});

describe("convertBlogURLToHatenaCard", () => {
	test.prop([fc.string()])("任意の文字列で例外を投げない", (content) => {
		expect(() => convertBlogURLToHatenaCard(content)).not.toThrow();
	});

	test.prop([fc.string()])(
		"ブログ記事のリンクを含まない入力は変化しない",
		(content) => {
			fc.pre(
				!/classmethod\.jp\/articles\/|\/items\/|\/articles\//.test(content),
			);
			expect(convertBlogURLToHatenaCard(content)).toBe(content);
		},
	);

	test.prop([titleArb, blogUrlArb])(
		"はてなカードの src は encodeURIComponent 済みの URL を含む",
		(title, url) => {
			const html = convertBlogURLToHatenaCard(`- [${title}](${url})`);
			expect(html).toContain(
				`src="https://hatenablog-parts.com/embed?url=${encodeURIComponent(url)}"`,
			);
		},
	);

	test("Zenn の記事をはてなカードに変換する", () => {
		expect(
			convertBlogURLToHatenaCard(
				"- [記事](https://zenn.dev/user/articles/abc)",
			),
		).toBe(
			'<iframe class="hatenablogcard" style="width:100%;height:155px;" title="記事" src="https://hatenablog-parts.com/embed?url=https%3A%2F%2Fzenn.dev%2Fuser%2Farticles%2Fabc" width="300" height="150" frameborder="0" scrolling="no"></iframe>',
		);
	});
});
