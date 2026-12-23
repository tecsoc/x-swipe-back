# X Swipe Back 開発ガイド

## 不具合の報告

[Issues](https://github.com/tecsoc/x-swipe-back/issues/new) に、次の情報を添えてください。

- macOS、Chrome、拡張のバージョンと選択中のモード
- 使用した入力機器と、ほかのサイトでスワイプして戻れるか
- 操作を始めた場所（投稿本文、画像、入力欄など）と再現手順
- 矢印が出たか、実際に何ページ戻ったか、期待した動作

Issuesは公開されます。非公開の投稿、アカウント情報、Cookieなどは含めないでください。

## ローカルで動かす

Node.js 24とnpmを使用します。

```sh
git clone https://github.com/tecsoc/x-swipe-back.git
cd x-swipe-back
npm ci
npm run build
```

Chromeで `chrome://extensions/` を開き、デベロッパーモードを有効にして `dist/` を読み込みます。Macのフォルダ選択画面では ⌘ + Shift + G でパスを直接入力できます。変更後は再ビルドし、拡張とXのタブを順に再読み込みしてください。

## 実装の入口

- [gesture.ts](gesture.ts) はX上で動作します。標準モードではブラウザの既定動作を維持し、補助モードでは横移動が累計120 CSS pxに達すると `history.back()` を呼びます。入力の間隔が300ミリ秒を超えると新しい操作として扱います。
- [popup.tsx](popup.tsx) はReact製の設定画面です。選択したモードを `chrome.storage.local` に保存します。
- [public/manifest.json](public/manifest.json) は対象サイト、権限、読み込むスクリプトを定義します。

## 変更を検証する

```sh
npx playwright install chromium
npm run check
npm test
```

[Playwrightテスト](tests/swipe.spec.ts) はビルドした拡張を一時プロファイルに読み込み、Xの応答をテスト用HTMLに差し替えます。設定画面を変更した場合は、テストが出力した `test-results/popup.png` を確認し、README用の [docs/popup.png](docs/popup.png) を更新してください。

Chromeの標準矢印と実際のXでの挙動は、Macのトラックパッドで確認します。

1. 「Chrome 標準」で同じタブに投稿を開き、短く右へ動かしてから指を戻します。矢印の表示と、操作を取り消せるかを確認します。
2. もう一度、今度は最後までスワイプし、直前の画面に戻るか確認します。
3. 「スワイプで戻る」で勢いよくスワイプし、慣性で2ページ以上戻らないか確認します。
4. 各モードで縦スクロールと横スクロール欄を操作し、意図せず戻らないか確認します。「オフ」では拡張を無効にした場合と比較します。

プルリクエストには変更の目的、確認した環境と結果、未確認の項目を書いてください。

## 配布用ZIP

`npm run zip` で再ビルドし、リポジトリ直下に `x-swipe-back.zip` を生成します。環境に `zip` コマンドが必要です。
