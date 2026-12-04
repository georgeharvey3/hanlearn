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
  那, 击, 我, 皮.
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
  by batch 2. Flagged: 付 (又), 兌 (㕣).
- **Wrong pinyin reading.** Found by batch 2. 子 shows "zi", 卜 shows "bo",
  朩 shows "děng", and side forms show toneless pinyin from the word list
  (氺 "shui", 丷 "ha"). Rule 16 says a side form shows no pinyin.
- **Open questions for the maintainer.** (1) A node with competing theories
  (言 凶 司 告 乃 乙 兆 永) has a story that names each theory and takes no
  side. The `about` line of `stories.json` says "A hedged origin gets no
  line". (2) A shape with no origin type (乛 𫝀 𰀢 䒑) gets no story from
  the build. Should it have one?

## Entries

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
