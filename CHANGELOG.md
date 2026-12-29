# Changelog

## 0.1.0 (2026-12-29)


### バグ修正

* Biomeのrecommendedルール違反を解消 ([3eaccf3](https://github.com/tsukuboshi/honox-resume-template/commit/3eaccf33ae7f5d09537f7a2b4559cc55425c99b3))
* Docswellの埋め込み判定でembedのdを省略可能にしていた誤りを修正 ([0d642d3](https://github.com/tsukuboshi/honox-resume-template/commit/0d642d30c172d71b3f6101bfa2d55da8bf4ff851))
* バッジのユーザー名をリンクテキストではなくURLから取得 ([212953c](https://github.com/tsukuboshi/honox-resume-template/commit/212953c96a2368411e7be917869ec0f7341c061d))
* プロフィールURLの判定をURLの先頭から行う ([0480fa9](https://github.com/tsukuboshi/honox-resume-template/commit/0480fa98f1dc62cac1ea69ecc3888b26c2f4dd58))


### ビルド・依存関係

* npm脆弱性22件を解消し依存関係を更新 ([7b27316](https://github.com/tsukuboshi/honox-resume-template/commit/7b27316f13afdfd2ea1271e104cda2bac3da113b))
* overridesで@hono/node-serverとminimatchをメジャーを跨いで差し替え ([741bd8c](https://github.com/tsukuboshi/honox-resume-template/commit/741bd8ce7c64d1ccb1dea19f3af83cd6c288d890))
* overridesでchromium-bidiのzodを4系に差し替え ([94610b6](https://github.com/tsukuboshi/honox-resume-template/commit/94610b66d71fdf51ca85b3102a61dbfe6da15a26))
* overridesで推移依存のsemverとbrace-expansionを修正版に差し替え ([4786d3d](https://github.com/tsukuboshi/honox-resume-template/commit/4786d3d00d66ffc61267c7bdd26325fd90d79be6))
* release-pleaseのマニフェストをBiomeの対象から除外 ([015adb1](https://github.com/tsukuboshi/honox-resume-template/commit/015adb1b2e762a7dc7452f9cefc6d7877653101f)), closes [#51](https://github.com/tsukuboshi/honox-resume-template/issues/51)
* TypeScript 7を導入しtsc --noEmitによる型チェックを追加 ([09ca486](https://github.com/tsukuboshi/honox-resume-template/commit/09ca4862ae1d776127d80bd9ce0986f4d06ed402))
* 依存パッケージを更新しnpm脆弱性を解消 ([769b02c](https://github.com/tsukuboshi/honox-resume-template/commit/769b02cef7097f0612d5b35672ae7bd723f36932))
* 動作するNode.jsのバージョンを24以上に指定 ([418d326](https://github.com/tsukuboshi/honox-resume-template/commit/418d326a98442a14f965c0bdc476d30e94d553ce))
* 直接依存を同一メジャー内で更新し脆弱性を解消 ([80344ca](https://github.com/tsukuboshi/honox-resume-template/commit/80344ca31ae395c145f3e009765d57fc249ec881))


### ドキュメント

* リリース手順とタグを指定したテンプレート追従手順を追記 ([f5a98e9](https://github.com/tsukuboshi/honox-resume-template/commit/f5a98e9b4ebf380197711a0f25511dc07f7b3503)), closes [#51](https://github.com/tsukuboshi/honox-resume-template/issues/51)
* ローカル検証手順に型チェックとテストのコマンドを追記 ([6d9e053](https://github.com/tsukuboshi/honox-resume-template/commit/6d9e05317634507b7a7204500c261b7a18e1f8ad))
