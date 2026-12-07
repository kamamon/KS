# dev：作り直すためのもと

遊ぶためのファイル（直下の `index.html`・`match.html`）は、ここのソースから作っています。
道具は作業場所の道順（`/home/claude/…` と `/tmp/…`）を前提に書いてあるので、まず作業場所を作り直します。

```sh
bash dev/restore.sh      # リポジトリ → 作業場所（/home/claude/{bat,runner,catcher,game,career}、/tmp/{aptools,fbtools,pw}）
/tmp/fbtools/mk.sh       # 3Dの試合を作り直す（game/index.html と、確かめ用の test.html）
cd /home/claude/career && for v in 3 4 5 6 7 8 9 10; do python3 tools/patch_v$v.py; done   # 育成モードを作り直す（順番どおりに。何度流してもよい）
/tmp/aptools/sync.sh     # 試合のページを育成モードへ写す（match.html）。確かめ用の写しは /tmp/ctest
bash dev/save.sh         # 作業場所 → リポジトリ（このあとコミットする）
```

`restore.sh` のあとに上の手順で作り直すと、直下のファイルとバイト単位で同じものができることを確かめてあります。

## 中身

| 場所 | 中身 |
| --- | --- |
| `career/src/` | 育成モードのうち、節ごとに差しこむソース。`game_section.js`（試合）、`people_section.js`（人物と親交）、`story_block.js`（物語）、`special_block.txt`（特別な出来事）、`life_section.js`（調子・特殊能力・打順・新聞・アルバム・進路）。 |
| `career/tools/` | `patch_v3.py`〜`patch_v10.py`。直下の `index.html` の該当の節を、`src/` の中身で入れ直す。土台（画面や日々の進行）は `index.html` そのものにある。 |
| `career/DESIGN.md` | 育成モードの設計メモ（版ごと）。 |
| `game/src/`・`game/tools/build.py` | 3Dの試合のソースと、まとめる道具。 |
| `game/DESIGN.md` | 3Dの試合の設計メモ（版ごと）。 |
| `labs/` | `build.py` が読むもとの工房：打撃（`bat/index.html`）、走塁と投手（`runner/src`）、捕手（`catcher/src`）。 |
| `lib/` | 確かめ用に手元から読む three.js r128 と GLTFLoader（MITライセンス）。 |
| `tests/` | 確かめ用のスクリプト（Playwright と Chrome を使う）。`aptools` は育成モードと連携、`fbtools` は3Dの試合、`pw` は投球（2回押し・球威）と練習（投げ込み・フリー打撃・ノック・盗塁・ペース走）。 |

確かめ用のスクリプトは、作業の途中で足していったものです。使い方は各ファイルの先頭と `DESIGN.md` にあります。
