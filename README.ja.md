# Rivet Studio

[English](README.md) · [简体中文](README.zh-CN.md) · [オフライン版とビルド](docs/download.md) · [撮影のコツ](docs/filming.md) · [謝辞](#謝辞)

**自分のキャラクターを、おしゃべりするロボットに。** 顔の絵を 1 枚用意して、声を選び、まばたきやセリフの間に合わせて手を伸ばしてみてください。パソコンの Chrome で、実機やアカウントがなくても試せます。

[ブラウザで試す](https://dalaofei1154.github.io/rivet-studio/) · [オフライン版を入手](https://github.com/dalaofei1154/rivet-studio/releases/tag/v0.4.0-rc.4) · [感想を送る](https://github.com/dalaofei1154/rivet-studio/issues/new?template=first-take.md)

**[▶ 90秒でわかる作り方](https://dalaofei1154.github.io/rivet-studio/watch/ja.html)** · 日本語音声・英語字幕 · [中国語字幕](https://dalaofei1154.github.io/rivet-studio/watch/zh.html)

[実機映像の動きを試す](docs/hardware.md#choosing-the-motion)には、実験版の [RS2 D4.1](firmware/README.md) を別途導入し、転送時に「頭を動かす」→「演技 · 角度を指定」を選びます。ブラウザーだけでは本体は更新されません。

[Codex・Claude Code で始める](docs/agent.ja.md)

![「髪にさわらないで」を演じるミカン。パソコンでのプレビュー。](docs/media/hair-ja.gif)

## 自分のキャラで「髪にさわらないで」

オフラインで使うには **Rivet-Studio-0.4.0-rc.4.zip** を展開して **Studio.html** を開くか、[ソースからビルド](docs/download.md)してください。

1. 「日本語」を選び、「髪にさわらないで」をクリック。「セットしたばっかり」の後の **1.6 秒** で、頭の上を二度なでるふりをします。「もう一回だけ」までお楽しみに。
2. ホームの「自分の画像を使う」または「編集する → 画像を追加」で、正面を向き、目を開けて口を閉じた絵を選びます。PNG、JPEG、WebP で 6 MiB までです。
3. 両目と口に 3 つの枠を合わせ、「まばたき確認 → このキャラを使う → 全体を再生」。同じ声とセリフで、今度はあなたのキャラが演じます。
4. 「保存」で編集用の `.rivet.json` をダウンロード。次は編集画面の「シーン」で「戴冠式」を選び、同じキャラに紙の王冠をかざしてみましょう。ホームのカードを選ぶと、おすすめの配役に戻ります。

撮影は「全画面」でスマホの録画を始め、スペースキーで開演します。台本に沿って進みます。手の検出、写真撮影、リアルタイムの会話には対応していません。

## すぐに撮れる五つのシーン

| シーン | あなたの出番 | 見どころ |
| --- | --- | --- |
| [髪にさわらないで](examples/ja/hair.rivet.json) | 頭の上でなでるふり | もう一度だけ、とおねだり |
| [認証完了](examples/ja/access.rivet.json) | 赤い光に指を近づける | 青に変わると立場が逆転 |
| [戴冠式](examples/ja/crown.rivet.json) | 紙の王冠をかざす | 昨日の充電忘れを許してくれる |
| [まばたきしたのは誰？](examples/ja/portrait.rivet.json) | 「いち」で一緒にポーズ | ウインクの後に撮り直し |
| [最後のあかり](examples/ja/night.rivet.json) | 卓上ランプを暗くする | 小さな光がそばに残る |

各リンクは編集用のプロジェクトです。[3 言語の作例 15 本](examples/README.md)を用意しました。

## 自分のキャラクターで演じる

![ホーム画面に並ぶ五つのシーン](docs/media/studio-ja.png)

「編集する」を開くと、 **台本 10 本、キャラクター 10 人、声 8 種**が入っています。どの声でも、日本語、英語、中国語（普通話）の全台本が再生できます。視線を変えたり、最後のひと言に合わせてうなずきやライトを加えたりできます。

- **サンプルで試す**　[マメの画像](studio/media/faces/sprout.webp)をパソコンに保存して、自分の絵と同じ手順で読み込めます。
- **せりふを変える**　収録済みの 720 クリップは元の台本用です。せりふを編集すると以前の音声が止まります。新しい声を録音するか、音声ファイルを読み込んでください。
- **保存する**　`.rivet.json` で保存し、同じバージョンで開きます。画像や録音も含まれるため、共有の前に確認してください。

[編集ガイド](docs/editor.md) · [音声の出典](docs/voices.md) · [検証範囲](docs/verification.md)

## 実機で再生する

**M5Stack StackChan K151 に実験対応。** カスタム機 1 台で D4.1 を使って 2 シーンを撮影しました。出荷時の機体への導入と復元、実機のタッチ停止は未検証です。[検証範囲](docs/verification.md)

ケーブルをつながずに「接続 → この行 → 事前確認」でデータを確認できます。実機での再生には、対応する RS2 ファームウェアを別途ビルドして書き込む必要があります。先に[実機ガイド](docs/hardware.md)をお読みください。ページからの書き込みは行いません。デスクトップ版にファームウェアのバイナリは含まれません。

## ソースから作る

リポジトリのルートで Python 3.9 以降を使います。エディターのビルドには標準ライブラリだけで足ります。

```sh
python3 -B studio/build.py --output build/Studio.html
```

Windows では `py -3 -B studio/build.py --output build/Studio.html` を実行します。生成されたファイルを Chrome で開いてください。

[エディター](studio/README.md) · [ファームウェア](firmware/README.md) · [実機用ツール](device/README.md) · [貢献方法](CONTRIBUTING.md) · [変更履歴](CHANGELOG.md)

## 公開にあたって

Rivet Studio は、私たちの卓上ロボット Rivet の仕組みから、セリフに表情や動きを合わせる部分を切り出したものです。皆さんにも気軽に試してもらえるように、自分の絵を取り込む機能や短い台本、ブラウザでのプレビューを加えました。

今回が初めての一般公開です。まだ使いづらいところもあると思います。自分のキャラクターで演じてみて、思わず笑った瞬間や、操作に迷ったところがあれば、[ひと言でも教えてください](https://github.com/dalaofei1154/rivet-studio/issues/new?template=first-take.md)。皆さんの声を参考に、これからも更新を続けます。

## 謝辞

スタックチャンを生み出し、公開してくださった Shinya Ishikawa さんと [Stack-chan コミュニティ](https://github.com/stack-chan/stack-chan)の皆さん、そして K151 のハードウェアとファームウェアを提供してくださった [M5Stack](https://github.com/m5stack/StackChan) に感謝します。

- **実機での再生。** Yeq6X さんが作った四足歩行ベース [StackChan Strider](https://github.com/Yeq6X/stackchan-strider) のフラッシュパーティション表を使っています。また、M5Stack のアンプ設定処理を応用し、同社のボードサポートパッケージに含まれる ftservo のサーボドライバーを拡張しました。[該当する三つのファイルと変更点](firmware/NOTICES.md#sources-and-adaptations)をご覧ください。
- **表情と演出。** [IKI](https://github.com/zeikar/iki)、[StackChan Face Editor](https://github.com/zziying/stackchan-face-editor)、[Kawaii Home Studio](https://github.com/yossitv/kawaii-home-studio) から、一枚の絵を動かす方法や、目や口の調整、セリフに動きを合わせる工夫を学びました。[参考にした 7 作品と作者の皆さん](studio/THIRD_PARTY_NOTICES.md#design-references)を紹介しています。
- **声とイラスト。** [8 種類の声の制作](docs/voices.md#production-credits-and-reuse)を支えてくださった Qwen チーム、MLX Community、MLX Audio の開発者の皆さんに感謝します。イラストの出典と制作ツールは[素材とライセンス](NOTICES.md)にまとめました。

**Rivet Studio は [OpenAI Codex](https://openai.com/codex/) と一緒に作りました。** エディターやファームウェアの開発から実機の不具合調査、ガイドの執筆まで、Codex の力を借りました。机の上で撮影していたとき、1 回目はうまくいったのに、2 回目の再生が始まらないことがありました。Codex と一緒に実機の記録を調べ、再生前の姿勢チェックが厳しすぎることに気づきました。

## ライセンス

独自のコードと、権利者が許諾できる範囲の台本やキャラクター素材に [MIT](LICENSE) を適用します。生成画像、合成音声、外部のライブラリについては[素材とライセンス](NOTICES.md)をご覧ください。スタックチャンのユーザーが独自に開発したツールです。
