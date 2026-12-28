# Origin gaps

`npm run build:dict` writes this file. Do not edit it.

Each row is one gap of the origin data. The rows that touch the most HSK
characters come first. No gap fails the build. The gap types:

- **no strokes**: A part of the origin matches no strokes. The character is an atom.
- **too few strokes**: The parts of the origin hold too few of the strokes. The character is an atom.
- **no parts**: Wiktionary gives a compound but names its parts in words, not with "+". The character is an atom.
- **sound far**: The sound part shares neither its initial nor its final with the character.
- **no story**: Wiktionary and Make Me a Hanzi do not agree on the type, and stories.json has no line. Add one.
- **simplification**: The "Simplified from" note of Wiktionary does not parse. Its replaced parts show as "Not explained".

Gaps: 1263.

| HSK characters | Gap | Character | Part | Detail | Characters |
| --- | --- | --- | --- | --- | --- |
| 18 | no parts | 吉 |  | Ideogrammic compound (會意 /会意) – originally 圭 and 口 in the oracle bone script. Th | 吉 喆 拮 撷 擷 桔 洁 秸 結 纈 结 缬 +6 |
| 15 | too few strokes | 票 |  | 0/11 strokes | 剽 嘌 嫖 標 漂 瓢 瞟 票 縹 缥 膘 鏢 +3 |
| 15 | sound far | 奇 | 可 | qí vs kě | 倚 埼 奇 寄 崎 旖 椅 漪 犄 琦 畸 綺 +3 |
| 15 | sound far | 曷 | 匃 | hé vs gài | 喝 噶 揭 歇 渴 竭 羯 葛 蝎 蠍 褐 謁 +3 |
| 13 | too few strokes | 齒 |  | 4/15 strokes | 嚙 齒 齙 齜 齟 齡 齦 齧 齪 齬 齲 齶 +1 |
| 13 | no parts | 天 |  | Oracle bone script: a frontal standing man (大) with four head variants: | 俣 吞 吴 天 娱 昊 添 舔 虞 蚕 蜈 誤 +1 |
| 13 | sound far | 反 | 𠂆 | fǎn vs yì | 反 叛 坂 扳 板 版 皈 贩 返 钣 阪 飯 +1 |
| 12 | no parts | 兼 |  | Ideogrammic compound (會意 /会意): Hand 又 (as in 肀) holding two grain stalks 禾. Comp | 兼 嫌 廉 搛 歉 簾 謙 谦 賺 赚 鐮 镰 |
| 11 | no parts | 卒 |  | There were 5 forms of 卒 in Shang oracle bone script (Qiu, 1990; Xuan, 2012): | 卒 啐 悴 淬 猝 瘁 碎 粹 翠 萃 醉 |
| 11 | no parts | 戋 |  | Simplified from 戔 | 栈 残 浅 溅 盏 笺 线 贱 践 钱 饯 |
| 11 | sound far | 安 | 女 | ān vs nǚ | 安 按 晏 案 桉 氨 胺 銨 铵 鞍 鼹 |
| 11 | simplification | 乡 |  | Simplified from 鄉 (elimination of 郎) | 乡 嚮 壅 擁 甕 臃 鄉 雍 響 飨 饗 |
| 10 | no parts | 戔 |  | He Linyi: Ideogrammic compound (會意 /会意) (OC *zlaːn): two 戈 (“spear”) facing each | 棧 殘 淺 濺 盞 箋 賤 踐 錢 餞 |
| 9 | no parts | 堇 |  | Ideogrammic compound (會意 /会意) — a person (大) being burned in a sacrificial cerem | 僅 勤 堇 瑾 艱 覲 觐 謹 谨 |
| 9 | no parts | 多 |  | Ideogrammic compound (會意 /会意) – two pieces of meat (肉). In the bronze script, 肉  | 侈 哆 嗲 多 够 夠 夥 爹 移 |
| 9 | sound far | 委 | 禾 | wěi vs hé | 倭 委 巍 痿 矮 萎 諉 诿 魏 |
| 9 | sound far | 留 | 卯 | liú vs mǎo | 榴 溜 留 瘤 遛 餾 馏 騮 骝 |
| 9 | sound far | 賓 | 𡧍 | bīn vs miàn | 嬪 擯 檳 殯 濱 繽 賓 髕 鬢 |
| 8 | no parts | 化 |  | Ideogrammic compound (會意 /会意) of two 人 (“person”), one upright (亻) and one upsid | 化 华 花 訛 讹 貨 货 靴 |
| 8 | no parts | 卓 |  | Ideogrammic compound (會意 /会意) of a child (子) with a type of flag (ㅏ) on their he | 倬 卓 悼 掉 淖 綽 绰 罩 |
| 8 | no parts | 复 |  | Ideogrammic compound (會意 /会意). | 复 復 愎 腹 蝮 複 覆 馥 |
| 8 | no parts | 章 |  | Ideogrammic compound (會意 /会意): A chisel 辛 piercing a piece of untreated jade in  | 嶂 彰 樟 獐 瘴 章 蟑 障 |
| 8 | sound far | 宛 | 夗 | wǎn vs yuàn | 剜 婉 宛 惋 碗 腕 蜿 豌 |
| 8 | sound far | 番 | 釆 | fān vs biàn | 幡 播 潘 番 翻 蕃 藩 蟠 |
| 8 | sound far | 闌 | 柬 | lán vs jiǎn | 攔 斕 欄 瀾 爛 蘭 鑭 闌 |
| 7 | no parts | 介 |  | Ideogrammic compound (會意 /会意): 人 (“person”) + two marks encompassing, indicating | 介 价 尬 界 疥 芥 阶 |
| 7 | sound far | 匡 | 王 | kuāng vs wáng | 匡 哐 框 眶 筐 誆 诓 |
| 7 | sound far | 太 | 大 | tài vs dà | 呔 太 汰 肽 酞 鈦 钛 |
| 7 | sound far | 宣 | 亘 | xuān vs gèn | 喧 宣 暄 楦 渲 煊 萱 |
| 7 | sound far | 皇 | 王 | huáng vs wáng | 凰 徨 惶 煌 皇 蝗 鳇 |
| 7 | sound far | 肙 | 口 | yuàn vs kǒu | 娟 捐 涓 絹 绢 鵑 鹃 |
| 7 | simplification | 产 |  | Simplified from 産 (a variant of 產) by removing 生. | 产 剷 彦 谚 鏟 铲 颜 |
| 6 | no parts | 冓 |  | Ideogrammic compound (會意 /会意) – two fish (魚) with their mouths facing each other | 媾 構 溝 篝 講 購 |
| 6 | no parts | 敢 |  | ideogrammic compound (會意 /会意): a hand (又) using a capturing tool (𰅱) to hunt a  | 儼 嚴 憨 敢 橄 瞰 |
| 6 | no parts | 曹 |  | Originally 㯥 (cáo), an ideogrammic compound (會意 /会意): two bundles 東. The origina | 嘈 曹 槽 漕 糟 遭 |
| 6 | sound far | 㒸 | 豕 | suì vs shǐ | 墜 燧 遂 邃 隊 隧 |
| 6 | sound far | 代 | 弋 | dài vs yì | 代 岱 袋 貸 贷 黛 |
| 6 | sound far | 敄 | 矛 | wù vs máo | 務 霧 騖 骛 鶩 鹜 |
| 6 | sound far | 甾 | 巛 | zāi vs chuān | 甾 辎 錙 锱 鯔 鲻 |
| 6 | sound far | 荅 | 合 | dā vs hé | 剳 嗒 塔 搭 瘩 褡 |
| 6 | sound far | 路 | 各 | lù vs gè | 潞 璐 路 露 鷺 鹭 |
| 5 | too few strokes | 累 |  | 0/11 strokes | 摞 累 螺 騾 骡 |
| 5 | no parts | 丽 |  | Ideogrammic compound (會意 /会意) - Two people. Current form resembles the upper par | 丽 俪 骊 鲡 鹂 |
| 5 | no parts | 北 |  | Ideogrammic compound (會意 /会意) – two men back to back. Originally meaning “back”; | 冀 北 背 驥 骥 |
| 5 | no parts | 猒 |  | In bronze inscriptions, ideogrammic compound (會意 /会意): a dog 犬 eating 口 (“mouth” | 厭 壓 懨 饜 魘 |
| 5 | sound far | 君 | 尹 | jūn vs yǐn | 君 窘 群 裙 郡 |
| 5 | sound far | 完 | 元 | wán vs yuán | 完 浣 烷 莞 院 |
| 5 | sound far | 星 | 生 | xīng vs shēng | 惺 星 猩 腥 醒 |
| 5 | sound far | 臤 | 臣 | qiān vs chén | 堅 緊 腎 賢 鰹 |
| 5 | sound far | 邦 | 丰 | bāng vs fēng | 帮 梆 綁 绑 邦 |
| 5 | sound far | 阿 | 可 | ā vs kě | 啊 婀 錒 锕 阿 |
| 4 | too few strokes | 宿 |  | 5/11 strokes | 宿 縮 缩 蓿 |
| 4 | too few strokes | 熏 |  | 4/14 strokes | 熏 燻 薰 醺 |
| 4 | no parts | 奏 |  | Ideogrammic compound (會意 /会意): two hands (廾) holding an object, perhaps a musica | 凑 奏 揍 湊 |
| 4 | no parts | 用 |  | Phono-semantic compound (形聲 /形声): formed by adding a handle to 同 (OC *lˤoŋ). | 佣 拥 用 甭 |
| 4 | sound far | 丕 | 不 | pī vs bù | 丕 呸 坯 胚 |
| 4 | sound far | 匀 | 勹 | yún vs bāo | 匀 均 鈞 钧 |
| 4 | sound far | 厓 | 圭 | yá vs guī | 崖 捱 涯 睚 |
| 4 | sound far | 壯 | 爿 | zhuàng vs qiáng | 壯 奘 莊 裝 |
| 4 | sound far | 宅 | 乇 | zhái vs tuō | 咤 宅 詫 诧 |
| 4 | sound far | 察 | 祭 | chá vs jì | 嚓 察 擦 檫 |
| 4 | sound far | 巟 | 亡 | huāng vs wáng | 慌 荒 謊 谎 |
| 4 | sound far | 店 | 占 | diàn vs zhàn | 店 惦 掂 踮 |
| 4 | sound far | 度 | 石 | dù vs shí | 度 渡 踱 镀 |
| 4 | sound far | 彥 | 厂 | yàn vs chǎng | 彥 產 諺 顏 |
| 4 | sound far | 戚 | 尗 | qī vs shū | 嘁 戚 槭 蹙 |
| 4 | sound far | 朁 | 兓 | cǎn vs jīn | 僭 潛 簪 蠶 |
| 4 | sound far | 朔 | 屰 | shuò vs nì | 塑 朔 槊 溯 |
| 4 | sound far | 波 | 皮 | bō vs pí | 啵 婆 波 菠 |
| 4 | sound far | 署 | 者 | shǔ vs zhě | 曙 糬 署 薯 |
| 4 | sound far | 義 | 我 | yì vs wǒ | 儀 義 蟻 議 |
| 4 | sound far | 覽 | 監 | lǎn vs jiān | 攬 欖 纜 覽 |
| 4 | sound far | 賁 | 卉 | bì vs huì | 噴 墳 憤 賁 |
| 4 | sound far | 贊 | 兟 | zàn vs shēn | 攢 讚 贊 鑽 |
| 4 | sound far | 阑 | 柬 | lán vs jiǎn | 斓 澜 镧 阑 |
| 4 | simplification | 难 |  | Unorthodox variant Simplified from 難 (elimination of left component to 又) found in the Ming dynasty orthographic dictionary 《俗書刊誤》. | 摊 滩 瘫 难 |
| 3 | too few strokes | 亭 |  | 2/9 strokes | 亭 停 婷 |
| 3 | too few strokes | 悤 |  | 4/11 strokes | 總 聰 蔥 |
| 3 | too few strokes | 狄 |  | 3/7 strokes | 狄 荻 逖 |
| 3 | no parts | 乎 |  | Ideogrammic compound (會意 /会意) and phono-semantic compound (形聲 /形声, OC *ɢaː): sem | 乎 呼 罅 |
| 3 | no parts | 寻 |  | Simplified from 尋 (elimination of 工 and 口) | 寻 荨 鲟 |
| 3 | no parts | 頻 |  | Originally 瀕, ideogrammic compound (會意 /会意): a person 頁 near the water's edge 涉, | 蘋 頻 顰 |
| 3 | sound far | 位 | 立 | wèi vs lì | 位 涖 蒞 |
| 3 | sound far | 助 | 且 | zhù vs qiě | 助 鋤 锄 |
| 3 | sound far | 含 | 今 | hán vs jīn | 含 頷 颔 |
| 3 | sound far | 恩 | 因 | ēn vs yīn | 嗯 恩 摁 |
| 3 | sound far | 愛 | 旡 | ài vs jì | 噯 愛 曖 |
| 3 | sound far | 感 | 咸 | gǎn vs xián | 感 憾 撼 |
| 3 | sound far | 数 | 娄 | shù vs lóu | 擞 数 薮 |
| 3 | sound far | 數 | 婁 | shù vs lóu | 擻 數 藪 |
| 3 | sound far | 最 | 取 | zuì vs qǔ | 嘬 撮 最 |
| 3 | sound far | 條 | 攸 | tiáo vs yōu | 條 滌 縧 |
| 3 | sound far | 江 | 工 | jiāng vs gōng | 江 鴻 鸿 |
| 3 | sound far | 眇 | 少 | miǎo vs shǎo | 渺 緲 缈 |
| 3 | sound far | 约 | 勺 | yuē vs sháo | 哟 约 药 |
| 3 | sound far | 羞 | 丑 | xiū vs chǒu | 羞 饈 馐 |
| 3 | sound far | 臧 | 戕 | zāng vs qiāng | 臟 藏 贓 |
| 3 | sound far | 贲 | 卉 | bì vs huì | 喷 愤 贲 |
| 3 | sound far | 鄭 | 奠 | zhèng vs diàn | 擲 躑 鄭 |
| 3 | sound far | 顛 | 真 | diān vs zhēn | 巔 癲 顛 |
| 3 | sound far | 颠 | 真 | diān vs zhēn | 巅 癫 颠 |
| 3 | simplification | 寻 |  | Simplified from 尋 (elimination of 工 and 口) | 寻 荨 鲟 |
| 2 | too few strokes | 㗊 |  | 3/12 strokes | 嚣 囂 |
| 2 | too few strokes | 阴 |  | 0/6 strokes | 荫 阴 |
| 2 | no parts | 圣 |  | Unorthodox variant of 聖 found in the Ming dynasty orthographic dictionaries 《俗書刊 | 圣 怪 |
| 2 | no parts | 尋 |  | Ideogrammic compound (會意 /会意): two hands (now 彐 and 寸 ) stretched out measuring  | 尋 鱘 |
| 2 | no parts | 得 |  | Ideogrammic compound (會意 /会意). The ancient form of 得 is 㝵, composed of 貝 (“cowry | 嘚 得 |
| 2 | no parts | 频 |  | Simplified from 頻 (頁 → 页). | 频 颦 |
| 2 | sound far | 你 | 尔 | nǐ vs ěr | 你 您 |
| 2 | sound far | 倍 | 咅 | bèi vs pǒu | 倍 蓓 |
| 2 | sound far | 冢 | 豖 | zhǒng vs chù | 冢 塚 |
| 2 | sound far | 劉 | 卯 | liú vs mǎo | 劉 瀏 |
| 2 | sound far | 匿 | 若 | nì vs ruò | 匿 暱 |
| 2 | sound far | 否 | 不 | fǒu vs bù | 否 痞 |
| 2 | sound far | 唯 | 隹 | wéi vs zhuī | 唯 雖 |
| 2 | sound far | 坎 | 欠 | kǎn vs qiàn | 坎 莰 |
| 2 | sound far | 壮 | 丬 | zhuàng vs qiáng | 壮 装 |
| 2 | sound far | 嬴 | 𣎆 | yíng vs luò | 嬴 瀛 |
| 2 | sound far | 孰 | 享 | shú vs xiǎng | 孰 熟 |
| 2 | sound far | 宕 | 石 | dàng vs shí | 宕 菪 |
| 2 | sound far | 岑 | 今 | cén vs jīn | 岑 涔 |
| 2 | sound far | 岛 | 鸟 | dǎo vs niǎo | 岛 捣 |
| 2 | sound far | 島 | 鳥 | dǎo vs niǎo | 島 搗 |
| 2 | sound far | 巷 | 共 | xiàng vs gòng | 巷 港 |
| 2 | sound far | 帖 | 占 | tiē vs zhàn | 帖 萜 |
| 2 | sound far | 库 | 车 | kù vs chē | 库 裤 |
| 2 | sound far | 庫 | 車 | kù vs chē | 庫 褲 |
| 2 | sound far | 弥 | 尔 | mí vs ěr | 弥 猕 |
| 2 | sound far | 彎 | 䜌 | wān vs luán | 彎 灣 |
| 2 | sound far | 惠 | 叀 | huì vs zhuān | 惠 穗 |
| 2 | sound far | 惡 | 亞 | è vs yà | 噁 惡 |
| 2 | sound far | 梁 | 刅 | liáng vs chuāng | 梁 樑 |
| 2 | sound far | 歇 | 曷 | xiē vs hé | 歇 蠍 |
| 2 | sound far | 殄 | 㐱 | tiǎn vs zhěn | 殄 餮 |
| 2 | sound far | 泊 | 白 | pō vs bái | 泊 箔 |
| 2 | sound far | 泰 | 大 | tài vs dà | 傣 泰 |
| 2 | sound far | 洛 | 各 | luò vs gè | 洛 落 |
| 2 | sound far | 洼 | 圭 | wā vs guī | 洼 窪 |
| 2 | sound far | 海 | 每 | hǎi vs měi | 嗨 海 |
| 2 | sound far | 涖 | 位 | lì vs wèi | 涖 蒞 |
| 2 | sound far | 淮 | 隹 | huái vs zhuī | 匯 淮 |
| 2 | sound far | 滕 | 朕 | téng vs zhèn | 滕 藤 |
| 2 | sound far | 犀 | 尾 | xī vs wěi | 犀 遲 |
| 2 | sound far | 稍 | 肖 | shāo vs xiào | 潲 稍 |
| 2 | sound far | 答 | 合 | dá vs hé | 劄 答 |
| 2 | sound far | 約 | 勺 | yuē vs sháo | 喲 約 |
| 2 | sound far | 繁 | 敏 | fán vs mǐn | 繁 蘩 |
| 2 | sound far | 羕 | 𦍌 | yàng vs rèn | 樣 漾 |
| 2 | sound far | 翁 | 公 | wēng vs gōng | 嗡 翁 |
| 2 | sound far | 耦 | 禺 | ǒu vs yú | 耦 藕 |
| 2 | sound far | 胥 | 疋 | xū vs pǐ | 婿 胥 |
| 2 | sound far | 舜 | 舛 | shùn vs chuǎn | 瞬 舜 |
| 2 | sound far | 茶 | 余 | chá vs yú | 搽 茶 |
| 2 | sound far | 萧 | 肃 | xiāo vs sù | 潇 萧 |
| 2 | sound far | 蕭 | 肅 | xiāo vs sù | 瀟 蕭 |
| 2 | sound far | 薄 | 溥 | báo vs pǔ | 礴 薄 |
| 2 | sound far | 貇 | 艮 | kūn vs gěn | 墾 懇 |
| 2 | sound far | 賈 | 覀 | jiǎ vs xī | 價 賈 |
| 2 | sound far | 赞 | 兟 | zàn vs shēn | 攒 赞 |
| 2 | sound far | 赦 | 赤 | shè vs chì | 螫 赦 |
| 2 | sound far | 赫 | 赤 | hè vs chì | 嚇 赫 |
| 2 | sound far | 都 | 者 | dōu vs zhě | 嘟 都 |
| 2 | sound far | 閔 | 文 | mǐn vs wén | 憫 閔 |
| 2 | sound far | 闵 | 文 | mǐn vs wén | 悯 闵 |
| 2 | sound far | 雁 | 厂 | yàn vs chǎng | 赝 雁 |
| 2 | sound far | 霜 | 相 | shuāng vs xiāng | 孀 霜 |
| 2 | sound far | 養 | 𦍌 | yǎng vs rèn | 癢 養 |
| 2 | sound far | 馮 | 冫 | féng vs bīng | 憑 馮 |
| 2 | sound far | 魏 | 鬼 | wèi vs guǐ | 巍 魏 |
| 2 | simplification | 务 |  | Simplified from 務 (elimination of 矛) | 务 雾 |
| 2 | simplification | 备 |  | Simplified from 俻 (elimination of 亻), a variant of 備. Officially adopted as the simplified form of 備 in the Chinese Character Simplification Scheme (《漢字簡化方案》) in 1956. | 备 惫 |
| 2 | simplification | 奋 |  | Simplified from 奮 (elimination of 隹). Compare 夺. This was traced back to a blockprint of 《嶺南逸史》 from 1862-92. | 奋 畚 |
| 2 | simplification | 岛 |  | Simplified from 島 (bottom component 山 (shān) remains unchanged) based on radical simplification of 鳥 /鸟 to 鸟. | 岛 捣 |
| 2 | simplification | 竞 |  | Simplified from 競 (elimination of 竞), a duplication of this character. | 竞 競 |
| 2 | simplification | 罢 |  | Simplified from 𮊒 (elimination of 䏍). Officially adopted as the simplified form of 罷 in the Chinese Character Simplification Scheme (《漢字簡化方案》) in 1956. | 摆 罢 |
| 2 | simplification | 虑 |  | Simplified from 慮 (elimination of 田). | 滤 虑 |
| 1 | too few strokes | 䙴 |  | 2/11 strokes | 遷 |
| 1 | too few strokes | 叠 |  | 0/13 strokes | 叠 |
| 1 | too few strokes | 堃 |  | 3/11 strokes | 堃 |
| 1 | too few strokes | 怱 |  | 4/9 strokes | 葱 |
| 1 | too few strokes | 惱 |  | 3/12 strokes | 惱 |
| 1 | too few strokes | 枣 |  | 0/8 strokes | 枣 |
| 1 | too few strokes | 柒 |  | 2/9 strokes | 柒 |
| 1 | too few strokes | 氂 |  | 4/15 strokes | 氂 |
| 1 | too few strokes | 癟 |  | 5/19 strokes | 癟 |
| 1 | too few strokes | 瞢 |  | 5/15 strokes | 懵 |
| 1 | too few strokes | 縈 |  | 6/16 strokes | 縈 |
| 1 | too few strokes | 螢 |  | 6/16 strokes | 螢 |
| 1 | too few strokes | 选 |  | 0/9 strokes | 选 |
| 1 | too few strokes | 阳 |  | 0/6 strokes | 阳 |
| 1 | too few strokes | 陋 |  | 2/8 strokes | 陋 |
| 1 | no parts | 㱿 |  | Originally ideogrammic compound (會意 /会意): a hand with a weapon-like object (殳) - | 殼 |
| 1 | no parts | 侃 |  | Multiple explanations. Most consider the character an Ideogrammic compound (會意). | 侃 |
| 1 | no parts | 兴 |  |  | 兴 |
| 1 | no parts | 凿 |  | Ideogrammic compound (會意 /会意) – (⿱丵臼*) A chisel inside of a mortar, an ancient f | 凿 |
| 1 | no parts | 听 |  | From 𠯸 (phonetic 厅 (tīng)). | 听 |
| 1 | no parts | 扫 |  | Simplified from 掃 (冖 → ∅ and 巾 → ∅). Compare 妇 from 婦. | 扫 |
| 1 | no parts | 掃 |  | Ideogrammic compound (會意 /会意) – a 手 (“hand”) with a 帚 (“broomstick”). | 掃 |
| 1 | no parts | 毫 |  | Phono-semantic compound (形聲 /形声, OC *ɡaːw): abbreviated 高 + 毛. | 毫 |
| 1 | no parts | 涩 |  | Simplified from 澀 (歰 → ⿱刃止) | 涩 |
| 1 | no parts | 温 |  | An unorthodox variant Simplified from 溫 (𥁕 → 昷) which can be found in various h | 温 |
| 1 | no parts | 溫 |  | Originally written as 𥁕 (OC *quːn), later a phono-semantic compound (形聲 /形声) wi | 溫 |
| 1 | no parts | 澀 |  | Ideogrammic compound (會意 /会意): quadruplication of 止. A semantic 水 was added late | 澀 |
| 1 | no parts | 濒 |  | Simplified from 瀕 (頻 → 频). | 濒 |
| 1 | no parts | 瀕 |  | Ideogrammic compound (會意 /会意): a person 頁 with their feet 步 at the edge of a bod | 瀕 |
| 1 | no parts | 甦 |  | Variant form of 蘇. Ideogrammic compound (會意 /会意): from 更生 (“to be reborn”). | 甦 |
| 1 | no parts | 省 |  | Originally 眚. In oracle bone script, an phono-semantic compound (形聲 /形声, OC *sre | 省 |
| 1 | no parts | 竊 |  | In the Warring States period, the character existed in the forms 𢿑 and 𱡡; the  | 竊 |
| 1 | no parts | 興 |  | Ideogrammic compound (會意 /会意) – four hands (舁) lifting an object. | 興 |
| 1 | no parts | 闖 |  | Ideogrammic compound (會意 /会意) – a horse (馬) rushing through a gate (門). | 闖 |
| 1 | no parts | 闯 |  |  | 闯 |
| 1 | sound far | 䖒 | 虍 | xī vs hū | 戲 |
| 1 | sound far | 些 | 此 | xiē vs cǐ | 些 |
| 1 | sound far | 仆 | 卜 | pú vs bo | 仆 |
| 1 | sound far | 仇 | 九 | chóu vs jiǔ | 仇 |
| 1 | sound far | 仍 | 乃 | réng vs nǎi | 仍 |
| 1 | sound far | 他 | 也 | tā vs yě | 他 |
| 1 | sound far | 仙 | 山 | xiān vs shān | 仙 |
| 1 | sound far | 佇 | 宁 | zhù vs níng | 佇 |
| 1 | sound far | 作 | 乍 | zuò vs zhà | 作 |
| 1 | sound far | 佝 | 句 | gōu vs jù | 佝 |
| 1 | sound far | 佳 | 圭 | jiā vs guī | 佳 |
| 1 | sound far | 佻 | 兆 | tiāo vs zhào | 佻 |
| 1 | sound far | 侈 | 多 | chǐ vs duō | 侈 |
| 1 | sound far | 侥 | 尧 | jiǎo vs yáo | 侥 |
| 1 | sound far | 侩 | 会 | kuài vs huì | 侩 |
| 1 | sound far | 侪 | 齐 | chái vs qí | 侪 |
| 1 | sound far | 侮 | 每 | wǔ vs měi | 侮 |
| 1 | sound far | 俄 | 我 | é vs wǒ | 俄 |
| 1 | sound far | 信 | 亻 | xìn vs rén | 信 |
| 1 | sound far | 修 | 攸 | xiū vs yōu | 修 |
| 1 | sound far | 俳 | 非 | pái vs fēi | 俳 |
| 1 | sound far | 倏 | 攸 | shū vs yōu | 倏 |
| 1 | sound far | 倔 | 屈 | jué vs qū | 倔 |
| 1 | sound far | 倜 | 周 | tì vs zhōu | 倜 |
| 1 | sound far | 借 | 昔 | jiè vs xī | 借 |
| 1 | sound far | 倪 | 兒 | ní vs ér | 倪 |
| 1 | sound far | 债 | 责 | zhài vs zé | 债 |
| 1 | sound far | 偶 | 禺 | ǒu vs yú | 偶 |
| 1 | sound far | 偷 | 俞 | tōu vs yú | 偷 |
| 1 | sound far | 債 | 責 | zhài vs zé | 債 |
| 1 | sound far | 僥 | 堯 | jiǎo vs yáo | 僥 |
| 1 | sound far | 僭 | 朁 | jiàn vs cǎn | 僭 |
| 1 | sound far | 儈 | 會 | kuài vs huì | 儈 |
| 1 | sound far | 儕 | 齊 | chái vs qí | 儕 |
| 1 | sound far | 冯 | 冫 | féng vs bīng | 冯 |
| 1 | sound far | 决 | 夬 | jué vs guài | 决 |
| 1 | sound far | 况 | 兄 | kuàng vs xiōng | 况 |
| 1 | sound far | 净 | 争 | jìng vs zhēng | 净 |
| 1 | sound far | 凉 | 京 | liáng vs jīng | 凉 |
| 1 | sound far | 凋 | 周 | diāo vs zhōu | 凋 |
| 1 | sound far | 凛 | 禀 | lǐn vs bǐng | 凛 |
| 1 | sound far | 凜 | 稟 | lǐn vs bǐng | 凜 |
| 1 | sound far | 凝 | 疑 | níng vs yí | 凝 |
| 1 | sound far | 凫 | 几 | fú vs jǐ | 凫 |
| 1 | sound far | 划 | 戈 | huà vs gē | 划 |
| 1 | sound far | 创 | 仓 | chuàng vs cāng | 创 |
| 1 | sound far | 刻 | 亥 | kè vs hài | 刻 |
| 1 | sound far | 剝 | 彔 | bō vs lù | 剝 |
| 1 | sound far | 割 | 害 | gē vs hài | 割 |
| 1 | sound far | 創 | 倉 | chuàng vs cāng | 創 |
| 1 | sound far | 剿 | 巢 | jiǎo vs cháo | 剿 |
| 1 | sound far | 劫 | 去 | jié vs qù | 劫 |
| 1 | sound far | 勋 | 员 | xūn vs yuán | 勋 |
| 1 | sound far | 勘 | 甚 | kān vs shén | 勘 |
| 1 | sound far | 勛 | 員 | xūn vs yuán | 勛 |
| 1 | sound far | 勝 | 朕 | shèng vs zhèn | 勝 |
| 1 | sound far | 勻 | 勹 | yún vs bāo | 勻 |
| 1 | sound far | 匧 | 夾 | qiè vs jiā | 愜 |
| 1 | sound far | 协 | 十 | xié vs shí | 协 |
| 1 | sound far | 協 | 十 | xié vs shí | 協 |
| 1 | sound far | 博 | 尃 | bó vs fū | 博 |
| 1 | sound far | 厦 | 夏 | shà vs xià | 厦 |
| 1 | sound far | 反 | 厂 | fǎn vs chǎng | 販 |
| 1 | sound far | 叢 | 取 | cóng vs qǔ | 叢 |
| 1 | sound far | 叶 | 十 | yè vs shí | 叶 |
| 1 | sound far | 吒 | 乇 | zhà vs tuō | 吒 |
| 1 | sound far | 吝 | 文 | lìn vs wén | 吝 |
| 1 | sound far | 吼 | 孔 | hǒu vs kǒng | 吼 |
| 1 | sound far | 呕 | 区 | ǒu vs qū | 呕 |
| 1 | sound far | 呛 | 仓 | qiāng vs cāng | 呛 |
| 1 | sound far | 呷 | 甲 | gā vs jiǎ | 呷 |
| 1 | sound far | 咀 | 且 | jǔ vs qiě | 咀 |
| 1 | sound far | 咄 | 出 | duō vs chū | 咄 |
| 1 | sound far | 咖 | 加 | kā vs jiā | 咖 |
| 1 | sound far | 咬 | 交 | yǎo vs jiāo | 咬 |
| 1 | sound far | 哇 | 圭 | wa vs guī | 哇 |
| 1 | sound far | 哓 | 尧 | xiāo vs yáo | 哓 |
| 1 | sound far | 哨 | 肖 | shào vs xiào | 哨 |
| 1 | sound far | 唆 | 夋 | suō vs qūn | 唆 |
| 1 | sound far | 唉 | 矣 | āi vs yǐ | 唉 |
| 1 | sound far | 售 | 隹 | shòu vs zhuī | 售 |
| 1 | sound far | 唾 | 垂 | tuò vs chuí | 唾 |
| 1 | sound far | 啄 | 豖 | zhuó vs chù | 啄 |
| 1 | sound far | 啐 | 卒 | cuì vs zú | 啐 |
| 1 | sound far | 啜 | 叕 | chuài vs zhuó | 啜 |
| 1 | sound far | 啤 | 卑 | pí vs bēi | 啤 |
| 1 | sound far | 啮 | 齿 | niè vs chǐ | 啮 |
| 1 | sound far | 啸 | 肃 | xiào vs sù | 啸 |
| 1 | sound far | 喊 | 咸 | hǎn vs xián | 喊 |
| 1 | sound far | 喋 | 枼 | dié vs yè | 喋 |
| 1 | sound far | 喔 | 屋 | ō vs wū | 喔 |
| 1 | sound far | 喙 | 彖 | huì vs tuàn | 喙 |
| 1 | sound far | 喷 | 贲 | pēn vs bì | 喷 |
| 1 | sound far | 嗄 | 夏 | á vs xià | 嗄 |
| 1 | sound far | 嗅 | 臭 | xiù vs chòu | 嗅 |
| 1 | sound far | 嗆 | 倉 | qiāng vs cāng | 嗆 |
| 1 | sound far | 嗌 | 益 | ài vs yì | 嗌 |
| 1 | sound far | 嗟 | 差 | jiē vs chà | 嗟 |
| 1 | sound far | 嗽 | 欶 | sòu vs shuò | 嗽 |
| 1 | sound far | 嘎 | 戛 | gā vs jiá | 嘎 |
| 1 | sound far | 嘔 | 區 | ǒu vs qū | 嘔 |
| 1 | sound far | 嘬 | 最 | chuài vs zuì | 嘬 |
| 1 | sound far | 嘯 | 肅 | xiào vs sù | 嘯 |
| 1 | sound far | 噴 | 賁 | pēn vs bì | 噴 |
| 1 | sound far | 嚇 | 赫 | xià vs hè | 嚇 |
| 1 | sound far | 嚙 | 齒 | niè vs chǐ | 嚙 |
| 1 | sound far | 嚷 | 襄 | rǎng vs xiāng | 嚷 |
| 1 | sound far | 圪 | 乞 | gē vs qǐ | 圪 |
| 1 | sound far | 圼 | 日 | niè vs rì | 捏 |
| 1 | sound far | 坳 | 幼 | ào vs yòu | 坳 |
| 1 | sound far | 垠 | 艮 | yín vs gěn | 垠 |
| 1 | sound far | 垣 | 亘 | yuán vs gèn | 垣 |
| 1 | sound far | 垩 | 亚 | è vs yà | 垩 |
| 1 | sound far | 垫 | 执 | diàn vs zhí | 垫 |
| 1 | sound far | 埃 | 矣 | āi vs yǐ | 埃 |
| 1 | sound far | 埋 | 里 | mái vs lǐ | 埋 |
| 1 | sound far | 域 | 或 | yù vs huò | 域 |
| 1 | sound far | 堊 | 亞 | è vs yà | 堊 |
| 1 | sound far | 堑 | 斩 | qiàn vs zhǎn | 堑 |
| 1 | sound far | 堪 | 甚 | kān vs shén | 堪 |
| 1 | sound far | 堵 | 者 | dǔ vs zhě | 堵 |
| 1 | sound far | 塊 | 鬼 | kuài vs guǐ | 塊 |
| 1 | sound far | 塑 | 朔 | sù vs shuò | 塑 |
| 1 | sound far | 填 | 真 | tián vs zhēn | 填 |
| 1 | sound far | 塹 | 斬 | qiàn vs zhǎn | 塹 |
| 1 | sound far | 墅 | 野 | shù vs yě | 墅 |
| 1 | sound far | 墊 | 執 | diàn vs zhí | 墊 |
| 1 | sound far | 墙 | 啬 | qiáng vs sè | 墙 |
| 1 | sound far | 墨 | 黑 | mò vs hēi | 墨 |
| 1 | sound far | 墮 | 隋 | duò vs suí | 墮 |
| 1 | sound far | 墳 | 賁 | fén vs bì | 墳 |
| 1 | sound far | 壤 | 襄 | rǎng vs xiāng | 壤 |
| 1 | sound far | 够 | 句 | gòu vs jù | 够 |
| 1 | sound far | 夠 | 句 | gòu vs jù | 夠 |
| 1 | sound far | 奘 | 壯 | zàng vs zhuàng | 奘 |
| 1 | sound far | 奸 | 干 | jiān vs gàn | 奸 |
| 1 | sound far | 她 | 也 | tā vs yě | 她 |
| 1 | sound far | 妆 | 丬 | zhuāng vs qiáng | 妆 |
| 1 | sound far | 妙 | 少 | miào vs shǎo | 妙 |
| 1 | sound far | 妝 | 爿 | zhuāng vs qiáng | 妝 |
| 1 | sound far | 妞 | 丑 | niū vs chǒu | 妞 |
| 1 | sound far | 始 | 台 | shǐ vs tái | 始 |
| 1 | sound far | 姓 | 生 | xìng vs shēng | 姓 |
| 1 | sound far | 姘 | 并 | pīn vs bìng | 姘 |
| 1 | sound far | 姜 | 𦍌 | jiāng vs rèn | 姜 |
| 1 | sound far | 姫 | 臣 | jī vs chén | 姫 |
| 1 | sound far | 姮 | 亘 | héng vs gèn | 姮 |
| 1 | sound far | 娃 | 圭 | wá vs guī | 娃 |
| 1 | sound far | 娑 | 沙 | suō vs shā | 娑 |
| 1 | sound far | 娥 | 我 | é vs wǒ | 娥 |
| 1 | sound far | 婦 | 帚 | fù vs zhǒu | 婦 |
| 1 | sound far | 嫩 | 敕 | nèn vs chì | 嫩 |
| 1 | sound far | 孽 | 薛 | niè vs xuē | 孽 |
| 1 | sound far | 寂 | 叔 | jì vs shū | 寂 |
| 1 | sound far | 寨 | 𡨄 | zhài vs xià | 寨 |
| 1 | sound far | 寰 | 睘 | huán vs qióng | 寰 |
| 1 | sound far | 寽 | 一 | lǜ vs yī | 捋 |
| 1 | sound far | 尬 | 介 | gà vs jiè | 尬 |
| 1 | sound far | 尴 | 监 | gān vs jiān | 尴 |
| 1 | sound far | 尷 | 監 | gān vs jiān | 尷 |
| 1 | sound far | 尻 | 九 | kāo vs jiǔ | 尻 |
| 1 | sound far | 屠 | 者 | tú vs zhě | 屠 |
| 1 | sound far | 峨 | 我 | é vs wǒ | 峨 |
| 1 | sound far | 崛 | 屈 | jué vs qū | 崛 |
| 1 | sound far | 崽 | 思 | zǎi vs sī | 崽 |
| 1 | sound far | 嵒 | 品 | yán vs pǐn | 癌 |
| 1 | sound far | 巂 | 冏 | guī vs jiǒng | 攜 |
| 1 | sound far | 巡 | 巛 | xún vs chuān | 巡 |
| 1 | sound far | 巧 | 丂 | qiǎo vs kǎo | 巧 |
| 1 | sound far | 帑 | 奴 | tǎng vs nú | 帑 |
| 1 | sound far | 帷 | 隹 | wéi vs zhuī | 帷 |
| 1 | sound far | 幢 | 童 | chuáng vs tóng | 幢 |
| 1 | sound far | 幫 | 封 | bāng vs fēng | 幫 |
| 1 | sound far | 庞 | 龙 | páng vs lóng | 庞 |
| 1 | sound far | 廈 | 夏 | shà vs xià | 廈 |
| 1 | sound far | 廟 | 朝 | miào vs cháo | 廟 |
| 1 | sound far | 弛 | 也 | chí vs yě | 弛 |
| 1 | sound far | 弧 | 瓜 | hú vs guā | 弧 |
| 1 | sound far | 弭 | 耳 | mǐ vs ěr | 弭 |
| 1 | sound far | 彌 | 爾 | mí vs ěr | 彌 |
| 1 | sound far | 待 | 寺 | dài vs sì | 待 |
| 1 | sound far | 徘 | 非 | pái vs fēi | 徘 |
| 1 | sound far | 徽 | 微 | huī vs wēi | 徽 |
| 1 | sound far | 忏 | 千 | chàn vs qiān | 忏 |
| 1 | sound far | 忒 | 弋 | tè vs yì | 忒 |
| 1 | sound far | 忱 | 冘 | chén vs yín | 忱 |
| 1 | sound far | 忸 | 丑 | niǔ vs chǒu | 忸 |
| 1 | sound far | 怄 | 区 | òu vs qū | 怄 |
| 1 | sound far | 怆 | 仓 | chuàng vs cāng | 怆 |
| 1 | sound far | 怎 | 乍 | zěn vs zhà | 怎 |
| 1 | sound far | 怕 | 白 | pà vs bái | 怕 |
| 1 | sound far | 怡 | 台 | yí vs tái | 怡 |
| 1 | sound far | 性 | 生 | xìng vs shēng | 性 |
| 1 | sound far | 怪 | 圣 | guài vs shèng | 怪 |
| 1 | sound far | 恆 | 亙 | héng vs gèn | 恆 |
| 1 | sound far | 恙 | 𦍌 | yàng vs rèn | 恙 |
| 1 | sound far | 恥 | 耳 | chǐ vs ěr | 恥 |
| 1 | sound far | 恧 | 而 | nǜ vs ér | 恧 |
| 1 | sound far | 恰 | 合 | qià vs hé | 恰 |
| 1 | sound far | 恶 | 亚 | è vs yà | 恶 |
| 1 | sound far | 恺 | 岂 | kǎi vs qǐ | 恺 |
| 1 | sound far | 悅 | 兌 | yuè vs duì | 悅 |
| 1 | sound far | 悔 | 每 | huǐ vs měi | 悔 |
| 1 | sound far | 悚 | 束 | sǒng vs shù | 悚 |
| 1 | sound far | 悴 | 卒 | cuì vs zú | 悴 |
| 1 | sound far | 悼 | 卓 | dào vs zhuō | 悼 |
| 1 | sound far | 惟 | 隹 | wéi vs zhuī | 惟 |
| 1 | sound far | 惰 | 隋 | duò vs suí | 惰 |
| 1 | sound far | 惴 | 耑 | zhuì vs duān | 惴 |
| 1 | sound far | 愁 | 秋 | chóu vs qiū | 愁 |
| 1 | sound far | 愆 | 衍 | qiān vs yǎn | 愆 |
| 1 | sound far | 愎 | 复 | bì vs fù | 愎 |
| 1 | sound far | 愠 | 昷 | yùn vs wēn | 愠 |
| 1 | sound far | 愤 | 贲 | fèn vs bì | 愤 |
| 1 | sound far | 愴 | 倉 | chuàng vs cāng | 愴 |
| 1 | sound far | 愷 | 豈 | kǎi vs qǐ | 愷 |
| 1 | sound far | 愾 | 氣 | kài vs qì | 愾 |
| 1 | sound far | 態 | 能 | tài vs néng | 態 |
| 1 | sound far | 慍 | 𥁕 | yùn vs wēn | 慍 |
| 1 | sound far | 慑 | 聂 | shè vs niè | 慑 |
| 1 | sound far | 慨 | 既 | kǎi vs jì | 慨 |
| 1 | sound far | 慪 | 區 | òu vs qū | 慪 |
| 1 | sound far | 憑 | 馮 | píng vs féng | 憑 |
| 1 | sound far | 憤 | 賁 | fèn vs bì | 憤 |
| 1 | sound far | 懦 | 需 | nuò vs xū | 懦 |
| 1 | sound far | 懺 | 韱 | chàn vs xiān | 懺 |
| 1 | sound far | 懾 | 聶 | shè vs niè | 懾 |
| 1 | sound far | 戗 | 仓 | qiāng vs cāng | 戗 |
| 1 | sound far | 戧 | 倉 | qiāng vs cāng | 戧 |
| 1 | sound far | 截 | 雀 | jié vs què | 截 |
| 1 | sound far | 戳 | 翟 | chuō vs dí | 戳 |
| 1 | sound far | 所 | 戶 | suǒ vs hù | 所 |
| 1 | sound far | 扑 | 卜 | pū vs bo | 扑 |
| 1 | sound far | 扔 | 乃 | rēng vs nǎi | 扔 |
| 1 | sound far | 扛 | 工 | káng vs gōng | 扛 |
| 1 | sound far | 扩 | 广 | kuò vs guǎng | 扩 |
| 1 | sound far | 扭 | 丑 | niǔ vs chǒu | 扭 |
| 1 | sound far | 扮 | 分 | bàn vs fēn | 扮 |
| 1 | sound far | 扯 | 止 | chě vs zhǐ | 扯 |
| 1 | sound far | 找 | 戈 | zhǎo vs gē | 找 |
| 1 | sound far | 抉 | 夬 | jué vs guài | 抉 |
| 1 | sound far | 投 | 殳 | tóu vs shū | 投 |
| 1 | sound far | 抠 | 区 | kōu vs qū | 抠 |
| 1 | sound far | 抢 | 仓 | qiǎng vs cāng | 抢 |
| 1 | sound far | 押 | 甲 | yā vs jiǎ | 押 |
| 1 | sound far | 拈 | 占 | niān vs zhàn | 拈 |
| 1 | sound far | 拑 | 甘 | qián vs gān | 箝 |
| 1 | sound far | 拓 | 石 | tà vs shí | 拓 |
| 1 | sound far | 拗 | 幼 | ǎo vs yòu | 拗 |
| 1 | sound far | 拙 | 出 | zhuō vs chū | 拙 |
| 1 | sound far | 拚 | 弁 | pàn vs biàn | 拚 |
| 1 | sound far | 拨 | 发 | bō vs fā | 拨 |
| 1 | sound far | 择 | 𠬤 | zé vs yì | 择 |
| 1 | sound far | 拼 | 并 | pīn vs bìng | 拼 |
| 1 | sound far | 拽 | 曳 | zhuāi vs yè | 拽 |
| 1 | sound far | 拾 | 合 | shí vs hé | 拾 |
| 1 | sound far | 挑 | 兆 | tiāo vs zhào | 挑 |
| 1 | sound far | 挝 | 过 | wō vs guò | 挝 |
| 1 | sound far | 挟 | 夹 | xié vs jiā | 挟 |
| 1 | sound far | 挥 | 军 | huī vs jūn | 挥 |
| 1 | sound far | 挨 | 矣 | āi vs yǐ | 挨 |
| 1 | sound far | 挽 | 免 | wǎn vs miǎn | 挽 |
| 1 | sound far | 挾 | 夾 | xié vs jiā | 挾 |
| 1 | sound far | 捉 | 足 | zhuō vs zú | 捉 |
| 1 | sound far | 捎 | 肖 | shāo vs xiào | 捎 |
| 1 | sound far | 损 | 员 | sǔn vs yuán | 损 |
| 1 | sound far | 捱 | 厓 | ái vs yá | 捱 |
| 1 | sound far | 掉 | 卓 | diào vs zhuō | 掉 |
| 1 | sound far | 掐 | 臽 | qiā vs xiàn | 掐 |
| 1 | sound far | 排 | 非 | pái vs fēi | 排 |
| 1 | sound far | 掘 | 屈 | jué vs qū | 掘 |
| 1 | sound far | 掠 | 京 | lüè vs jīng | 掠 |
| 1 | sound far | 掣 | 制 | chè vs zhì | 掣 |
| 1 | sound far | 措 | 昔 | cuò vs xī | 措 |
| 1 | sound far | 揣 | 耑 | chuāi vs duān | 揣 |
| 1 | sound far | 揩 | 皆 | kāi vs jiē | 揩 |
| 1 | sound far | 揭 | 曷 | jiē vs hé | 揭 |
| 1 | sound far | 揮 | 軍 | huī vs jūn | 揮 |
| 1 | sound far | 搋 | 虒 | chuāi vs sī | 搋 |
| 1 | sound far | 損 | 員 | sǔn vs yuán | 損 |
| 1 | sound far | 搏 | 尃 | bó vs fū | 搏 |
| 1 | sound far | 搓 | 差 | cuō vs chà | 搓 |
| 1 | sound far | 搶 | 倉 | qiǎng vs cāng | 搶 |
| 1 | sound far | 摄 | 聂 | shè vs niè | 摄 |
| 1 | sound far | 摔 | 率 | shuāi vs lǜ | 摔 |
| 1 | sound far | 摘 | 啇 | zhāi vs dì | 摘 |
| 1 | sound far | 摳 | 區 | kōu vs qū | 摳 |
| 1 | sound far | 摺 | 習 | zhé vs xí | 摺 |
| 1 | sound far | 撇 | 敝 | piē vs bì | 撇 |
| 1 | sound far | 撞 | 童 | zhuàng vs tóng | 撞 |
| 1 | sound far | 撥 | 發 | bō vs fā | 撥 |
| 1 | sound far | 撬 | 毳 | qiào vs cuì | 撬 |
| 1 | sound far | 播 | 番 | bō vs fān | 播 |
| 1 | sound far | 撮 | 最 | cuō vs zuì | 撮 |
| 1 | sound far | 撰 | 巽 | zhuàn vs xùn | 撰 |
| 1 | sound far | 撾 | 過 | wō vs guò | 撾 |
| 1 | sound far | 擇 | 睪 | zé vs yì | 擇 |
| 1 | sound far | 擘 | 辟 | bāi vs pì | 擘 |
| 1 | sound far | 擞 | 数 | sǒu vs shù | 擞 |
| 1 | sound far | 擢 | 翟 | zhuó vs dí | 擢 |
| 1 | sound far | 擴 | 廣 | kuò vs guǎng | 擴 |
| 1 | sound far | 擻 | 數 | sǒu vs shù | 擻 |
| 1 | sound far | 攘 | 襄 | rǎng vs xiāng | 攘 |
| 1 | sound far | 攜 | 巂 | xié vs guī | 攜 |
| 1 | sound far | 攝 | 聶 | shè vs niè | 攝 |
| 1 | sound far | 收 | 丩 | shōu vs jiū | 收 |
| 1 | sound far | 敲 | 高 | qiāo vs gāo | 敲 |
| 1 | sound far | 斛 | 角 | hú vs jiǎo | 槲 |
| 1 | sound far | 斜 | 余 | xié vs yú | 斜 |
| 1 | sound far | 斡 | 倝 | wò vs gàn | 斡 |
| 1 | sound far | 施 | 也 | shī vs yě | 施 |
| 1 | sound far | 旌 | 生 | jīng vs shēng | 旌 |
| 1 | sound far | 旭 | 九 | xù vs jiǔ | 旭 |
| 1 | sound far | 昨 | 乍 | zuó vs zhà | 昨 |
| 1 | sound far | 昱 | 立 | yù vs lì | 昱 |
| 1 | sound far | 晌 | 向 | shǎng vs xiàng | 晌 |
| 1 | sound far | 晓 | 尧 | xiǎo vs yáo | 晓 |
| 1 | sound far | 晖 | 军 | huī vs jūn | 晖 |
| 1 | sound far | 晚 | 免 | wǎn vs miǎn | 晚 |
| 1 | sound far | 晝 | 聿 | zhòu vs yù | 晝 |
| 1 | sound far | 晦 | 每 | huì vs měi | 晦 |
| 1 | sound far | 晷 | 咎 | guǐ vs jiù | 晷 |
| 1 | sound far | 晾 | 京 | liàng vs jīng | 晾 |
| 1 | sound far | 暉 | 軍 | huī vs jūn | 暉 |
| 1 | sound far | 暑 | 者 | shǔ vs zhě | 暑 |
| 1 | sound far | 暗 | 音 | àn vs yīn | 暗 |
| 1 | sound far | 曉 | 堯 | xiǎo vs yáo | 曉 |
| 1 | sound far | 曝 | 暴 | pù vs bào | 曝 |
| 1 | sound far | 曬 | 麗 | shài vs lì | 曬 |
| 1 | sound far | 朴 | 卜 | pǔ vs bo | 朴 |
| 1 | sound far | 朽 | 丂 | xiǔ vs kǎo | 朽 |
| 1 | sound far | 杪 | 少 | miǎo vs shǎo | 杪 |
| 1 | sound far | 枕 | 冘 | zhěn vs yín | 枕 |
| 1 | sound far | 枪 | 仓 | qiāng vs cāng | 枪 |
| 1 | sound far | 枸 | 句 | gǒu vs jù | 枸 |
| 1 | sound far | 柘 | 石 | zhè vs shí | 柘 |
| 1 | sound far | 柜 | 巨 | guì vs jù | 柜 |
| 1 | sound far | 柳 | 卯 | liǔ vs mǎo | 柳 |
| 1 | sound far | 柴 | 此 | chái vs cǐ | 柴 |
| 1 | sound far | 柵 | 冊 | zhà vs cè | 柵 |
| 1 | sound far | 栅 | 册 | zhà vs cè | 栅 |
| 1 | sound far | 栈 | 戋 | zhàn vs jiān | 栈 |
| 1 | sound far | 桁 | 行 | héng vs xíng | 桁 |
| 1 | sound far | 桓 | 亘 | huán vs gèn | 桓 |
| 1 | sound far | 桲 | 孛 | po vs bèi | 桲 |
| 1 | sound far | 梢 | 肖 | shāo vs xiào | 梢 |
| 1 | sound far | 梭 | 夋 | suō vs qūn | 梭 |
| 1 | sound far | 棒 | 奉 | bàng vs fèng | 棒 |
| 1 | sound far | 棧 | 戔 | zhàn vs jiān | 棧 |
| 1 | sound far | 棵 | 果 | kē vs guǒ | 棵 |
| 1 | sound far | 椁 | 享 | guǒ vs xiǎng | 椁 |
| 1 | sound far | 椒 | 叔 | jiāo vs shū | 椒 |
| 1 | sound far | 楔 | 契 | xiē vs qì | 楔 |
| 1 | sound far | 楷 | 皆 | kǎi vs jiē | 楷 |
| 1 | sound far | 概 | 既 | gài vs jì | 概 |
| 1 | sound far | 榛 | 秦 | zhēn vs qín | 榛 |
| 1 | sound far | 榭 | 射 | xiè vs shè | 榭 |
| 1 | sound far | 榷 | 隺 | què vs hú | 榷 |
| 1 | sound far | 槍 | 倉 | qiāng vs cāng | 槍 |
| 1 | sound far | 槐 | 鬼 | huái vs guǐ | 槐 |
| 1 | sound far | 槛 | 监 | kǎn vs jiān | 槛 |
| 1 | sound far | 樁 | 舂 | zhuāng vs chōng | 樁 |
| 1 | sound far | 樯 | 啬 | qiáng vs sè | 樯 |
| 1 | sound far | 橇 | 毳 | qiāo vs cuì | 橇 |
| 1 | sound far | 橢 | 隋 | tuǒ vs suí | 橢 |
| 1 | sound far | 檻 | 監 | kǎn vs jiān | 檻 |
| 1 | sound far | 欧 | 区 | ōu vs qū | 欧 |
| 1 | sound far | 欸 | 矣 | āi vs yǐ | 欸 |
| 1 | sound far | 歐 | 區 | ōu vs qū | 歐 |
| 1 | sound far | 殂 | 且 | cú vs qiě | 殂 |
| 1 | sound far | 残 | 戋 | cán vs jiān | 残 |
| 1 | sound far | 殘 | 戔 | cán vs jiān | 殘 |
| 1 | sound far | 殴 | 区 | ōu vs qū | 殴 |
| 1 | sound far | 殽 | 肴 | xiáo vs yáo | 殽 |
| 1 | sound far | 毆 | 區 | ōu vs qū | 毆 |
| 1 | sound far | 氙 | 山 | xiān vs shān | 氙 |
| 1 | sound far | 氲 | 昷 | yūn vs wēn | 氲 |
| 1 | sound far | 氳 | 昷 | yūn vs wēn | 氳 |
| 1 | sound far | 池 | 也 | chí vs yě | 池 |
| 1 | sound far | 污 | 亏 | wū vs kuī | 污 |
| 1 | sound far | 汩 | 曰 | gǔ vs yuē | 汩 |
| 1 | sound far | 決 | 夬 | jué vs guài | 決 |
| 1 | sound far | 沂 | 斤 | yí vs jīn | 沂 |
| 1 | sound far | 沃 | 夭 | wò vs yāo | 沃 |
| 1 | sound far | 沈 | 冘 | chén vs yín | 沈 |
| 1 | sound far | 沛 | 巿 | pèi vs fú | 沛 |
| 1 | sound far | 沤 | 区 | ōu vs qū | 沤 |
| 1 | sound far | 沮 | 且 | jǔ vs qiě | 沮 |
| 1 | sound far | 治 | 台 | zhì vs tái | 治 |
| 1 | sound far | 況 | 兄 | kuàng vs xiōng | 況 |
| 1 | sound far | 泄 | 世 | xiè vs shì | 泄 |
| 1 | sound far | 法 | 去 | fǎ vs qù | 法 |
| 1 | sound far | 泼 | 发 | pō vs fā | 泼 |
| 1 | sound far | 泽 | 𠬤 | zé vs yì | 泽 |
| 1 | sound far | 洒 | 西 | sǎ vs xī | 洒 |
| 1 | sound far | 洩 | 曳 | xiè vs yè | 洩 |
| 1 | sound far | 洽 | 合 | qià vs hé | 洽 |
| 1 | sound far | 浇 | 尧 | jiāo vs yáo | 浇 |
| 1 | sound far | 浣 | 完 | huàn vs wán | 浣 |
| 1 | sound far | 涅 | 日 | niè vs rì | 涅 |
| 1 | sound far | 涎 | 延 | xián vs yán | 涎 |
| 1 | sound far | 涛 | 寿 | tāo vs shòu | 涛 |
| 1 | sound far | 涡 | 呙 | wō vs guō | 涡 |
| 1 | sound far | 涤 | 条 | dí vs tiáo | 涤 |
| 1 | sound far | 涸 | 固 | hé vs gù | 涸 |
| 1 | sound far | 涼 | 京 | liáng vs jīng | 涼 |
| 1 | sound far | 淆 | 肴 | xiáo vs yáo | 淆 |
| 1 | sound far | 淖 | 卓 | nào vs zhuō | 淖 |
| 1 | sound far | 淨 | 爭 | jìng vs zhēng | 淨 |
| 1 | sound far | 淬 | 卒 | cuì vs zú | 淬 |
| 1 | sound far | 渐 | 斩 | jiàn vs zhǎn | 渐 |
| 1 | sound far | 渗 | 参 | shèn vs cān | 渗 |
| 1 | sound far | 渦 | 咼 | wō vs guō | 渦 |
| 1 | sound far | 港 | 巷 | gǎng vs xiàng | 港 |
| 1 | sound far | 湛 | 甚 | zhàn vs shén | 湛 |
| 1 | sound far | 湿 | 显 | shī vs xiǎn | 湿 |
| 1 | sound far | 溉 | 既 | gài vs jì | 溉 |
| 1 | sound far | 溯 | 朔 | sù vs shuò | 溯 |
| 1 | sound far | 溴 | 臭 | xiù vs chòu | 溴 |
| 1 | sound far | 溺 | 弱 | nì vs ruò | 溺 |
| 1 | sound far | 滌 | 條 | dí vs tiáo | 滌 |
| 1 | sound far | 滑 | 骨 | huá vs gǔ | 滑 |
| 1 | sound far | 滞 | 带 | zhì vs dài | 滞 |
| 1 | sound far | 滥 | 监 | làn vs jiān | 滥 |
| 1 | sound far | 滯 | 帶 | zhì vs dài | 滯 |
| 1 | sound far | 滲 | 參 | shèn vs cān | 滲 |
| 1 | sound far | 漚 | 區 | ōu vs qū | 漚 |
| 1 | sound far | 漸 | 斬 | jiàn vs zhǎn | 漸 |
| 1 | sound far | 潑 | 發 | pō vs fā | 潑 |
| 1 | sound far | 潛 | 朁 | qián vs cǎn | 潛 |
| 1 | sound far | 澆 | 堯 | jiāo vs yáo | 澆 |
| 1 | sound far | 澤 | 睪 | zé vs yì | 澤 |
| 1 | sound far | 濁 | 蜀 | zhuó vs shǔ | 濁 |
| 1 | sound far | 濕 | 㬎 | shī vs xiǎn | 濕 |
| 1 | sound far | 濤 | 壽 | tāo vs shòu | 濤 |
| 1 | sound far | 濫 | 監 | làn vs jiān | 濫 |
| 1 | sound far | 瀑 | 暴 | pù vs bào | 瀑 |
| 1 | sound far | 灑 | 麗 | sǎ vs lì | 灑 |
| 1 | sound far | 灼 | 勺 | zhuó vs sháo | 灼 |
| 1 | sound far | 点 | 占 | diǎn vs zhàn | 点 |
| 1 | sound far | 烁 | 乐 | shuò vs lè | 烁 |
| 1 | sound far | 烕 | 戌 | miè vs xū | 滅 |
| 1 | sound far | 烙 | 各 | lào vs gè | 烙 |
| 1 | sound far | 焙 | 咅 | bèi vs pǒu | 焙 |
| 1 | sound far | 焰 | 臽 | yàn vs xiàn | 焰 |
| 1 | sound far | 熨 | 尉 | yùn vs wèi | 熨 |
| 1 | sound far | 熱 | 埶 | rè vs yì | 熱 |
| 1 | sound far | 爍 | 樂 | shuò vs lè | 爍 |
| 1 | sound far | 牌 | 卑 | pái vs bēi | 牌 |
| 1 | sound far | 牒 | 枼 | dié vs yè | 牒 |
| 1 | sound far | 牚 | 尚 | chēng vs shàng | 撐 |
| 1 | sound far | 特 | 寺 | tè vs sì | 特 |
| 1 | sound far | 牽 | 玄 | qiān vs xuán | 牽 |
| 1 | sound far | 状 | 丬 | zhuàng vs qiáng | 状 |
| 1 | sound far | 狀 | 爿 | zhuàng vs qiáng | 狀 |
| 1 | sound far | 狐 | 瓜 | hú vs guā | 狐 |
| 1 | sound far | 狗 | 句 | gǒu vs jù | 狗 |
| 1 | sound far | 狙 | 且 | jū vs qiě | 狙 |
| 1 | sound far | 狯 | 会 | kuài vs huì | 狯 |
| 1 | sound far | 猜 | 青 | cāi vs qīng | 猜 |
| 1 | sound far | 猶 | 酋 | yóu vs qiú | 猶 |
| 1 | sound far | 猾 | 骨 | huá vs gǔ | 猾 |
| 1 | sound far | 獭 | 赖 | tǎ vs lài | 獭 |
| 1 | sound far | 獻 | 鬳 | xiàn vs yàn | 獻 |
| 1 | sound far | 玢 | 分 | bīn vs fēn | 玢 |
| 1 | sound far | 玩 | 元 | wán vs yuán | 玩 |
| 1 | sound far | 玷 | 占 | diàn vs zhàn | 玷 |
| 1 | sound far | 玻 | 皮 | bō vs pí | 玻 |
| 1 | sound far | 珀 | 白 | pò vs bái | 珀 |
| 1 | sound far | 珊 | 册 | shān vs cè | 珊 |
| 1 | sound far | 珐 | 去 | fà vs qù | 珐 |
| 1 | sound far | 珞 | 各 | luò vs gè | 珞 |
| 1 | sound far | 珤 | 缶 | bǎo vs fǒu | 寶 |
| 1 | sound far | 琢 | 豖 | zuó vs chù | 琢 |
| 1 | sound far | 瑞 | 耑 | ruì vs duān | 瑞 |
| 1 | sound far | 瑟 | 必 | sè vs bì | 瑟 |
| 1 | sound far | 環 | 睘 | huán vs qióng | 環 |
| 1 | sound far | 璽 | 爾 | xǐ vs ěr | 璽 |
| 1 | sound far | 瓠 | 夸 | hù vs kuā | 瓠 |
| 1 | sound far | 瓤 | 襄 | ráng vs xiāng | 瓤 |
| 1 | sound far | 瓮 | 公 | wèng vs gōng | 瓮 |
| 1 | sound far | 瓯 | 区 | ōu vs qū | 瓯 |
| 1 | sound far | 甄 | 垔 | zhēn vs yīn | 甄 |
| 1 | sound far | 甌 | 區 | ōu vs qū | 甌 |
| 1 | sound far | 甕 | 雍 | wèng vs yōng | 甕 |
| 1 | sound far | 甭 | 用 | béng vs yòng | 甭 |
| 1 | sound far | 畝 | 久 | mǔ vs jiǔ | 畝 |
| 1 | sound far | 略 | 各 | lüè vs gè | 略 |
| 1 | sound far | 畦 | 圭 | qí vs guī | 畦 |
| 1 | sound far | 畧 | 各 | lüè vs gè | 撂 |
| 1 | sound far | 疙 | 乞 | gē vs qǐ | 疙 |
| 1 | sound far | 疮 | 仓 | chuāng vs cāng | 疮 |
| 1 | sound far | 疼 | 冬 | téng vs dōng | 疼 |
| 1 | sound far | 疽 | 且 | jū vs qiě | 疽 |
| 1 | sound far | 痞 | 否 | pǐ vs fǒu | 痞 |
| 1 | sound far | 瘁 | 卒 | cuì vs zú | 瘁 |
| 1 | sound far | 瘡 | 倉 | chuāng vs cāng | 瘡 |
| 1 | sound far | 瘳 | 翏 | chōu vs liù | 瘳 |
| 1 | sound far | 瘸 | 加 | qué vs jiā | 瘸 |
| 1 | sound far | 癌 | 嵒 | ái vs yán | 癌 |
| 1 | sound far | 的 | 勺 | de vs sháo | 的 |
| 1 | sound far | 皑 | 岂 | ái vs qǐ | 皑 |
| 1 | sound far | 皚 | 豈 | ái vs qǐ | 皚 |
| 1 | sound far | 皱 | 刍 | zhòu vs chú | 皱 |
| 1 | sound far | 皺 | 芻 | zhòu vs chú | 皺 |
| 1 | sound far | 盏 | 戋 | zhǎn vs jiān | 盏 |
| 1 | sound far | 盞 | 戔 | zhǎn vs jiān | 盞 |
| 1 | sound far | 盼 | 分 | pàn vs fēn | 盼 |
| 1 | sound far | 眈 | 冘 | dān vs yín | 眈 |
| 1 | sound far | 眺 | 兆 | tiào vs zhào | 眺 |
| 1 | sound far | 眼 | 艮 | yǎn vs gěn | 眼 |
| 1 | sound far | 睹 | 者 | dǔ vs zhě | 睹 |
| 1 | sound far | 瞅 | 秋 | chǒu vs qiū | 瞅 |
| 1 | sound far | 瞎 | 害 | xiā vs hài | 瞎 |
| 1 | sound far | 瞠 | 堂 | chēng vs táng | 瞠 |
| 1 | sound far | 瞥 | 敝 | piē vs bì | 瞥 |
| 1 | sound far | 矮 | 委 | ǎi vs wěi | 矮 |
| 1 | sound far | 砍 | 欠 | kǎn vs qiàn | 砍 |
| 1 | sound far | 砚 | 见 | yàn vs jiàn | 砚 |
| 1 | sound far | 砝 | 去 | fá vs qù | 砝 |
| 1 | sound far | 砭 | 乏 | biān vs fá | 砭 |
| 1 | sound far | 硬 | 更 | yìng vs gèng | 硬 |
| 1 | sound far | 硯 | 見 | yàn vs jiàn | 硯 |
| 1 | sound far | 碉 | 周 | diāo vs zhōu | 碉 |
| 1 | sound far | 碎 | 卒 | suì vs zú | 碎 |
| 1 | sound far | 碛 | 责 | qì vs zé | 碛 |
| 1 | sound far | 碜 | 参 | chěn vs cān | 碜 |
| 1 | sound far | 碰 | 並 | pèng vs bìng | 碰 |
| 1 | sound far | 確 | 隺 | què vs hú | 確 |
| 1 | sound far | 碾 | 展 | niǎn vs zhǎn | 碾 |
| 1 | sound far | 磋 | 差 | cuō vs chà | 磋 |
| 1 | sound far | 礙 | 疑 | ài vs yí | 礙 |
| 1 | sound far | 礼 | 乚 | lǐ vs gōu | 礼 |
| 1 | sound far | 祈 | 斤 | qí vs jīn | 祈 |
| 1 | sound far | 祖 | 且 | zǔ vs qiě | 祖 |
| 1 | sound far | 祟 | 出 | suì vs chū | 祟 |
| 1 | sound far | 祢 | 尔 | mí vs ěr | 祢 |
| 1 | sound far | 祥 | 羊 | xiáng vs yáng | 祥 |
| 1 | sound far | 祷 | 寿 | dǎo vs shòu | 祷 |
| 1 | sound far | 禰 | 爾 | mí vs ěr | 禰 |
| 1 | sound far | 禱 | 壽 | dǎo vs shòu | 禱 |
| 1 | sound far | 秒 | 少 | miǎo vs shǎo | 秒 |
| 1 | sound far | 租 | 且 | zū vs qiě | 租 |
| 1 | sound far | 移 | 多 | yí vs duō | 移 |
| 1 | sound far | 稔 | 念 | rěn vs niàn | 稔 |
| 1 | sound far | 稞 | 果 | kē vs guǒ | 稞 |
| 1 | sound far | 稷 | 畟 | jì vs cè | 稷 |
| 1 | sound far | 積 | 責 | jī vs zé | 積 |
| 1 | sound far | 穩 | 㥯 | wěn vs yǐn | 穩 |
| 1 | sound far | 穵 | 乙 | wā vs yǐ | 挖 |
| 1 | sound far | 穹 | 弓 | qióng vs gōng | 穹 |
| 1 | sound far | 窕 | 兆 | tiǎo vs zhào | 窕 |
| 1 | sound far | 窖 | 告 | jiào vs gào | 窖 |
| 1 | sound far | 窝 | 呙 | wō vs guō | 窝 |
| 1 | sound far | 窠 | 果 | kē vs guǒ | 窠 |
| 1 | sound far | 窨 | 音 | xūn vs yīn | 窨 |
| 1 | sound far | 窩 | 咼 | wō vs guō | 窩 |
| 1 | sound far | 窮 | 躬 | qióng vs gōng | 窮 |
| 1 | sound far | 竭 | 曷 | jié vs hé | 竭 |
| 1 | sound far | 笑 | 夭 | xiào vs yāo | 笑 |
| 1 | sound far | 笛 | 由 | dí vs yóu | 笛 |
| 1 | sound far | 笞 | 台 | chī vs tái | 笞 |
| 1 | sound far | 笤 | 召 | tiáo vs zhào | 笤 |
| 1 | sound far | 筆 | 聿 | bǐ vs yù | 筆 |
| 1 | sound far | 等 | 寺 | děng vs sì | 等 |
| 1 | sound far | 筱 | 攸 | xiǎo vs yōu | 筱 |
| 1 | sound far | 筲 | 肖 | shāo vs xiào | 筲 |
| 1 | sound far | 箍 | 㧜 | gū vs liè | 箍 |
| 1 | sound far | 箫 | 肃 | xiāo vs sù | 箫 |
| 1 | sound far | 箴 | 咸 | zhēn vs xián | 箴 |
| 1 | sound far | 篮 | 监 | lán vs jiān | 篮 |
| 1 | sound far | 簫 | 肅 | xiāo vs sù | 簫 |
| 1 | sound far | 簸 | 皮 | bǒ vs pí | 簸 |
| 1 | sound far | 籃 | 監 | lán vs jiān | 籃 |
| 1 | sound far | 粕 | 白 | pò vs bái | 粕 |
| 1 | sound far | 粗 | 且 | cū vs qiě | 粗 |
| 1 | sound far | 粹 | 卒 | cuì vs zú | 粹 |
| 1 | sound far | 糗 | 臭 | qiǔ vs chòu | 糗 |
| 1 | sound far | 糯 | 需 | nuò vs xū | 糯 |
| 1 | sound far | 紐 | 丑 | niǔ vs chǒu | 紐 |
| 1 | sound far | 組 | 且 | zǔ vs qiě | 組 |
| 1 | sound far | 絕 | 巴 | jué vs bā | 絕 |
| 1 | sound far | 絛 | 攸 | tāo vs yōu | 絛 |
| 1 | sound far | 絜 | 㓞 | jié vs qià | 潔 |
| 1 | sound far | 絡 | 各 | luò vs gè | 絡 |
| 1 | sound far | 給 | 合 | gěi vs hé | 給 |
| 1 | sound far | 綏 | 妥 | suí vs tuǒ | 綏 |
| 1 | sound far | 綻 | 定 | zhàn vs dìng | 綻 |
| 1 | sound far | 緊 | 臤 | jǐn vs qiān | 緊 |
| 1 | sound far | 緒 | 者 | xù vs zhě | 緒 |
| 1 | sound far | 線 | 泉 | xiàn vs quán | 線 |
| 1 | sound far | 縕 | 昷 | yūn vs wēn | 蘊 |
| 1 | sound far | 績 | 責 | jī vs zé | 績 |
| 1 | sound far | 繆 | 翏 | móu vs liù | 繆 |
| 1 | sound far | 繡 | 肅 | xiù vs sù | 繡 |
| 1 | sound far | 繩 | 黽 | shéng vs miǎn | 繩 |
| 1 | sound far | 繯 | 睘 | huán vs qióng | 繯 |
| 1 | sound far | 纽 | 丑 | niǔ vs chǒu | 纽 |
| 1 | sound far | 组 | 且 | zǔ vs qiě | 组 |
| 1 | sound far | 绉 | 刍 | zhòu vs chú | 绉 |
| 1 | sound far | 给 | 合 | gěi vs hé | 给 |
| 1 | sound far | 络 | 各 | luò vs gè | 络 |
| 1 | sound far | 绝 | 色 | jué vs sè | 绝 |
| 1 | sound far | 绥 | 妥 | suí vs tuǒ | 绥 |
| 1 | sound far | 绩 | 责 | jī vs zé | 绩 |
| 1 | sound far | 绪 | 者 | xù vs zhě | 绪 |
| 1 | sound far | 绳 | 黾 | shéng vs miǎn | 绳 |
| 1 | sound far | 绽 | 定 | zhàn vs dìng | 绽 |
| 1 | sound far | 缊 | 昷 | yūn vs wēn | 蕴 |
| 1 | sound far | 缪 | 翏 | móu vs liù | 缪 |
| 1 | sound far | 缳 | 睘 | huán vs qióng | 缳 |
| 1 | sound far | 缺 | 夬 | quē vs guài | 缺 |
| 1 | sound far | 罅 | 虖 | xià vs hū | 罅 |
| 1 | sound far | 羯 | 曷 | jié vs hé | 羯 |
| 1 | sound far | 翘 | 尧 | qiào vs yáo | 翘 |
| 1 | sound far | 翠 | 卒 | cuì vs zú | 翠 |
| 1 | sound far | 翹 | 堯 | qiào vs yáo | 翹 |
| 1 | sound far | 耀 | 翟 | yào vs dí | 耀 |
| 1 | sound far | 耐 | 而 | nài vs ér | 耐 |
| 1 | sound far | 耕 | 井 | gēng vs jǐng | 耕 |
| 1 | sound far | 耨 | 辱 | nòu vs rǔ | 耨 |
| 1 | sound far | 耽 | 冘 | dān vs yín | 耽 |
| 1 | sound far | 聊 | 卯 | liáo vs mǎo | 聊 |
| 1 | sound far | 聒 | 舌 | guā vs shé | 聒 |
| 1 | sound far | 聲 | 殸 | shēng vs qìng | 聲 |
| 1 | sound far | 肓 | 亡 | huāng vs wáng | 肓 |
| 1 | sound far | 肘 | 寸 | zhǒu vs cùn | 肘 |
| 1 | sound far | 肟 | 亏 | wò vs kuī | 肟 |
| 1 | sound far | 胖 | 半 | pàng vs bàn | 胖 |
| 1 | sound far | 胼 | 并 | pián vs bìng | 胼 |
| 1 | sound far | 脍 | 会 | kuài vs huì | 脍 |
| 1 | sound far | 脚 | 却 | jiǎo vs què | 脚 |
| 1 | sound far | 脫 | 兌 | tuō vs duì | 脫 |
| 1 | sound far | 脱 | 兑 | tuō vs duì | 脱 |
| 1 | sound far | 脾 | 卑 | pí vs bēi | 脾 |
| 1 | sound far | 腊 | 昔 | là vs xī | 腊 |
| 1 | sound far | 腎 | 臤 | shèn vs qiān | 腎 |
| 1 | sound far | 腔 | 空 | qiāng vs kōng | 腔 |
| 1 | sound far | 腳 | 卻 | jiǎo vs què | 腳 |
| 1 | sound far | 腺 | 泉 | xiàn vs quán | 腺 |
| 1 | sound far | 腻 | 贰 | nì vs èr | 腻 |
| 1 | sound far | 膊 | 尃 | bó vs fū | 膊 |
| 1 | sound far | 膠 | 翏 | jiāo vs liù | 膠 |
| 1 | sound far | 膩 | 貳 | nì vs èr | 膩 |
| 1 | sound far | 膾 | 會 | kuài vs huì | 膾 |
| 1 | sound far | 臀 | 殿 | tún vs diàn | 臀 |
| 1 | sound far | 臻 | 秦 | zhēn vs qín | 臻 |
| 1 | sound far | 舵 | 它 | duò vs tā | 舵 |
| 1 | sound far | 船 | 㕣 | chuán vs yǎn | 船 |
| 1 | sound far | 艄 | 肖 | shāo vs xiào | 艄 |
| 1 | sound far | 艰 | 艮 | jiān vs gěn | 艰 |
| 1 | sound far | 艱 | 艮 | jiān vs gěn | 艱 |
| 1 | sound far | 苟 | 句 | gǒu vs jù | 苟 |
| 1 | sound far | 苧 | 宁 | zhù vs níng | 苧 |
| 1 | sound far | 苴 | 且 | jū vs qiě | 苴 |
| 1 | sound far | 茁 | 出 | zhuó vs chū | 茁 |
| 1 | sound far | 茂 | 戊 | mào vs wù | 茂 |
| 1 | sound far | 茜 | 西 | qiàn vs xī | 茜 |
| 1 | sound far | 茬 | 在 | chá vs zài | 茬 |
| 1 | sound far | 荔 | 劦 | lì vs xié | 荔 |
| 1 | sound far | 荽 | 妥 | suī vs tuǒ | 荽 |
| 1 | sound far | 莘 | 辛 | shēn vs xīn | 莘 |
| 1 | sound far | 莞 | 完 | guǎn vs wán | 莞 |
| 1 | sound far | 莠 | 秀 | yǒu vs xiù | 莠 |
| 1 | sound far | 莴 | 呙 | wō vs guō | 莴 |
| 1 | sound far | 菅 | 官 | jiān vs guān | 菅 |
| 1 | sound far | 萃 | 卒 | cuì vs zú | 萃 |
| 1 | sound far | 萑 | 隹 | huán vs zhuī | 舊 |
| 1 | sound far | 蓋 | 盍 | gài vs hé | 蓋 |
| 1 | sound far | 蓑 | 衰 | suō vs shuāi | 蓑 |
| 1 | sound far | 蓝 | 监 | lán vs jiān | 蓝 |
| 1 | sound far | 蔔 | 匐 | bó vs fú | 蔔 |
| 1 | sound far | 蔗 | 庶 | zhè vs shù | 蔗 |
| 1 | sound far | 蔡 | 祭 | cài vs jì | 蔡 |
| 1 | sound far | 蔫 | 焉 | niān vs yān | 蔫 |
| 1 | sound far | 蔷 | 啬 | qiáng vs sè | 蔷 |
| 1 | sound far | 蕈 | 覃 | xùn vs tán | 蕈 |
| 1 | sound far | 蕊 | 惢 | ruǐ vs suǒ | 蕊 |
| 1 | sound far | 薔 | 嗇 | qiáng vs sè | 薔 |
| 1 | sound far | 薮 | 数 | sǒu vs shù | 薮 |
| 1 | sound far | 藍 | 監 | lán vs jiān | 藍 |
| 1 | sound far | 藥 | 樂 | yào vs lè | 藥 |
| 1 | sound far | 藪 | 數 | sǒu vs shù | 藪 |
| 1 | sound far | 蘖 | 薛 | niè vs xuē | 蘖 |
| 1 | sound far | 虧 | 雐 | kuī vs hū | 虧 |
| 1 | sound far | 蚋 | 內 | ruì vs nèi | 蚋 |
| 1 | sound far | 蚌 | 丰 | bàng vs fēng | 蚌 |
| 1 | sound far | 蚕 | 天 | cán vs tiān | 蚕 |
| 1 | sound far | 蛇 | 它 | shé vs tā | 蛇 |
| 1 | sound far | 蛙 | 圭 | wā vs guī | 蛙 |
| 1 | sound far | 蛾 | 我 | é vs wǒ | 蛾 |
| 1 | sound far | 蜗 | 呙 | wō vs guō | 蜗 |
| 1 | sound far | 蜡 | 昔 | là vs xī | 蜡 |
| 1 | sound far | 蜮 | 或 | yù vs huò | 蜮 |
| 1 | sound far | 蜱 | 卑 | pí vs bēi | 蜱 |
| 1 | sound far | 蝇 | 黾 | yíng vs miǎn | 蝇 |
| 1 | sound far | 蝎 | 曷 | xiē vs hé | 蝎 |
| 1 | sound far | 蝨 | 卂 | shī vs xùn | 蝨 |
| 1 | sound far | 蝶 | 枼 | dié vs yè | 蝶 |
| 1 | sound far | 蝸 | 咼 | wō vs guō | 蝸 |
| 1 | sound far | 蟀 | 率 | shuài vs lǜ | 蟀 |
| 1 | sound far | 蠅 | 黽 | yíng vs miǎn | 蠅 |
| 1 | sound far | 蠹 | 橐 | dù vs tuó | 蠹 |
| 1 | sound far | 蠻 | 䜌 | mán vs luán | 蠻 |
| 1 | sound far | 衔 | 钅 | xián vs jīn | 衔 |
| 1 | sound far | 街 | 圭 | jiē vs guī | 街 |
| 1 | sound far | 衙 | 吾 | yá vs wú | 衙 |
| 1 | sound far | 衡 | 行 | héng vs xíng | 衡 |
| 1 | sound far | 袂 | 夬 | mèi vs guài | 袂 |
| 1 | sound far | 袖 | 由 | xiù vs yóu | 袖 |
| 1 | sound far | 袜 | 末 | wà vs mò | 袜 |
| 1 | sound far | 袞 | 㕣 | gǔn vs yǎn | 滾 |
| 1 | sound far | 被 | 皮 | bèi vs pí | 被 |
| 1 | sound far | 褴 | 监 | lán vs jiān | 褴 |
| 1 | sound far | 褶 | 習 | zhě vs xí | 褶 |
| 1 | sound far | 褻 | 埶 | xiè vs yì | 褻 |
| 1 | sound far | 襤 | 監 | lán vs jiān | 襤 |
| 1 | sound far | 襪 | 蔑 | wà vs miè | 襪 |
| 1 | sound far | 襯 | 親 | chèn vs qīn | 襯 |
| 1 | sound far | 訃 | 卜 | fù vs bo | 訃 |
| 1 | sound far | 訓 | 川 | xùn vs chuān | 訓 |
| 1 | sound far | 訛 | 化 | é vs huà | 訛 |
| 1 | sound far | 訣 | 夬 | jué vs guài | 訣 |
| 1 | sound far | 訴 | 斥 | sù vs chì | 訴 |
| 1 | sound far | 詛 | 且 | zǔ vs qiě | 詛 |
| 1 | sound far | 詫 | 宅 | chà vs zhái | 詫 |
| 1 | sound far | 詭 | 危 | guǐ vs wēi | 詭 |
| 1 | sound far | 詳 | 羊 | xiáng vs yáng | 詳 |
| 1 | sound far | 誒 | 矣 | éi vs yǐ | 誒 |
| 1 | sound far | 誓 | 折 | shì vs zhé | 誓 |
| 1 | sound far | 誘 | 秀 | yòu vs xiù | 誘 |
| 1 | sound far | 誨 | 每 | huì vs měi | 誨 |
| 1 | sound far | 說 | 兌 | shuō vs duì | 說 |
| 1 | sound far | 課 | 果 | kè vs guǒ | 課 |
| 1 | sound far | 調 | 周 | diào vs zhōu | 調 |
| 1 | sound far | 諂 | 臽 | chǎn vs xiàn | 諂 |
| 1 | sound far | 諒 | 京 | liàng vs jīng | 諒 |
| 1 | sound far | 諜 | 枼 | dié vs yè | 諜 |
| 1 | sound far | 諱 | 韋 | huì vs wéi | 諱 |
| 1 | sound far | 諳 | 音 | ān vs yīn | 諳 |
| 1 | sound far | 謅 | 芻 | zhōu vs chú | 謅 |
| 1 | sound far | 講 | 冓 | jiǎng vs gòu | 講 |
| 1 | sound far | 謝 | 射 | xiè vs shè | 謝 |
| 1 | sound far | 謫 | 啇 | zhé vs dì | 謫 |
| 1 | sound far | 謳 | 區 | ōu vs qū | 謳 |
| 1 | sound far | 變 | 䜌 | biàn vs luán | 變 |
| 1 | sound far | 讓 | 襄 | ràng vs xiāng | 讓 |
| 1 | sound far | 讖 | 韱 | chèn vs xiān | 讖 |
| 1 | sound far | 讣 | 卜 | fù vs bo | 讣 |
| 1 | sound far | 讦 | 干 | jié vs gàn | 讦 |
| 1 | sound far | 训 | 川 | xùn vs chuān | 训 |
| 1 | sound far | 讳 | 韦 | huì vs wéi | 讳 |
| 1 | sound far | 讴 | 区 | ōu vs qū | 讴 |
| 1 | sound far | 讹 | 化 | é vs huà | 讹 |
| 1 | sound far | 诀 | 夬 | jué vs guài | 诀 |
| 1 | sound far | 诅 | 且 | zǔ vs qiě | 诅 |
| 1 | sound far | 诉 | 斥 | sù vs chì | 诉 |
| 1 | sound far | 诌 | 刍 | zhōu vs chú | 诌 |
| 1 | sound far | 诡 | 危 | guǐ vs wēi | 诡 |
| 1 | sound far | 详 | 羊 | xiáng vs yáng | 详 |
| 1 | sound far | 诧 | 宅 | chà vs zhái | 诧 |
| 1 | sound far | 诱 | 秀 | yòu vs xiù | 诱 |
| 1 | sound far | 诲 | 每 | huì vs měi | 诲 |
| 1 | sound far | 说 | 兑 | shuō vs duì | 说 |
| 1 | sound far | 诶 | 矣 | éi vs yǐ | 诶 |
| 1 | sound far | 诹 | 取 | zōu vs qǔ | 诹 |
| 1 | sound far | 课 | 果 | kè vs guǒ | 课 |
| 1 | sound far | 调 | 周 | diào vs zhōu | 调 |
| 1 | sound far | 谄 | 臽 | chǎn vs xiàn | 谄 |
| 1 | sound far | 谅 | 京 | liàng vs jīng | 谅 |
| 1 | sound far | 谍 | 枼 | dié vs yè | 谍 |
| 1 | sound far | 谙 | 音 | ān vs yīn | 谙 |
| 1 | sound far | 谢 | 射 | xiè vs shè | 谢 |
| 1 | sound far | 谪 | 啇 | zhé vs dì | 谪 |
| 1 | sound far | 谶 | 韱 | chèn vs xiān | 谶 |
| 1 | sound far | 貂 | 召 | diāo vs zhào | 貂 |
| 1 | sound far | 貉 | 各 | háo vs gè | 貉 |
| 1 | sound far | 貧 | 分 | pín vs fēn | 貧 |
| 1 | sound far | 貪 | 今 | tān vs jīn | 貪 |
| 1 | sound far | 貯 | 宁 | zhù vs níng | 貯 |
| 1 | sound far | 貶 | 乏 | biǎn vs fá | 貶 |
| 1 | sound far | 貼 | 占 | tiē vs zhàn | 貼 |
| 1 | sound far | 貽 | 台 | yí vs tái | 貽 |
| 1 | sound far | 賀 | 加 | hè vs jiā | 賀 |
| 1 | sound far | 賂 | 各 | lù vs gè | 賂 |
| 1 | sound far | 賃 | 任 | lìn vs rèn | 賃 |
| 1 | sound far | 賄 | 有 | huì vs yǒu | 賄 |
| 1 | sound far | 賭 | 者 | dǔ vs zhě | 賭 |
| 1 | sound far | 賺 | 兼 | zhuàn vs jiān | 賺 |
| 1 | sound far | 贪 | 今 | tān vs jīn | 贪 |
| 1 | sound far | 贫 | 分 | pín vs fēn | 贫 |
| 1 | sound far | 贬 | 乏 | biǎn vs fá | 贬 |
| 1 | sound far | 贴 | 占 | tiē vs zhàn | 贴 |
| 1 | sound far | 贺 | 加 | hè vs jiā | 贺 |
| 1 | sound far | 贻 | 台 | yí vs tái | 贻 |
| 1 | sound far | 贾 | 覀 | jiǎ vs xī | 贾 |
| 1 | sound far | 贿 | 有 | huì vs yǒu | 贿 |
| 1 | sound far | 赁 | 任 | lìn vs rèn | 赁 |
| 1 | sound far | 赂 | 各 | lù vs gè | 赂 |
| 1 | sound far | 赌 | 者 | dǔ vs zhě | 赌 |
| 1 | sound far | 赚 | 兼 | zhuàn vs jiān | 赚 |
| 1 | sound far | 赛 | 𡨄 | sài vs xià | 赛 |
| 1 | sound far | 赢 | 𣎆 | yíng vs luò | 赢 |
| 1 | sound far | 赧 | 𠬝 | nǎn vs fú | 赧 |
| 1 | sound far | 赴 | 卜 | fù vs bo | 赴 |
| 1 | sound far | 趄 | 且 | jū vs qiě | 趄 |
| 1 | sound far | 趙 | 肖 | zhào vs xiào | 趙 |
| 1 | sound far | 跄 | 仓 | qiāng vs cāng | 跄 |
| 1 | sound far | 跌 | 失 | diē vs shī | 跌 |
| 1 | sound far | 跚 | 册 | shān vs cè | 跚 |
| 1 | sound far | 跛 | 皮 | bǒ vs pí | 跛 |
| 1 | sound far | 跪 | 危 | guì vs wēi | 跪 |
| 1 | sound far | 跳 | 兆 | tiào vs zhào | 跳 |
| 1 | sound far | 踝 | 果 | huái vs guǒ | 踝 |
| 1 | sound far | 踹 | 耑 | chuài vs duān | 踹 |
| 1 | sound far | 蹉 | 差 | cuō vs chà | 蹉 |
| 1 | sound far | 蹌 | 倉 | qiāng vs cāng | 蹌 |
| 1 | sound far | 蹙 | 戚 | cù vs qī | 蹙 |
| 1 | sound far | 蹟 | 責 | jī vs zé | 蹟 |
| 1 | sound far | 蹴 | 就 | cù vs jiù | 蹴 |
| 1 | sound far | 蹺 | 堯 | qiāo vs yáo | 蹺 |
| 1 | sound far | 躇 | 著 | chú vs zhe | 躇 |
| 1 | sound far | 躍 | 翟 | yuè vs dí | 躍 |
| 1 | sound far | 軌 | 九 | guǐ vs jiǔ | 軌 |
| 1 | sound far | 軒 | 干 | xuān vs gàn | 軒 |
| 1 | sound far | 輒 | 耴 | zhé vs yì | 輒 |
| 1 | sound far | 輝 | 軍 | huī vs jūn | 輝 |
| 1 | sound far | 輾 | 展 | niǎn vs zhǎn | 輾 |
| 1 | sound far | 轄 | 害 | xiá vs hài | 轄 |
| 1 | sound far | 轧 | 乚 | yà vs gōu | 轧 |
| 1 | sound far | 轨 | 九 | guǐ vs jiǔ | 轨 |
| 1 | sound far | 轩 | 干 | xuān vs gàn | 轩 |
| 1 | sound far | 辄 | 耴 | zhé vs yì | 辄 |
| 1 | sound far | 辉 | 军 | huī vs jūn | 辉 |
| 1 | sound far | 辖 | 害 | xiá vs hài | 辖 |
| 1 | sound far | 辗 | 展 | niǎn vs zhǎn | 辗 |
| 1 | sound far | 辣 | 束 | là vs shù | 辣 |
| 1 | sound far | 辫 | 辛 | biàn vs xīn | 辫 |
| 1 | sound far | 辮 | 辛 | biàn vs xīn | 辮 |
| 1 | sound far | 迈 | 万 | mài vs wàn | 迈 |
| 1 | sound far | 迎 | 卬 | yíng vs áng | 迎 |
| 1 | sound far | 迢 | 召 | tiáo vs zhào | 迢 |
| 1 | sound far | 迪 | 由 | dí vs yóu | 迪 |
| 1 | sound far | 迫 | 白 | pò vs bái | 迫 |
| 1 | sound far | 迭 | 失 | dié vs shī | 迭 |
| 1 | sound far | 透 | 秀 | tòu vs xiù | 透 |
| 1 | sound far | 這 | 言 | zhè vs yán | 這 |
| 1 | sound far | 逝 | 折 | shì vs zhé | 逝 |
| 1 | sound far | 逮 | 隶 | dǎi vs lì | 逮 |
| 1 | sound far | 逵 | 坴 | kuí vs lù | 逵 |
| 1 | sound far | 逼 | 畐 | bī vs fú | 逼 |
| 1 | sound far | 遗 | 贵 | yí vs guì | 遗 |
| 1 | sound far | 遮 | 庶 | zhē vs shù | 遮 |
| 1 | sound far | 遺 | 貴 | yí vs guì | 遺 |
| 1 | sound far | 邀 | 敫 | yāo vs jiǎo | 邀 |
| 1 | sound far | 邁 | 萬 | mài vs wàn | 邁 |
| 1 | sound far | 還 | 睘 | hái vs qióng | 還 |
| 1 | sound far | 邢 | 开 | xíng vs kāi | 邢 |
| 1 | sound far | 邪 | 牙 | xié vs yá | 邪 |
| 1 | sound far | 邹 | 刍 | zōu vs chú | 邹 |
| 1 | sound far | 郇 | 旬 | huán vs xún | 郇 |
| 1 | sound far | 郝 | 赤 | hǎo vs chì | 郝 |
| 1 | sound far | 部 | 咅 | bù vs pǒu | 部 |
| 1 | sound far | 郴 | 林 | chēn vs lín | 郴 |
| 1 | sound far | 鄒 | 芻 | zōu vs chú | 鄒 |
| 1 | sound far | 酌 | 勺 | zhuó vs sháo | 酌 |
| 1 | sound far | 酒 | 酉 | jiǔ vs yǒu | 酒 |
| 1 | sound far | 酪 | 各 | lào vs gè | 酪 |
| 1 | sound far | 酷 | 告 | kù vs gào | 酷 |
| 1 | sound far | 酸 | 夋 | suān vs qūn | 酸 |
| 1 | sound far | 醋 | 昔 | cù vs xī | 醋 |
| 1 | sound far | 醞 | 昷 | yùn vs wēn | 醞 |
| 1 | sound far | 針 | 十 | zhēn vs shí | 針 |
| 1 | sound far | 釣 | 勺 | diào vs sháo | 釣 |
| 1 | sound far | 鈕 | 丑 | niǔ vs chǒu | 鈕 |
| 1 | sound far | 鉗 | 甘 | qián vs gān | 鉗 |
| 1 | sound far | 鉛 | 㕣 | qiān vs yǎn | 鉛 |
| 1 | sound far | 鉤 | 句 | gōu vs jù | 鉤 |
| 1 | sound far | 銀 | 艮 | yín vs gěn | 銀 |
| 1 | sound far | 銜 | 金 | xián vs jīn | 銜 |
| 1 | sound far | 錯 | 昔 | cuò vs xī | 錯 |
| 1 | sound far | 鎧 | 豈 | kǎi vs qǐ | 鎧 |
| 1 | sound far | 鏖 | 鹿 | áo vs lù | 鏖 |
| 1 | sound far | 鏽 | 肅 | xiù vs sù | 鏽 |
| 1 | sound far | 鐲 | 蜀 | zhuó vs shǔ | 鐲 |
| 1 | sound far | 鑄 | 壽 | zhù vs shòu | 鑄 |
| 1 | sound far | 鑠 | 樂 | shuò vs lè | 鑠 |
| 1 | sound far | 鑣 | 麃 | biāo vs páo | 鑣 |
| 1 | sound far | 针 | 十 | zhēn vs shí | 针 |
| 1 | sound far | 钓 | 勺 | diào vs sháo | 钓 |
| 1 | sound far | 钮 | 丑 | niǔ vs chǒu | 钮 |
| 1 | sound far | 钳 | 甘 | qián vs gān | 钳 |
| 1 | sound far | 铄 | 乐 | shuò vs lè | 铄 |
| 1 | sound far | 铅 | 㕣 | qiān vs yǎn | 铅 |
| 1 | sound far | 铎 | 𠬤 | duó vs yì | 铎 |
| 1 | sound far | 铠 | 岂 | kǎi vs qǐ | 铠 |
| 1 | sound far | 铡 | 则 | zhá vs zé | 铡 |
| 1 | sound far | 银 | 艮 | yín vs gěn | 银 |
| 1 | sound far | 铸 | 寿 | zhù vs shòu | 铸 |
| 1 | sound far | 铿 | 坚 | kēng vs jiān | 铿 |
| 1 | sound far | 锇 | 我 | é vs wǒ | 锇 |
| 1 | sound far | 错 | 昔 | cuò vs xī | 错 |
| 1 | sound far | 镯 | 蜀 | zhuó vs shǔ | 镯 |
| 1 | sound far | 镳 | 麃 | biāo vs páo | 镳 |
| 1 | sound far | 閘 | 甲 | zhá vs jiǎ | 閘 |
| 1 | sound far | 閱 | 兌 | yuè vs duì | 閱 |
| 1 | sound far | 閵 | 門 | lìn vs mén | 躪 |
| 1 | sound far | 閻 | 臽 | yán vs xiàn | 閻 |
| 1 | sound far | 閾 | 或 | yù vs huò | 閾 |
| 1 | sound far | 闆 | 品 | bǎn vs pǐn | 闆 |
| 1 | sound far | 闸 | 甲 | zhá vs jiǎ | 闸 |
| 1 | sound far | 阄 | 龟 | jiū vs guī | 阄 |
| 1 | sound far | 阅 | 兑 | yuè vs duì | 阅 |
| 1 | sound far | 阈 | 或 | yù vs huò | 阈 |
| 1 | sound far | 阋 | 兒 | xì vs ér | 阋 |
| 1 | sound far | 阎 | 臽 | yán vs xiàn | 阎 |
| 1 | sound far | 阻 | 且 | zǔ vs qiě | 阻 |
| 1 | sound far | 陈 | 东 | chén vs dōng | 陈 |
| 1 | sound far | 陌 | 百 | mò vs bǎi | 陌 |
| 1 | sound far | 限 | 艮 | xiàn vs gěn | 限 |
| 1 | sound far | 院 | 完 | yuàn vs wán | 院 |
| 1 | sound far | 陳 | 東 | chén vs dōng | 陳 |
| 1 | sound far | 陴 | 卑 | pí vs bēi | 陴 |
| 1 | sound far | 隘 | 益 | ài vs yì | 隘 |
| 1 | sound far | 隸 | 柰 | lì vs nài | 隸 |
| 1 | sound far | 雄 | 厷 | xióng vs gōng | 雄 |
| 1 | sound far | 雕 | 周 | diāo vs zhōu | 雕 |
| 1 | sound far | 雜 | 集 | zá vs jí | 雜 |
| 1 | sound far | 霎 | 妾 | shà vs qiè | 霎 |
| 1 | sound far | 霓 | 兒 | ní vs ér | 霓 |
| 1 | sound far | 霭 | 谒 | ǎi vs yè | 霭 |
| 1 | sound far | 霾 | 貍 | mái vs lí | 霾 |
| 1 | sound far | 静 | 争 | jìng vs zhēng | 静 |
| 1 | sound far | 靜 | 爭 | jìng vs zhēng | 靜 |
| 1 | sound far | 靴 | 化 | xuē vs huà | 靴 |
| 1 | sound far | 鞋 | 圭 | xié vs guī | 鞋 |
| 1 | sound far | 鞠 | 革 | jū vs gé | 鞠 |
| 1 | sound far | 韰 | 韭 | xiè vs jiǔ | 瀣 |
| 1 | sound far | 項 | 工 | xiàng vs gōng | 項 |
| 1 | sound far | 順 | 川 | shùn vs chuān | 順 |
| 1 | sound far | 頊 | 王 | xū vs wáng | 頊 |
| 1 | sound far | 頑 | 元 | wán vs yuán | 頑 |
| 1 | sound far | 頒 | 分 | bān vs fēn | 頒 |
| 1 | sound far | 頦 | 亥 | kē vs hài | 頦 |
| 1 | sound far | 顆 | 果 | kē vs guǒ | 顆 |
| 1 | sound far | 顰 | 卑 | pín vs bēi | 顰 |
| 1 | sound far | 项 | 工 | xiàng vs gōng | 项 |
| 1 | sound far | 顺 | 川 | shùn vs chuān | 顺 |
| 1 | sound far | 顼 | 王 | xū vs wáng | 顼 |
| 1 | sound far | 顽 | 元 | wán vs yuán | 顽 |
| 1 | sound far | 颀 | 斤 | qí vs jīn | 颀 |
| 1 | sound far | 颁 | 分 | bān vs fēn | 颁 |
| 1 | sound far | 颏 | 亥 | kē vs hài | 颏 |
| 1 | sound far | 颗 | 果 | kē vs guǒ | 颗 |
| 1 | sound far | 颦 | 卑 | pín vs bēi | 颦 |
| 1 | sound far | 颯 | 立 | sà vs lì | 颯 |
| 1 | sound far | 飒 | 立 | sà vs lì | 飒 |
| 1 | sound far | 飴 | 台 | yí vs tái | 飴 |
| 1 | sound far | 餒 | 妥 | něi vs tuǒ | 餒 |
| 1 | sound far | 餓 | 我 | è vs wǒ | 餓 |
| 1 | sound far | 饴 | 台 | yí vs tái | 饴 |
| 1 | sound far | 饿 | 我 | è vs wǒ | 饿 |
| 1 | sound far | 馁 | 妥 | něi vs tuǒ | 馁 |
| 1 | sound far | 馨 | 殸 | xīn vs qìng | 馨 |
| 1 | sound far | 馱 | 大 | tuó vs dà | 馱 |
| 1 | sound far | 馳 | 也 | chí vs yě | 馳 |
| 1 | sound far | 馴 | 川 | xún vs chuān | 馴 |
| 1 | sound far | 駁 | 爻 | bó vs yáo | 駁 |
| 1 | sound far | 駱 | 各 | luò vs gè | 駱 |
| 1 | sound far | 騁 | 甹 | chěng vs pīng | 騁 |
| 1 | sound far | 騰 | 朕 | téng vs zhèn | 騰 |
| 1 | sound far | 驗 | 僉 | yàn vs qiān | 驗 |
| 1 | sound far | 驟 | 聚 | zhòu vs jù | 驟 |
| 1 | sound far | 驮 | 大 | tuó vs dà | 驮 |
| 1 | sound far | 驯 | 川 | xún vs chuān | 驯 |
| 1 | sound far | 驰 | 也 | chí vs yě | 驰 |
| 1 | sound far | 驳 | 爻 | bó vs yáo | 驳 |
| 1 | sound far | 骁 | 尧 | xiāo vs yáo | 骁 |
| 1 | sound far | 骆 | 各 | luò vs gè | 骆 |
| 1 | sound far | 骋 | 甹 | chěng vs pīng | 骋 |
| 1 | sound far | 验 | 佥 | yàn vs qiān | 验 |
| 1 | sound far | 骤 | 聚 | zhòu vs jù | 骤 |
| 1 | sound far | 髁 | 果 | kē vs guǒ | 髁 |
| 1 | sound far | 髂 | 客 | qià vs kè | 髂 |
| 1 | sound far | 鬩 | 兒 | xì vs ér | 鬩 |
| 1 | sound far | 鬮 | 龜 | jiū vs guī | 鬮 |
| 1 | sound far | 鬳 | 虍 | yàn vs hū | 獻 |
| 1 | sound far | 魄 | 白 | pò vs bái | 魄 |
| 1 | sound far | 鮪 | 有 | wěi vs yǒu | 鮪 |
| 1 | sound far | 鯛 | 周 | diāo vs zhōu | 鯛 |
| 1 | sound far | 鰈 | 枼 | dié vs yè | 鰈 |
| 1 | sound far | 鰥 | 眔 | guān vs dà | 鰥 |
| 1 | sound far | 鱠 | 會 | kuài vs huì | 鱠 |
| 1 | sound far | 鲇 | 占 | nián vs zhàn | 鲇 |
| 1 | sound far | 鲔 | 有 | wěi vs yǒu | 鲔 |
| 1 | sound far | 鲙 | 会 | kuài vs huì | 鲙 |
| 1 | sound far | 鲷 | 周 | diāo vs zhōu | 鲷 |
| 1 | sound far | 鲽 | 枼 | dié vs yè | 鲽 |
| 1 | sound far | 鳏 | 眔 | guān vs dà | 鳏 |
| 1 | sound far | 鳧 | 几 | fú vs jǐ | 鳧 |
| 1 | sound far | 鴆 | 冘 | zhèn vs yín | 鴆 |
| 1 | sound far | 鴈 | 厂 | yàn vs chǎng | 贗 |
| 1 | sound far | 鴨 | 甲 | yā vs jiǎ | 鴨 |
| 1 | sound far | 鴴 | 行 | héng vs xíng | 鴴 |
| 1 | sound far | 鴻 | 江 | hóng vs jiāng | 鴻 |
| 1 | sound far | 鵝 | 我 | é vs wǒ | 鵝 |
| 1 | sound far | 鵲 | 昔 | què vs xī | 鵲 |
| 1 | sound far | 鶉 | 享 | chún vs xiǎng | 鶉 |
| 1 | sound far | 鷓 | 庶 | zhè vs shù | 鷓 |
| 1 | sound far | 鷗 | 區 | ōu vs qū | 鷗 |
| 1 | sound far | 鸥 | 区 | ōu vs qū | 鸥 |
| 1 | sound far | 鸩 | 冘 | zhèn vs yín | 鸩 |
| 1 | sound far | 鸭 | 甲 | yā vs jiǎ | 鸭 |
| 1 | sound far | 鸻 | 行 | héng vs xíng | 鸻 |
| 1 | sound far | 鸿 | 江 | hóng vs jiāng | 鸿 |
| 1 | sound far | 鹅 | 我 | é vs wǒ | 鹅 |
| 1 | sound far | 鹊 | 昔 | què vs xī | 鹊 |
| 1 | sound far | 鹑 | 享 | chún vs xiǎng | 鹑 |
| 1 | sound far | 鹧 | 庶 | zhè vs shù | 鹧 |
| 1 | sound far | 鹽 | 監 | yán vs jiān | 鹽 |
| 1 | sound far | 鹾 | 差 | cuó vs chà | 鹾 |
| 1 | sound far | 麾 | 麻 | huī vs má | 麾 |
| 1 | sound far | 黏 | 占 | nián vs zhàn | 黏 |
| 1 | sound far | 黔 | 今 | qián vs jīn | 黔 |
| 1 | sound far | 默 | 黑 | mò vs hēi | 默 |
| 1 | sound far | 點 | 占 | diǎn vs zhàn | 點 |
| 1 | sound far | 黠 | 吉 | xiá vs jí | 黠 |
| 1 | sound far | 黩 | 卖 | dú vs mài | 黩 |
| 1 | sound far | 黯 | 音 | àn vs yīn | 黯 |
| 1 | sound far | 齋 | 齊 | zhāi vs qí | 齋 |
| 1 | sound far | 齟 | 且 | jǔ vs qiě | 齟 |
| 1 | sound far | 齧 | 㓞 | niè vs qià | 齧 |
| 1 | sound far | 齪 | 足 | chuò vs zú | 齪 |
| 1 | sound far | 龃 | 且 | jǔ vs qiě | 龃 |
| 1 | sound far | 龊 | 足 | chuò vs zú | 龊 |
| 1 | sound far | 龐 | 龍 | páng vs lóng | 龐 |
| 1 | sound far | 龕 | 合 | kān vs hé | 龕 |
| 1 | sound far | 龛 | 合 | kān vs hé | 龛 |
| 1 | sound far | 𠩺 | 未 | xī vs wèi | 釐 |
| 1 | simplification | 堕 |  | Simplified from 墮 (elimination of 工). | 堕 |
| 1 | simplification | 壳 |  | Simplified from 殻 (elimination of 殳). | 壳 |
| 1 | simplification | 庆 |  | Simplified from 慶 (elimination of bottom right component to 大) in the 1956 Chinese Character Simplification Scheme by the People's Republic of China. This character is not known to have existed prior to that. | 庆 |
| 1 | simplification | 戟 |  | Simplified from 𢧢 (elimination of 人), an ideogrammic compound (會意 /会意): 榦 (“branch”) + 戈 (“dagger-axe”), in which 榦 was reduced to 倝. | 戟 |
| 1 | simplification | 旷 |  | Simplified from 曠 (elimination of 黃). | 旷 |
| 1 | simplification | 汉 |  | Simplified from 漢 (elimination of right component to 又 (yòu)) in the 1956 Chinese Character Simplification Scheme by the People's Republic of China. Not known to have existed prior to that. | 汉 |
| 1 | simplification | 灭 |  | Simplified from 滅 (elimination of 氵 and 戊) | 灭 |
| 1 | simplification | 疟 |  | Simplified from 瘧 (elimination of 虍) | 疟 |
| 1 | simplification | 盘 |  | Simplified from 盤 (elimination of 殳) | 盘 |
| 1 | simplification | 粪 |  | Simplified from 糞 (elimination of 田). First appears in the 1956 Chinese Character Simplification Scheme. | 粪 |
| 1 | simplification | 蚝 |  | Simplified from 𧐢 (c. 1927). | 蚝 |
| 1 | simplification | 誊 |  | Simplified from 謄 (elimination of 月) | 誊 |
| 1 | simplification | 雾 |  | Simplified from 霧 (elimination of 矛) | 雾 |
