import { fc, test } from "@fast-check/vitest";
import { describe, expect } from "vitest";
import {
	convertAccountLinksToShieldsBadges,
	hasAccountProfileUrls,
	isAccountProfileUrl,
} from "@/app/lib/markdown/badge-converters";

const usernameArb = fc.stringMatching(/^[a-zA-Z0-9_-]{1,20}$/);
const slugArb = fc.stringMatching(/^[a-zA-Z0-9_-]{1,20}$/);

const profilePrefixes = [
	"https://dev.classmethod.jp/author/",
	"https://github.com/",
	"https://zenn.dev/",
	"https://speakerdeck.com/",
	"https://x.com/",
	"https://qiita.com/",
	"https://www.docswell.com/user/",
];

const profileUrlArb = fc
	.tuple(fc.constantFrom(...profilePrefixes), usernameArb)
	.map(([prefix, user]) => `${prefix}${user}`);

// 記事・リポジトリ・スライドなど、プロフィールではない対応サービスの URL
const nonProfileUrlArb = fc
	.tuple(usernameArb, slugArb)
	.chain(([user, slug]) =>
		fc.constantFrom(
			`https://github.com/${user}/${slug}`,
			`https://qiita.com/${user}/items/${slug}`,
			`https://zenn.dev/${user}/articles/${slug}`,
			`https://zenn.dev/${user}/books/${slug}`,
			`https://dev.classmethod.jp/articles/${slug}`,
			`https://speakerdeck.com/${user}/${slug}`,
			`https://x.com/${user}/status/${slug}`,
			`https://www.docswell.com/slide/${slug}`,
		),
	);

const linkTextArb = fc.stringMatching(/^[^[\]\n]{1,20}$/);

describe("isAccountProfileUrl", () => {
	test.prop([fc.string()])("任意の文字列で例外を投げない", (url) => {
		expect(() => isAccountProfileUrl(url)).not.toThrow();
	});

	test.prop([profileUrlArb])(
		"対応サービスのプロフィール URL は true",
		(url) => {
			expect(isAccountProfileUrl(url)).toBe(true);
		},
	);

	test.prop([nonProfileUrlArb])(
		"記事・リポジトリ・スライドの URL は false",
		(url) => {
			expect(isAccountProfileUrl(url)).toBe(false);
		},
	);

	test.prop([fc.webUrl()])("対応外のドメインは false", (url) => {
		fc.pre(
			!/github\.com|qiita\.com|zenn\.dev|classmethod\.jp|speakerdeck\.com|x\.com|docswell\.com/.test(
				url,
			),
		);
		expect(isAccountProfileUrl(url)).toBe(false);
	});
});

describe("isAccountProfileUrl（他ドメインに埋め込まれた URL）", () => {
	test.prop([profileUrlArb])(
		"対応外のドメインの URL がクエリにプロフィール URL を含んでも false",
		(profileUrl) => {
			expect(
				isAccountProfileUrl(`https://example.com/?redirect=${profileUrl}`),
			).toBe(false);
		},
	);
});

describe("hasAccountProfileUrls", () => {
	test.prop([fc.string()])("任意の文字列で例外を投げない", (content) => {
		expect(() => hasAccountProfileUrls(content)).not.toThrow();
	});

	test.prop([linkTextArb, profileUrlArb, fc.array(nonProfileUrlArb)])(
		"プロフィール URL へのリンクを含めば、前に他のリンクがあっても true",
		(text, url, others) => {
			const before = others.map((o) => `- [${text}](${o})\n`).join("");
			expect(hasAccountProfileUrls(`${before}- [${text}](${url})`)).toBe(true);
		},
	);

	test.prop([linkTextArb, fc.array(nonProfileUrlArb)])(
		"プロフィール以外のリンクだけなら false",
		(text, urls) => {
			const content = urls.map((u) => `- [${text}](${u})`).join("\n");
			expect(hasAccountProfileUrls(content)).toBe(false);
		},
	);
});

describe("convertAccountLinksToShieldsBadges", () => {
	test.prop([fc.string()])("任意の文字列で例外を投げない", (content) => {
		expect(() => convertAccountLinksToShieldsBadges(content)).not.toThrow();
	});

	test.prop([fc.string()])(
		"プロフィール URL を含まない入力は変化しない",
		(content) => {
			fc.pre(!hasAccountProfileUrls(content));
			expect(convertAccountLinksToShieldsBadges(content)).toBe(content);
		},
	);

	test.prop([linkTextArb, profileUrlArb])(
		"変換後の href は元の URL と一致する",
		(text, url) => {
			const html = convertAccountLinksToShieldsBadges(`[${text}](${url})`);
			expect(html.match(/href="([^"]+)"/)?.[1]).toBe(url);
		},
	);

	test.prop([linkTextArb, profileUrlArb, nonProfileUrlArb])(
		"同じ入力にあるプロフィール以外のリンクはそのまま残る",
		(text, profileUrl, otherUrl) => {
			const other = `[${text}](${otherUrl})`;
			const html = convertAccountLinksToShieldsBadges(
				`[${text}](${profileUrl})\n${other}`,
			);
			expect(html).toContain(other);
		},
	);

	test.prop([fc.constantFrom(...profilePrefixes), usernameArb, usernameArb])(
		"バッジのユーザー名はリンクテキストではなく URL から取る",
		(prefix, user, textUser) => {
			const url = `${prefix}${user}`;
			const text = `${prefix.replace(/^https:\/\//, "")}${textUser}`;
			const html = convertAccountLinksToShieldsBadges(`[${text}](${url})`);
			const label = decodeURIComponent(
				html.match(/img\.shields\.io\/badge\/([^?]+)-[^-?]+\?/)?.[1] ?? "",
			);
			expect(label.endsWith(`-@${user}`)).toBe(true);
		},
	);

	test("GitHub のプロフィールを shields.io のバッジに変換する", () => {
		expect(
			convertAccountLinksToShieldsBadges(
				"[GitHub](https://github.com/octocat)",
			),
		).toBe(
			'<a href="https://github.com/octocat" target="_blank" rel="noopener"><img src="https://img.shields.io/badge/GitHub-%40octocat-black?style=flat&logo=github" alt="GitHub" /></a>',
		);
	});
});
