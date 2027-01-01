# Component breakdown issues

A log of characters whose component breakdown looks wrong. We log each one
here and do not fix it straight away. Once there are enough entries, we look
for the causes they share and fix those causes in the build, rather than
patching one character at a time.

When you find one, add an entry below. Do not change the build or the data
files for it until the review.

## Patterns

Causes that more than one entry shares. Fill this in as entries repeat.

- **AnimCJK split by stroke count.** AnimCJK can split a character into a
  part that has the right number of strokes but the wrong strokes, and the
  build prefers AnimCJK to Make Me a Hanzi (`definitionOf` and `topDefinition`
  in `migration/componentBreakdown.js`). Entries: 酉 (fixed), 獄.
- **A shape name given a meaning.** AnimCJK sometimes names a group of
  strokes by a character with the same shape, only as a shape. The labels
  file then gives that character its meaning, and the app shows a meaning
  and pinyin that have nothing to do with the strokes. Entries: 丅 (fixed),
  那, 击, 我, 皮. **Status:** decided 2026-12-17: a part with the role shape
  or empty shows no label and no pinyin. **Fixed (#700):** `meaningTree.js`
  gives a shape or empty part no label and no pinyin.
- **Found by the Wiktionary check.** `wiktionary-differences.md` lists each
  split that differs from Wiktionary (#563). The check found 獄, 击, 那, 我
  and 皮. It cannot find 酉 or 丅, because Wiktionary gives the same split.
- **A form with two origins has one label in every tree.** Found by the
  pilot batch of the review pass (#618). One form stands for two parts,
  and the labels file gives it one label in every tree. Entries, flagged in
  `reviews.json`:
  - 月: "moon" (明) or "flesh" (肝). Wiktionary names the flesh form ⺼ in
    the origin of each parent ("semantic ⺼ … + phonetic 干").
  - 阝: "hill" (阜, at the left) or "town" (邑, at the right).
  - 寸: Wiktionary gives "Two separate characters with this form": a loan
    from 尊 for a unit of length, and a hand that marks the elbow (肘).
  - 儿: Wiktionary gives "a standing person. A radical form of 人", and also
    "Simplified from 兒". One story line cannot tell both.
  - 亠: Wiktionary gives "A couvercle with a handle on top", but "in 高, 京,
    亭, and 亮 it represents the roof of a tower".
  - 八: Wiktionary gives "two bent lines … to divide", borrowed for "eight".
    The part in 分 means "divide", not "eight".

  **Status:** fixed (#621). Decided at the pilot review:
  - 月 and 阝: `byForm` in `labels.json` gives a label for each form that
    the origin of a parent names (⺼, 肉, 阜, 邑). Each named form is a
    review node with its own story line. A part that no origin names keeps
    "moon or flesh" or "mound or town".
  - 寸, 儿, 亠 and 八: no source names the origin in each tree. Each one
    has a label that names both origins, and a story that tells both
    (`REVIEW.md` rule 15).

  A related question: Wiktionary also lists characters where a form is a
  false friend (土 in 走 and 金, 田 in 果). These parts have the role
  "shape" there, but they still show the label "earth" or "field". The
  pilot accepted 土 and 田.

- **A part drawn as another form keeps the label of the drawn form.** Found
  by batch 2 of the review pass (#618), in all five chunks. The origin of
  the parent names one form (止 in 先, 丂 in 可, 父 in 布), and the stroke
  index draws another (𠂒, 丁, 𠂇). The part shows the label and the story
  of the drawn form, but the pinyin of the named form ("nail" kǎo in 可).
  `byForm` corrects this only for 月, 阝 and 王. Possible build correction:
  a written-for part takes the label and the story of the form that the
  origin names, as `applyForm` does for `byForm`. Drawn nodes, flagged:
  己 谷 甬 屮 彐 疋 𠂒 ⺈ 㠯 夬 聿 ⺤ 㔾 乚 亏 壬 壴 平 才 亽 𠃌 䍃 𢦏. Parents,
  flagged: 先 可 令 柬 正 句 台 出 厃 布 死.
- **A simplified form stands for two traditional parts.** Found by batch 2.
  Wiktionary names the replaced part in the parent (热 "埶 → 执", 联 "𢇇 →
  关", 拦 "闌 → 兰", 营 "呂 → 吕"), but the tree shows the label of the form
  itself. Flagged: 执 关 兰 电 吕 亲. The same correction as above can read
  the replaced form.
- **The origin of the parent gives a part another sense.** Found by batch 2.
  The tree shows the usual label of the part: 十 in 支 is "branch of
  bamboo", 囗 in 因 is "sheet". Flagged: 支 系 㕣 因 韋. One `inOrigin` line
  each fixes them, but the cause repeats. Possible build correction: take
  the gloss that the Wiktionary origin gives each part.
- **A look-alike name gives a shape a meaning (the 丅 cause).** Found again
  by batch 2. AnimCJK names a group of strokes by a look-alike character,
  and its label and pinyin show. Flagged: 呑 冋 喬 昚 苟 㝉 𠕁 俞 丑. With no
  source at all, 丷 𠂉 龴 carry meaning labels.
- **Two readings that the build does not mark contested.** Found by batch
  2. Wiktionary gives a second origin after "As an alternative" or on a
  later line, and `RIVALS` in `meaningTree.js` misses it: 工 干 古 辛. The
  reverse also occurs: a hedge in a first line with no colon makes a clear
  picture contested: 牛 乂 (flagged).
- **A named part with no strokes turns the other parts into shapes.** Found
  by batch 2. Flagged: 付 (又), 兌 (㕣), and about 30 nodes of batch 3.
  **Status:** decided, no build change. The node stays whole, as
  `meaningTree.js` intends, and its story tells the old form (REVIEW.md
  rule 6). The next pass accepts these nodes with their story lines.
- **Wrong pinyin reading.** Found by batch 2. 子 shows "zi", 卜 shows "bo",
  朩 shows "děng", and side forms show toneless pinyin from the word list
  (氺 "shui", 丷 "ha"). Rule 16 says a side form shows no pinyin.
- **No type from Wiktionary.** Found by batch 3. When the Wiktionary text
  has no type tag, or no text at all, the tree takes the type and the parts
  of Make Me a Hanzi, or of another character, even where the Wiktionary
  text contradicts them. Flagged: 岡 旱 巩 西 万 办 卸 悤 意 丐 属 㥯 厨 萧 蕭
  貇 娄 则 𠀃 叐.
- **An untagged simplification.** Found by batch 3. A Wiktionary text of
  only "Simplified from X" or "A reduced form of X" gives no type. The node
  is shape only (杀 另 声, flagged), or it shows the type of the
  traditional form (尔 风 东 发 卖 斩 劳, accepted with a "Simplified from"
  story). Possible build correction: give these the type "simplified".
- **Parts named in prose.** Found by batch 3, after 从 in batch 2. The
  parser reads no parts from a clear line that names them in a sentence.
  Flagged: 備 奚 猒 赫 頻 尼 章 太 曹.
- **A redirect to a character that holds the node.** Found by batch 3,
  after 佥 in batch 2. The node takes the origin of the redirect target:
  遀 𡱒 㝵 (→ 礙) 昷 (→ 溫).
- **A history read as a dispute.** Found by batch 3. A clear origin with a
  later change ("later a sound part was added") or a rejected reading shows
  "contested": 皇 建 東 發.
- **A Wiktionary first line that the parser cannot read.** Found by batch 3:
  般 辡 𦥯 㗊 克 吏. These nodes are shape only.
- **Decision of batch 3.** A node whose named parts are all undrawn (农 匆
  會 歲 臺 香 縣) is accepted with a story that tells the old form (rule 6).
- **Status of the small patterns (decided after batch 3):** a missed
  contested reading, a look-alike name, another sense in the parent, no type
  from Wiktionary, a redirect to a character that holds the node, parts named
  in prose, and a first line that the parser cannot read get no build
  correction. The review corrects them one node at a time (REVIEW.md rule
  21). A part drawn as another form has a build correction (#624).
- **A simplified form with no Wiktionary text.** Found by batch 4. The
  Wiktionary entry of a simplified form is empty, and the node takes the
  story of its traditional form, with no committed file that links the two:
  带 条 诸 贞 规 间 贱 黾 齿 聂 镸. Flagged. Status (#699): build
  correction. Such a node takes its traditional form from CC-CEDICT, keeps
  the split of the traditional origin, and gets the type "simplified" and the
  story "Simplified from X." A replaced part is named only when CC-CEDICT or
  Wiktionary pairs the two forms. A character that CC-CEDICT also gives as
  its own traditional form (僵, 丰) keeps its origin. The 378 nodes with the
  template story and no line in `stories.json` wait for a review batch.
  A simplified form whose entry has a "Simplified from" note (将 责 签) still
  takes the story of its traditional form.
- **A collapsed leaf shows the type ideographic.** Found by batch 4. A
  compound node that a tree draws as one part, with no parts of its own,
  shows the type ideographic, because `typeOf` finds no sound part: 唯 材
  (pictophonetic in their own trees). Batches 2 and 3 accepted 9 such nodes.
  The batch accepts them too, because the story is right. **Fixed (#700):**
  a part written for a form with a sound part keeps the type pictophonetic.
- **The origin names only the side form 阝.** Found by batch 5. Wiktionary
  gives "semantic 阝" and names neither 阜 nor 邑, so `byForm` gives no
  label, and the part shows "mound or town": 阻 陌 院 隘. Flagged. A
  correction can read the side of the part: 阝 at the left is 阜, and at the
  right it is 邑. It needs a source for that rule. 限 names ⻖ "mound" and
  takes an `inOrigin` line. **Fixed (#700):** `sideForm` in
  `meaningTree.js` reads the side. The Unicode NamesList is the source: ⻖
  U+2ED6 is the "form used on left side" (radical 170, 阜), and ⻏ U+2ECF the
  "form used on right side" (radical 163, 邑). The `inOrigin` line of 限 is
  now redundant. 隕 stays flagged: its origin names 𨸏, and no committed
  source links 𨸏 to 阜.
- **Open questions for the maintainer.** Decided 2026-12-17 (#629).
  (1) A node with competing theories (言 凶 司 告 乃 乙 兆 永) keeps a story
  that names each theory and takes no side. The `about` line of
  `stories.json` now says so. (2) A shape with no origin type (乛 𫝀 𰀢 䒑)
  gets no story: the story of its parent says what the shape was (rule 6),
  and the final gate does not ask a line for it. (3) A part with the role
  shape or empty shows no label and no pinyin, whatever character names its
  strokes. This decides the pattern "A shape name given a meaning" and the
  look-alike pattern: their build correction removes the label and the
  pinyin of these parts.

- **Build corrections of #700.** The status of each cause of the issue:
  1. Shape labels: fixed (see "A shape name given a meaning").
  2. Simplified parts: fixed in the build. A group with no name in a
     simplified form takes the name of the form that its Wiktionary note
     gives (紧 𰀡, 径 𢀖, 蛮 𰁜, 瞒 𬜯, 莹 𫇦, 酱 丬 夕), when the stroke count
     agrees. The stroke count comes from AnimCJK, or from the sum of the
     Wiktionary composition. Otherwise the group opens into the parts that
     the stroke index names (罚 罒 讠, 腾 朕, 颖 顷). A form that another piece
     already shows names no second piece (伤 𠂉 + 力).
  3. Missed contested readings: `origins.json` lines mark 枚 煩 討 質 進 鮮 弱
     帥 耿 contested, and each story names both readings. Decided: 殷 is not
     contested. Wiktionary gives two attested oracle bone forms, not two
     theories, and the tree takes the form that is drawn. 學 was already
     contested.
  4. Roles against Wiktionary: the build skips a reading line that names
     itself an error (李: Wiktionary calls the Shuowen reading "erroneous").
     `origins.json` lines fix 盟 岩 幹 飲; 幹 has two sound parts. Decided:
     陶 and 關 need no change. The tree already gives the later reading that
     Wiktionary gives ("Now … semantic 阝 + phonetic 匋"; 關 "evolved into …
     phonetic 𢇅").
  5. Small patterns: the side form 阝 and the collapsed leaf are fixed (see
     their patterns). Redirects: 遀 and 昷 take the type none. Decided: 搁 and
     擱 stay flagged under "No source". The build already ignores their
     redirect. Parts named in prose: `origins.json` lines fix 備 and 奚, and
     "Origin uncertain" now reads as unclear (克, and also 卯). 般 was fixed
     before.
  The review batch of #700 checked the 329 nodes that the corrections changed.
  Its new flag is 兑, in the entries below.

## Entries

### Disputed origin flags

- **𡯄:** No source: Wiktionary names it as the sound part of 拋, and gives no glyph origin for it.

### Tranche 5 flags (#685)

The one node of tranche 5 that no source explains. It has the line "Not explained" in `stories.json`.

- **𡰫** (the sound part of 赧, drawn 𠬝): Wiktionary has no entry. The Shuowen (https://www.shuowen.org/view/5389) gives the meaning, soft leather, but its note says that the text of the formation is defective.

### Tranche 4 flags (#685)

The nodes of tranche 4 that no source explains. Each one has the line "Not explained" in `stories.json`.

- **乜:** Wiktionary gives only the history of the word (from 物). Make Me a Hanzi has no type.
- **旮, 旯:** No Wiktionary text. Make Me a Hanzi gives 九 and 日 with no type.
- **甴:** Wiktionary redirects to 由 and gives no origin. Make Me a Hanzi has no type.
- **畚:** No Wiktionary text, and no Shuowen entry under this form. The Shuowen has 𤲙 (https://www.shuowen.org/view/8406), a rush basket, but no source here says that 畚 is the same character.
- **肄:** No Wiktionary text, and no Shuowen entry under this form. The Shuowen has 𢄥 (https://www.shuowen.org/view/1930) with the same meaning, but no source here says that 肄 is the same character.

### Shuowen origins (#685)

The nodes with the line "Not explained", checked again against the Shuowen. The Shuowen gives a formation for 45 of the 98, and each one now has a story, with the link of its entry in `stories.json`. The flags of these characters below are closed:

棥 𠬜 (both in 樊, the tree that showed the problem), 㕯 㣎 㥯 㦰 丰 亢 什 兀 兇 卉 咠 售 囷 妟 巂 巤 巿 廛 斯 棘 歁 歎 熯 琡 眇 眨 矞 祘 肙 臤 茲 萧 蕭 虒 迪 邁 醮 釁 隺 𠩺 𡭴 𡱂 𣦼.

Still not explained, although the Shuowen has an entry:

- **些:** The Shuowen gives 此 + 二 and says "其義未詳" (the meaning is not known).
- **蘸:** The Shuowen says "从艸未详" (the reason for 艸 is not known).
- **㒼:** The Shuowen reads 廿 as a number of the five elements, which is not an origin of the form.
- **𡿪:** The Shuowen gives 川 + abbreviated 列, but 列 is itself built from 𡿪, and Xu Xuan calls it an error.

### Final gate flags (#701)

The 433 nodes that #699 and #700 made stale, reviewed again before the final gate: 354 changed and 79 flagged. Each flagged node below takes the line of an unsolved node in `stories.json` (REVIEW.md, "The final gate"), except a shape with no origin type. A "Proposed" note gives a change to `origins.json`, `labels.json` or `definitions.json` that the reviewer thought needed; none is applied.

**Status of the proposals (follow-up of #701):**

- Applied: 灷 takes the label "embers", ⺈ in 负 "person" and 业 in 虚 "hill" (`labels.json`), and 𣶒 the type pictographic (`origins.json`). 灷, 负, 虚 and 𣶒 have story lines.
- Fixed in the build, pattern "A new sound part shows the old part's label": in a simplified form, a sound part that no source pairs with the part it replaced keeps its own name, label and sound (因 in 烟, not 垔 "block"). It changes 12 trees: 垒 础 阶 佣 岭 拥 汹 涌 烟 牺 赏 鳄. A simplified form of the part (韦 for 韋), or the form that a note gives (𢀖 for 巠), still stands for the part.
- Not applied, no source: 荆 (刂 for 刅), 豁 (Make Me a Hanzi only) and 贼 (the cross of 戎).
- Not applied, they need a split in `definitions.json` or a build change: 渊 (no parts), 牵 (大 + 冖 for 玄) and 适 (a redirect that the build reads as its own origin).

- **䒑:** Shape with no origin type: no line (rule 16)
- **呑:** Shape only: the top of 喬 in all 7 trees, but the node has the type ideographic with no source; Wiktionary for 呑 has no text and redirects to 吞, which has no glyph origin.
- **业:** In 虚, 业 stands for the hill 丘 (Wiktionary for 虛: "semantic 丘 (“hill”) … retains the shape of 丠"), but there the node shows "Simplified from 業" and the label "business"; 业 needs two origins (rule 14).
- **亾:** Shape with no origin type: no line (rule 16)
- **𠀃:** Shape with no origin type: no line (rule 16)
- **乚:** No own origin: Wiktionary redirects 乚 to 乙 and 隱 with no text, but 乚 shows the role sound in 瘾 and meaning in 乱 with the label "bent hook" and no type.
- **厽:** Shape with no origin type: no line (rule 16)
- **叐:** Shape with no origin type: no line (rule 16)
- **萧:** Simplified from 蕭, but Wiktionary for 蕭 has no text; the roles (艹 sound cǎo, 肃 meaning) come from Make Me a Hanzi only.
- **𫠣:** No own origin: Wiktionary has no text and redirects to 柬, and Make Me a Hanzi has no entry, but 𫠣 is the sound part of 拣 in 3 trees with no type.
- **𰀡:** Shape with no origin type: no line (rule 16)
- **𰁜:** Shape with no origin type: no line (rule 16)
- **㢆:** No source: Wiktionary has no text and redirects to 廛, which has no text; the node is the sound part of 缠 with no type, and 广 and 里 are shapes.
- **㳄:** No source: Wiktionary redirects 㳄 to 涎, which has no entry; the type and the roles (氵 meaning, 欠 sound) come from Make Me a Hanzi only.
- **丆:** Shape with no origin type: no line (rule 16)
- **对:** In 对, 又 replaces the left part 丵 of 對 and 寸 is the old hand 又 (Wiktionary for 對: "In the seal script, 又 has become the related 寸"), but the tree gives 又 "right hand" with the role meaning and 寸 the role empty.
- **岂:** 己 shows the role sound, but Wiktionary for 豈 gives no sound part ("Possibly a variation of 壴 with the top part modified"); the role comes from Make Me a Hanzi only.
- **昷:** No source: Wiktionary has no text and redirects to 溫 and 𣌬; 溫 holds 昷 ("Originally written as 𥁕"). The node is the sound part of 瘟 with no type, and 日 and 皿 are shapes.
- **遀:** No source: Wiktionary redirects 遀 to 隋 and 隨, which hold it; the node is the sound part of 髓 with no type, and 左 月 辶 are shapes.
- **间:** 日 shows the role empty, but Wiktionary for 間 says it is 閒 "with 月 (“moon”) replaced by 日 (“day”)", and for 閒 the moon 月 is a meaning part.
- **𰃮:** No own origin: Wiktionary has no text and redirects to 𦥯, but 𰃮 is the sound part of 搅 in 2 trees with no type, the label "to learn" and the pinyin xué; the node draws 𭕄 and 冖.
- **净:** 争 shows the role sound, but Wiktionary for 淨 gives no type or parts ("Likely related to 清"); the role comes from Make Me a Hanzi only.
- **帘:** 帘 takes the type and the story of 簾 ("semantic 竹 + phonetic 廉"), but draws 穴 and 巾; no source says what they were, and the story names 𥫗 and 廉, which are not drawn (rule 6).
- **抠:** 区 shows the role sound and 扌 the role meaning, but Wiktionary for 摳 gives no type or parts (only a Proto-Sino-Tibetan etymology); the roles come from Make Me a Hanzi only.
- **毁:** 毁 stands for 毀, 燬 and 譭; the tree tells the origin of 燬 (火 + 毀) but draws 臼, 工 and 殳 of 毀 as shapes, and Wiktionary gives three readings of 毀 (Sears, Liu Zhao, Shuowen).
- **瘾:** The tree splits 隐 into 阝, 刍, 丿, 乚 and two 丶 and gives the sound to 乚 alone; Wiktionary for 癮 gives "semantic 疒 + phonetic 隱", so 隐 (from 隱) should be the one sound part. Same cause as 腻.
- **绝:** CC-CEDICT gives 絶, which has no Wiktionary entry; Wiktionary for 絕 gives "semantic 糹 + semantic 刀 + phonetic 巴" and "Most likely unrelated to 色", so 色 as the sound part has no source.
- **腻:** The tree splits 贰 into 弍 and 贝 and gives the sound to 弍, and makes 月 empty; Wiktionary for 膩 gives "semantic 肉 (“meat”) + phonetic 貳", so 月 should be the meaning and 贰 (from 貳) the one sound part. Same cause as 瘾.
- **葛:** Wiktionary has no entry for 葛; the type pictophonetic comes from Make Me a Hanzi only, the tree draws no parts, and the node has no story.
- **衅:** Wiktionary has no glyph origin for 釁 or 衅, and 衅 (血 + 半) is not a form of 釁; the roles 血 meaning and 半 sound come from Make Me a Hanzi only.
- **辫:** Wiktionary for 辮 gives only "Exopassive of 編", no glyph origin; the roles come from Make Me a Hanzi, and the tree gives the first 辛 the sound and the second 辛 empty, where AnimCJK reads the pair as 辡.
- **钳:** Wiktionary has no glyph origin for 鉗 or 钳; the roles 钅 meaning and 甘 sound come from Make Me a Hanzi only.
- **阎:** Wiktionary has no glyph origin for 閻 (it redirects to 豔); the roles 门 meaning and 臽 sound come from Make Me a Hanzi only.
- **驰:** Wiktionary has no glyph origin for 馳 or 驰; the roles 马 meaning and 也 sound come from Make Me a Hanzi only.
- **䚯:** Shape with no origin type: no line (rule 16)
- **丄:** 丄 has no Wiktionary origin (it redirects to 上); in 牡 Wiktionary says 丄 is "here unrelated to 上" with "Various explanations", so the label "above" and the meaning role have no source.
- **丢:** The tree gives 一 stroke 3, which is a stroke of 去, and makes 丿 empty; Wiktionary for 丟 gives "一 (“one (once)”) + 去", and no source says that 丿 of 丢 replaces 一.
- **丱:** Wiktionary has no origin for 丱 (it redirects to 礦); the type and the story "Two braids 丱 of hair" are Make Me a Hanzi text, and in 虛 Wiktionary says the lower part "retains the shape of 丠".
- **佣:** Wiktionary for 傭 gives only "Cognate with 用", no glyph origin; the type pictophonetic and the roles come from Make Me a Hanzi only.
- **侠:** Wiktionary has no glyph origin for 俠 or 侠; the roles 亻 meaning and 夹 sound come from Make Me a Hanzi only.
- **傚:** Wiktionary has no glyph origin for 傚 (it redirects to 效); the type pictophonetic and the roles 亻 meaning and 效 sound come from Make Me a Hanzi only.
- **兇:** Wiktionary has no glyph origin for 兇 (it redirects to 凶), and the tree has no type; 凶 and 儿 are shapes with no source for their roles.
- **剷:** Wiktionary has no glyph origin for 剷 (it redirects to 鏟); the type pictophonetic and the roles 産 sound and 刂 meaning come from Make Me a Hanzi only.
- **劵:** No source: the Wiktionary text is empty and only points to 倦 and 券. The type and the roles come from Make Me a Hanzi only.
- **収:** Shape with no origin type: no line (rule 16)
- **吩:** No source: the Wiktionary text is empty and only points to 噴. The type and the roles come from Make Me a Hanzi only.
- **嘿:** No source: the Wiktionary text is empty and only points to 默. The type and the roles come from Make Me a Hanzi only.
- **圾:** No source: the Wiktionary text is empty and only points to 岌. The type and the roles come from Make Me a Hanzi only.
- **奥:** Wiktionary for 奧 gives two lineages (宀 + 釆 + 𠬞, or a 勹/匚 form with 匊) and does not say what the shapes 丿 冂 米 大 were (rule 6).
- **擱:** No source: the Wiktionary text is empty and only points to 閣. The type and the roles come from Make Me a Hanzi only.
- **攢:** No source: the Wiktionary text is empty and only points to 鑽. The type and the roles come from Make Me a Hanzi only.
- **朕:** No source gives the origin of 朕: Wiktionary has no entry, and the node has no parts.
- **汹:** The sound part 凶 shows the label "breast", which is the meaning of the old part 匈; labels.json gives 凶 "fierce". Pattern: the sound part of a simplified form takes the label of the old part it replaces. Proposed: Same cause in 烟 (因 "block", from 垔), 牺 (西 "an ancient emperor", from 羲) and 础 (出 "clear", from 楚). Add to Patterns of breakdown-issues.md. Story when fixed: "Simplified from 洶: 凶 replaces 匈 beside water 氵." (洶 has no Wiktionary text.)
- **渊:** The tree of 渊 has no parts, but Wiktionary for 淵 says the bronze form added "the semantic component 氵" to a "Pictogram (象形) of a basin with water". Proposed: The picture shows 渊 in black: 氵 should be a meaning part, and the rest the basin between banks.
- **灷:** 灷 shows the label "close", but Wiktionary gives "fire that can be handled, embers, hot coals"; and its parts 火 and 廾 are not drawn in 送, so the story must say what the 关 shape was. Proposed: labels.json: give 灷 the label "embers" (Wiktionary: "火 (“fire”) + 廾 (“hands”) – fire that can be handled, embers, hot coals"). Story: "Fire 火 held in two hands 廾: embers; now written 关."
- **烟:** The sound part 因 shows the label "block", the meaning of the old part 垔; labels.json gives 因 "cause". Pattern: the sound part of a simplified form takes the label of the old part it replaces. Proposed: Same cause as 汹, 牺 and 础. Story when fixed: "Simplified from 煙: 因 replaces 垔 as the sound, beside fire 火." (Wiktionary for 煙: "semantic 火 (“fire”) + phonetic 垔".)
- **牵:** The top of 牵 is drawn 大 over 冖 (AnimCJK 牵⿳大3冖2牛), but the tree names these 5 strokes 玄, the sound part of 牽 (rule 17). Proposed: Wiktionary for 牽: "phonetic 玄 + semantic 牛 (“cow, ox”) — leading an ox by hand". 牽 keeps 冖 under 玄, so 大 replaces 玄 and 冖 stays; definitions.json needs the split 大 + 冖 + 牛.
- **牺:** The sound part 西 shows the label "an ancient emperor", the meaning of the old part 羲; labels.json gives 西 "west". Pattern: the sound part of a simplified form takes the label of the old part it replaces. Proposed: Same cause as 汹, 烟 and 础. Story when fixed: "Simplified from 犧: 西 replaces 羲 as the sound, beside ox 牜." (Wiktionary for 犧: "semantic 牛 (“ox”) + phonetic 羲".)
- **犾:** No source gives the origin of 犾: Wiktionary redirects to 㹜, which has no glyph text, and the node has no parts.
- **眇:** No source gives the origin of 眇: Wiktionary redirects to 妙, whose origin is "semantic 女 (“woman”) + phonetic 少" and so does not fit 目.
- **础:** The sound part 出 shows the label "clear", the meaning of the old part 楚; labels.json gives 出 "go out". Pattern: the sound part of a simplified form takes the label of the old part it replaces. Proposed: Same cause as 汹, 烟 and 牺. Story when fixed: "Simplified from 礎: 出 replaces 楚 as the sound, beside stone 石." (Wiktionary for 礎: "semantic 石 (“stone”) + phonetic 楚 … a plinth".)
- **窃:** The tree marks 切 as the sound part, but Wiktionary for 竊 names only "phonetic 禼" with 米 and 攴, and no source says that 切 gives the sound of 窃.
- **荆:** Wiktionary for 荊 gives "semantic 艹 + phonetic 井 + semantic 刅", but the tree shows 开 and 刂 as empty parts, and no source says that 刂 is 刅. Proposed: Wiktionary for 开: "As a component … originally derives from 井 (such as in 刑, 型)". A possible line, if 刂 for 刅 is accepted: "From 荊: grass 艹, sound 井, now 开, and a blade 刅, now 刂."
- **萨:** Wiktionary for 薩 calls it "a blend of 𦵮—a variant of 薛 … and 土" for a Sanskrit sound, but the tree gives 艹 the role meaning with the label grass.
- **虚:** The part 业 has the role meaning with the label "business", but Wiktionary for 虛 says the meaning part is 丘 "hill", kept in the shape of 丠. Proposed: labels.json inOrigin "业": { "虚": { "label": "hill", "reason": "Wiktionary for 虛: \"phonetic 虍 + semantic 丘 (“hill”). The lower component retains the shape of 丠\"." } }. Then the line: "Simplified from 虛: 业 replaces 丘, a hill; 虍 gave the sound."
- **豁:** Wiktionary for 豁 has no glyph origin, only a redirect to 划, so the type and the roles (谷 meaning, 害 sound) come from Make Me a Hanzi alone. Proposed: Make Me a Hanzi: 豁 "⿰害谷", pictophonetic, phonetic 害, semantic 谷. If the main session accepts it (rule 11), a line: "A valley 谷 for the meaning; 害 gave the sound."
- **负:** The part ⺈ has the role meaning with the label "knife top", but Wiktionary for 負 says ⺈ here is a person. Proposed: labels.json inOrigin "⺈": { "负": { "label": "person", "reason": "Wiktionary for 負: \"Ideogrammic compound: ⺈ (“person”) + 貝 (“cowry”).\"" } }. Then the line: "Simplified from 負: a person ⺈ with shell money; 贝 replaces 貝."
- **贼:** The tree gives strokes 5-6 (the cross inside 戎) to 则, but Wiktionary for 賊 says the modern form was "reinterpreted as a compound of 貝 (“money”) and 戎 (“weapon”)", and no source says that 刂 became that cross. Proposed: Wiktionary for 賊: "phonetic 則 + semantic 戈 (“weapon”). This was later reinterpreted as a compound of 貝 and 戎 to produce the modern form."
- **适:** Wiktionary redirects 适 to 適, but the node has type pictophonetic and the 適 story (啻, drawn 啇), while the picture draws 舌 with role empty; it should be simplified from 適, with 舌 replacing 啇. Proposed: origins.json: give 适 the type simplified from 適 (Wiktionary for 适: redirects ["適"]), so the build note reads "Simplified from 適: 舌 replaces 啇."
- **闲:** Wiktionary redirects 闲 to both 閒 and 閑; the note names only 閒 (門 + 月, "moonlight peeking through a door"), but the picture draws 木, which 閒 does not hold.
- **陨:** The note "Simplified from 隕: 员 replaces 員" leaves 阝 unchanged, but 阝 has role empty; in 隕 it is the meaning part ("A mound 阝 for the meaning; 員 gave the sound").
- **饮:** The node splits 欠 into ⺈ (empty) and 人 (meaning) with 饣 empty, but the 飲 tree keeps 飠 and 欠 whole as shapes; no source gives this split or these roles.
- **鹤:** The note "Simplified from 鶴: 鸟 replaces 鳥" leaves 隺 unchanged, but 隺 has role empty; in 鶴 it is the sound part (Wiktionary: "phonetic 寉 + semantic 鳥", drawn 隺).
- **𠮛:** Shape with no origin type: no line (rule 16).
- **𣶒:** No origin type, but it is the meaning part of 淵 with label "abyss", and Wiktionary for 淵 says "Originally 𣶒 … Pictogram (象形) of a basin with water"; it needs a type before it gets a line. Proposed: origins.json: "𣶒": type pictographic, reason Wiktionary for 淵: "Originally 𣶒 in oracle bone script; Pictogram (象形) of a basin with water". Story then: "A basin with water; the old form of 淵."
- **𤰈:** Shape with no origin type: no line (rule 16).
- **𥝢:** Shape with no origin type: no line (rule 16).
- **𫇦:** Shape with no origin type: no line (rule 16).
- **𬜯:** Shape with no origin type: no line (rule 16).

### Build correction flags (#700)

- **兑:** The tree now names the top 㕣 and gives it the role sound: the Shuowen reading of 兌, "phonetic 㕣 + semantic 儿". Wiktionary first gives 兌 as 八 + 口 + 人, and the tree of 兌 tells the rival readings. So 兑 takes one side of a contested origin (rule 5).

### Story check flags (#698)

The check of the stories of batches 7-9 (`node migration/check-stories.js --date 2026-12-18`). Each node is flagged in `reviews.json` and in `story-checks.json`.

- **鄰:** Wiktionary names the side form 阝 with no gloss, and the part shows "mound or town". The story says "A hill". Pattern "The origin names only the side form 阝".
- **防:** Wiktionary names the side form 阝 with no gloss, and the part shows "mound or town". The story says "A hill". Pattern "The origin names only the side form 阝".
- **附:** Wiktionary names the side form 阝 with no gloss, and the part shows "mound or town". The story says "A hill". Pattern "The origin names only the side form 阝".
- **陸:** Wiktionary names the side form 阝 with no gloss, and the part shows "mound or town". The story says "A hill". Pattern "The origin names only the side form 阝".
- **隕:** Wiktionary names the side form 阝 with no gloss, and the part shows "mound or town". The story says "A mound". Pattern "The origin names only the side form 阝".
- **屏:** Wiktionary: "semantic 尸 + phonetic 并", with no gloss. Make Me a Hanzi names another part: "semantic 户, door". The story says "A body".
- **屢:** Wiktionary: "semantic 尸 + phonetic 婁", with no gloss. The story says "A body"; no source says how a body gives "often".
- **層:** Wiktionary: "semantic 尸 + phonetic 曾", with no gloss. The story says "A body", from the label of 尸; no source says why a body means a storey, and none gives 尸 another sense here.
- **形:** Wiktionary: "phonetic 井 + semantic 彡", with no gloss. 彡 is hair, ornament or light rays, and no source says which one 形 (form) takes. Make Me a Hanzi: "Sunlight 彡 streaming through a window".
- **影:** Wiktionary: "phonetic 景 + semantic 彡. The original meaning is \"shadow\"", with no gloss of 彡. The entry of 彡 relates 影 to "ornament"; Make Me a Hanzi says "sunlight". No source decides.
- **郊:** Wiktionary names the side form 阝 with no gloss, and the part shows "mound or town". The story says "A hill". Pattern "The origin names only the side form 阝".
- **階:** Wiktionary names the side form 阝 with no gloss, and the part shows "mound or town". The story says "A hill". Pattern "The origin names only the side form 阝".
- **際:** Wiktionary names the side form 阝 with no gloss, and the part shows "mound or town". The story says "A hill". Pattern "The origin names only the side form 阝".
- **障:** Wiktionary names the side form 阝 with no gloss, and the part shows "mound or town". The story says "A hill". Pattern "The origin names only the side form 阝".
- **險:** Wiktionary names the side form 阝 with no gloss, and the part shows "mound or town". The story says "A hill". Pattern "The origin names only the side form 阝".

### Batch 9 flags (#629)

The 309 nodes that batch 9 flagged, with the doubt of each. 247 have no Wiktionary text. Most others have no glyph origin, a contested origin, or no source for the shapes (rule 6).

- **矫:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **码:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **砸:** No glyph origin: Wiktionary gives only a sense from sewing. The roles come from Make Me a Hanzi only.
- **础:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **硕:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **碟:** No glyph origin: Wiktionary gives only "From 疊". The roles come from Make Me a Hanzi only.
- **祘:** Wiktionary gives only "Likely a clipping of 蒜". No source gives the roles of the two 示.
- **禅:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **秤:** Wiktionary gives only "Glyphic variant of 稱". No source gives the roles of 禾 and 平.
- **积:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **秽:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **稠:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **稳:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **穌:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **穷:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **窃:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **窑:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **窘:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **竖:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **竝:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **笼:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **筐:** No glyph origin: Wiktionary gives only two theories of the word. The roles come from Make Me a Hanzi only.
- **筛:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **筝:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **筷:** Wiktionary gives only "From 快", a euphemism. No glyph origin gives the roles of 𥫗 and 快.
- **签:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **算:** Wiktionary: "In current form, 竹 + 目 + 廾", and the middle "may have originally represented counting rods". No clear origin for 目.
- **糙:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **紧:** Wiktionary gives the simplification (臤 → 𰀡), but the tree draws an unnamed part, so no story can name each shape (rule 6).
- **絨:** No glyph origin: Wiktionary gives only a prefix sense. The roles come from Make Me a Hanzi only.
- **縷:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **繃:** No glyph origin: Wiktionary gives only the history of the word. The roles come from Make Me a Hanzi only.
- **纠:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **纤:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **纪:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **纬:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **纯:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **纱:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **纵:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **纸:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **绅:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **绍:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **绑:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **绒:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **结:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **绘:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **继:** Wiktionary: "Simplified from 継 (糹 → 纟). 継 is a variant of 繼". The tree gives 米 a sound role and one stroke group no name.
- **绷:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **绸:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **绿:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **缀:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **缅:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **缆:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **缕:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **缝:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **缠:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **缩:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **缴:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **缸:** No glyph origin: Wiktionary gives only a Hokkien cognate. The roles come from Make Me a Hanzi only.
- **罚:** Wiktionary gives the simplification (言 → 讠), but the tree draws an unnamed part, so no story can name each shape (rule 6).
- **羍:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **羡:** Wiktionary gives only "the simplified and variant form of 羨". No source says what the shape 次 was.
- **羴:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **耍:** No glyph origin: Wiktionary gives only a derivation from 傻. The roles come from Make Me a Hanzi only.
- **耎:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **耗:** No glyph origin: Wiktionary gives only "Originally written as 秏". The roles come from Make Me a Hanzi only.
- **耸:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **耿:** Contested: Wiktionary gives abbreviated phonetic 烓 + semantic 耳, or abbreviated phonetic 聖 + semantic 火. The build does not mark it contested.
- **聋:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **聘:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **聰:** Wiktionary tells that 聰 comes from 悤, an open heart, and does not give the role of 耳 in a line that the parser reads.
- **肘:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **肙:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **肾:** Wiktionary gives the simplification (臤 → 𰀡), but the tree draws an unnamed part, so no story can name each shape (rule 6).
- **胀:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **胚:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **胧:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **胶:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **脉:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **脏:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **脸:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **腾:** Wiktionary gives the simplification (馬 → 马), but the tree draws an unnamed part, so no story can name each shape (rule 6).
- **舆:** Wiktionary gives the simplification (車 → 车), but the tree draws an unnamed part, so no story can name each shape (rule 6).
- **舰:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **舱:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **苍:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **茎:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **荆:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **荡:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **荣:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **荧:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **荫:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **药:** Wiktionary tells that 藥 was simplified to 葯, then to 药, and does not say that 约 replaces 樂.
- **莲:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **获:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **莹:** Wiktionary gives the simplification (𤇾 → 𫇦), but the tree draws an unnamed part, so no story can name each shape (rule 6).
- **萍:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **萨:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **蒜:** Wiktionary: "Duplication of 柰 or 祟". No source says why 艹 was added or what 祘 is here.
- **蔼:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **蕴:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **蕾:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **薩:** Wiktionary: a blend of 𦵮 and 土 that evolved toward 產. The tree draws 隡, and no source says what each shape was.
- **薯:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **藝:** Wiktionary: "Originally written as 埶. The 艸 and 云 were added later". The tree gives 埶 a sound role, and the 云 strokes no name.
- **蘋:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **蘑:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **蘸:** Wiktionary: "Unknown".
- **虏:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **虒:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **虚:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **虜:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **號:** Contested: Wiktionary gives a roaring tiger with a breath line, then 口 or 言 added. The build marks it contested and no story names each shape.
- **虹:** Contested: Wiktionary gives a two-headed dragon pictogram, then a phono-semantic form. The tree draws no parts, and the seal form is cut off.
- **虾:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **蚀:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **蛮:** Wiktionary: "Simplified from 蠻 (龻 → 𰁜)". The tree names the top 亦, a look-alike of 𰁜.
- **蝕:** No glyph origin: Wiktionary gives only "Same word as 食". The roles come from Make Me a Hanzi only.
- **融:** Wiktionary: "semantic 鬲 + phonetic 蟲". The tree draws 虫 as the sound part, and no source says that 蟲 was cut to 虫.
- **衬:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **衮:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **装:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **裤:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **覃:** Wiktionary gives only "Appears as 𪉷 in the small seal script". No source says what the shapes 覀 and 早 were.
- **觅:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **討:** Contested: Wiktionary gives abbreviated phonetic 肘 + 言, and Shuowen 言 + 寸 (“hand”). The build does not mark it contested.
- **訝:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **訧:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **誉:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **謬:** No glyph origin: Wiktionary gives only a Proto-Sino-Tibetan root. The roles come from Make Me a Hanzi only.
- **讥:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **诵:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **诺:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **谈:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **谊:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **谣:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **谤:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **谦:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **谬:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **豎:** Contested: Wiktionary: "Possibly phono-semantic compound: semantic 臤 + phonetic 豆", and the tree shows both as shapes.
- **豙:** No glyph origin: Wiktionary gives only a reconstruction and cognates. The roles come from Make Me a Hanzi only.
- **豫:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **賏:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **質:** Contested: Wiktionary gives 斦 + 貝 (ideogrammic), and Zhu Junsheng a sound role for 斦. The build does not mark it contested.
- **贍:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **负:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **财:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **贤:** Wiktionary gives the simplification (臤 → 𰀡), but the tree draws an unnamed part, so no story can name each shape (rule 6).
- **败:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **质:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **贷:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **贸:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **费:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **贼:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **赃:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **赋:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **赎:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **赔:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **赠:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **赡:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **赶:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **跃:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **践:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **躁:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **輻:** No glyph origin: Wiktionary gives only a Tocharian loan. The roles come from Make Me a Hanzi only.
- **软:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **轰:** Wiktionary gives the simplification (䡛 → 双), but the tree draws an unnamed part, so no story can name each shape (rule 6).
- **轴:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **辐:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **输:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **辙:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **辞:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **辭:** Wiktionary tells a long history of 𤔔 and the right part. The tree shows both as shapes, and no story of 15 words fits.
- **迁:** Wiktionary gives only "the simplified and variant form of 遷". No source says that 千 replaces 䙴.
- **过:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **运:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **这:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **迪:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **适:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **逊:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **逛:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **進:** Contested: Wiktionary gives 辵 + 隹 (ideogrammic), and Shuowen abbreviated phonetic 閵. The tree gives 隹 a sound role.
- **逻:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **遙:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **遥:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **遷:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **邁:** No glyph origin: Wiktionary gives only "From English mile". The roles come from Make Me a Hanzi only.
- **邮:** Wiktionary gives only "the simplified form of 郵". No source says that 由 replaces 垂.
- **邻:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **郭:** Contested: Wiktionary tells a tower over city walls 囗 that became 享. No source names each drawn shape (rule 6).
- **酓:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **酝:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **酱:** Wiktionary gives the simplification (將 → ⿰丬夕), but the tree draws an unnamed part, so no story can name each shape (rule 6).
- **酿:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **醮:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **釀:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **釁:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **鈣:** No glyph origin: Wiktionary gives only a loan from Latin calcium. The roles come from Make Me a Hanzi only.
- **鉴:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **鋁:** Wiktionary: "Three different characters with this form exist". One story cannot tell the modern one only.
- **錫:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **錶:** Wiktionary gives only "Differentiated character from 表". No glyph origin gives the role of 金.
- **鎊:** No glyph origin: Wiktionary gives only a loan from English pound. The roles come from Make Me a Hanzi only.
- **鐵:** Wiktionary: "semantic 金 + phonetic 𢧤 … the original phonetic component should be not 𢧜". The tree names 𢧜.
- **鑲:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **钙:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **钦:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **铁:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **铝:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **铲:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **链:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **锁:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **锈:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **锐:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **锡:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **锤:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **镑:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **镜:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **镶:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **閵:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **關:** Wiktionary: 門 + 卝 (two sticks that lock a door), which later evolved. The tree gives 𢇇 a sound role, and no source names it so.
- **闰:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **闲:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **闷:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **闺:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **阀:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **阂:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **阐:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **阔:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **阶:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **陏:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **陡:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **陨:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **陶:** Wiktionary: 阜 + 勹 + 土, "to dig", corrupted to 缶. The tree gives 匋 a sound role, which Wiktionary does not.
- **随:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **隐:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **隡:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **隧:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **雈:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **雐:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **雟:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **韧:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **韵:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **頹:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **顾:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **颓:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **颖:** Wiktionary gives the simplification (頁 → 页), but the tree draws an unnamed part, so no story can name each shape (rule 6).
- **颤:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **颱:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **颳:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **飲:** Wiktionary tells an oracle bone picture of a person drinking from a bottle. The tree gives 飠 a sound role, and no source names it so.
- **饥:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **饮:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **饰:** Wiktionary gives the simplification (食 → 饣), but the tree draws an unnamed part, so no story can name each shape (rule 6).
- **饵:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **馋:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **馒:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **馭:** Wiktionary gives only "Simplified from 𩣓". No source gives the roles of 馬 and 又.
- **駿:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **驭:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **驾:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **骂:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **骄:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **骇:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **骏:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **骑:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **骚:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **髓:** No glyph origin: Wiktionary gives only a reconstruction. The roles come from Make Me a Hanzi only.
- **髦:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **鬱:** Wiktionary: 林 + 大 + 勹, then an abbreviated 爵 added. No source names the drawn shapes 缶 冖 鬯 彡 (rule 6).
- **鮮:** Contested: Wiktionary gives abbreviated phonetic 羴 + 魚, or 魚 + 羊 "delicious". The build does not mark it contested.
- **鲁:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **鲨:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **鳄:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **鹏:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **鹤:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **鹰:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **龖:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **龟:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **龥:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **龵:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𠃊:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𠃋:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𠔉:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𠛧:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𠠵:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𠬜:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𡩜:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𡩠:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𡭴:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𡿧:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𢇅:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𢇍:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𢍏:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𢎥:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𢧤:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𣆪:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𣎆:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𣬉:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𣶒:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𥏻:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𥝢:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𦎧:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𦐇:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𦝠:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𦤶:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𧘇:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𧴪:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **𨸏:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **显 间 丱 临 剷 响 灵 肿 节 赛 赢 ⺮ 处 搁 擱 攒 攢 (again):** Each one takes the story of another character (a traditional form, a redirect, or 竹 for ⺮), which this batch wrote, so its hash changed. The patterns "A simplified form with no Wiktionary text" and "A redirect to a character that holds the node" hold them.
- **苋:** Wiktionary: "Simplified from 莧 (見 → 见)". The node has no origin type, so the build takes no story line for it, and the tree shows no story. The type of a simplified form is the pattern "An untagged simplification".

### Batch 8 flags (#629)

The 107 nodes that batch 8 flagged, with the doubt of each. 74 have no Wiktionary text. Most others have no glyph origin, a contested origin, or no source for the shapes (rule 6).

- **書:** Wiktionary: "semantic 聿 (“writing brush”) + phonetic 者". The tree draws 曰, and no source says that 曰 was 者 (rule 6).
- **杂:** Wiktionary gives only "Seemingly influenced by 雑 and 𰗣", shorthand variants of 雜. No source says what the shapes 九 and 朩 were (rule 6).
- **李:** Wiktionary: "phonetic 來 + semantic 子. The phonetic part 來 became gradually corrupted to yield 木", and calls 木 + phonetic 子 an error of Shuowen. The tree gives the Shuowen roles.
- **杜:** No glyph origin: Wiktionary gives only a Kra-Dai substrate word. The roles come from Make Me a Hanzi only.
- **杰:** Wiktionary gives only "the simplified and variant form of 傑". No source says what the shapes 木 and 灬 were.
- **枉:** No glyph origin: Wiktionary gives only related words. The roles come from Make Me a Hanzi only.
- **枚:** Contested: Wiktionary gives 木 + 攴 (ideogrammic), and Zhengzhang gives phonetic 文 corrupted to 攴. The build does not mark it contested.
- **框:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **桨:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **桩:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **梦:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **棄:** Wiktionary: 子 (inverted as 𠫓) + 𠀠 (“basket”) + 廾. No source says what the shapes 廿 and 木 were (rule 6).
- **棘:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **棥:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **槳:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **橡:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **橱:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **櫥:** No glyph origin: Wiktionary gives only "From 廚". The roles come from Make Me a Hanzi only.
- **欢:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **欶:** No glyph origin: Wiktionary gives only a Proto-Sino-Tibetan root. The roles come from Make Me a Hanzi only.
- **歁:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **歎:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **歧:** No glyph origin: Wiktionary gives only a derivation from 支. The roles come from Make Me a Hanzi only.
- **歬:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **殷:** Contested: Wiktionary gives two oracle bone forms, and the build does not mark it contested.
- **殹:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **殺:** Contested: Wiktionary gives an impaled boar, then 𣏂 and a hand corrupted into 殳. No source names the shapes (rule 6).
- **毁:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **汛:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **汹:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **沉:** Wiktionary gives only "Variant of 沈". No source says what the shape 冗 was.
- **没:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **沧:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **泙:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **洁:** Wiktionary gives only "the simplified form of 潔". No source says that 吉 replaces 絜.
- **洰:** Wiktionary gives only "the second-round simplified form of 渠". No source names the parts.
- **洶:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **浆:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **测:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **浏:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **涅:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **涌:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **涝:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **润:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **涨:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **淌:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **淹:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **渊:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **滔:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **滚:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **满:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **滤:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **滨:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **潇:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **潜:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **澱:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **灷:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **灿:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **炖:** Wiktionary gives only "the simplified and variant traditional form of 燉". No source says that 屯 replaces 敦.
- **炸:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **烓:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **烘:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **烛:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **烟:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **焊:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **煩:** Contested: Shuowen gives 火 + 頁, and Wiktionary also gives abbreviated phonetic 焚 + 頁. The build does not mark it contested.
- **煲:** No glyph origin: Wiktionary gives only theories of the word. The roles come from Make Me a Hanzi only.
- **熬:** No glyph origin: Wiktionary gives only a Proto-Sino-Tibetan root. The roles come from Make Me a Hanzi only.
- **熯:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **燭:** No glyph origin: Wiktionary gives only a Proto-Sino-Tibetan root. The roles come from Make Me a Hanzi only.
- **爷:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **牵:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **牺:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **狈:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **狡:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **独:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **狭:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **狮:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **狱:** Wiktionary: "Simplified from 獄 (言 → 讠)". The tree draws only 讠 and one unnamed part for the two dogs, so no story can name each shape (rule 6). See the entry 獄.
- **猩:** No glyph origin: Wiktionary gives only a Proto-Sino-Tibetan root. The roles come from Make Me a Hanzi only.
- **献:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **珡:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **琡:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **甩:** No glyph origin: Wiktionary gives only the history of the word. The roles come from Make Me a Hanzi only.
- **甹:** Wiktionary: "Uncertain. Original meaning unclear". No source says what the shapes 由 and 丂 were.
- **画:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **畢:** Wiktionary: 田 + 𠦒 (“net”). The tree draws 龷 and 十 for 𠦒, and no source says what each shape was (rule 6).
- **畴:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **畸:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **疯:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **痪:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **痴:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **瘟:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **皂:** Wiktionary gives only "Variant form of 皁, in turn a variant form of 早". No source says what the shapes 白 and 七 were.
- **盈:** Contested: Wiktionary: "Uncertain … 夃 + 皿. Meaning of the 夃 component is unclear". No source names the shapes ㇡ and 夂.
- **盒:** No glyph origin: Wiktionary gives only "From 合". The roles come from Make Me a Hanzi only.
- **盖:** Wiktionary gives only "an unorthodox variant of 蓋". No source says what the shape 𦍌 was.
- **盜:** Wiktionary gives 㳄 + 舟, a different word, with 舟 corrupted. The tree shows 㳄 "saliva" as meaning, and no source says what the modern parts mean.
- **盟:** Wiktionary: "now this character is … phonetic 明 + semantic 皿". The tree gives 明 the meaning role and 皿 the sound role.
- **盪:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **眨:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **睁:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **睜:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **瞒:** Wiktionary: "Simplified from 瞞 (䓣 → 𬜯)". The tree does not name 𬜯: it draws 目 and one unnamed part.
- **瞩:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **矚:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **矞:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **奖 瘾 众 减 奈 (again):** Each one takes the story of another character (獎 癮 眾 減 柰), which this batch wrote, so its hash changed. The story names parts that the node does not draw. The pattern "A simplified form with no Wiktionary text" holds the first four; 奈 is "A shape variant of 柰".

### Batch 7 flags (#629)

The 108 nodes that batch 7 flagged, with the doubt of each. 87 have no Wiktionary text. Most others have no glyph origin, a contested origin, or no source for the shapes (rule 6).

- **妟:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **娛:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **娱:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **婉:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **婴:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **学:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **孪:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **學:** Contested: Wiktionary gives 爻 + 六 as phonetics with 𦥑 added, and Shuowen takes 𦥑 as the phonetic. One story of 15 words cannot tell both and name the shapes 𦥯 and 子.
- **孿:** No glyph origin: Wiktionary gives only a Proto-Sino-Tibetan root. The roles come from Make Me a Hanzi only.
- **宏:** No glyph origin: Wiktionary gives only "Compare Mandarin 嗡". The roles come from Make Me a Hanzi only.
- **宠:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **宫:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **宮:** Wiktionary gives only "Ideogrammic compound: 宀 + 呂", with no meaning for 呂. Make Me a Hanzi gives a sound role, which contradicts it.
- **寉:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **寝:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **寞:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **寥:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **将:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **尉:** Contested: Wiktionary: "Possibly ideogrammic compound: 𡰥 + 寸 + 火". No source says what the shapes 尸 and 示 were (rule 6).
- **屉:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **届:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **屑:** No glyph origin: Wiktionary gives only "Originally written 㞕". The roles come from Make Me a Hanzi only.
- **屖:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **屜:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **履:** Wiktionary gives a bronze form 眉 + 頁 + 止 + 舟 and the Shuowen form 尸 + 彳 + 夊 + 舟, each possibly with a sound part. No source says what the drawn 復 was.
- **屹:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **岩:** Wiktionary: "Ideogrammic compound: 山 (“hill”) + 石 (“rock”)". The tree shows 石 as a sound part with the label "strict" and the pinyin yán.
- **岭:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **岳:** Wiktionary: "羋 + 山: rebus of 羋 for 岳". The tree draws 丘, and no source says that 丘 was 羋 (rule 6).
- **崭:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **嶄:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **巂:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **巅:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **帐:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **帕:** No glyph origin: Wiktionary gives only a Thai place name. The shapes come from Make Me a Hanzi only.
- **帘:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **帥:** Contested: Wiktionary gives 寻 (“two hands”) + 巾, and the Shuowen reading phonetic 𠂤 + 巾. The tree shows 𠂤 as meaning, with the label "to seek".
- **幵:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **幹:** Wiktionary: "phonetic 倝 + semantic 木 … 木 was replaced with a phonetic 干, making both components phonetic". The tree shows 干 as meaning, with the label "tree".
- **废:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **廂:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **弃:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **弈:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **弱:** Contested: Wiktionary gives 弓 + 彡 (a decorative bow) and also 𢎥 + 𢎥, and the build does not mark it contested.
- **弹:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **彊:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **彑:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **径:** Wiktionary: "Simplified from 徑 (巠 → 𢀖)". The tree names the right part 圣, not 𢀖, so its label and pinyin are those of a look-alike.
- **念:** Wiktionary names 亼 (“upside-down mouth”) + 心, and Shuowen 今. The tree draws 亽 and one more stroke, and no source says what that stroke was (rule 6).
- **怜:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **怯:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **恋:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **恒:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **恳:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **悽:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **惋:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **惨:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **惩:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **惪:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **惫:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **惭:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **惹:** No glyph origin: Wiktionary gives only "Corruption of 了". The roles come from Make Me a Hanzi only.
- **憊:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **懒:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **扰:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **扳:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **抖:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **抛:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **拌:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **拣:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **拥:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **拧:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **挂:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **挖:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **挠:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **挣:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **挤:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **捅:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **捞:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **捣:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **捧:** No glyph origin: Wiktionary gives only a Burmese comparison. The roles come from Make Me a Hanzi only.
- **掺:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **揍:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **插:** No glyph origin: Wiktionary gives only a Burmese comparison. The roles come from Make Me a Hanzi only.
- **揪:** No glyph origin: Wiktionary gives only reconstructions of 揫. The roles come from Make Me a Hanzi only.
- **搁:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **搂:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **搅:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **搖:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **摆:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **摇:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **撑:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **撕:** No glyph origin: Wiktionary gives only "First usage replaced 斯". The roles come from Make Me a Hanzi only.
- **撼:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **擎:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **擰:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **擱:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **攒:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **攢:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **敌:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **断:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **於:** No glyph origin for the shapes: Wiktionary gives "From an ancient variant form of 烏. Not related to 方 or 㫃". No source says what the shapes 方 and 仒 were (rule 6).
- **昼:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **晃:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **晋:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **晒:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **晤:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **晰:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **击 宪 彻 傚 厕 (again):** Each one takes the story of its traditional form (擊 憲 徹 效 廁), which this batch wrote, so its hash changed. The story names parts that the node does not draw. The pattern "A simplified form with no Wiktionary text" holds them.

### Batch 6 flags (#618)

The 145 nodes that batch 6 flagged, with the doubt of each. 105 have no Wiktionary entry or no Wiktionary text. Most others have no glyph origin, a contested origin, or no source for the shapes (rule 6).

- **魄:** No glyph origin: Wiktionary gives only cognates and a relation to 白. The roles come from Make Me a Hanzi only.
- **麦:** Wiktionary gives only "Corruption of 八 into a horizontal stroke". No source tells the old form or the shapes.
- **黎:** Wiktionary: "semantic 黍 + phonetic 利; however, the semantic component is contracted". No source names the shapes 𥝢 𠆢 氺 (rule 6).
- **乖:** Wiktionary: "According to Xu Shen, 𦫳 together with 𠔁". No source says what the shapes 千 and 北 were (rule 6).
- **亟:** The story line names 人 and 二, which are not drawn. Wiktionary says 口 and 攴 were added, but no source says what the shapes 了 and 叹 were (rule 6).
- **仗:** No glyph origin: Wiktionary gives only a derivation from 杖. The roles come from Make Me a Hanzi only.
- **优:** Wiktionary gives only "the simplified form of 優". No source says that 尤 replaces 憂.
- **傭:** No glyph origin: Wiktionary gives only a cognate 用. The roles come from Make Me a Hanzi only.
- **傻:** Wiktionary: "Unclear". The shapes come from Make Me a Hanzi only.
- **僕:** Contested: Wiktionary gives a pictogram and a later phono-semantic form, and the build marks it contested (rule 5).
- **允:** Contested: Wiktionary: "possibly the original character for 逡巡" (rule 5).
- **兢:** No glyph origin: Wiktionary gives only cognates (Schuessler, 2007).
- **冉:** Contested: Wiktionary: "uncertain. Possibly depicts hair … or the edge of a turtle shell" (rule 5).
- **再:** Contested: Wiktionary gives three hypotheses (Xu Zhongshu, Shirakawa, Ji Xusheng) (rule 5). The story line "Two fish" takes a side.
- **准:** Wiktionary gives only "the simplified and variant form of 準". No source names the shapes 冫 and 隹.
- **剃:** No glyph origin: Wiktionary gives only "Possibly a post-Han variant of 剔".
- **剑:** Wiktionary gives only "Simplified Chinese of 劍". No source says that 佥 replaces 僉.
- **势:** Wiktionary gives only "Unorthodox variant of 勢". No source names the shapes 执 and 力.
- **匊:** Wiktionary gives only "Clipping of 鞠". No source gives the roles of 勹 and 米.
- **匝:** Wiktionary: "A geometrical variant of 迊 from its cursive written form". No source names the shapes 匚 and 巾.
- **卫:** Wiktionary tells only the history of the simplification of 衛. No source names the shapes.
- **嗇:** The story line names 來 and 㐭, which are not drawn. No source says what the shapes 从 土 回 were (rule 6).
- **吊:** Wiktionary gives only "A popular variant of 弔". No source names the shapes 口 and 巾.
- **后:** Contested: Wiktionary: "Multiple theories exist" (rule 5).
- **吓:** Wiktionary gives only "the simplified form of 嚇". No source names the shapes.
- **吞:** No glyph origin: Wiktionary gives only a Proto-Sino-Tibetan root.
- **咱:** No glyph origin: Wiktionary tells only the fusion of 自家.
- **哪:** Wiktionary: "Written as 那 before the 20th century". No source says why 口 was added.
- **器:** Contested: Wiktionary: "Uncertain", with three readings (rule 5).
- **噸:** No glyph origin: Wiktionary gives only "Borrowed from English ton".
- **团:** Wiktionary gives only "Unorthodox character found in the historical Longkan Shoujian dictionary". The roles come from Make Me a Hanzi only.
- **垃:** No glyph origin: Wiktionary gives only a derivation from 在 or 來.
- **夢:** Contested: the build marks it contested, and the story names no drawn shape (rule 5).
- **奈:** Contested: the build marks it contested. Wiktionary gives only "A shape variant of 柰".
- **奧:** Wiktionary: "The character has two lineages". No source names the shapes 丿 冂 釆 大 (rule 6).
- **静:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **顽:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **颗:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **馁:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **馳:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **驰:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **鹅:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **龸:** No source: no Wiktionary entry. The roles come from Make Me a Hanzi only.
- **𠮛:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **⺮:** No source: no Wiktionary entry. The roles come from Make Me a Hanzi only.
- **⻀:** No source: no Wiktionary entry. The roles come from Make Me a Hanzi only.
- **㇡:** No source: no Wiktionary entry. The roles come from Make Me a Hanzi only.
- **㐫:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **㕯:** No source: no Wiktionary entry. The roles come from Make Me a Hanzi only.
- **㚔:** No source: no Wiktionary entry. The roles come from Make Me a Hanzi only.
- **㣎:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **䖵:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **䚯:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **丄:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **丢:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **乒:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **乓:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **乱:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **亐:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **什:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **仅:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **仿:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **众:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **佣:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **侠:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **侣:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **侦:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **侧:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **俏:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **俠:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **俩:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **俭:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **倖:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **偿:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **傚:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **僱:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **僵:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **僻:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **兇:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **养:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **减:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **凑:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **凧:** No source: no Wiktionary entry. The roles come from Make Me a Hanzi only.
- **凷:** No source: no Wiktionary entry. The roles come from Make Me a Hanzi only.
- **删:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **刹:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **剂:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **剥:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **劝:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **动:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **劲:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **劵:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **匄:** No source: no Wiktionary entry. The roles come from Make Me a Hanzi only.
- **匐:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **卤:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **卧:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **卹:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **厅:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **压:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **厌:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **厕:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **厢:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **厸:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **变:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **叭:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **叼:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **吨:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **吩:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **吶:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **呀:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **呐:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **呜:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **咏:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **哆:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **哑:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **哗:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **唠:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **售:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **喇:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **嗜:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **嗦:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **嘛:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **嘱:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **嘿:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **嚮:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **囧:** No source: no Wiktionary entry. The roles come from Make Me a Hanzi only.
- **囷:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **场:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **圾:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **坝:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **坟:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **垄:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **垒:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **垦:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **垮:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **壶:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **处:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **夒:** No source: no Wiktionary entry. The roles come from Make Me a Hanzi only.
- **奢:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **奥:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **尝:** No own source: the node takes the story of 嘗, which names 旨, but 尝 draws 龸 and 云.
- **庞:** No own source: the node takes the story of 龐, which names 龍, but 庞 draws 龙.
- **点:** No own source: the node takes the story of 點, which names 黑, but 点 draws 占 and 灬.
- **盐:** No own source: the node takes the story of 鹽, which names 監, but 盐 draws 土 卜 皿.
- **类:** No own source: the node takes the story of 類, which names 頪, but 类 draws 米 and 大.

### Batch 5 flags (#618)

The 112 nodes that batch 5 flagged, with the doubt of each. 74 have no Wiktionary text. Most others have no glyph origin, a contested origin, or break rule 6 with no source for the shapes.

- **捎:** No glyph origin: Wiktionary gives only a cognate (Schuessler, 2007). The roles come from Make Me a Hanzi only.
- **搓:** No glyph origin: Wiktionary gives only "From 搋". The roles come from Make Me a Hanzi only.
- **摳:** No glyph origin: Wiktionary gives only a Proto-Sino-Tibetan root. The roles come from Make Me a Hanzi only.
- **摺:** No glyph origin: Wiktionary gives only a Proto-Sino-Tibetan root and cognates. The roles come from Make Me a Hanzi only.
- **攘:** No glyph origin: Wiktionary gives only cognates (Schuessler, 2007). The roles come from Make Me a Hanzi only.
- **晝:** Contested: Wiktionary says the role of 聿 "is not clear. Various theories exist". The tree gives 聿 the role sound.
- **智:** Wiktionary: "大 + 口 + 子 … 子 corrupted into 于, 大 into 矢, and 甘 into 白". No source says how this form became 知 and 日 (rule 6).
- **曬:** No glyph origin: Wiktionary gives only a Proto-Monic comparison. The roles come from Make Me a Hanzi only.
- **棵:** No glyph origin: Wiktionary gives only "From 窠". The roles come from Make Me a Hanzi only.
- **歌:** No source: Wiktionary has the type tag only, with no text. The tree shows shapes only.
- **殼:** Wiktionary: "semantic 几 + phonetic 㱿". 㱿 is not drawn, and no source says how its strokes split into the shapes 壳 and 殳 (rule 6).
- **污:** No glyph origin: Wiktionary says Schuessler "leaves the origin open". The roles come from Make Me a Hanzi only.
- **淨:** No glyph origin: Wiktionary gives only a relation to 清. The roles come from Make Me a Hanzi only.
- **渠:** Wiktionary: "semantic 水 + abbreviated phonetic 榘". The drawn shape 洰 holds 氵 and a part of 榘, and no source names the split (rule 6).
- **疌:** Wiktionary: "phonetic 屮 + semantic 又 + semantic 止". No source says how these became the shapes 疋 and 肀 (rule 6).
- **盐:** Wiktionary gives only "Simplified from 鹽". No source says what the shapes 土 卜 皿 replace.
- **礼:** Wiktionary: "Based on an ancient form of 禮". The roles (乚 sound) come from Make Me a Hanzi only.
- **竊:** Wiktionary gives a long history (米 + 攴 + 禼, then 穴 and 廿). No source names each of the six drawn shapes (rule 6).
- **肥:** Contested: Shuowen gives 肉 + 卪, and Ji Xusheng (2004) gives semantic 肉 + abbreviated phonetic 妃 (rule 5).
- **腺:** Wiktionary gives only "Orthographic borrowing from Japanese 腺". No source gives the roles of 月 and 泉.
- **膚:** Wiktionary: "semantic 肉 + abbreviated phonetic 盧". The drawn 胃 holds strokes of both, and no source names the split (rule 6).
- **臱:** Wiktionary: "semantic 自 + phonetic 丙 … In bronze inscriptions 方 …". No source says what the shape 穴 was (rule 6).
- **舜:** Wiktionary gives only "Altered from seal script form 䑞". The roles come from Make Me a Hanzi only.
- **虐:** Wiktionary: "虎 (“tiger”) + 人 (“person”)". No source says what the shapes 匚 and 一 were (rule 6).
- **虔:** Contested: Shuowen gives phonetic 文 + semantic 虍, and Li Xueqin (2012) gives the sound to 虍 (rule 5).
- **蜡:** No glyph origin: Wiktionary gives only "a variant form of 䖳". The roles come from Make Me a Hanzi only.
- **辮:** No glyph origin: Wiktionary gives only "Exopassive of 編". The roles come from Make Me a Hanzi, and strokes of 辡 have no part.
- **阻:** Wiktionary names only the side form: "semantic 阝". No source names 阜 or 邑, so the part shows "mound or town" (rule 15).
- **陌:** Wiktionary names only the side form: "semantic 阝". No source names 阜 or 邑, so the part shows "mound or town" (rule 15).
- **院:** Wiktionary names only the side form: "semantic 阝". No source names 阜 or 邑, so the part shows "mound or town" (rule 15).
- **隘:** Wiktionary names only the side form: "semantic 阝". No source names 阜 or 邑, so the part shows "mound or town" (rule 15).
- **陣:** Wiktionary: "Derivation from 敶 … 東 + 東 + 攴; later, one 東 was abbreviated, and a 阜 added". No source says how these became 車 (rule 6).
- **隨:** Wiktionary: "semantic 辵 + abbreviated phonetic 𡐦". The drawn shapes 阝 and 遀 split both, and no source names the split (rule 6).
- **摄:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **撬:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **来:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **枪:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **椒:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **槐:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **槛:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **樁:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **残:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **殴:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **毕:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **沮:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **泄:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **泼:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **涛:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **涤:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **渗:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **湿:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **溉:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **滞:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **灑:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **灵:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **点:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **烁:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **状:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **猾:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **玻:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **瘾:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **皱:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **眇:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **瞎:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **确:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **穩:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **穵:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **篮:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **类:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **绝:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **绳:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **肿:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **脱:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **腻:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **艰:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **节:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **蝇:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **衅:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **襯:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **詫:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **諒:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **諜:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **豁:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **贪:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **贬:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **贴:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **贺:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **贿:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **赂:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **赛:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **赢:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **踹:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **辉:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **辖:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **辫:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **还:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **遗:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **醞:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **鉗:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **鉤:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **钳:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **閻:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **闆:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **闯:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **闸:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **阎:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **陋:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **决:** No own source: the Wiktionary text is empty. The node takes the story of 決, which names 氵, but 决 draws 冫.
- **拨:** No own source: the Wiktionary text is empty. The node takes the story of 撥, which names 發, but 拨 draws 发.
- **収:** No own source: the Wiktionary text is empty. The node takes the story of 收, which names 攵, but 収 draws 又.
- **昷:** A redirect to a character that holds the node: 昷 takes the story of 溫 ("First written 𥁕; water 氵 was added later"), which does not fit 昷.
- **遀:** A redirect to a character that holds the node: 遀 takes the story of 隋 ("Flesh 月 … 隓"), which does not fit 遀.

### Batch 4 flags (#618)

The 159 nodes that batch 4 flagged, with the doubt of each. Most have no
source, or break rule 6 with no source for the shapes.

- **𡈼:** No source: no Wiktionary text and no Make Me a Hanzi entry. It shows the labels of the look-alike drawn forms 壬 "carry" and 王 "king or jade".
- **商:** No type: Wiktionary: "The formation is unclear. The base component is consistently 丙". The type pictophonetic and the sound 章 come from Make Me a Hanzi, and no source names the shapes 亠 丷 冏.
- **亾:** No own source: the Wiktionary text is empty, and the story is the one of 亡. No committed file names 亾 a form of 亡.
- **㫃:** No source: no Wiktionary entry and no Make Me a Hanzi entry. The label "flag" has no support.
- **皀:** No source: no Wiktionary entry and no Make Me a Hanzi entry. Two labels ("bowl of rice", "food vessel") with no support.
- **𠯑:** No source: no Wiktionary entry and no Make Me a Hanzi entry. It is drawn as 舌 and shows "tongue".
- **𡿪:** No source: no Wiktionary entry and no Make Me a Hanzi entry. The label "bones" has no support.
- **夊:** No source: no Wiktionary entry; Make Me a Hanzi gives no origin. The label "to go slowly" is a dictionary sense.
- **夨:** No source: no Wiktionary entry and no Make Me a Hanzi entry. The label "tilted head" has no support.
- **暵:** No source: no Wiktionary entry and no Make Me a Hanzi entry. The label "clay (old form)" has no support.
- **𧮫:** No source: no Wiktionary entry and no Make Me a Hanzi entry. It is drawn as 去 ("go") and as 谷 ("valley"); see 却 and 卻.
- **𧶠:** Wiktionary: "phonetic 𡍬 + semantic 貝". 𡍬 is not drawn, and no source says what the shapes 士 and 四 were (rule 6).
- **嚴:** Wiktionary: "semantic 喦 (“talkative”) + phonetic 敢". 喦 is not drawn, and no source says what the shapes 吅 and 厂 were (rule 6).
- **獄:** Look-alike name: AnimCJK draws 訧 "fault" for 言 + 犬, and Wiktionary gives 㹜 (犭 + 犬) + 言. See the pattern "AnimCJK split by stroke count".
- **絕:** Wiktionary: "刀 (“knife”) + 幺 (“silk”) … to cut silk threads". The sound part 巴 comes from Make Me a Hanzi only, and 刀 is drawn as 力 with the label "knife".
- **縕:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi, and strokes 6-10 have no character.
- **羲:** Wiktionary: "semantic 𫤫 + phonetic 義". Neither is drawn, and no source says what the shapes 𦍌 禾 戈 丂 were (rule 6).
- **雍:** Wiktionary: "Variant form of 雝 … the phonetic component 邕 corrupted into 玄". No source says what the shapes 亠 乡 隹 were in 雝 (rule 6).
- **𰃮:** No own source: the Wiktionary text is empty. The story is the one of 𦥯, and the node draws 𭕄 and 冖.
- **啻:** No source: no Wiktionary entry. Make Me a Hanzi alone gives "phonetic 帝, semantic 口".
- **寧:** Wiktionary: "宀 (“house”) + 皿 + 丂 … The 心 component was added … the 丂 component was sometimes omitted to yield 寍". The tree gives 寍 the role sound with a dictionary gloss, and 丁 the label "breath".
- **茲:** No glyph origin: Wiktionary gives only cognates (Schuessler, 2007). The shapes 艹 幺 幺 have no source.
- **螾:** No source: no Wiktionary entry. It is drawn as 勹 in 旬 and shows "wrap"; see 旬.
- **𢀜:** No source: no Wiktionary entry and no Make Me a Hanzi entry. The label "secure" has no support.
- **𢑓:** No source: no Wiktionary entry and no Make Me a Hanzi entry. The label "pig" has no support.
- **𤼽:** No own source: no Wiktionary entry. Wiktionary for 皇 gives "a single plume", but not for 𤼽 itself; it is drawn as 白.
- **㕚:** No source: no Wiktionary entry and no Make Me a Hanzi entry. The label "fork" has no support.
- **㕞:** No source: no Wiktionary entry, no label and no reading; see 刷.
- **㞷:** No source: no Wiktionary entry. It is drawn as 王 and shows "king or jade".
- **丯:** No own source: no Wiktionary entry. Wiktionary for 㓞 names it, but gives it no origin; it is drawn as 丰.
- **启:** No source: the Wiktionary text is empty. The story and the shapes 户 口 come from Make Me a Hanzi only.
- **啚:** Rule 6: the story names 㐭 and 囗, which are not drawn, and no source says what the shapes 口 十 回 were.
- **噩:** No type: Wiktionary: "The same character as 咢, both ultimately derived from or identical to 喪". The shapes 王 and 㗊 have no source.
- **囘:** No source: no Wiktionary entry. It is drawn as 日 and shows "sun"; see 亘.
- **寍:** No source: the Wiktionary text is empty. The label is a dictionary gloss ("used as a term of comparison:-rather"), and the shapes 宀 心 皿 have no source.
- **对:** No source: the Wiktionary text is empty. The story and the parts come from Make Me a Hanzi only.
- **尝:** No source: the Wiktionary text is empty. The roles (尚 sound, 云 meaning) come from Make Me a Hanzi only.
- **尺:** Contested: Wiktionary: "Uncertain. Various explanations include:". Rule 5 keeps "Not explained", so the node gets no story line (open question 1).
- **岂:** No source: the Wiktionary text is empty. The sound 己 comes from Make Me a Hanzi, and strokes 0-2 have no character.
- **巽:** Rule 6: Wiktionary: "𠨎 (“people kneeling”) + 丌 (“table”)". Neither is drawn, and no source says what the shapes 巳 巳 共 were.
- **巿:** No source: the Wiktionary text is empty. Make Me a Hanzi alone gives "A belt 一 made of cloth 巾".
- **希:** Rule 6: Wiktionary: "Originally 𢁫 … 爻 + 巾 (“cloth”)". The story names 爻 and 巾, which are not drawn, and no source says what the shapes 㐅 and 布 were.
- **带:** No own source: the Wiktionary text is empty. The story is the one of 帶, and no committed file says 带 is simplified from 帶.
- **弍:** No source: the Wiktionary text is empty and Make Me a Hanzi has no entry. The shapes 弋 and 二 have no source.
- **彖:** No source: the Wiktionary text is only ";running pig". The story comes from Make Me a Hanzi only.
- **愈:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **敖:** History read as a dispute: Wiktionary: "Originally 𫠤, a pictogram … 攴 was added … making it a phono-semantic compound", but it names no sound part. The type and roles have no source.
- **敞:** No glyph origin: Wiktionary gives only a Tibetan cognate (Coblin, 1986). The roles come from Make Me a Hanzi only.
- **敦:** Wiktionary tells only 𦎫 (亯 + 羊) and three scholars' readings; no source explains 享 + 攵, and the roles come from Make Me a Hanzi.
- **斯:** No type: Wiktionary: 斤 and "possibly a phonetic element similar to ⿱凶二, unrelated to 其". The shape 其 has no source.
- **无:** No glyph origin: Wiktionary tells only the use of 无 for "no" and its history. The type and the story have no source.
- **显:** No source: the Wiktionary text is empty. The story names 絲 and 頁, which are not drawn, and strokes 4-8 have no character.
- **曳:** Contested: Wiktionary: "Possibly ideogrammic compound: 𦥑 + 人". Rule 5 keeps "Not explained" (open question 1).
- **朮:** No source: no Wiktionary entry. Make Me a Hanzi gives only "Variant of 术".
- **朵:** Wrong type: Wiktionary: "Originally a Ideogram (指事) depicting a stalk of a plant 禾 with something drooping", but the tree shows the type loan. origins.json has no indicative type.
- **条:** No own source: the Wiktionary text is empty. The story is the one of 條, and no committed file says 条 is simplified from 條.
- **歺:** No own source: the Wiktionary text is empty. The story is the one of 歹.
- **毄:** No source: no Wiktionary entry. The roles come from Make Me a Hanzi only.
- **異:** Contested: Wiktionary gives a man with a mask, and "Alternatively … a person carrying something on his head". Rule 5 keeps "Not explained", but the Make Me a Hanzi story shows (open question 1).
- **県:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi, and stroke 5 has no character.
- **眔:** No source: no Wiktionary entry. The type comes from Make Me a Hanzi only.
- **耶:** No type: Wiktionary gives only "Corruption of 邪." The roles (耳 meaning, 阝 sound) come from Make Me a Hanzi.
- **聂:** No source: the Wiktionary text is empty. The story is the one of 聶, and strokes 6-9 have no character.
- **蔑:** Rule 6: the story names 戈, which is not drawn. Wiktionary: "𦰋 (“person”) + 戈 (“dagger-axe”)", and no source says what the shapes 艹 罒 戍 were.
- **蠆:** No source: no Wiktionary entry. It shows "ten thousand" from the drawn 萬; see 厲.
- **規:** Contested: Wiktionary gives a compass pictogram, then 夫 + 見, Smith (2011) phonetic 癸, and Chen (2021) the side of 矩. Rule 5 keeps "Not explained" (open question 1).
- **规:** No source: the Wiktionary text is empty. The type contested comes from 規, and the shapes 夫 见 have no source.
- **诸:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **豈:** Contested: Wiktionary: "Possibly a variation of 壴 with the top part modified." The shapes 山 豆 have no source.
- **贞:** No source: the Wiktionary text is empty. The story is the one of 貞.
- **贱:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **退:** Rule 6: the story names 夊, which is not drawn. Wiktionary: "皀 (“food vessel”) + 夊 (“downward foot”) … Bronze inscriptions added 彳", and no source says what the shapes 艮 and 辶 were.
- **造:** No origin: Wiktionary: "Unclear. Generally considered to be unrelated to 告 in its original form." The tree shows the type contested.
- **道:** Contested: Wiktionary: "Possibly an Ideogrammic compound: 辵 (“walk”) + 首 (“head”)". Rule 5 keeps "Not explained" (open question 1).
- **量:** Contested: Wiktionary: "Inconclusive … Here are a few proposed interpretations". Rule 5 keeps "Not explained" (open question 1).
- **镸:** No own source: the Wiktionary text is empty. The story is the one of 長.
- **间:** No source: the Wiktionary text is empty. The story is the one of 間.
- **靡:** No source: no Wiktionary entry. The roles come from Make Me a Hanzi only.
- **黄:** No source: the Wiktionary text is empty. The story comes from Make Me a Hanzi only.
- **黾:** No source: the Wiktionary text is empty. The story is the one of 黽.
- **齿:** No source: the Wiktionary text is empty. The type comes from 齒.
- **𠃜:** No own source: the Wiktionary text is empty. Wiktionary for 眉 calls it the hair component, but gives 𠃜 no origin.
- **𠩺:** No source: the Wiktionary text is empty and Make Me a Hanzi has no entry. The shapes 未 攵 厂 have no source.
- **𡱂:** No source: no Wiktionary entry, no label and no reading; see 殿.
- **𢎘:** No source: no Wiktionary entry. The label "kneeling person" has no support.
- **𣦼:** No source: the Wiktionary text is empty and Make Me a Hanzi has no entry. The shapes 歺 and 又 have no source.
- **𤔔:** Rule 6: the story names 糸, which is not drawn. Wiktionary: "糸 + 冂 (“beater, heddle, comb”) + 𠬪 (“two hands”)", and no source says what the shapes 龴 and 厶 were.
- **𥥍:** No source: no Wiktionary entry. The label "deep" has no support.
- **𦎫:** No own source: no Wiktionary entry. Wiktionary for 敦 names it (亯 + 羊), but it is drawn as 享 and shows "enjoy".
- **𫥎:** No source: no Wiktionary entry, no label and no reading.
- **羽:** No source: no Wiktionary entry for this form. The story is the one of 羽.
- **䙴:** No source: the Wiktionary text is empty. The sound 㔾 comes from Make Me a Hanzi, and the shapes 覀 大 have no source.
- **严:** No source: the Wiktionary text is empty. Five shapes and the type come from Make Me a Hanzi.
- **丧:** No source: the Wiktionary text is empty. The type comes from Make Me a Hanzi only.
- **丱:** No source: the Wiktionary text is empty. The type comes from Make Me a Hanzi only.
- **临:** No source: the Wiktionary text is empty. The type comes from Make Me a Hanzi only.
- **举:** No source: the Wiktionary text is empty. The origins.json line "Simplified form of 舉" names a part that is not drawn, and no source says what the shapes 兴 一 十 were (rule 6).
- **些:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **侃:** Contested: Wiktionary: "Multiple explanations. Most consider the character an Ideogrammic compound", with no parts. The story and shapes come from Make Me a Hanzi.
- **修:** Rule 6: Wiktionary: "phonetic 攸 + semantic 彡". 攸 is not drawn, and the shapes 亻 丨 夂 draw its 攵 as 夂; no source names them.
- **债:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **兜:** Rule 6: Wiktionary: "𠑹 (“cover”) + 皃 (“head”): a helmet". Neither is drawn, and no source says what the six shapes 丿 𠃋 白 𠃍 一 儿 were.
- **典:** Rule 6: the story names 冊, which is not drawn. Wiktionary: "冊 (“books”) + 丌 (“table”)", and no source says what the shapes 曲 and 八 were.
- **决:** No source: the Wiktionary text is empty. The sound 夬 has no source.
- **净:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **凉:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **凱:** Contested: Wiktionary: "Two possibilities:". Rule 5 keeps "Not explained" (open question 1).
- **创:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **剛:** Wiktionary: "semantic 山 (shān) and phonetic 刚, an oracle bone script form of 网 and 刀". Neither is drawn, and no source says what the shapes 岡 and 刂 were (rule 6).
- **剷:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **勋:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **勝:** Rule 6: Wiktionary: "phonetic 朕 + semantic 力 (“strength”)". 朕 is not drawn, and no source says what the shapes 月 and 劵 were.
- **匠:** Contested: Wiktionary: "Traditionally thought to be an ideogrammic compound: 匚 + 斤", and the tree gives 匚 a sound role from no source. Rule 5 (open question 1).
- **厦:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **収:** No source: the Wiktionary text is empty and Make Me a Hanzi has no entry.
- **叒:** Wiktionary gives only "Pictogram (象形)." with no image, and Make Me a Hanzi reads three hands. No source says what the picture shows.
- **听:** Wiktionary gives only "From 𠯸 (phonetic 厅 (tīng))", with no type, and no source says what the shapes 口 and 斤 were.
- **呕:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **呛:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **命:** Rule 6: Wiktionary: "semantic 口 (“mouth”) + phonetic 令". 令 is not drawn, and no source says what the shapes 亼 and 叩 were.
- **响:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only, and the gap names 鄉 + 音.
- **哨:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **啬:** No source: the Wiktionary text is empty. The story names 來 and 㐭, which are not drawn, and the shapes 土 丷 回 have no source.
- **啸:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **喷:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **埋:** Wiktionary tells only the old form: "Originally written 薶: semantic 艸 + phonetic 貍". No source explains 土 + 里, and the roles come from Make Me a Hanzi.
- **够:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **奔:** Rule 6: Wiktionary: "人 (“person”) + 止 (“foot”)". Neither is drawn, and no source says what the shapes 大 and 卉 were.
- **奖:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **奪:** Rule 6: the story names 大 and 隹, which are not drawn. Wiktionary: "衣 (“clothing”) + 雀 (“bird”) + 又 (“hand”)", and no source says what the shapes 奞 and 寸 were.
- **妆:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **嫩:** No type: Wiktionary gives only "Corrupted form of 㜛." The roles come from Make Me a Hanzi.
- **嬰:** Rule 6: Wiktionary: "semantic 貝 + phonetic 癭 … in its protoform". Neither is drawn, and no source says what the shapes 賏 and 女 were.
- **宪:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **對:** Rule 6: Wiktionary: "丵 (“tool for digging”) + 土 (“earth”) + 又 (“hand”)", and no source says what the shapes 业 𦍌 寸 were. The story is the Make Me a Hanzi candelabrum.
- **尽:** No source: the Wiktionary text is empty. The story is the one of 盡.
- **局:** Rule 6: Wiktionary: "semantic 尸 + phonetic 句". 句 is not drawn, and no source says what the shapes 𠃌 and 口 were.
- **嵒:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **幢:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **庞:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **庶:** Rule 6: Wiktionary: "phonetic 石 + semantic 火 … 石 has corrupted into 𲟁". 石 is not drawn, and no source says what the shapes 广 and 廿 were.
- **廛:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **彙:** Rule 6: Wiktionary: "semantic 㣇 + abbreviated phonetic 胃". Neither is drawn, and no source says what the shapes 彑 冖 果 were.
- **彦:** No source: the Wiktionary text is empty. The shapes 产 彡 have no source.
- **彻:** No source: the Wiktionary text is empty. The story names 鬲, which is not drawn.
- **徘:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **恶:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **惱:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **愛:** Rule 6: Wiktionary: "Originally written as 㤅: phonetic 旡 + semantic 心". 旡 is not drawn, and no source says what the shapes ⺤ 冖 夂 were.
- **慑:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **慶:** Rule 6: Wiktionary: "廌 (“antelope”) + 心". 廌 is not drawn, and no source says what the shapes 广 𠃍 丨 丨 一 乛 夂 were.
- **截:** Rule 6: Wiktionary: "phonetic 雀 + semantic 戈". Neither is drawn, and no source says what the shapes 𢦏 and 隹 were.
- **戳:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **承:** Rule 6: Wiktionary: "卩 (“kneeling person”) + 廾 (“both hands”) … an additional hand 手 was added". 卩 and 廾 are not drawn, and no source says what the shapes 乛 and 水 were.
- **抠:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **拋:** Contested: Wiktionary: "Described as an Ideogrammic compound: 手 + 尤 + 力 and/or" another reading. Rule 5 (open question 1).
- **拜:** Rule 6: Wiktionary: "Originally 𢱭: 扌 (“hand”) + 𠦪 (“herbs”)". 𠦪 is not drawn, and no source says what the shapes 一 and 丰 were.
- **拨:** No source: the Wiktionary text is empty. The roles come from Make Me a Hanzi only.
- **拽:** No glyph origin: Wiktionary gives only a word etymology ("Possibly a contraction of 遮的"). The roles come from Make Me a Hanzi.

### Flag pass flags (#618)

The 98 nodes that are still flagged after the flag pass. Each line gives the
doubt that is left. These lines replace the batch 2 and batch 3 lists below
for these nodes.

- **⺆:** Shape only: no origin type and no source (no Wiktionary, no Make Me a Hanzi).
- **⺈:** No source gives ⺈ an origin (no Wiktionary, no Make Me a Hanzi). In 厃 Wiktionary names 人, but it shows "knife top".
- **㇏:** Shape only: a stroke with no origin (open question 2).
- **㐄:** No source (empty Wiktionary text, no Make Me a Hanzi entry). The label "to stride" has no support.
- **㒼:** Shape only: no Wiktionary text; Make Me a Hanzi alone: "weights 入 balanced on a scale 巾". 廿 and 兩 share stroke 3.
- **㡭:** Shape only: Wiktionary has no text and redirects to 繼, which names 㡭 only as phonetic. Make Me a Hanzi alone gives a story.
- **㢆:** No source: Wiktionary has no text and redirects to 廛 (no text). Strokes 3-9 have no character and the role empty.
- **㥑:** Shape only: Wiktionary has no text and Make Me a Hanzi has no entry; all five parts are shapes. The label "sad" is a dictionary sense with no source.
- **㥯:** No source: Wiktionary has no text. The type comes from Make Me a Hanzi ("phonetic 彐, semantic 心"); 爫 工 are unexplained.
- **㦰:** Shape only: Wiktionary has no text and Make Me a Hanzi has no entry. 从 and 戈 are shapes with meaning labels.
- **㳄:** No source: Wiktionary redirects 㳄 to 涎, which has no entry. Make Me a Hanzi gives "phonetic 欠, semantic 氵", but the tree gives 欠 the role empty.
- **䏎:** Shape only: no Wiktionary text and no Make Me a Hanzi entry.
- **䒑:** No source: no Wiktionary text and no Make Me a Hanzi entry. The type pictographic and the story "Grass sprouting" have no support; 䒑 is a shape in all 11 trees. Open question (2).
- **丆:** Look-alike name: 丆 is only the top strokes of 㥑 in 憂, but shows "cliff top" and hǎn. Wiktionary has no text (redirect to 厂). No source gives these strokes a meaning for an inOrigin label.
- **业:** No source: Wiktionary has no text and redirects to 丘 and 北. 业 stands for 業 and for the 丘 form in 虚. Needs a two-origin label ("hill or trade"?) once a source names both.
- **丰:** No source: Wiktionary for 丰 has no text (redirect to 丯, no entry). The type pictographic and the story "An ear of grass" come from Make Me a Hanzi alone.
- **丷:** No source for an origin or for the label "two horns"; the pinyin "ha" is wrong for a side form (rule 16).
- **乚:** No source for its own origin: Wiktionary redirects to 乙 and 隱. It stands for 乙 (扎, sound), 丿 (孔) and 隱 (瘾); one label "bent hook" cannot cover them.
- **乛:** Shape with no origin type and no source (no Wiktionary entry; Make Me a Hanzi gives only "kwukyel"). Open question (2): does a shape-only node get a story?
- **亘:** The part drawn as 日 is written for 囘 (w) but keeps the label "sun": 囘 has no label and no source glosses it. Story ready: "Originally 𠄢: 囘 between two lines 二." (Wiktionary: "Originally 𠄢: 二 + 囘").
- **亢:** Shape only: Wiktionary has no text and Make Me a Hanzi gives no origin. 亠 "lid or roof" and 几 "table" are shapes with meaning labels.
- **亲:** Wrong pinyin: the shape 朩 shows "děng". Rule 6 otherwise. Story ready: "From 親: its left part, once a variant 亲 of the chisel 辛." (Wiktionary for 親: "stylized as 亲, which originally is a variant of 辛, the chisel").
- **侌:** No source: Wiktionary has no text; Make Me a Hanzi gives only "phonetic 今". Strokes 4-7 have no character and the role unexplained.
- **兀:** No origin source: Wiktionary has only "; “to cut off the feet”" and redirects to 尢. Make Me a Hanzi alone gives "Cutting 一 off the feet 儿".
- **冃:** Wrong pinyin: 冃 is the sound part of 冒 (Wiktionary for 冒: "phonetic 冃") but shows no pinyin (rule 16). The story line "A hat, first written for 帽" is right but has no reason yet.
- **击:** No Wiktionary text; the two levels disagree (扌 + 凵, or no type). Look-alike name pattern. Only Make Me a Hanzi: "Simplified form of 擊".
- **刷:** The sound part is drawn as 𡰯 for 㕞 (Wiktionary: "semantic 刀 + phonetic 㕞"). No source (Wiktionary, CC-CEDICT) gives a label or a reading for 㕞, so the sound part shows neither. Story ready: "A knife 刂 for the meaning; 㕞 gave the sound."
- **卉:** No Wiktionary text and no other source; Make Me a Hanzi ("Ten 十 types of grass") reads the modern shape. No type, so no story.
- **卜:** Wrong pinyin: the word shows "bo" (the reading of 卜 as simplified 蔔); CC-CEDICT gives bǔ "to divine". Also "contested" from "Perhaps a pictogram", a hedge with no rival. Story ready: "Perhaps a crack in an oracle bone, read in divination."
- **却:** The sound part is drawn as 去 for 𧮫, and shows the label "go" of 去 with no pinyin. No source (Wiktionary, CC-CEDICT) gives a label or a reading for 𧮫. The story line is right.
- **卻:** The named form 𧮫 (Wiktionary: "phonetic 𧮫 (jué) + semantic 卩") has no label, no pinyin and no source, so the sound part shows "valley" from the drawn 谷 and no pinyin.
- **厨:** No source: Wiktionary has no text. Type and roles are Make Me a Hanzi only; 寸 (strokes 9-11) is unexplained. Probably a form of 廚, but no file gives that.
- **厲:** The sound part is written for 蠆 (w) but shows the label "ten thousand" and no pinyin: 蠆 has no label or reading in our data. Proposed: inOrigin 萬 in 厲 "scorpion" (Wiktionary for 萬: "The derivative 蠆 refers to the original word", a scorpion). Story ready: "A cliff 厂 for a whetstone; 蠆 gave the sound."
- **叐:** No source for its own origin: no Wiktionary text, no Make Me a Hanzi entry. The story "A dog 犬 walking" and the roles (丿 meaning, 友 empty) have no support. It is a shape in all 4 trees (through 爰).
- **叹:** No source: Wiktionary for 叹 has no text and no redirect. Make Me a Hanzi alone gives "A mouth 口 exhaling 又". The parts 口 and 又 are shapes.
- **吂:** Shape only: the Wiktionary text is the etymology of a Cantonese word ("Contraction of 唔曾"), not a glyph origin.
- **呈:** The sound part 𡈼 is drawn as 王 and still shows "king or jade"; Wiktionary: "phonetic 𡈼 … not to be confused with 壬 or 王". No source glosses 𡈼 for an inOrigin label.
- **呑:** No source: no Wiktionary text; only a shape at the top of 喬 (a mark on 高), but it shows "to swallow", tūn. Look-alike name pattern.
- **呙:** Shape only: Wiktionary gives only "Simplified Chinese." and redirects to 窩, 萵, not to 咼. No committed source links 呙 to 咼.
- **咠:** Shape only: Wiktionary has no text; Make Me a Hanzi ("To whisper 口 in someone's ear 耳") is evidence only.
- **啇:** Shape only: no Wiktionary text, no Make Me a Hanzi origin, four shape parts; 丷 shows the pinyin "ha".
- **圥:** No source: no Wiktionary text, no Make Me a Hanzi origin. The label "mushroom" is the Unicode sense; one level splits it into 土 and 儿 as shapes.
- **备:** Shape only, untagged simplification: Wiktionary "Simplified from 俻 (elimination of 亻), a variant of 備". origins.json has no simplified type, so one line cannot give it an origin. Story ready: "Simplified from 俻, a form of 備, with 亻 dropped."
- **夾:** Wrong stroke split in one level (挾 set): 大 gets strokes 0-6 and 从 gets 1-4, which overlap. Not correctable in definitions.json from the evidence. Story ready: "A person 大 with two people 人 at the sides."
- **子:** Wrong pinyin: the node shows "zi" (neutral tone, from the word list); the character reads zǐ. The build gives the pinyin (pattern "wrong pinyin reading").
- **宁:** Wiktionary gives only "Pictogram (象形)." with no image. No source for a story. Make Me a Hanzi (宀 + 丁) is evidence only.
- **属:** No source: Wiktionary has no text for 属. The type and the parts (semantic 尸, phonetic 禹) come from Make Me a Hanzi. Wiktionary for 屬 gives "semantic 㞑 + phonetic 蜀", but no source says what 禹 replaced.
- **屬:** Wrong stroke split. Proposed definitions.json line, not applied (needs a build check): 屬⿱㞑⿸尸3氺5蜀⿱罒5⿹勹2虫6. Wiktionary: "semantic 㞑 (“tail”) + phonetic 蜀". AnimCJK hans 屬⿸尸.3⿳氺5罒5⿹勹2虫6 has no 㞑 or 蜀 group, so neither is drawn and 7 shapes show (二 "two" twice, from the ja set). Strokes 0-7 are 㞑 and 8-20 are 蜀. Needs a build check.
- **巤:** Shape only: no Wiktionary text, no origin type. Make Me a Hanzi alone gives "A mouse's 鼠 whiskers 巛". The label "a mouse's whiskers" has four words.
- **巩:** No source: Wiktionary gives only "See 𢀜", and 𢀜 has no entry in the data. The type and the parts come from Make Me a Hanzi.
- **廷:** The named form 𡈼 (Wiktionary: "semantic 廴 + phonetic 𡈼") has no label, no pinyin and no source, so the sound part shows "carry" from the drawn 壬 and no pinyin.
- **开:** Build fault: one level splits 开 into 干 + 丿 (the second 干 is not drawn); the other level shows 一 + 廾 (the 開 reading) under the story "Two trunks 干". Story ready: "Two trunks 干 side by side; also simplified from 開, with 門 dropped."
- **意:** No type in Wiktionary: "the top component is etymologically unrelated to 音"; Lin (1920) gives 𠶷 (言 + 中). No source gives a type, so no origins line; the tree shows the Make Me a Hanzi "phonetic 音".
- **憂:** The sound part 㥑 shows no pinyin (rule 16; pattern "wrong pinyin reading"), and the build gives the pinyin. Wiktionary: "phonetic 㥑 + semantic 夊". Story ready: "Feet 夊 below for meaning; 㥑 gives the sound."
- **戕:** Stroke check: in the 藏 level the 爿 part takes the long cross stroke of 戈, and the other part takes strokes of 爿 and 臣; the 臟 level skips stroke 9. The fix needs a check of the strokes of 臧.
- **旬:** Wiktionary: "phonetic 螾 + semantic 日 … the phonetic component was mistaken as 勹". The part is written for 螾 (w), but shows the label "wrap" of 勹 and no pinyin, though CC-CEDICT has 螾 yǐn, "the earthworm". Proposed: label 螾 "earthworm"; story "Days 日, with 螾 for the sound; 螾 was later misread as 勹."
- **旱:** No source: Wiktionary has only a note on the word ("same Proto-Sino-Tibetan root as 乾"). The type and parts come from Make Me a Hanzi.
- **昷:** No source: Wiktionary has no text and redirects to 溫 ("Originally written as 𥁕"), which holds 昷. 日 and 皿 are shapes.
- **朩:** Wrong pinyin: the node shows "děng". CC-CEDICT has 朩 only as a kwukyel character (xx5), and the build reads it as a side form of 木, which shows no pinyin (rule 16). Story ready: "From 木: a tree, as written at the bottom of a character."
- **术:** Shape only: Wiktionary has no text, and its redirects 朮 and 秫 have no entry. Make Me a Hanzi gives no origin.
- **林:** First line of the glyph text is cut ("to give the idea of multiple trees"); its second line is "Duplication of 木". An origins.json hint names 木 once, so it gives one part. Needs a fetch or parser fix.
- **氺:** Wrong pinyin: the side form shows toneless "shui" from the word list (rule 16). Story ready when fixed: "From 水: water, as written at the bottom of 泰 or 录."
- **活:** The sound part is now written for 𠯑 (w), but it keeps the label "tongue" of 舌 and shows no pinyin: 𠯑 has no label and no reading in our data. Story ready: "Water 氵 with 𠯑 for the sound; 𠯑 later became 舌."
- **畐:** Wiktionary gives only "Pictogram (象形)." and Make Me a Hanzi gives no etymology. No source says what the picture shows.
- **疾:** Wiktionary: "phonetic 疒 + phonetic ⿰大矢 … an arrow flying towards a person". The build draws ⿰大矢 as 大 alone (sound, dà, "big"), and the arrow tip 𠂉 is unexplained. The split cannot be corrected in definitions.json. Story ready: "Two words merged: illness 疒, and an arrow 矢 flying at a person 大: fast."
- **知:** Wiktionary: "大 (“adult”) + 口 + 子 … 大 corrupted into 矢 … 子 started being dropped". The build draws 𠂉 for 子 (w, "child"), but 𠂉 is the top of 矢, and 子 is gone. The stroke split cannot be corrected in definitions.json. The story line is right.
- **羕:** Wrong pinyin: Wiktionary "phonetic 羊 + semantic 永", but the sound part is drawn as 𦍌 and shows rèn, not yáng. Story ready: "Long 永 water; 羊 gave the sound."
- **翏:** Wiktionary: "Unclear, various theories exist", and it names none, so no story can name each theory. Both parts are shapes; 㐱 shows "bushy".
- **臤:** No Wiktionary origin (empty text, only a redirect). The parts and the sound role of 臣 come from Make Me a Hanzi alone, whose hint is folk. No source for a type or a story.
- **萧:** No source: Wiktionary redirects 萧 to 蕭, which has no text. Make Me a Hanzi alone gives "phonetic 艹", so 艹 shows sound cǎo, far from xiāo.
- **蕭:** No source: Wiktionary has no text. The roles come from Make Me a Hanzi ("phonetic 艹, semantic 肅"), so 艹 shows "sound" cǎo, far from xiāo.
- **血:** Wrong stroke split. Proposed definitions.json line, not applied (needs a build check): 血⿱一1皿5. Wiktionary for 血: "一 (“drop of blood”) + 皿 (“container”)". AnimCJK 血.⿱丿1皿5 draws the drop as stroke 0; the build gave 一 the bottom stroke of 皿 and left stroke 0 unexplained. Needs a build check.
- **覀:** No source: Wiktionary has no text (redirects 西, 襾; no entry for 襾). The label "cover" is doubtful in 要, 票, 賈 and 煙.
- **貇:** No source: Wiktionary has no text and redirects to 懇 and 貌. Type and roles come from Make Me a Hanzi only.
- **賈:** Pinyin doubt: Wiktionary names phonetic 襾, but the sound part is drawn as 覀 and shows xī. Story ready: "Shells 貝 for trade; 襾 gave the old sound."
- **责:** The top 龶 shows the role empty and "grow", but Wiktionary for 責 names it phonetic 朿 ("Top component now resembles 生"), and 责 is "Simplified from 責 (貝 → 贝)". The simplification marks it empty. Story ready: "Simplified from 責: 贝 replaces 貝."
- **遀:** No source: Wiktionary redirects 遀 to 隋 and 隨, and the build gives it the origin of 隋 ("隓 + 肉"). No source names the own origin of 遀.
- **隺:** Shape only: no Wiktionary text (確 uses it as phonetic only); Make Me a Hanzi alone: "A bird 隹 flying close to the ceiling 冖".
- **養:** Wrong pinyin from the build: the sound part 羊 is drawn as 𦍌 and shows rèn (gap "sound far yǎng vs rèn"). Wiktionary: "phonetic 羊 (“sheep”) + semantic 食 (“to feed”)". Story ready: "Food 食 to feed; 羊 gave the sound."
- **龰:** No source: Wiktionary and Make Me a Hanzi have no entry. The story "Side form of 止" is generated; the level in 聳 has no label.
- **龴:** Shape only: no Wiktionary, no Make Me a Hanzi. It is a shape in all 6 trees, with the shape label "corner top". Open question (2): does a shape get a story?
- **龶:** No source for 龶 itself. The label "grow" fits 青 (from 生), but the top of 責 is 朿, and it is a shape in 艱 and 僅.
- **𠀃:** No source: no Wiktionary text and no Make Me a Hanzi entry. The story and the label "frame" have no support; a shape in all 5 trees.
- **𠀐:** Shape only: no Wiktionary text and no Make Me a Hanzi entry. The label "middle" has no source; 𠀐 is empty in 遗 and a shape in 遣.
- **𠂆:** Wrong pinyin from the build: as the sound part of 反 it shows yì. Wiktionary for 反: "phonetic 厂"; for 𠂆: "a variant form of 厂". No committed file sets it.
- **𠂉:** No source: no Wiktionary, no Make Me a Hanzi. A shape in all 20 trees; the label "lying person" has no source.
- **𠃌:** Shape only: no Wiktionary text and no Make Me a Hanzi entry. A stroke shape in 局.
- **𠃍:** Shape only: one stroke with no origin type and no source; the build gives it no story.
- **𠬶:** Shape only: no Wiktionary text and no Make Me a Hanzi entry. One level has no pinyin.
- **𡗗:** No source: no Wiktionary entry and no Make Me a Hanzi entry. The label "folded hands" has no support. Wiktionary for 奉 says 丰 + 廾 + 手 were "corrupted into 𡗗"; in 春 the shape has another origin. Shape with two origins, no type.
- **𡨄:** Wrong pinyin: the 寨 level shows xià (the reading of the redirect 罅), but 寨 is zhài. The story line is right.
- **𡰪:** Shape only: no Wiktionary text and no Make Me a Hanzi entry. The label "end" has no source.
- **𢀖:** Shape only: Wiktionary gives only "One of the 54 simplified radical components", with no type and no named full form. The label "streams running underground" is too long (rule 13).
- **𢆉:** Shape only: no Wiktionary text and no Make Me a Hanzi entry. The label "offence" has no source.
- **𫝀:** Shape only: a shape part gets no story from the build, even with an origins.json line (open question 2).
- **𫠣:** No source: Wiktionary has no text and redirects to 柬; Make Me a Hanzi has no entry. The shown story "A bound 束 package" has no support, and strokes 0-2 have no character.
- **𫶧:** Shape only, no origin type and no own source (open question 2). Its label "river" in 荒 is sourced from 巟.
- **𰀢:** Shape only, no source (open question 2: does a shape-only node get a story?).

### Batch 3 flags (#618)

The 217 nodes that batch 3 flagged, with the doubt of each. Most name a
pattern above.

- **⺆:** Shape only: no origin type in any level, and no source (no Wiktionary, no Make Me a Hanzi). The label "open frame" is a shape name.
- **⺻:** Shape only. No Wiktionary entry and no Make Me a Hanzi entry; the label "brush" shows as a meaning part in 儘.
- **㇇:** Shape only. A stroke with no origin; it is a meaning part "turn and slant" in 拔.
- **㇏:** Shape only. A stroke with no origin and no label.
- **㒼:** Shape only. No Wiktionary text; Make Me a Hanzi alone: "weights 入 balanced on a scale 巾". The parts 廿 "twenty" and 兩 "two" share stroke 3. Pattern "A look-alike name gives a shape a meaning".
- **㓞:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary: "Originally 丯 … phonetic 丯 + semantic 刀". The tree draws 丰 with "plenty", fēng. Proposed story: "A carving 丯 made with a knife 刀; 丯 gives the sound."
- **㗊:** Shape only. Wiktionary has no type tag: "Quadruplication of 口". The parser reads "Duplication" and "Triplication" only, so the build gives no origin.
- **㝵:** New pattern "a redirect names a character built from this one": Wiktionary 㝵 has no text and redirects to 礙 ("semantic 石 + phonetic 疑"), so the gap is "no strokes 石 + 疑". Wiktionary for 得: "The ancient form of 得 is 㝵, composed of 貝 (“cowry”) + 又 (“hand”) — to pick up a cowry". Same cause as 佥 (batch 2).
- **㡭:** Shape only. No Wiktionary text; Make Me a Hanzi alone: "An unbroken thread 纟 from the top to the bottom".
- **㢆:** No source: Wiktionary has no text; Make Me a Hanzi alone: "A house 广 in a village 里". The part of strokes 3-9 (里 in AnimCJK) has no character and the role empty.
- **㥑:** Shape only: no origin type, Wiktionary has no text, and all five parts are shapes. The label "sad" is the dictionary sense.
- **㥯:** No source: Wiktionary has no text. The type comes from Make Me a Hanzi ("phonetic 彐, semantic 心"), but ⺕ shows no pinyin as a sound part, the first 7 strokes (爫 工) are unexplained, and jì is far from yǐn. No story until a source names the parts.
- **㦰:** Shape only: no origin type, Wiktionary has no text, and 从 and 戈 are shapes with meaning labels.
- **㳄:** No source: Wiktionary redirects 㳄 to 涎, which has no entry. Make Me a Hanzi gives "phonetic 欠, semantic 氵", but the tree gives 欠 the role empty. CC-CEDICT: 㳄 is the traditional form of 涎, "saliva".
- **䏎:** Shape only. No Wiktionary text and no Make Me a Hanzi entry; a shape in both trees (贏).
- **丆:** Pattern "A look-alike name gives a shape a meaning": 丆 is only a shape in 憂 (top strokes), but shows "cliff top" and hǎn. Wiktionary has no text and redirects to 厂.
- **万:** No origin type: Wiktionary for 万 has no liushu and gives "Various theories": dancer-musicians (Qu Wanli, Qiu Xigui), an ancient form of 丏 (Lin Yiguang), or a differentiated form of 亥. The node shows the type pictographic and the 萬 story "A scorpion; borrowed …". Story ready: "Debated: a dancer, an old form of 丏, or a form of 亥." See the pattern "no Wiktionary type".
- **丐:** No source for the type: Wiktionary gives "Corruption of 匄. Its original meaning is unknown" with no type. The type pictographic and the shown story ("A person leaning forward") come from Make Me a Hanzi only. 匄 has no Wiktionary entry in the data.
- **买:** Pattern "two readings that the build does not mark contested". Wiktionary redirects 买 to 買: "網 (“net”) + 貝 (“money cowrie”)", and "Baxter and Sagart (2014) consider it to be a phono-semantic compound: abbreviated phonetic 羅 + semantic 貝". The node shows pictophonetic, not contested. Story ready: "Simplified from 買: a net 网 over cowries 貝, or 羅 for the sound."
- **了:** Two readings and a side taken with no source. Wiktionary: "According to the Shuowen Jiezi, a pictogram of a baby without arms" and "the Shuowen Jiezi Zhu … the pictogram instead depicts entangled legs". origins.json overrides it with the Make Me a Hanzi hint "A child swaddled in blankets" and no reason, and labels.json gives "done", which REVIEW.md rule 13 names as wrong. Proposal: drop the origins.json line, label "baby or tangled legs", story "A baby without arms, or crossed legs; compare 子."
- **亘:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary: "Originally 𠄢: 二 + 囘", but the tree draws 日 "sun" for 囘. The shown story ("heaven 一 to earth 一") is Make Me a Hanzi.
- **亢:** Shape only: no origin type. Wiktionary has no text, and Make Me a Hanzi gives no origin. Its parts 亠 "lid or roof" and 几 "table" are shapes with meaning labels.
- **亭:** Type: Wiktionary has no type tag: "The Kangxi radical of the tower 京 (or 髙 > 高 …) with the phonetic component 丁". The build takes the Make Me a Hanzi type pictographic, with no parts, and its story. By Wiktionary it is a meaning-and-sound compound: the top of 高 + sound 丁. Proposed story: "A tower, the top of 高; 丁 gives the sound."
- **你:** Pattern "two readings that the build does not mark contested". Wiktionary: "Phono-semantic compound: semantic 亻 + phonetic 尔. Alternatively, Ideogrammic compound: 人 (“person”) + 尔 (“you”)". The node shows 尔 as sound only. Story ready: "A person 亻 with 尔, an old word for “you” that gave the sound."
- **來:** Pattern "two readings that the build does not mark contested" (the reverse case, as 牛 乂): Wiktionary gives one clear origin, "Pictogram (象形) of wheat", borrowed for "to come". A hedge later in the line ("possibly used to emphasize the ear") makes the node contested. The shown story is right.
- **侌:** No source: Wiktionary has no text; Make Me a Hanzi gives only "phonetic 今". The part of strokes 4-7 (云 in AnimCJK) has no character and the role unexplained.
- **便:** Pattern "two readings that the build does not mark contested": Wiktionary: "According to Shuowen … 亻 + 更 … Alternatively, this may be the original character for 鞭 … 人 + 𠓥 (“whip”)". The node is ideographic, and the story line takes the Shuowen side (rule 5).
- **保:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary: "人 (“person”) + 子 (“child”)", with 爪 later "simplified into one or two strokes", but the tree draws 呆 "dull", dāi, as a meaning part. The story line is right.
- **備:** Pattern "the parser misses parts named in prose" (as 从). Wiktionary: "a person (亻) carrying a quiver (𤰈 …) – \"ready; prepared\"" (gap "no parts"). 亻 is drawn but shows the role "shape". Story ready: "A person 亻 carrying a quiver 𤰈: ready."
- **克:** Shape only. Wiktionary: "Origin uncertain. Oracle bone and bronze forms consist of 由 (or simply 口) over a sideways-standing basin". The test for an unclear origin in meaningTree.js reads "origin unknown" but not "Origin uncertain", so the node gets no type. One level splits 克 into 古 + 儿 as shapes.
- **內:** Pattern "the origin of the parent gives a part another sense": Wiktionary: "冂 (“city outskirts”) + 入 (“to enter”)", but 冂 shows "down box". The story line (Make Me a Hanzi: "A man 入 entering a door 冂") also differs. Proposed story: "Entering 入 the city through its outskirts 冂: inside."
- **兹:** Shape only: no origin type in any level. Wiktionary gives only "Unorthodox variant Simplified from 茲 with 䒑 as the top component instead of 艹". Story ready if the build gives it a type: "Simplified from 茲; 䒑 replaces 艹."
- **冃:** Pattern "wrong pinyin reading": 冃 is the sound part of 冒 (Wiktionary: "phonetic 冃 (OC *muːɡs, “hat”)") but shows no pinyin (rule 16). The story line is right.
- **冏:** Shape only: no origin type in any level. Wiktionary gives only a hedged reading ("Perhaps a hut … with a mouth in the middle … hence a window"). One level splits it into 冂 and 㕣 as shapes, with the long label "a marsh at the foot of the hills".
- **冗:** Pattern "a part drawn as another form keeps the label of the drawn form". In 沉 the part is written for 冘 and shows the pinyin yín of 冘 with the label "extra" (Wiktionary 冘 redirects to 冗). The story "A cover-cloth 冖 on a table 几" is Make Me a Hanzi; Wiktionary: "宀 (“roof”) + 儿 (“person”) — a person at home without work to do" (gap "no strokes 宀 儿"). Story ready: "A person 儿 at home 宀 with no work to do."
- **冡:** Pattern "a named part with no strokes turns the other parts into shapes": Wiktionary: "𠔼 + 豕, a pig under either a roof or a hat". 𠔼 is drawn as 冖 + 一, so 冖, 一 (no label) and 豕 are shapes. The level has no label. The story line is right.
- **击:** Known entry 击 of the pattern "A look-alike name gives a shape a meaning" (breakdown-issues.md). Wiktionary has no text; the two levels disagree (扌 + 凵 in one, no type in the other). Make Me a Hanzi: "Simplified form of 擊".
- **刍:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary for 急: "phonetic 及 + semantic 心"; 刍 shows "hay" with the pinyin jí of 及. Own story ready: "Simplified from 芻, a hand 勹 plucking grass 屮." (Wiktionary: "Simplified from 芻"; for 芻: "a hand plucking grass").
- **刑:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary: "phonetic 井 + semantic 刀 … the 井 later corrupted into 幵", but the sound part shows 开 "open" with the pinyin jǐng.
- **则:** No source: Wiktionary has no text for 则, and the node shows the Make Me a Hanzi story "Laws inscribed 刂 on a slate 貝". Its 贝 has the role empty. Wiktionary for 則 gives "鼎 + 刂 … 鼎 was simplified to the unrelated 貝", so 则 has the cause of 則 too.
- **制:** Pattern "a named part with no strokes turns the other parts into shapes": Wiktionary: "朱 (“tree”) + 刀 (“knife”) – to cut a tree". 朱 is not drawn, so 牛 "cow", 冂 "down box" and 刂 are shapes. The story line is right.
- **刷:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary: "semantic 刀 + phonetic 㕞". The tree draws 𡰯 as the sound part, with no label and no pinyin.
- **則:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary "鼎 (“ding, a bronze cauldron”) + 刂 (“knife”) … 鼎 was simplified to the unrelated 貝". The part is drawn as 貝 and shows "shell money". Story ready: "A knife 刂 carving a bronze cauldron 鼎, now written 貝: a rule."
- **前:** Pattern "A shape name given a meaning": the parts are 䒑 "horns and line" and 刖 "cut off", yuè, as shapes. Wiktionary: "止 (“foot”) + 舟 (“boat”) … In the current form, 止 is simplified to 䒑 and 舟 to 月", and 俞 is "Unrelated to 前, 刖". The story line is right.
- **办:** No Wiktionary type: Wiktionary gives only "From the cursive script, which replaces the left 辛 with 丿 and the right 辛 with 丶 … simplified form of 辦". The type pictophonetic and the parts 力 (meaning) and 八 (sound, "eight or divide") come from Make Me a Hanzi; 八 is not a sound part. Story ready: "Simplified from 辦 in cursive; 丿 and 丶 replace the two 辛." See the pattern "no Wiktionary type".
- **劦:** Pattern "the origin of the parent gives a part another sense": Wiktionary: "three 力 (“plough”) – to plough together; to cooperate", but each 力 shows "strength". Proposed story: "Three ploughs 力 working side by side: to cooperate."
- **华:** Pattern "the origin of the parent gives a part another sense": Wiktionary: "phonetic 化 + semantic 十 (“stalk and leaves”)", but 十 shows "ten". Proposed story: "Stalk and leaves 十 of a flower; 化 gives the sound."
- **单:** Pattern "wrong pinyin reading": the shape part 丷 shows "ha". Wiktionary for 单 gives only "Unorthodox variant of 單"; the node shows the 單 story, which names both theories. Its parts 丷 "two horns", 日 "sun" and 十 "ten" are shapes with meaning labels. Story ready: "A short variant of 單."
- **危:** Pattern "Wrong pinyin reading": one level shows jué; CC-CEDICT gives only wēi. Story ready: "A person on a cliff 厃 and a kneeling person 卩: danger." (Wiktionary: "厃 (“person on a cliff or mountain”) + 卩 (“kneeling person”)").
- **即:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary: "皀 (“ancient round-mouthed food vessel”) + 卩 (“to kneel”) – to come near to eat". The tree draws 艮 with "stubborn", gěn. Proposed story: "A person kneeling 卩 by a food vessel 皀: to approach."
- **卸:** No source for the type: Wiktionary gives "Omission of 彳 in 御. 午 still gives the sound" with no type. The tree takes the Make Me a Hanzi type ("phonetic 卩, semantic 止"), so 卩 shows the role sound and 午 is unexplained, which contradicts Wiktionary.
- **卻:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary: "phonetic 𧮫 (jué) + semantic 卩". The tree draws 谷 with "valley", gǔ.
- **厉:** Wiktionary has no text and Make Me a Hanzi has no origin. 厉 is the simplified form of 厲 (CC-CEDICT), but 万, the simplified form of 萬, shows the role empty, not sound. Related to the flag of 厲. Proposed story: "Simplified from 厲: 万 replaces 萬."
- **原:** Pattern "a named part with no strokes turns the other parts into shapes": Wiktionary "泉 (“spring”) + 厂 (“cliff”)". AnimCJK splits the bottom into 白 and 小, 泉 is not drawn, and 厂, 白 and 小 all show the role shape. The story line is right.
- **厨:** No source: Wiktionary has no text and no redirect. The type and the roles come from Make Me a Hanzi ("phonetic 豆, semantic 厂, building"). 厂 shows "cliff", and 寸 (strokes 9-11) is unexplained. 厨 is likely a form of 廚 (广), but no file gives that.
- **厲:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary: "semantic 厂 + abbreviated phonetic 蠆". The tree draws 萬 with "ten thousand", wàn.
- **参:** Pattern "the origin of the parent gives a part another sense": Wiktionary "Simplified from 參, which is in turn simplified from 曑"; 彡 shows "hair", but in 參 it is "light rays" (the inOrigin line covers 參 only). The top five strokes are an empty part. Story ready: "Simplified from 參, itself cut down from 曑."
- **參:** Pattern "a simplified form stands for two traditional parts": Wiktionary "Simplified from 曑 (晶 → 厽)" and "晶 (“stars”) + 光 (“light”) + 彡 (“light rays”)". 厽 shows "pile" with the role empty, and 𠆢 shows "person" with the role empty. Wiktionary also gives a hairpin reading and a Shuowen sound reading. Story ready: "Three stars 厽 shining 彡 over a person, or perhaps a hairpin."
- **叐:** No source: no Wiktionary text and no Make Me a Hanzi entry. The story "A dog 犬 walking" and the label "to prick a dog to make him go" (too long, rule 13) have no support. 丿 shows the role meaning and 友 "friend" the role empty. It is a shape in all 4 trees (援 暖 緩).
- **另:** Shape only: no origin type in any level. Wiktionary gives only "considered a simplified form of 別" (玉篇校釋), with no type.
- **右:** Pattern "the origin of the parent gives a part another sense": Wiktionary: "phonetic 又 + semantic 口. Originally written as 又 … a meaningless 口 component was added as a distinguishing mark". 口 shows the role meaning and "mouth". Proposed story: "Once 又, a right hand; 口 was added only to tell the words apart."
- **叹:** Shape only. No Wiktionary text; Make Me a Hanzi alone: "A mouth 口 exhaling 又". The parts 口 and 又 are shapes.
- **吂:** Shape only. The Wiktionary text is the etymology of a Cantonese word ("Contraction of 唔曾"), not a glyph origin, and Make Me a Hanzi has no origin.
- **名:** Pattern "Two readings that the build does not mark contested": Wiktionary gives "夕 (“crescent moon”) + 口 (“mouth”)" and "An alternative theory … 夕 … was added as a phonetic indicator". Story ready: "Either a mouth 口 naming oneself at night 夕, or 夕 added for sound."
- **吏:** Shape only. Wiktionary has no type tag: "Alternative descendant of 叓, which is the ancient form of 事 … a hand holding a flag". The build reads no origin, so 丈 "elder" and 口 are shapes.
- **吴:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary: "Variant of 吳"; for 吳: "口 (“mouth”) + 夨 (“man with tilted head”)". The tree draws 天 "sky" as a meaning part for 夨. Same cause as 夬 in 吳 (batch 2).
- **呆:** Pattern "a part drawn as another form keeps the label of the drawn form": in 保, 堡 and 褒 the part 呆 shows "dull" with the role meaning, but Wiktionary for 保 gives "人 (“person”) + 子 (“child”) … 爪 (“hand”) was added … later simplified into one or two strokes". Its own story is fine. Story ready: "A wooden 木 mouth 口: dull, not sharp."
- **呈:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary "semantic 口 + phonetic 𡈼. The bottom component is not to be confused with 壬 or 王". The part is drawn as 王 and shows "king or jade" with the pinyin wáng. Story ready: "A mouth 口 that speaks; 𡈼 gave the sound."
- **呙:** Shape only: no origin type. Wiktionary gives only "Simplified Chinese." Its parts 口 "mouth" and 内 "inside" are shapes with meaning labels.
- **咠:** Shape only: no origin type. Wiktionary has no text; Make Me a Hanzi ("To whisper 口 in someone's ear 耳") is evidence only. Its parts 口 and 耳 are shapes.
- **唐:** Pattern "a named part with no strokes turns the other parts into shapes". Wiktionary: "phonetic 庚 + semantic 口 … 口 functions as a differentiating mark". 庚 has no strokes (gap), so 口 shows "shape". Story ready: "庚, a hollow ritual instrument, gave the sound; 口 sets it apart."
- **啇:** Shape only: no origin type, no Wiktionary text and no Make Me a Hanzi origin. Its four parts are shapes; 丷 shows the pinyin "ha" (pattern "wrong pinyin reading").
- **善:** Pattern "a named part with no strokes turns the other parts into shapes". Wiktionary: "Originally written 譱 … two 言 … and one 羊 … simplified … one 言 below one 羊". 誩 has no strokes, so 羊 shows "shape". The level story "To give someone food 羊 and conversation 口" is Make Me a Hanzi. Story ready: "From 譱: a sheep 羊 for good, with 言 perhaps for the sound."
- **坐:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary: "留 (“to stay”) + 土 (“ground”)", but the tree draws 从 "follow" as a meaning part. The shown story ("Two people 从") is Make Me a Hanzi and contradicts Wiktionary.
- **埶:** Pattern "a named part with no strokes turns the other parts into shapes": Wiktionary "木 (“sapling”) + 丮 (“kneeling person”) … merged into unrelated 坴 … 丮 … evolved into 丸"; the shapes show "clod" and "ball". Story ready: "A kneeling person, now 丸, planting a sapling, now 坴: to plant."
- **執:** Pattern "a named part with no strokes turns the other parts into shapes": Wiktionary "㚔 (“handcuffs”) + 丮 (“hand”): to arrest … replaced by 幸 and 丸"; 丸 shows "ball". Story ready: "A hand 丮, now 丸, and handcuffs 㚔, now 幸: to arrest."
- **声:** Shape only: no origin type, and Wiktionary has no text. Make Me a Hanzi gives "Simplified form of 聲"; an origins.json line with a source could give it a type.
- **壳:** Shape only: no origin type in any level, so the build refuses a story line. Wiktionary: "Simplified from 殻 (elimination of 殳)" (gap "simplification"). Proposed line: "Simplified from 殼, with 殳 dropped."
- **备:** Shape only: no origin type in any level, so the build refuses a story line. Wiktionary: "Simplified from 俻 (elimination of 亻), a variant of 備" (gap "simplification"). Proposed line: "Simplified from 俻, a form of 備, with 亻 dropped."
- **夌:** Pattern "a named part with no strokes turns the other parts into shapes": Wiktionary "semantic 木 (“tree”) + semantic 人 … a foot 夂 was added … the two components on top were … stylized into 圥". 木 and 人 are not drawn, so 夂 "foot" is a shape too, and 圥 shows "mushroom". The story line is right.
- **夏:** Pattern "a named part with no strokes turns the other parts into shapes": Wiktionary names 日 + 頁 (uncertain), later forms with 止, 𦥑; the tree shows 一 自 夂 as shapes. Gap "no story".
- **夜:** Pattern "a named part with no strokes turns the other parts into shapes". Wiktionary: "abbreviated phonetic 亦 + semantic 夕 (“moon”) … the phonetic 亦 is distorted into 亠 + 亻 + ㇏". 亦 has no strokes, so 夕 shows "shape". Story ready: "The moon 夕 for night; 亦, now broken into 亠 亻 ㇏, gave the sound."
- **太:** New pattern "the parser reads no parts from a clear line": Wiktionary "a differentiated form of 大 … with a 丶 added" (tag psc), gap "no parts"; the tree types it ideographic. Story ready: "Big 大 with an extra dot 丶: too big."
- **夸:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary "semantic 大 (“man”) + phonetic 于"; the part is drawn as 亏 and shows "to lose" with the pinyin yú. Story ready: "A man 大; 于 gave the sound."
- **奄:** Two readings, and neither is drawn: Wiktionary gives Chen (2021) "abbreviated semantic 盍 + phonetic 甲 — original form of 掩" and Shuowen "大 (“big”) + 申 (“extend”) – to cover". The node shows pictophonetic, not contested, and 电 "electricity" diàn as a shape (look-alike name for 申). Story ready: "Either 盍 with 甲 for the sound, or big 大 and spread 申: to cover."
- **奉:** Pattern "a named part with no strokes turns the other parts into shapes": Wiktionary "phonetic 丰 + semantic 廾 … 手 (“hand”) was later added at the bottom … corrupted into 𡗗"; the lower 手 shows as 一 and 十 "ten".
- **奚:** Pattern "the parser misses parts named in prose" (as 从). Wiktionary: "a hand (爪) grabbing a person (大) by their braids (幺)" (gap "no parts"). All three parts are drawn but show "shape". The story line is right.
- **娄:** No source: Wiktionary has no text, and the story "A woman 女 below; what the whole first showed is not known" and the type pictophonetic have no support. The top six strokes are an empty part. Make Me a Hanzi ("A woman looking up at a star 米") is evidence only.
- **宁:** No source for a story: Wiktionary gives only "Pictogram (象形)." with no image. 宁 also stands for 寧 (label "calm") and, in 貯, for 㝉 (see entry 㝉). Make Me a Hanzi (宀 + 丁) is evidence only.
- **官:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary "宀 + 𠂤 – multiple rooms under a roof"; the part is drawn as 㠯 and shows "mound" with yǐ. The story line is right.
- **定:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary "semantic 宀 + phonetic 正". The sound part is drawn as 𤴓 and shows "foot" with the pinyin zhèng. Story ready: "A roof 宀 for a settled home; 正 gave the sound."
- **宾:** Pattern "a named part with no strokes turns the other parts into shapes": Wiktionary "Simplified from 賓, replacing the bottom component with a phonetic component 兵"; the build reads 𡧍 + 貝 (no strokes), so 兵 is a shape, not the sound. Story ready: "Simplified from 賓; 兵 replaced the bottom and gives the sound."
- **宿:** Pattern "a named part with no strokes turns the other parts into shapes": Wiktionary "人 (“person”) + … (“bamboo mat”) … eventually came to be written 百 … Sometimes a house (宀) was added"; gap "too few strokes", and 佰 shows "hundred". Story ready: "A person 亻 resting on a mat, now 百, under a roof 宀."
- **尊:** Pattern "the origin of the parent gives a part another sense": Wiktionary: "酋 (“wine”) + 寸 (“hand”)", but 酋 shows "chief of tribe". Story ready: "A hand 寸 offering a vessel of wine 酋, to show respect."
- **尌:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary: "木 (“tree”) + 寸 (“hand”) … 木 and 豆 have fused into 壴, and the character is sometimes mistaken for a compound of 壴 + 寸". The tree shows 壴 "drum", zhù, as a meaning part. Same cause as 壴 (batch 2). The story line is right.
- **尞:** Pattern "A shape name given a meaning": the parts are 昚 "to be cautious", shèn, and 小 "small", as shapes. Wiktionary: "木 (“tree”) with dots around it representing flames – sacrifice with firewood", with 呂 added for the sound, and Shuowen "眘 + 火". The story line is right.
- **尼:** New pattern "the parser reads no parts from a clear line": Wiktionary "shows a man (尸) sitting on or leaning on another man (匕)", gap "no parts"; 尸 and 匕 show as shapes, not meaning parts. Same cause as 从 (batch 2). The story line is right.
- **屈:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary "phonetic 出 + semantic 尾 (“tail”). 尾 became 尸 in clerical script". The part shows 尸 "body", not "tail". Story ready: "From 尾, a tail, now written 尸; 出 gave the sound."
- **屋:** Pattern "a look-alike name gives a shape a meaning". Wiktionary: "phonetic 𡉉 + semantic 室 (“room”). The upper part has corrupted into the unrelated 尸." The node shows 尸 "body" shī and 至 as shapes; neither named part has strokes. Story ready: "A room 室 with 𡉉 for the sound; the top became the unrelated 尸."
- **属:** No source: Wiktionary has no text for 属. The type and the parts (semantic 尸, phonetic 禹) come from Make Me a Hanzi. Wiktionary for 屬: "semantic 㞑 (“tail”) + phonetic 蜀"; no source in the data says that 属 is simplified from 屬 or what 禹 replaced.
- **屬:** Pattern "a named part with no strokes turns the other parts into shapes": Wiktionary "semantic 㞑 (“tail”) + phonetic 蜀"; neither is drawn, so 7 shapes show (二 "two" twice).
- **屰:** Pattern "two readings that the build does not mark contested" (the reverse case, as 牛 乂): Wiktionary gives one clear origin, "an upside down human figure (大 inverted)"; "perhaps" hedges only the added stroke of the small seal. Story ready: "A person 大 upside down: backwards; first written for 逆."
- **岡:** No origin type: Wiktionary has no liushu, only "A reduced form of 剛". The node shows the type pictographic and the Make Me a Hanzi story ("Clouds 网 forming over a mountain 山"). Story ready: "A short form of 剛, used for a ridge." See the pattern "no Wiktionary type".
- **巤:** Shape only: no origin type, and Wiktionary has no text. The label "a mouse's whiskers" is the dictionary sense, in four words.
- **巩:** No source: Wiktionary gives only "See 𢀜". The type pictophonetic and the parts 工 (sound) and 凡 "ordinary" (meaning) come from Make Me a Hanzi. See the pattern "no Wiktionary type".
- **巷:** Pattern "a part drawn as another form keeps the label of the drawn form". Wiktionary: "phonetic 共 + semantic 己 (“oneself”)". The part is written for 己 ("w": 己) but shows 巳 "fetus or snake", sì. The reverse of the 己 entry of batch 2.
- **度:** Pattern "a named part with no strokes turns the other parts into shapes". Wiktionary: "phonetic 石 + semantic 又 (“hand”) … 石 is then corrupted into 𲟁", and Shuowen "phonetic 庶 + semantic 又". 石 has no strokes, so 又 shows "shape". Story ready: "A hand 又 to measure, with 石 for the sound; Shuowen reads 庶."
- **康:** Pattern "a look-alike name gives a shape a meaning". Wiktionary: "庚 (“threshing tools”) + 米 (“rice”) – chaff … Unrelated to 隶". The node shows 隶 "attached" lì as a shape, and the level story "A home 广 with a servant 隶" is Make Me a Hanzi. Story ready: "Threshing tools 庚 over rice 米: chaff; the base is not 隶."
- **庸:** Pattern "a named part with no strokes turns the other parts into shapes". Wiktionary: "abbreviated semantic 庚 + phonetic 同" and "formed from 庚 plus 同 / 用". 用 is drawn but shows "shape" and "use". Story ready: "A large bell: 庚 with 同 or 用 for the sound."
- **延:** Pattern "A look-alike name gives a shape a meaning": the tree draws 正 "correct" and 廴 "stride" as shapes, but Wiktionary gives "Originally 㢟 … 彳 (“walking”) + 止 (“foot”)" with a top stroke as a mark, or Shuowen "phonetic 丿". Story ready: "A foot 止 on a road 彳: travel far; the top stroke is disputed."
- **廷:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary "semantic 廴 + phonetic 𡈼"; the tree draws 壬 "carry" rén (see entry 壬).
- **建:** New pattern "a history or a rejected reading makes a clear origin contested": tags ic and p, but the text is one history: "廴 + 聿. Originally, a pictogram — a hand (又) planting a pole (𰀁) into a base". Story ready: "A hand 又 planting a pole in a base; now written 廴 and 聿."
- **思:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary: "phonetic 囟 + semantic 心" or "囟 (“fontanel”) + 心", and "囟 started to corrupt into the unrelated 田". The tree shows 田 "field" with the pinyin xìn. The two readings are also not marked contested.
- **急:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary: "phonetic 及 + semantic 心", but the sound part shows 刍 "hay" with the pinyin jí.
- **悤:** No type in Wiktionary, and its text contradicts the Make Me a Hanzi type that the tree shows ("phonetic 囱"): "a heart (心) with a big dot on top … The thick dot evolved into a patterned shape". So 囱 "chimney" is not a sound part. Story ready: "A heart 心 with a dot for an opening: clever; first written for 聰."
- **意:** No type in Wiktionary, and its text contradicts the Make Me a Hanzi type that the tree shows ("phonetic 音"): "the top component is etymologically unrelated to 音"; Lin (1920) gives 𠶷 (言 + 中) as the same character.
- **憂:** Pattern "Wrong pinyin reading": the sound part 㥑 shows no pinyin (rule 16). Wiktionary: "phonetic 㥑 + semantic 夊"; the tree draws 夂 "foot" for 夊. Story ready: "Feet 夂 below; 㥑 gave the sound."
- **戎:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary: "甲 (“shield”) + 戈 (“halberd; weapons”)", but the tree draws 𠂇 "hand" as a meaning part. The shown story ("A hand holding a lance") is Make Me a Hanzi. Story ready: "A shield 甲 and a halberd 戈: weapons."
- **成:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary "semantic 戊 + phonetic 丁"; the sound part is drawn as 𠃌 and shows "turning hook" with dīng. Story ready: "A battle-axe 戊 guarding city walls; 丁 gave the sound."
- **戕:** Stroke check: in the 藏 level (picture 6215-1), the 爿 part takes the long cross stroke of 戈, and the other part takes the rising stroke of 爿 and one stroke of 臣. Most of 戈 is outside the node. The 臟 level skips stroke 9 too. 戕 is split across 臧 with 臣; the right split needs a check of the strokes of 臧.
- **戠:** Pattern "the origin of the parent gives a part another sense": Wiktionary "音 + 戈 (the second component was originally 弋, a wooden pole … not a weapon)"; 戈 shows "spear". Story ready: "Sound 音 with a stake 弋, now drawn 戈; first meaning a stake."
- **折:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary "⿱屮屮 (“a tree 木 cut in half”) + 斤 … the left side has become 扌 (“hand”)"; 扌 shows "hand" as a meaning part. Story ready: "An axe 斤 cutting a tree in two; the split tree became 扌."
- **攸:** Pattern "two readings that the build does not mark contested": Wiktionary: "There are two possible explanations": a person warned by a hand with a stick, or water poured on a person's back. The node is typed ideographic with no story, and the middle stroke is unexplained.
- **散:** Pattern "two readings that the build does not mark contested". Wiktionary: "The original version … is 㪔, hence Ideogrammic compound: 林 + 攴" and "Shuowen: Phono-semantic compound: semantic 肉 + phonetic 𢽳". The node shows pictophonetic, the Shuowen reading. Story ready: "Either a hand 攴 clearing trees 林, or flesh 肉 with 𢽳 for the sound."
- **敫:** Pattern "a named part with no strokes turns the other parts into shapes": Wiktionary (Shuowen) "白 (“white”) + 放 (“to release”) – “to shine”". AnimCJK splits ⿰⿱白方攵, so 放 is not drawn, and 白, 方 and 攵 all show the role shape. The story line is right.
- **敬:** Pattern "a look-alike name gives a shape a meaning": Wiktionary names 茍 ("kneeling person or sitting dog"); the tree shows 苟 "careless" gǒu.
- **既:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary "皀 (“bowl of rice”) + 旡 (“kneeling figure”)"; the tree draws 艮 "stubborn" gěn. Story ready: "A person 旡 kneeling at a bowl of rice 皀, turning away: finished."
- **旨:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary (Shuowen) "phonetic 匕 + semantic 甘 (“delicious”)"; the part is drawn as 日 and shows "sun". Wiktionary also gives an ideogrammic reading (a spoon 匕 to eat something delicious), so the node is contested too.
- **旬:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary: "phonetic 螾 + semantic 日 … the phonetic component was mistaken as 勹". The sound part shows 勹 "wrap", bāo.
- **旱:** No source: Wiktionary has no glyph origin, only a note on the word. The type pictophonetic, 日 (meaning) and 干 (sound) come from Make Me a Hanzi. See the pattern "no Wiktionary type".
- **昏:** Pattern "a named part with no strokes turns the other parts into shapes". The parser reads "氏 + 日 (“sun”), or abbreviated 氐 + 日" as 氏 + 日 + 日 (gap "no strokes 日"), so both drawn parts show "shape". Wiktionary: "the sun (日) lowers and goes down (氏)". The level story is Make Me a Hanzi with a typo ("Th sun"). Story ready: "The sun 日 going down below 氏: dusk."
- **春:** Pattern "a named part with no strokes turns the other parts into shapes". Wiktionary: "semantic 艸 + phonetic 屯 + semantic 日 … the 艸 and 屯 have merged into 𡗗". 艸 and 屯 have no strokes, so 日 shows "shape". Story ready: "Grass 艸 and the sun 日; 屯 gave the sound, and merged into 𡗗."
- **昷:** New pattern "a redirect names a character built from this one": Wiktionary 昷 has no text and redirects to 溫, which holds 昷 ("Originally written as 𥁕"). Gap "no parts"; 日 and 皿 are shapes. No source for an origin.
- **暴:** Pattern "the origin of the parent gives a part another sense": Wiktionary "日 (“sun”) + 共 (“hands lifting an object”) … 米 (“rice”) was later added"; 共 shows "together", and the bottom is unexplained. The current story (Make Me a Hanzi, "tormenting a deer") has no support. Story ready: "Hands 共 lifting plants under the sun 日 to dry; rice 米 added later."
- **曹:** Pattern "a look-alike name gives a shape a meaning": Wiktionary "two bundles 東 … The top two 東 have merged and now resemble 曲 with an extra stroke. Unrelated to 曲"; the shape shows 曲 "bent". Gap "no parts". The story line is right.
- **曼:** Shape only: no origin type. Wiktionary gives only hedged readings with no liushu ("Perhaps two hands opening an eye, or two hands over the eyebrows"). The three parts are shapes with meaning labels (曰 "say", 又 "right hand").
- **术:** Shape only: no origin type in any level, and Wiktionary has no text.
- **杀:** Shape only: no origin type in any level. Wiktionary gives "Simplified from 殺 (殳 → ∅ and 丶 → ∅)" with no type, so the build makes no story. Also pattern "Wrong pinyin reading": the shape 朩 shows "děng". An origins.json line could give the type; story ready: "Simplified from 殺, with 殳 and the dot dropped."
- **東:** New pattern "a history or a rejected reading makes a clear origin contested": Wiktionary "Pictogram: a full 橐 tied at both ends"; the Shuowen sun-behind-tree reading "is most likely a folk etymology". The current story is that folk reading. Story ready: "A full sack tied at both ends; the sun-behind-a-tree reading is folk etymology."
- **樂:** Pattern "a named part with no strokes turns the other parts into shapes": Wiktionary "絲 (“string”) + 木 … a 白 component was added … the thumb (fiddling) or a phonetic part"; 白 𢆶 木 are shapes. Story ready: "Strings 絲 on wood 木: an instrument; 白 is a thumb or a sound."
- **武:** Pattern "a named part with no strokes turns the other parts into shapes": Wiktionary "戈 (“dagger-axe”) + 止 (“foot; to walk”) – army going on an expedition", and the "stop violence" reading "was likely a misinterpretation". 戈 is drawn as 弋 "peg". The current story is that misreading. Story ready: "A dagger-axe 戈 over a foot 止: an army on the march."
- **段:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary: "phonetic 厂 + semantic 殳, showing a hammer in hand breaking a stone", but the sound part shows 乍 "sudden" with the pinyin chǎng of 厂.
- **毀:** Pattern "two readings that the build does not mark contested". Wiktionary gives three readings in a list: Sears "臼 (“cracked skull”) + 工 + 殳", Liu Zhao "phonetic 𬛸 + semantic 殳", Shuowen "abbreviated phonetic 毇 + semantic 土". The node shows pictophonetic, not contested. Story ready: "Sources differ: a head 臼 struck with a tool 殳, or a sound compound."
- **活:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary: "semantic 氵 + phonetic 𠯑 … The 𠯑 later transformed into 舌", but the sound part shows 舌 "tongue", shé.
- **灰:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary "又 (“hand”) + 火 … 又 has been modified to 𠂇"; the tree draws 厂 "cliff". The current story (Make Me a Hanzi) says 火 gives the sound. Story ready: "A hand 𠂇 can touch this fire 火: cold ashes."
- **炭:** Pattern "a named part with no strokes turns the other parts into shapes". Wiktionary: "semantic 火 (“fire”) + abbreviated phonetic 岸". 岸 has no strokes, and 火 shows only inside the shape 灰. Story ready: "Fire 火 for charcoal; 山 and 厂 are what is left of 岸, the sound."
- **焦:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary "semantic 隹 (“bird”) + phonetic 小 … 小 corrupted into 火". The part is drawn as 灬 and shows "fire" with the pinyin xiǎo. Story ready: "A bird 隹; 小 gave the sound, later miswritten as fire 灬."
- **然:** Pattern "a named part with no strokes turns the other parts into shapes". Wiktionary: "phonetic 肰 + semantic 火 (“fire”) – to burn … the top-left component 肉 has been turned on its side … (𱼀)". 肰 has no strokes, so 灬 shows "shape". Story ready: "Fire 灬 to burn; 肰, meat 肉 and a dog 犬, gave the sound."
- **爰:** Pattern "a look-alike name gives a shape a meaning": Wiktionary "爫 (“hand”) + 丨 + 又 (“hand”)"; AnimCJK names the lower strokes 叐 with the label "to prick a dog to make him go" (also too long, rule 13). Both parts are shapes.
- **猒:** Pattern "the parser misses parts named in prose" (as 从). Wiktionary: "a dog 犬 eating 口 (“mouth”) meat ⺼ … 口 has corrupted into 甘 and later 日" (gap "no parts"). 犬 and 月 are drawn but show "shape". The story line is right.
- **甚:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary: "甘 + 匕", but the tree draws 匹 "bolt of cloth", pǐ, as a meaning part. The story line names 匕 and is right.
- **産:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary for 产: "産 (a variant of 產)"; for 產: "abbreviated phonetic 彥 + semantic 生". The tree takes the Make Me a Hanzi parts and shows 产 "produce" as the sound part. Wiktionary has no text for 産. Story ready: "A variant of 產: born 生, with a shortened 彥 for the sound."
- **畫:** Pattern "a named part with no strokes turns the other parts into shapes". Wiktionary: "semantic 聿 (“brush”) + phonetic 規" (Li Shoukui), and the traditional "聿 + 画 … However, the ancient scripts do not depict a field". 規 has no strokes, so 聿 shows "shape". Story ready: "A brush 聿 with 規 for the sound; 田 is not a field."
- **畺:** Pattern "the origin of the parent gives a part another sense": Wiktionary "三 (“boundaries”) + 畕 (“fields”)"; 三 shows "three". Story ready: "Two fields 畕 with boundary lines 三 between them."
- **疾:** Pattern "a part drawn as another form keeps the label of the drawn form". Wiktionary: "phonetic 疒 + phonetic ⿰大矢 (“fast”) … an arrow flying towards a person". The second part is drawn as 大 "big" dà (strokes 7-9), and strokes 5-6 of 矢 are unexplained. Story ready: "Two words merged: illness 疒, and an arrow 矢 at a person 大, fast."
- **發:** New pattern "a history or a rejected reading makes a clear origin contested": tags p and psc, but the text is one history: "a bow firing an arrow. A hand (攴) was added later … turned into the phonetic component 癹 … the current form as a phono-semantic compound". Story ready: "A bow 弓 shooting; an added hand became 癹, which gives the sound."
- **皇:** Type: Wiktionary tags p and psc in sequence ("Pictogram – … a single plume of a 鳳凰 (peacock); a phonetic 王 was later added, giving phono-semantic compound"), so the build reads two kinds as a dispute and shows "contested" with no parts. It is a history, not two theories. Proposed story: "A peacock's plume; 王 was added later for the sound."
- **益:** Pattern "a named part with no strokes turns the other parts into shapes": Wiktionary "水 (“water”) + 皿 (“vessel”) … Upper component resembles 氺 in a horizontal form"; the water shows as 䒑 and 八 "eight or divide". Story ready: "Water 水, lying flat, over a vessel 皿: to overflow."
- **矣:** Pattern "a part drawn as another form keeps the label of the drawn form": 厶 is written for 㠯 (Wiktionary: "phonetic 㠯 + semantic 矢") and shows "private".
- **知:** Wiktionary: "大 (“adult”) + 口 (“mouth”) + 子 (“child”) … 大 corrupted into 矢 and became a sound component … 子 started being dropped". The build finds 大 inside 矢, and the left-over 𠂉 becomes a meaning part "lying person". The modern parts are 矢 (sound) + 口; 𠂉 is no part of the origin. The story line is right.
- **章:** New pattern "the parser reads no parts from a clear line": Wiktionary "A chisel 辛 piercing a piece of untreated jade in the middle of the character (now 日)", gap "no parts"; 立 and 早 "early" are shapes. The current story (Make Me a Hanzi, "ten movements of music") has no support. Story ready: "A chisel 辛 piercing raw jade, now 日: to work jade."
- **粦:** Wiktionary: "Shuowen erroneously interprets it as an ideogrammic compound: 炎 + 舛 … In the regular script, the top further corrupts into the unrelated 米." The node shows ideographic with 米 (written for 炎) and 舛 as meaning parts: the reading that Wiktionary calls wrong. The origin is "the phonetic component of 憐", with no type. Needs an origins.json entry; no source gives the true type.
- **索:** Pattern "a named part with no strokes turns the other parts into shapes". Wiktionary: "糸 (“thread”) + 𣎳 (“strip fibres off a hemp stalk”) … 𣎳 is the three-pointed top part and the left and right lines". 𣎳 has no strokes, so 糸 shows "shape". The level story is Make Me a Hanzi. Story ready: "Thread 糸 stripped from hemp 𣎳: a rope."
- **罢:** Shape only: no origin type in any level, so the build refuses a story line. Wiktionary: "Simplified from 𮊒 (elimination of 䏍) … the simplified form of 罷" (gap "simplification"). Proposed line: "Simplified from 𮊒, a form of 罷, with 䏍 dropped."
- **羅:** Pattern "the origin of the parent gives a part another sense": Wiktionary: "网 (“net”) + 維 (“bird (tied with string)”)", but 維 shows "to preserve". Proposed story: "A net 罒 for catching birds tied with string 維."
- **羕:** Pattern "wrong pinyin reading". Wiktionary: "phonetic 羊 + semantic 永". The sound part is drawn as 𦍌 and shows rèn, not the yáng of 羊 (gap "sound far yàng vs rèn"). Same in 養. Story ready: "Long 永 water; 羊 gave the sound."
- **義:** Pattern "the origin of the parent gives a part another sense": Wiktionary "phonetic 我 + semantic 羊. The component 羊 here signifies 'good; beautiful; auspicious' and not 'sheep'"; 𦍌 shows "sheep". Story ready: "羊, here “good”, for right conduct; 我 gave the sound."
- **翏:** Wiktionary: "Unclear, various theories exist", and it names none, so no story can name each theory. Both parts are shapes; 㐱 shows "bushy". Make Me a Hanzi ("To feel the wind 羽 in one's 人 hair 彡") is evidence only.
- **習:** Pattern "two readings that the build does not mark contested". Wiktionary: "羽 (“wings”) + 日 (“sun”) – to learn to fly … 日 has changed to 白" and "Alternatively … phonetic 彗 + semantic 日". The node shows pictophonetic, and 羽 is a shape. Story ready: "Wings 羽 in the sun 日, now 白: learning to fly; or 彗 gave the sound."
- **耂:** Shape only: no origin type in any level. Wiktionary gives "A bent-over figure with long hair, an old man, as component of 老 and 孝", with no liushu. One level shows the pinyin yáo under the role sound in 教, which looks like the reading of 爻: a side form shows no pinyin (rule 16).
- **聽:** Pattern "a named part with no strokes turns the other parts into shapes". Wiktionary: "Originally 𦔻 … 耳 + 口 … Later … phonetic 𡈼 + semantic 耳 + semantic 㥁". 𡈼 and 㥁 have no strokes, so 耳 shows "shape", and 王 "king or jade" stands for 𡈼 in the hans set. Story ready: "An ear 耳 to listen; 𡈼 gave the sound, with 㥁 at the right."
- **肯:** Pattern "a named part with no strokes turns the other parts into shapes". Wiktionary: "abbreviated 冎 (“bone”) + 肉 (“meat”) – meat attached to the bone … the top component was later corrupted to 止". 冎 has no strokes, so 月 (for 肉) shows "shape". The level story is Make Me a Hanzi. Story ready: "Meat ⺼ on a bone 冎; the bone later became 止."
- **育:** Shape only: no origin type in any level, so the build refuses a story line. Wiktionary has no type tag: "Evolved geometrically from 胄 in Han dynasty era … Before that … was written as 毓". The parts 亠 厶 月 are shapes with labels.
- **臧:** Pattern "two readings that the build does not mark contested": Wiktionary "臣 (“eye”) + 戈 … The phonetic component 爿 … was added at a later stage … leading Shuowen to interpret the character as … phonetic 戕 + semantic 臣". The tree takes the Shuowen reading. Story ready: "An eye 臣 and a spear 戈: a blinded slave; 爿 added later for sound."
- **舛:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary "夊 + 𡕒 … two feet facing in the same direction"; one level splits it into 夕 "evening" and 㐄 "to stride" as shapes. The left foot is drawn as 夕. The story line is right.
- **般:** Shape only. Wiktionary has no type tag: "The proto-form of 盤 + 攴. The proto-form of 盤 was later corrupted into 舟, and 攴 evolved into 殳". The parser misses the line because it starts with "The proto-form of". Proposed story: "A tray, now 舟, and a hand with a stick 攴, now 殳."
- **菐:** Pattern "two readings that the build does not mark contested". Wiktionary: "According to Shuowen … semantic 丵 + phonetic 廾. For a more recent view, see … 僕". Neither part has strokes, and 业 "business" yè shows as a shape (look-alike, as 业 in batch 2).
- **萧:** No source: Wiktionary redirects 萧 to 蕭, which has no text. The roles come from Make Me a Hanzi ("phonetic 艹, semantic 肃"), so 艹 shows "sound" with cǎo, far from xiāo. Same in 蕭.
- **葬:** Pattern "a named part with no strokes turns the other parts into shapes". Wiktionary: "茻 (“grass”) + 死 (“dead person”) … Top is now grass radical (艹), while bottom is simplified to 廾". 茻 has no strokes, so 死 shows "shape". The level story is Make Me a Hanzi. Story ready: "The dead 死 in the grass 茻, now split into 艹 and 廾."
- **蒦:** Wiktionary: "雈 (“owl”) + 又 (“hand”) – to catch". The tree splits 蒦 as AnimCJK does, 艹 + 隻, both shapes, with the labels "grass" and "only". The named parts 雈 and 又 are not drawn. Pattern "A look-alike name gives a shape a meaning". The story line is right.
- **蕭:** No source: Wiktionary has no text. The roles come from Make Me a Hanzi ("phonetic 艹, semantic 肅"), so 艹 shows "sound" with cǎo, far from xiāo. Same in 萧.
- **蜀:** Shape only: no origin type in any level, so the build refuses a story line. Wiktionary has no type tag, but tells the parts: "𦉶 … a large 目 (“eye”) with a short hooked stroke … The form with added 虫 (“insect”) … for the Shu place name". Needs an origins.json line once a type is decided.
- **血:** Pattern "the origin of the parent gives a part another sense": Wiktionary "一 (“drop of blood”) + 皿"; 一 shows "one". Strokes are also wrong: the drop is stroke 0 (AnimCJK 血.⿱丿1皿5), but 一 takes stroke 5, the bottom of 皿, and stroke 0 is unexplained. A definition such as "血⿱一1皿5" may fix the strokes; not tried.
- **西:** No origin type: Wiktionary has no liushu. It gives "The open-topped form has been interpreted as a bird's nest" and "The later closed-topped form may be related to 囟". The node shows the type pictographic and the Make Me a Hanzi story ("A bird settling into its nest, representing sunset"). Story ready: "Early forms show a bird's nest; the later form may be 囟." See the pattern "no Wiktionary type".
- **詹:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary "言 + 八 (“breath coming from the mouth; divide”) + 厃 (“danger”)". The Japanese set draws 八 as 儿 and shows "person or child"; the other level shows 八 "eight or divide", not "breath". The story line is right.
- **貇:** No source: Wiktionary has no text and redirects to 懇 and 貌 (懇: "phonetic 貇 + semantic 心"). The type and roles come from Make Me a Hanzi ("A badger's 豸 teeth 艮; 艮 also provides the pronunciation").
- **責:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary "phonetic 朿 + semantic 貝 (“cowry; money”) … Top component now resembles 生". The part is drawn as 龶 and shows "grow" with the pinyin cì. Story ready: "Money 貝 owed as a tax or debt; 朿 gave the sound."
- **買:** Pattern "two readings that the build does not mark contested": Wiktionary gives "Ideogrammic compound: 网 (“net”) + 貝" first, then "Baxter and Sagart (2014) consider it … phonetic 羅 + semantic 貝". The tree takes the second reading only (罒 sound luō).
- **賈:** Pattern "a part drawn as another form keeps the label of the drawn form". Wiktionary: "phonetic 襾 + semantic 貝 (“shellfish”)". The sound part is drawn as 覀 and shows xī, not the reading of 襾. Story ready: "Shells 貝 for trade; 襾 gave the old sound."
- **賓:** Pattern "a named part with no strokes turns the other parts into shapes": Wiktionary "phonetic 𡧍 + semantic 貝"; 𡧍 has no strokes, so 貝 is a shape, and 㝉 shows its long label (pattern "a look-alike name", entry 㝉).
- **賣:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary: "Originally 𧷓 … semantic 出 + phonetic 買 … 出 … was eventually reduced to the etymologically unrelated 士". 士 shows "scholar". Proposed story: "From 𧷓: going out 出 to sell, 出 now 士; 買 gives the sound."
- **賴:** Pattern "a named part with no strokes turns the other parts into shapes". Wiktionary: "phonetic 剌 + semantic 貝 (“cowry”) – to profit". 剌 has no strokes (drawn as 束 and 刀), so 貝 shows "shape". Story ready: "Cowries 貝 for profit; 剌, split into 束 and 刀, gave the sound."
- **责:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary for 責: "phonetic 朿 + semantic 貝 … Top component now resembles 生". 龶 shows "grow" with the role empty. Proposed story: "Simplified from 責: 贝 replaces 貝; the top was 朿, the sound."
- **赤:** Pattern "a named part with no strokes turns the other parts into shapes": Wiktionary "大 (“person, big”) + 火 (“fire”) … The man on top is simplified as 土"; one level shows 土 "earth" and 八 as shapes. The current story (Make Me a Hanzi, "cheeks are burning") has no support. Story ready: "A person 大, now 土, by a fire 火: the colour of fire."
- **赫:** Pattern "the parser misses parts named in prose" (as 从). Wiktionary: "Duplication of 赤 (“red”), with 赤 acting as the phonetic component" (gap "no parts"). Both 赤 show "shape". Story ready: "Red 赤 doubled for bright; 赤 also gave the sound."
- **軍:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary "semantic 車 (“chariot”) + phonetic 勹 … not 勹, but the original form of 螾". The part is drawn as 冖 and shows "cover" with the pinyin bāo. Wiktionary also gives the Shuowen reading 車 + 勹 (“to surround”), so the node is contested too.
- **辡:** Shape only. Wiktionary has no type tag, and its first line is a fragment ("hence two chisels or knives to mark prisoners"). The second line, "Duplication of 辛", would give a compound of two 辛. Proposed story: "Two chisels 辛: two prisoners accusing each other."
- **遀:** A redirect names a character that holds the node (as 佥 in batch 2): Wiktionary redirects 遀 to 隋 and 隨, and the build gives it the origin "隓 + 肉" (gap "no strokes"). One level is a shape, the other shows shapes under pictophonetic. No source for the own origin of 遀.
- **遣:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary: "two 又 (“hand”) … + 𠂤 (“army”) … The 辵 component was later added". The tree shows 𠀐 (no label), 㠯 "mound" and 辶, all shapes. Proposed story: "Two hands 又 sending out an army 𠂤; 辶 was added later."
- **那:** Pattern "a look-alike name gives a shape a meaning": see entry 那: 丑 "ugly" chǒu is a shape; Wiktionary "phonetic 冄 + semantic 邑".
- **鄉:** Pattern "a named part with no strokes turns the other parts into shapes": Wiktionary "𠨍 (“two people facing each other”) + 皀 (“food vessel”) … The right half is unrelated to 郎"; 乡 and 郎 "young man" are shapes. Story ready: "Two people facing over a food vessel 皀: a feast."
- **酋:** Pattern "the origin of the parent gives a part another sense": Wiktionary "Some exposed liquid (八) above an alcohol vessel (酉)"; 八 shows "eight or divide". The current story (Make Me a Hanzi, "A feathered crown") has no support. Story ready: "Liquid 八 above a wine jar 酉."
- **隆:** Pattern "a named part with no strokes turns the other parts into shapes". Wiktionary: "phonetic 降 + semantic 生, with 𡕒 later dropped". 降 has no strokes, so 生 shows "shape". Story ready: "Growth 生 for high; 降 gave the sound, with 𡕒 dropped."
- **隺:** Shape only. No Wiktionary text; Make Me a Hanzi alone: "A bird 隹 flying close to the ceiling 冖". One level has no pinyin.
- **頻:** Pattern "the parser misses parts named in prose" (as 从). Wiktionary: "Originally 瀕 … a person 頁 near the water's edge 涉 … The water component 氵 was removed" (gap "no parts"). 頁 and 步 (涉 without 氵) show "shape". The story line is right.
- **養:** Pattern "wrong pinyin reading". Wiktionary: "phonetic 羊 (“sheep”) + semantic 食 (“to feed”)". The sound part is drawn as 𦍌 and shows rèn, not yáng (gap "sound far yǎng vs rèn"). Same in 羕. Story ready: "Food 食 to feed; 羊 gave the sound."
- **𠀃:** No source: no Wiktionary text and no Make Me a Hanzi entry. The story "A small stool or low table, seen from the side" and the label "frame" have no support. The node is a shape in all 5 trees (值 植 殖).
- **𠃍:** Shape only: no origin type in any level, so the build refuses a story line. No Wiktionary and no Make Me a Hanzi entry; one stroke, a shape in 候 兜 慶.
- **𠬶:** Shape only. No Wiktionary text and no Make Me a Hanzi entry. One level has no pinyin.
- **𡨄:** Pattern "wrong pinyin reading": the level of 寨 shows xià (the reading of 罅, a redirect), but 寨 is zhài ("phonetic 𡨄"). The 賽 level shows sāi. The story line is right.
- **𡱒:** A redirect names a character that holds the node (as 佥 and 遀): Wiktionary redirects 𡱒 to 臀 and 殿, and the build gives it the origin "⺼ + 殿" of 臀. No Make Me a Hanzi entry. No source for the own origin.
- **𢀖:** Shape only: no origin type in any level, so the build refuses a story line. Wiktionary: "One of the 54 simplified radical components listed in the 1956 … Scheme". The text does not name 巠. The label "streams running underground" is long (rule 13).
- **𢆉:** Shape only. No Wiktionary text and no Make Me a Hanzi entry; a shape in all 3 trees (倖).
- **𤴓:** Pattern "a part drawn as another form keeps the label of the drawn form": Wiktionary for 正: "phonetic 丁 + semantic 止 … reduce 丁 to a horizontal stroke". The tree shows 一 "one" as the sound part, with the pinyin dīng of 丁.
- **𦥯:** Shape only. Wiktionary has no type tag: "a pair of hands manipulating either some bamboo slips or some Achillea branches, hence … "learning"". The line names no part with "+", so the build gives no origin. Proposed story: "Two hands 𦥑 handling counting sticks 爻: to learn."
- **𫠣:** No source: Wiktionary has no text and Make Me a Hanzi has no entry. The story "A bound 束 package" has no support, one part has no character (strokes 0-2), and 八 is a meaning part "eight or divide". 𫠣 is the simplified form of 柬 in 拣; see the batch 2 flag of 柬.
- **𫶧:** Shape only: no origin type, no Wiktionary entry and no Make Me a Hanzi entry. It shows the label "river" as a meaning part in 荒 (4 trees) with no source.

### Batch 2 flags (#618)

The 93 nodes that batch 2 flagged, with the doubt of each. The patterns
above give the causes that repeat.

- **⺈:** Pattern "a written-for part keeps the label and story of its drawn form": its only use is 厃, where Wiktionary names 人 ("人 (“person”) + 厂 (“cliff”)"), but it shows "knife top". No source gives ⺈ an origin.
- **⺕:** No source. The label "grasping hand" (meaning part in 秉) disagrees with the story "Side form of 彐. A head-on view of a snout". The form group 彐⺕𫜹 joins a hand and a snout: two origins.
- **⺤:** Pattern "a written-for part keeps the label and story of its drawn form": in 搖 (through 䍃) it is written for 肉 ("phonetic 肉 … the top component was stylized into the unrelated 爪") and shows "claw", ròu. No source gives ⺤ its own origin.
- **㐄:** No source (empty Wiktionary text, no Make Me a Hanzi entry). The label "to stride" has no support; 㐄 is a shape in all 11 trees (偉 傑 圍).
- **㔾:** Pattern "a written-for part keeps the label and story of its drawn form": in 氾 and 犯 it is written for 𢎘 (sound) and shows "kneeling person", xiān. Wiktionary has no text for 㔾.
- **㕣:** Pattern P2. Wiktionary: "valley 口 in between two mountain walls represented by near-parallel lines 八". The parts show 口 "mouth" and 八 "eight or divide". The story line is right; the labels are not.
- **㝉:** Shape in 賓, 濱, 繽 with the label "space between the throne and the retiring room behind it" (too long, rule 12). Sound in 贮 ("宁 → 㝉"; CC-CEDICT 宁 "to store"). Suggest the label "store" and the story "A form of 宁, used in 贮." The shape use is the pattern "A shape name given a meaning".
- **㠯:** Pattern "a written-for part keeps the label and story of its drawn form": each use (館, 遣) is written for 𠂤 and shows the contested 㠯 node with "mound". Wiktionary for 㠯 is "Uncertain" (巳 turned, or a plow); the story of 𠂤 would fit these trees.
- **䍃:** Pattern P1. Wiktionary: "phonetic 肉 + semantic 缶. In the simplified version, the top component was stylized into the unrelated 爪". The tree gives ⺤ the pinyin of 肉 (ròu) but the label "claw". Proposed story: "A jar 缶; the top was once 肉, which gave the sound."
- **䒑:** No source (no Wiktionary text, no Make Me a Hanzi entry). The story "Grass sprouting" has no support, and 䒑 is a shape in all 12 trees (善 前 剪). The label "horns and line" is a shape name. Does a pure shape node get a story at all?
- **丑:** Pattern "A shape name given a meaning" (breakdown-issues.md): the node has a shape level in 那 and 哪 (AnimCJK names those strokes 丑), with "ugly", chǒu (breakdown-issues.md, entry 那). The own story can be: a hand with claws, borrowed for an earthly branch (Wiktionary).
- **业:** Story "A hill" comes from the Wiktionary redirect of 业 to 丘 and 北; the label is "business" (業). 业 stands for the 丘 form in 虚/墟 (meaning in 墟), for simplified 業, and as a shape in 對. Wiktionary 业 has no text, and no source names the origin in each tree. Needs a two-origin label and story (rule 14), once checked. Proposed label "hill or trade".
- **丰:** Wiktionary for 丰 has no text (it redirects to 丯, which has no entry). Wiktionary for 豐 calls 丰 "plants" in a pot. Make Me a Hanzi gives "An ear of grass" with no support. No source for an origin.
- **丷:** No source gives an origin: Wiktionary has no text, Make Me a Hanzi gives only "kwukyel". The label "two horns" has no source; CC-CEDICT calls it the "eight" component. The pinyin "ha" matches neither CC-CEDICT reading (ba1, xx5).
- **乂:** Pattern "a hedge after the type in a line with no colon": Wiktionary: "Pictogram (象形) — a tool similar to a knife (Li Xueqin, 2012), perhaps a sickle". "perhaps" hedges which tool, not the type, but the node shows "contested" with no story.
- **乚:** Pattern "a written-for part keeps the label and story of its drawn form": Wiktionary redirects 乚 to 乙 and 隱. In 孔 it is written for 丿, in 扎 and 札 for 乙 (sound), and shows "bent hook". The story "A swallow" is Make Me a Hanzi.
- **乛:** A shape with no origin type: the build shows no story for it, so the story line was refused. Open question for the maintainer: does a shape-only node get a story? Proposed line: One stroke: a line across that turns down.
- **亏:** Pattern "a written-for part keeps the label and story of its drawn form": Wiktionary redirects 亏 to 虧 and 于. In 夸 it is written for 于 and in 咢 for 屰 (sound), and shows "to lose". No type, no story.
- **亲:** In 新 the part 亲 is not "relative" (親): Wiktionary for 新 gives "phonetic 辛 + semantic 斤 … A semantic 木 was later added … which merged with the 辛". The build matches 亲 and shows "relative" with pinyin xīn. 亲 has no Wiktionary origin of its own (redirects 親, 辛). Same pattern as 吕, 执, 关, 兰, 电.
- **亽:** Pattern "a part drawn as another form keeps the label of the drawn form". 亽 is only in 令 (14 trees), where Wiktionary names 亼, "an open mouth". Its label "roof and dot" is a shape name. Fix with the pattern, not with an inOrigin line.
- **从:** Wiktionary: "a person (人) walking with another person in the same direction – to follow". The parser does not read this line as two parts (gap "no parts"), so the node is fused and both 人 show the role "shape", not "meaning". origins.json cannot help, because Wiktionary has a type tag. A build correction of the parser is needed.
- **付:** Pattern "a part with no strokes turns the reading into shapes": Wiktionary gives "亻 (“person”) + 又 (“hand”) or … 亻 + 寸 (“hand”)". The build reads 亻 + 又 + 寸, cannot draw 又 (gap "no strokes"), and gives 亻 and 寸 the role shape. Both should be meaning parts.
- **令:** Pattern "a part drawn as another form keeps the label of the drawn form". Wiktionary: "亼 + 卩. The upper part is an open mouth to convey the idea of giving orders, while the bottom part is a kneeling man". The parts show 亽 "roof and dot" and 龴 "corner top". Story ready: "A mouth 亼 giving orders to a kneeling person 卩."
- **佥:** The origin is wrong: Wiktionary has no text for 佥 and redirects it to 簽 and 籤, so the build gives 佥 the origin of 簽 ("semantic 竹 + phonetic 僉"), and origin-gaps.md lists "no strokes 竹 + 僉". 佥 is the simplified form of 僉 (Wiktionary for 僉: "亼 + 兄 written twice … people answering to a call together"). The redirect names a character that holds 佥, not its traditional form; builtFrom misses it because 簽 holds 僉, not 佥.
- **俞:** Pattern "A shape name given a meaning" (breakdown-issues.md): AnimCJK splits 俞 into 亼 "gather" and 刖 "cut off", yuè, as shapes. Wiktionary: "舟 … + a \"↑\"-like element … Unrelated to 前, 刖". The shape parts show meanings and pinyin that Wiktionary rejects.
- **兀:** No origin source: Wiktionary has only the definition "; “to cut off the feet”" and redirects to 尢. Make Me a Hanzi ("Cutting 一 off the feet 儿") is evidence only. The label "bald" fits 堯 (Wiktionary: "semantic 兀 (“towering and bald”)"; the oracle form is "a kneeling man stylized as 兀"), which gives all 14 trees.
- **先:** Pattern "a part drawn as another form keeps the label of the drawn form". Wiktionary: "止 (“foot”) + 儿 (“person”) – to go forward". The build draws 止 as 𠂒 and shows 𠂒 with the label "ox" (𠂒 redirects to 牛 in Wiktionary). Story ready: "A foot 止 ahead of a person 儿: to go first."
- **兌:** Pattern "a part with no strokes turns the reading into shapes": Wiktionary gives "八 (“speech; breath”) + 口 (“mouth”) + 人 (“person”)". The build cannot draw 㕣 (gap "no strokes"), so 八 and 兄 are shapes, typed pictophonetic, with no story.
- **公:** Disputed origin read as a picture. Wiktionary gives the Han Feizi reading (八 = 背 + 厶 = 私) and says "This is disputed in modern times by Gao Hongjin" (八 = 分). The build types it pictographic with two meaning parts, and the story "The opposite 八 of private 厶" takes one side (rule 5). Needs a contested type, for example in origins.json.
- **兰:** Two origins: Wiktionary "From the cursive script of 藍 … simplified form of 蘭", but in 拦, 栏, 烂 "闌 → 兰". The label "orchid" shows where the part is 闌. Same pattern as 执, 关, 电.
- **关:** Two origins: Wiktionary "Simplified from 関", but in 联 "𢇇 → 关", in 郑 "奠 → 关", and in 送 the part is 灷 ("phonetic 灷"). The label "close" shows in 送 (role sound) and 联. Same pattern as 执, 兰, 电.
- **冋:** Only a shape in 喬, 僑, 嬌, where it shows "wilds" and jiōng. In 喬 the lower part is 高 (Wiktionary: "a differentiated form of 高"). Story ready if the node stays: "An old form of 冂 with a mouth 口 inside." (Wiktionary: "An ancient variant of 冂, with a mouth 口 inside"). Pattern "A shape name given a meaning".
- **出:** Pattern "a written-for part keeps the label and story of its drawn form": 屮 is written for 止 and shows "sprout". Wiktionary: "止 (“foot”) + 凵 (“cave”) … Shuowen mistakenly interprets the character as a pictogram of a plant (屮)". The story "A sprout 屮 growing out of a container" is that mistaken reading. 出 is also written for 楚 in 础 and shows "go out".
- **卉:** No Wiktionary text and no other source. Make Me a Hanzi ("Ten 十 types of grass") reads the modern shape. Shape in 奔, sound in 噴.
- **卜:** Pinyin: the word 卜 shows "bo", the reading of 卜 as the simplified 蔔 (radish). CC-CEDICT gives 卜 bǔ "to divine", which matches the label "divination". The same reading makes origin-gaps.md report "sound far" in 仆 扑 朴 赴 ("pú vs bo"). Story ready: "Perhaps a crack in an oracle bone, read in divination." (Wiktionary: "Perhaps a pictogram of a crack in an oracle bone").
- **厃:** Pattern "a written-for part keeps the label and story of its drawn form": ⺈ is written for 人 (Wiktionary: "人 (“person”) + 厂 (“cliff”)") and shows "knife top". The story is right.
- **句:** Pattern "a written-for part keeps the label and story of its drawn form": 勹 is written for 丩 and shows "wrap", bāo. Wiktionary: "semantic 丩 (“to entangle”) + phonetic 口 … The 丩 component … now resembles the unrelated 勹."
- **可:** Pattern "a part drawn as another form keeps the label of the drawn form". Wiktionary: "semantic 口 + phonetic 丂 … with a reference to exhaled air". The sound part shows 丁 "nail" with the pinyin kǎo of 丂. labels.json gives 丂 "breath". Story ready: "A mouth 口, perhaps for singing; 丂 gave the sound."
- **台:** Pattern "a written-for part keeps the label and story of its drawn form": 厶 is written for 㠯 (Wiktionary: "phonetic 㠯 + semantic 口") and shows "private", yǐ.
- **吕:** Label "spine" is the sense of 膂 (Wiktionary redirects 吕 to 旅 and 膂), and the shown story is the 旅 story. In every tree (侣, 宫, 营) 吕 stands for 呂: Wiktionary for 营 "呂 → 吕". Fix: drop the "spine" override so 吕 takes the label of 呂, with the story "Simplified from 呂". Same cause as 亲, 执, 关, 兰, 电.
- **呑:** Only a shape in the top of 喬 (and 僑, 嬌), but it shows "to swallow" and tūn. Wiktionary for 喬: "a differentiated form of 高 … with a differentiating marker … 夭". Pattern "A shape name given a meaning".
- **喬:** Its parts 呑 ("to swallow") and 冋 ("wilds") are shapes with meanings; Wiktionary: "a differentiated form of 高 … with a differentiating marker, which was variously a stroke, 屮, 止, 力, 九, or 夭". Story ready: "高 with a mark on top, such as 夭, to tell it apart." Pattern "A shape name given a meaning".
- **因:** Pattern P2. Wiktionary: "囗 (“sheet”) + 大 (“person”) – man on a mattress". The parts show 囗 "enclosure" and 大 "big". 大 as a person is likely a form with two origins in many parents (rules 13 and 14). The story line is right.
- **囱:** No Wiktionary entry. Make Me a Hanzi: "A fire 夂 burning and giving off smoke", but the tree labels 夂 "foot" as a shape. No source for the origin.
- **圥:** No Wiktionary entry and no Make Me a Hanzi origin. Label "mushroom" (Unicode sense); the node is the sound in 睦 (via 坴) and a shape in 稜. One level splits it into 土 and 儿 as shapes. No source for a story.
- **壬:** Pattern "a written-for part keeps the label and story of its drawn form": in 廷 (8 trees) it is written for 𡈼 (sound) and shows "carry". The own origin is contested (Wiktionary: "The original meaning is uncertain").
- **壴:** Pattern "a written-for part keeps the label and story of its drawn form": in 尌 it is written for 木 (meaning) and shows "drum".
- **夬:** Pattern "a written-for part keeps the label and story of its drawn form": in 吳 it is written for 夨 (meaning) and shows "decide" and the thumb ring story.
- **夾:** Stroke check: in the 挾 level (strokes 3-9) 大 gets the top bar and the right small 人, and 从 gets the long strokes and the left 人 (picture 593e-1). The 頰 level is right. Story ready: "A person 大 with two people 人 at the sides." Needs a stroke fix for the 挾 set; the cause is not clear.
- **屮:** Pattern "a written-for part keeps the label and story of its drawn form": its use in 出 (and 倔 through 出) is written for 止 and shows "sprout". Wiktionary for 出: "止 (“foot”) + 凵 … Shuowen mistakenly interprets the character as a pictogram of a plant (屮)".
- **己:** Pattern "a written-for part keeps the label and story of its drawn form": the parent origin names another form drawn as 己. 配: Wiktionary "酉 (“alcohol vessel”) + 卩 (“kneeling person”)", but the part shows "self". 改 and 起: Wiktionary names "phonetic 巳", so the part reads sì under the label "self". For 改, Wiktionary adds "the phonetic component has been changed to 己", so jǐ is right there.
- **布:** Pattern P1. Wiktionary: "phonetic 父 + semantic 巾". The tree draws 𠂇 as the sound part with the pinyin of 父 (fù) but the label of 𠂇 ("hand"). Proposed story: "Cloth 巾 for fabric; the top 𠂇 is a reduced 父, for the sound."
- **平:** Pattern "a written-for part keeps the label and story of its drawn form": in 秤 it is written for 爯 (sound) and shows "level". The own origin is contested (Wiktionary: "Uncertain. Various explanations include").
- **开:** Two origins (rule 14): Wiktionary "干 + 干 (“trunk”). Two trunks are of the same height", "Also Simplified from 開 (門 → ∅)", and "As a component … derives from 井 (such as in 刑, 型) or from 幵 (研, 形)". The levels disagree: one level splits 开 into 干 (strokes 0 1 3) + 丿 (stroke 2, role meaning), so the second 干 is not drawn; another level splits it into 一 + 廾 (the 開 reading) under the story "Two trunks 干". The 干 + 丿 split is a build fault. Story ready: "Two trunks 干 side by side; also simplified from 開, with 門 dropped."
- **彐:** Pattern "a written-for part keeps the label and story of its drawn form": in 雪 it is written for 彗 (sound) and shows "grasping hand". The node also has two origins: Wiktionary "A variant of 彑 (\"pig snout\"). But in many characters … it depicts a hand", and the story "A head-on view of a snout" tells only one.
- **才:** Pattern "a written-for part keeps the label and story of its drawn form": in 閉 and 闭 it is written for 材 (meaning) and shows "talent" and the peg story.
- **执:** Two origins: simplified from 執 (Wiktionary 垫, 挚: "執 → 执") and from 埶 (热: "埶 → 执"; 势). The node has a level with pinyin yì but the label "hold" in every tree. Same pattern as 关, 兰, 电, 吕, 亲.
- **支:** Pattern P2. Wiktionary: "又 (“hand”) + 十 (“(half of 竹) branch of bamboo”)". The part 十 shows "ten". Proposed: inOrigin 十 in 支 "bamboo branch"; story "A hand 又 holding a bamboo branch 十, half of 竹."
- **方:** Wiktionary gives one hedged origin only: "Possibly the original character of 旁 (“side”), with its form related to 巫". Its type is empty. A story would take a hedged side, so no line until the maintainer decides.
- **昚:** Only a shape in 療, 僚, 潦 (the top of 尞), but it shows the label "to be cautious". Pattern "A shape name given a meaning" (丅). No Wiktionary text (redirects 慎).
- **朩:** Pinyin: the node shows "děng". CC-CEDICT has 朩 only as a Korean kwukyel character (pinyin xx5), and the build reads it as a side form of 木, which rule 15 gives no pinyin. Story ready: "From 木: a tree, as written at the bottom of a character."
- **林:** The node shows no type, and its parts 木 木 have the role "shape". The glyph text in wiktionary-glyphs.json starts mid-sentence ("to give the idea of multiple trees …"); its second line is "Duplication of 木 (“tree”)". The build reads only the first line, so it finds no parts. Likely a fetch fault of the glyph text (the lead clause lost). Story ready once the parts parse: "Two trees 木: a forest." An origins.json override cannot help: its hint names 木 once, so it gives one part.
- **柬:** Pattern "a written-for part keeps the label and story of its drawn form": 丷 is written for 八 (Wiktionary: "束 (“tie”) + 八 (“division, individually”)"), but shows the label "two horns" and the pinyin "ha" of 丷. The story "A bound 束 package" is from Make Me a Hanzi; a line can follow the fix.
- **正:** Pattern "a written-for part keeps the label and story of its drawn form": the sound part 丁 is drawn as 一 and shows "one" (and in a second level as 丿, "slanting stroke"). Wiktionary: "phonetic 丁 + semantic 止 … reduce 丁 to a horizontal stroke".
- **死:** Pattern P1. Wiktionary: "semantic 歹 + phonetic 尸". The tree draws 匕 as the sound part with the pinyin of 尸 (shī) but the label of 匕 ("spoon or person"). Proposed story: "Bones 歹 for death; 匕 is written for 尸, which gave the sound."
- **氺:** The side form shows the pinyin "shui", with no tone (rule 15: a side form shows no pinyin). The build gives it from the CC-CEDICT word list. Same cause as 丷 "ha" in 并, 並 and 龹 (pattern P3). Proposed story once fixed: "From 水: water, as written at the bottom of 泰 or 录." (Wiktionary for 水: "sometimes written as the variant 氺 (e.g., 泰, 录, and 黎)").
- **牛:** Pattern "a hedge after the type in a line with no colon": Wiktionary: "Pictogram (象形) of a bull's head, with two horns and two ears. Perhaps unrelated to 告". The line has no colon, so HEDGE reads "Perhaps" (about 告) as a hedge on the type, and the node shows "contested". The story "An ox's horned head" is Make Me a Hanzi; a line can follow.
- **甬:** Pattern "a written-for part keeps the label and story of its drawn form": in 涌 the part is written for 勇 (sound), but shows the label "path" of 甬. The node itself (a bronze bell) is right.
- **电:** Two origins: simplified 電 (CC-CEDICT 電 电), and a level with pinyin shēn and label "electricity" where the shape stands for 申 (掩, 淹: 奄). Wiktionary has no text for 电 (redirects 電, 申). Same pattern as 执, 关, 兰.
- **畐:** Wiktionary gives only "Pictogram (象形)." and Make Me a Hanzi gives no etymology. No source says what the picture shows, so no story.
- **疋:** Pattern "a written-for part keeps the label and story of its drawn form": in 蛋 it is written for 延 (sound, yán) but shows "foot" and the foot story.
- **系:** Pattern P2. Wiktionary: "abbreviated 手 + 糸". The top part shows 丿 "slanting stroke" in two levels and 一 "one" in a third. Proposed: label "hand" in 系 for both; story "A hand, cut to one stroke, holding threads 糸."
- **聿:** Pattern "a written-for part keeps the label and story of its drawn form": in 津 it is written for 盡 and in 肆 for 隶 (sound), and shows "brush" with the brush story.
- **臤:** No Wiktionary origin (only a redirect to 賢, where 臤 is "phonetic"). The parts and the sound role come from Make Me a Hanzi alone, whose story is folk. No source for a story.
- **苟:** In 敬, 擎, 警, 驚 the top-left shape is a look-alike, not 苟 gǒu, yet it shows "careless" and gǒu. Wiktionary for 苟: "semantic 艹 + phonetic 句 – a kind of grass". Story ready: "Grass 艹 for a kind of grass; 句 gave the old sound." Pattern "A shape name given a meaning".
- **覀:** No source for 覀 or 襾 (no Wiktionary entry for 襾). The label "cover" is doubtful in its parents: 要 (meaning; Wiktionary "a person with both hands at the waist"), 票 (shape), 賈 and 煙 (sound far: "jiǎ vs xī" in origin-gaps.md). The story "Side form of 襾" tells nothing.
- **谷:** Pattern "a written-for part keeps the label and story of its drawn form": in 容 the part is written for 公 (Wiktionary: "semantic 宀 + phonetic 公"), and in 卻 for 𧮫. The 容 level shows "valley", gōng and the valley story.
- **韋:** Pattern P2. Wiktionary: "舛 + 囗 – footsteps around an enclosure"; the footprint is 𫝀. The tree draws 口 ("mouth"), 𫝀 and 㐄 all as shapes, while the story names 囗. Proposed story: "Two feet 𫝀 㐄 walking around a walled place 口.", with 口 labelled "enclosure" in 韋.
- **龙:** Wiktionary: "Simplified from 𢅛, a variant form of 龍. 帝 is then removed, leaving 尨 … removing two of the three strokes of 彡." The build does not read this chain and falls back to Make Me a Hanzi (pictographic, "A dragon facing left"). The type should be a simplification; a fix in the build or origins.json is needed.
- **龰:** No source: Wiktionary and Make Me a Hanzi have no entry. The story "Side form of 止. A foot" is generated. A second level (shape in 聳) has no label.
- **龴:** No source has 龴 (no Wiktionary, no Make Me a Hanzi). The label "corner top" is a shape name, but the part has the role "meaning" in 鈴 (13 trees). The role and label need a source or a shape entry.
- **龶:** No source for 龶 (no Wiktionary or Make Me a Hanzi entry). The label "grow" fits 青 (Wiktionary: "the top component is reduced to 龶", from 生), but the top of 責/債 comes from 朿, and it is a shape in 艱 and 僅. A label that names the origin needs a source for each parent.
- **𠀐:** No source (empty Wiktionary text, no Make Me a Hanzi entry). The label "middle" has no support: 𠀐 is empty in 遗 (9 trees) and a shape in 遣.
- **𠂆:** Pinyin: as the sound part of 反 it shows yì. Wiktionary for 𠂆: "a variant form of 厂", and for 反: "semantic 又 + phonetic 厂". The sound should read as 厂. No committed file sets this pinyin. The story "Side form of 厂. A cliff face" is generated; a line can follow.
- **𠂉:** No source has 𠂉 (no Wiktionary, no Make Me a Hanzi). The label "lying person" has no source. In 智 it has the role "meaning", but there it is the top of 矢 (arrow), so the label is wrong there.
- **𠂒:** Pattern "a written-for part keeps the label and story of its drawn form": its only use is 先, where it is written for 止 (meaning) but shows "ox" and the ox story, typed contested. Wiktionary has no text for 𠂒.
- **𠃌:** Pattern P1. In 成 (5 trees) the stroke is the sound part with the pinyin of 丁 (dīng) but the label "turning hook". Proposed story: "A stroke that turns down into a hook; in 成 it stands for 丁."
- **𠕁:** Pattern "A shape name given a meaning" (breakdown-issues.md): 𠕁 is "a variant form of 冊" (Wiktionary), but AnimCJK splits it into 冂 and 卄, and 卄 shows "twenty", niàn. The node has no type and no story. It should likely be an atom with the origin of 冊.
- **𡗗:** No source for the label "folded hands". Wiktionary for 奉: "the original character was corrupted into 𡗗" (丰 + 廾 + 手); in 春 the same shape comes from 艸 + 屯. A shape with two origins, no story, no type.
- **𡰪:** No source: Wiktionary has no text and Make Me a Hanzi no entry. The label "end" has no reason, and the part is a shape in every tree (劈).
- **𢦏:** Pattern P1. Wiktionary: "semantic 戈 + phonetic 才". The tree draws 十 as the sound part with the pinyin of 才 (cái) but the label "ten". Proposed story: "A dagger-axe 戈 for cutting; 十 is a cut-down 才, the sound."
- **𫝀:** A shape with no origin type: the build shows no story for it, so the story line was refused. Open question for the maintainer: does a shape-only node get a story? Proposed line: A footprint, as written at the top of 韋.
- **𰀢:** A shape with no origin type: the build shows no story for it, so the story line was refused. Open question for the maintainer: does a shape-only node get a story? Proposed line: From 監: two strokes replace 臣, beside the bent person 𠂉.

### 酉 (seen in 尊)

- **Status:** fixed (#563): `definitions.json` gives 酉 as
  `酉⿻兀:1日:2兀:2日:2`. Wiktionary gives `⿴西一`, so 酉 stays in the
  Wiktionary report.
- **What looks wrong:** the inner horizontal line is treated as the bottom of
  the box, and the real bottom line is left out on its own.
- **What the build gives:**

  ```
  酉  wine jar
    西  west    strokes 0-5
      兀        0 3 4   (top line, the two inner legs)
      口        1 2 5   (sides, the inner line as its bottom)
    一          6       (the real bottom line)
  ```

- **What it should be:** 兀 laid over 日. 兀 is strokes 0 3 4, and 日 is
  strokes 1 2 5 6: the two sides, the inner line (the middle line of 日) and
  the real bottom line.
- **Cause:** AnimCJK defines 酉 as `酉.⿻西6一1` (in the hans, hant and ja
  sets). 西 has 6 strokes and 酉 has 7, so the split counts right but takes the
  wrong strokes. Make Me a Hanzi has the right split, `⿻兀日` with matches
  `[0] [1] [1] [0] [0] [1] [1]`, but the build ranks it last.
- **Affects:** every character that holds 酉, for example 酒 醒 配 醉 酸 醋
  尊 遵 酋.
- **Possible fix:** a definition of 酉 in `definitions.json`, or a rule that
  catches this kind of split for all characters. Decide at the review.

### 丅 (seen in 嚴, from 敢)

- **Status:** fixed (#563): `shapes` in `labels.json` lists 丅. A part in
  this list shows its label, "T shape", and no pinyin.
- **What looks wrong:** the two top strokes of 敢 (a horizontal and a short
  vertical) show as "below xià".
- **What the build gives:** a part 丅 with the label "below" and the pinyin
  xià.
- **What it should be:** two plain strokes with no meaning or pinyin, or a
  shape name. In the old forms of 敢 these strokes come from a hand, not
  from 下, so "below" is wrong.
- **Cause:** AnimCJK defines 敢 as `敢⿰⿱丅2耳6攵.4` (hant and ja sets). It
  uses 丅 only for the shape. `labels.json` gives 丅 the label "below", and
  the pinyin comes from its dictionary entry. Make Me a Hanzi marks the same
  strokes as unknown: `⿰⿱？耳攵`.
- **Affects:** every character that AnimCJK splits with 丅: 敢 斤 瓦 華 鬲,
  and the characters that hold them, for example 嚴 憨 新 近 所 瓶 曄 隔
  融.
- **Possible fix:** treat 丅 as a shape with no label and no pinyin. A label
  of "hand" just for 敢 would not work, because a label applies to a part
  everywhere, and it is wrong in 斤 and 華. Decide at the review.

### 獄 (found by the Wiktionary check)

- **Status:** cause known
- **What looks wrong:** the right side shows as 訧 "fault", split into 言
  and 尤 "especially".
- **What the build gives:** 犭 0-2, then 訧 3-13 (言 3-9, 尤 10-13).
- **What it should be:** 犭 + 言 + 犬. Strokes 10-13 are 犬, a second dog.
- **Cause:** only the AnimCJK ja set has 獄: `獄⿰犭.3訧11`. 訧 and 言 + 犬
  both have 11 strokes, so the split counts right. Make Me a Hanzi has
  `⿰犭⿰言犬`.
- **Affects:** 獄 and the characters that hold it.

### 那 (found by the Wiktionary check)

- **Status:** cause known
- **What looks wrong:** the left side shows as 丑 "ugly", chǒu, split into
  刀 "knife" and 二 "two".
- **What the build gives:** 丑 0-3 (刀 0 3, 二 1 2), then 阝 4-5.
- **What it should be:** a shape with no meaning. Make Me a Hanzi does not
  name the left side: `⿰⿹？？阝`.
- **Cause:** AnimCJK gives `那⿰⿻刀:1二2刀:1阝.2`. The labels name 丑 by its
  shape.
- **Affects:** 那 哪 挪 娜.

### 击 (found by the Wiktionary check)

- **Status:** cause known
- **What looks wrong:** the top shows as 扌 "hand", shǒu.
- **What the build gives:** 扌 0-2, then 凵 3-4.
- **What it should be:** 击 is the simplified form of 擊, and it holds no
  hand. Wiktionary gives `⿻二山`. Make Me a Hanzi does not name the top:
  `⿱？凵`.
- **Cause:** AnimCJK gives `击⿶扌3凵.2`. It names the strokes by the shape
  of 扌.
- **Affects:** 击 and the characters that hold it.

### 我 (found by the Wiktionary check)

- **Status:** cause known
- **What looks wrong:** the left side shows as 千 "thousand", qiān.
- **What the build gives:** 千 0 2 3, then 戈 1 4 5 6.
- **What it should be:** a hand holding a weapon. Make Me a Hanzi gives
  `⿰扌戈`.
- **Cause:** AnimCJK gives `我⿻千:1戈.:1千:2戈.:3`. It names the strokes by
  the shape of 千.
- **Affects:** 我 and the characters that hold it, for example 俄 饿 鹅 哦
  義 議.

### 皮 (found by the Wiktionary check)

- **Status:** cause known
- **What looks wrong:** the top shows as 厂 "cliff", chǎng.
- **What the build gives:** 厂 0-1, 丨 2, 又 3-4.
- **What it should be:** a shape with no meaning. Make Me a Hanzi does not
  name it: `⿸？攴`.
- **Cause:** AnimCJK gives `皮.⿻厂2⿱丨1又2`. It names the strokes by the
  shape of 厂.
- **Affects:** 皮 and the characters that hold it, for example 波 被 破 披
  疲 坡.
- **Note:** a fix in `shapes` is not correct for 厂, 扌 or 千, because these
  parts have their meaning in other characters. A fix for this pattern
  must apply to one split, not to a part everywhere.
