# p5ae
p5.js のスケッチを After Effects のエフェクト（P5Sketch）として描く。AEから値を持っていけます。
p5aeフォルダをAEのpluginsフォルダに置いてください。おまけとライセンス文は起動上は要らないです。

## スケッチの書き方
普通のp5.jsスケッチでOKです。先頭でパラメータを宣言してAE上で操作できます。
おまけでminesweeperのスケッチを置いてあります。
```js
const p = ae.params({
  size:   { num: 'size', default: 25, min: 8, max: 100 },
  tint:   { color: 'tint', default: '#ff8800' },
  center: { point: 'center', default: [0.5, 0.5] },
  wire:   { check: 'wire', default: false },
});

function draw() {
  fill(p.tint);
  circle(p.center[0], p.center[1], p.size);
}
```
| 種類 | 書き方 | 受け取る値 | デフォルト | パラメタの枠 |
|---|---|---|---|---|
| 数値 | `{ num: '名前', default, min, max }` | 数値 | 数値（既定 0） | 8 |
| 色 | `{ color: '名前', default }` | `[r, g, b, a]`（0〜255） | `'#rrggbb'`、`'#rrggbbaa'`、`[r, g, b, a]`（既定 白） | 4 |
| 座標 | `{ point: '名前', default }` | `[x, y]`（キャンバス上の px） | `[x, y]` をレイヤーに対する割合で（既定 `[0.5, 0.5]`） | 4 |
| チェック | `{ check: '名前', default }` | `true` / `false` | 真偽値（既定 `false`） | 4 |

あと以下の値も使えます。

| 名前 | 中身 |
|---|---|
| `ae.frame` | AE のフレーム番号（0 始まり） |
| `ae.time` | AE の時刻（秒） |
| `ae.fps` | コンポのフレームレート |
| `ae.num[i]` `ae.col[i]` `ae.pt[i]` `ae.chk[i]` | 枠の生の値。宣言を使わないスケッチ用で、この場合は全部の枠が AE に出る |

## ae.videoInput()
`ae.videoInput()`を呼び出すと、`ae.video`が使えるようになります。
| 名前 | 中身 |
|---|---|
| `ae.video` | エフェクトへの入力映像が入った p5.Graphics（ `image(ae.video, 0, 0)` ） で描ける。（ `ae.video.loadPixels()` ）もできます。|

レイヤーによって入力映像は以下のように変わります。

| 置く場所 | `ae.video` |
|---|---|
| 平面などのレイヤー | そのレイヤー自身の絵 |
| 調整レイヤー | 下のレイヤーを全部重ねた映像。普通の調整レイヤと同じ |

## 値の注意

| p5 の機能 | P5Sketch での動き |
|---|---|
| `frameCount` | `ae.frame + 1` |
| `millis()` | `ae.time * 1000` |
| `createCanvas(w, h)` | 無視されてレイヤーの大きさになります。`WEBGL`はOK|
| `width` `height` | レイヤーの大きさへ |
| `random()` `noise()` | 毎フレーム `randomSeed(0)` `noiseSeed(0)`。種を変えたいならパラメータを宣言して `draw()` の頭で `randomSeed(p.seed)` する |
| 描画前 | 毎フレーム `clear()` |
| `pixelDensity` | 1 |
| `preload()` | 使える。失敗すると AE にエラーが出ます |

## 注意

- AEはフレームを順不同で描くので、`draw()` は `frameCount`（または `ae.time`）とパラメータだけで絵が決まるように書く。前のフレームに描き重ねるスケッチは正しく出ないです。
- 画像やフォントは、スケッチと同じフォルダ（とその下のフォルダ）からの相対パスか URL で読めます。スケッチのフォルダより外のファイルは読めないので、スケッチは専用のフォルダに入れてください
- 1フレームが 15 秒で終わらないと中断されます。AEを落とさない応急処置です。
- カメラ（`createCapture`）やファイル選択などの DOM の部品は使えません、勿論。

## ライセンス

`plugins/p5ae` には次のサードパーティ製ソフトウェアが含まれます。

- **p5.js 1.11.13**（`p5.min.js`）: LGPL-2.1。全文は `plugins/p5ae/LICENSE-p5js.txt`。ソースは https://github.com/processing/p5.js/tree/v1.11.13 。
- **Rust のライブラリ**（`p5host.exe` と `P5Sketch.aex` に組み込み）: wry、tao、rfd、after-effects など。各ライブラリのライセンス文は `plugins/p5ae/THIRD-PARTY-LICENSES.txt`。
