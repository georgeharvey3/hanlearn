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

Gaps: 1160.

| HSK characters | Gap | Character | Part | Detail | Characters |
| --- | --- | --- | --- | --- | --- |
| 104 | no strokes | 辶 | 止 | 止 | 導 巡 篷 糙 縫 缝 腿 莲 蓬 蓮 謎 譴 +92 |
| 43 | no strokes | 钅 | 士 呂 亼 | 士 + 呂 + 亼 | 衔 针 钉 钓 钙 钞 钟 钢 钥 钦 钧 钩 +31 |
| 42 | no strokes | 金 | 士 呂 亼 | 士 + 呂 + 亼 | 欽 瀏 金 釘 針 釣 鈔 鈞 鈴 鉗 鉛 鉤 +30 |
| 31 | no parts | 从 |  | Ideogrammic compound (會意) – a person (人) walking with another person in the same | 丛 从 俠 儉 劍 坐 夾 峽 座 從 挫 挾 +19 |
| 25 | no strokes | 艮 | 目 人 | 目 + 人 | 即 嚼 垦 墾 很 恨 慨 懇 既 根 概 溉 +13 |
| 22 | no strokes | 尚 | 八 向 | 八 + 向 | 倘 償 党 嘗 堂 嫦 尚 常 廠 掌 撐 擋 +10 |
| 21 | no strokes | 廾 | 𠂇 又 | 𠂇 + 又 | 卉 喷 噴 墳 开 异 弃 弄 弈 弊 愤 憤 +9 |
| 20 | no strokes | 飠 | 亼 皀 | 亼 + 皀 | 蝕 飢 飯 飲 飼 飽 飾 餃 餅 餌 餒 餓 +8 |
| 17 | no strokes | 共 | 廾 口 | 廾 + 口 | 供 共 哄 巷 恭 拱 撰 暴 曝 殿 洪 港 +5 |
| 16 | no strokes | 生 | 屮 | 屮 + 一 | 剷 姓 性 星 牲 猩 生 產 甦 窿 胜 腥 +4 |
| 16 | no strokes | 甫 | 屮 田 | 屮 + 田 | 傅 博 哺 捕 搏 敷 縛 缚 膊 葡 薄 補 +4 |
| 16 | no strokes | 饣 | 亼 皀 | 亼 + 皀 | 蚀 饥 饭 饱 饲 饵 饶 饺 饼 饿 馁 馅 +4 |
| 14 | no parts | 天 |  | Oracle bone script: a frontal standing man (大) with four head variants: | 关 凑 吞 天 奏 娱 揍 添 湊 联 舔 誤 +2 |
| 13 | no strokes | 见 | 目 卩 | 目 + 卩 | 揽 搅 现 窥 缆 舰 见 观 规 觅 视 览 +1 |
| 12 | no strokes | 具 | 鼎 廾 | 鼎 + 廾 | 俱 具 填 巅 巔 惧 慎 真 鎮 镇 顛 颠 |
| 12 | no strokes | 監 | 臥 | 臥 + 皿 | 尷 攬 檻 濫 監 籃 纜 艦 藍 覽 鑑 鑒 |
| 11 | no strokes | 千 | 人 | 一 + 人 | 乖 動 千 懂 插 種 腫 董 衝 迁 重 |
| 11 | no strokes | 青 | 生 井 | 生 + 井 | 情 晴 清 猜 睛 精 請 请 青 静 靜 |
| 10 | no strokes | 去 | 大 口 | 大 + 口 | 丟 丢 劫 却 去 怯 摆 法 罢 脚 |
| 10 | no strokes | 寺 | 𡳿 又 | 𡳿 + 又 | 侍 寺 峙 待 持 時 特 等 詩 诗 |
| 10 | no strokes | 昜 | 丂 | 日 + 丂 | 場 揚 暢 楊 湯 燙 盪 腸 蕩 陽 |
| 10 | no strokes | 釒 | 士 呂 亼 | 士 + 呂 + 亼 | 鈣 銳 鋁 鎊 鏈 鏟 鏽 鑑 鑲 鑽 |
| 9 | no strokes | 佥 | 竹 僉 | 竹 + 僉 | 俭 剑 捡 敛 检 签 脸 险 验 |
| 9 | no strokes | 旁 | 同 | 同 + 方 | 傍 旁 榜 磅 膀 謗 谤 鎊 镑 |
| 9 | no strokes | 真 | 貝 𠂈 | 貝 + 𠂈 | 填 巅 巔 慎 真 鎮 镇 顛 颠 |
| 9 | no parts | 兼 |  | Ideogrammic compound (會意 /会意): Hand 又 (as in 肀) holding two grain stalks 禾. Comp | 兼 嫌 廉 歉 簾 謙 谦 賺 赚 |
| 9 | no parts | 化 |  | Ideogrammic compound (會意 /会意) of two 人 (“person”), one upright (亻) and one upsid | 化 华 哗 花 訛 讹 貨 货 靴 |
| 9 | sound far | 反 | 𠂆 | fǎn vs yì | 反 叛 扳 板 版 贩 返 飯 饭 |
| 9 | no story | 釆 | 釆 |  | 奧 審 悉 播 番 竊 翻 释 釋 |
| 8 | no strokes | 俞 | 舟 喻 | 舟 + 喻 | 偷 喻 愈 愉 癒 輸 输 逾 |
| 8 | no strokes | 半 | 八 牛 | 八 + 牛 | 伴 判 半 叛 拌 畔 胖 衅 |
| 8 | no strokes | 咅 | 否 | 丶 + 否 | 倍 剖 培 菩 賠 赔 部 陪 |
| 8 | no strokes | 辟 | 卩 䇂 | 卩 + 䇂 | 僻 劈 壁 臂 譬 辟 避 闢 |
| 8 | no strokes | 𠃓 | 日 丂 | 日 + 丂 | 场 扬 杨 汤 烫 畅 肠 荡 |
| 8 | no parts | 多 |  | Ideogrammic compound (會意 /会意) – two pieces of meat (肉). In the bronze script, 肉  | 侈 哆 多 够 夠 夥 爹 移 |
| 8 | no parts | 戋 |  | Simplified from 戔 | 残 浅 溅 盏 线 贱 践 钱 |
| 8 | no parts | 𠤎 |  |  | 化 华 哗 花 讹 貨 货 靴 |
| 8 | no story | 畐 | 畐 |  | 副 富 幅 福 蔔 輻 辐 逼 |
| 7 | no strokes | 付 | 又 | 亻 + 又 + 寸 | 付 俯 咐 府 符 腐 附 |
| 7 | no strokes | 兌 | 㕣 | 㕣 + 儿 | 兌 悅 稅 脫 說 銳 閱 |
| 7 | no strokes | 臽 | 鹿 凵 | 鹿 + 凵 | 掐 焰 閻 阎 陷 餡 馅 |
| 7 | no strokes | 襄 | 𤕦 | 𤕦 + 衣 | 嚷 壤 攘 讓 釀 鑲 镶 |
| 7 | no strokes | 重 | 人 東 | 人 + 東 | 動 懂 種 腫 董 衝 重 |
| 7 | no strokes | 韋 | 舛 囗 | 舛 + 囗 | 偉 圍 緯 衛 諱 違 韌 |
| 7 | no strokes | 麻 | 𣏟 | 厂 + 𣏟 | 嘛 摩 磨 蘑 魔 麻 麼 |
| 7 | no parts | 戔 |  | He Linyi: Ideogrammic compound (會意 /会意) (OC *zlaːn): two 戈 (“spear”) facing each | 殘 淺 濺 盞 賤 踐 錢 |
| 7 | sound far | 奇 | 可 | qí vs kě | 倚 奇 寄 椅 畸 騎 骑 |
| 7 | sound far | 曷 | 匃 | hé vs gài | 喝 揭 歇 渴 竭 藹 遏 |
| 6 | no strokes | 䜌 | 絲 | 絲 + 言 | 孿 彎 戀 灣 蠻 變 |
| 6 | no strokes | 产 | 生 产 | 生 + 产 | 产 剷 薩 鏟 铲 颜 |
| 6 | no strokes | 光 | 火 卩 | 火 + 卩 | 光 恍 晃 耀 輝 辉 |
| 6 | no strokes | 卑 | 甲 𠂇 | 甲 + 𠂇 | 卑 啤 牌 痺 碑 脾 |
| 6 | no strokes | 及 | 人 又 | 人 + 又 | 及 吸 圾 极 級 级 |
| 6 | no strokes | 吕 | 㫃 从 | 㫃 + 从 | 侣 宫 營 营 鋁 铝 |
| 6 | no strokes | 員 | 〇 鼎 | 〇 + 鼎 | 勛 員 圓 損 隕 韻 |
| 6 | no strokes | 壽 | 耂 𢏚 | 耂 + 𢏚 | 壽 濤 疇 禱 籌 鑄 |
| 6 | no strokes | 寿 | 耂 𢏚 | 耂 + 𢏚 | 寿 涛 畴 祷 筹 铸 |
| 6 | no strokes | 𦰩 | 水 熯 | 水 + 熯 | 嘆 攤 漢 灘 癱 難 |
| 6 | no parts | 卓 |  | Ideogrammic compound (會意 /会意) of a child (子) with a type of flag (ㅏ) on their he | 卓 悼 掉 綽 绰 罩 |
| 6 | no parts | 吉 |  | Ideogrammic compound (會意 /会意) – originally 圭 and 口 in the oracle bone script. Th | 吉 檯 洁 結 结 臺 |
| 6 | no parts | 复 |  | Ideogrammic compound (會意 /会意). | 复 履 復 腹 複 覆 |
| 6 | no parts | 夹 |  |  | 侠 夹 峡 挟 狭 颊 |
| 6 | no parts | 夾 |  | Ideogrammic compound (會意 /会意) – one person (大) holding two other people (人) unde | 俠 夾 峽 挾 狹 頰 |
| 6 | no parts | 用 |  | Phono-semantic compound (形聲 /形声): formed by adding a handle to 同 (OC *lˤoŋ). | 佣 傭 庸 憊 拥 用 |
| 6 | simplification | 产 |  | Simplified from 産 (a variant of 產) by removing 生. | 产 剷 薩 鏟 铲 颜 |
| 5 | no strokes | 丈 | 十 又 | 十 + 又 | 丈 仗 使 吏 杖 |
| 5 | no strokes | 乡 | 𠨍 皀 | 𠨍 + 皀 | 乡 嚮 擁 鄉 響 |
| 5 | no strokes | 亲 | 辛 見 | 辛 + 見 | 亲 新 薪 襯 親 |
| 5 | no strokes | 兩 | 㒳 | 一 + 㒳 | 倆 兩 滿 瞞 輛 |
| 5 | no strokes | 勾 | 丩 口 | 丩 + 口 | 勾 构 沟 购 钩 |
| 5 | no strokes | 匀 | 螾 呂 | 螾 + 呂 | 匀 均 鈞 钧 韵 |
| 5 | no strokes | 员 | 〇 鼎 | 〇 + 鼎 | 勋 员 圆 损 陨 |
| 5 | no strokes | 婁 | 爪 角 | 爪 + 角 + 女 | 屢 摟 數 樓 縷 |
| 5 | no strokes | 尹 | 又 | 丿 + 又 | 伊 君 窘 群 裙 |
| 5 | no strokes | 开 | 干 干 | 干 + 干 | 刑 型 形 研 荊 |
| 5 | no strokes | 戍 | 人 | 人 + 戈 | 幾 機 蔑 襪 譏 |
| 5 | no strokes | 敫 | 放 | 白 + 放 | 激 竅 繳 缴 邀 |
| 5 | no strokes | 更 | 𰀒 攴 | 𰀒 + 攴 | 便 更 甦 硬 鞭 |
| 5 | no strokes | 有 | 又 肉 | 又 + 肉 | 有 淆 賄 贿 郁 |
| 5 | no strokes | 疑 | 夂 | 大 + 夂 + 丨 | 凝 擬 疑 癡 礙 |
| 5 | no strokes | 皆 | 虍 几 口 | 虍 + 几 + 口 | 楷 皆 諧 谐 階 |
| 5 | no strokes | 直 | 目 | 目 + 丨 | 值 植 殖 直 置 |
| 5 | no strokes | 睪 | 目 矢 | 目 + 矢 | 擇 澤 繹 譯 釋 |
| 5 | no strokes | 舛 | 夊 𡕒 | 夊 + 𡕒 | 傑 憐 瞬 舞 鄰 |
| 5 | no strokes | 隶 | 隶 | 隶 | 康 慷 逮 隶 隸 |
| 5 | no strokes | 𠬤 | 目 矢 | 目 + 矢 | 择 泽 绎 译 释 |
| 5 | too few strokes | 票 |  | 0/11 strokes | 標 漂 票 飄 飘 |
| 5 | no parts | 介 |  | Ideogrammic compound (會意 /会意): 人 (“person”) + two marks encompassing, indicating | 介 价 尬 界 阶 |
| 5 | no parts | 卒 |  | There were 5 forms of 卒 in Shang oracle bone script (Qiu, 1990; Xuan, 2012): | 卒 碎 粹 翠 醉 |
| 5 | no parts | 堇 |  | Ideogrammic compound (會意 /会意) — a person (大) being burned in a sacrificial cerem | 僅 勤 艱 謹 谨 |
| 5 | sound far | 臤 | 臣 | qiān vs chén | 堅 緊 腎 豎 賢 |
| 5 | sound far | 闌 | 柬 | lán vs jiǎn | 攔 欄 瀾 爛 蘭 |
| 5 | no story | 票 | 𤐫 |  | 標 漂 票 飄 飘 |
| 5 | simplification | 乡 |  | Simplified from 鄉 (elimination of 郎) | 乡 嚮 擁 鄉 響 |
| 4 | no strokes | 专 | 叀 又 | 叀 + 又 | 专 传 砖 转 |
| 4 | no strokes | 仑 | 亼 冊 | 亼 + 冊 | 伦 抡 论 轮 |
| 4 | no strokes | 兰 | 艸 監 | 艸 + 監 | 兰 拦 栏 烂 |
| 4 | no strokes | 兵 | 廾 | 斤 + 廾 | 兵 宾 滨 缤 |
| 4 | no strokes | 前 | 止 舟 | 止 + 舟 | 前 剪 煎 箭 |
| 4 | no strokes | 勞 | 𬡤 | 𬡤 + 力 | 勞 嘮 撈 澇 |
| 4 | no strokes | 原 | 泉 | 泉 + 厂 | 原 愿 源 願 |
| 4 | no strokes | 叟 | 宀 火 | 宀 + 火 + 又 | 嫂 搜 瘦 艘 |
| 4 | no strokes | 夌 | 木 人 | 木 + 人 | 凌 棱 稜 陵 |
| 4 | no strokes | 奂 | 夐 廾 | 夐 + 廾 | 唤 换 焕 痪 |
| 4 | no strokes | 奐 | 夐 廾 | 夐 + 廾 | 喚 換 煥 瘓 |
| 4 | no strokes | 尞 | 眘 火 | 眘 + 火 | 僚 潦 療 遼 |
| 4 | no strokes | 市 | 兮 之 | 兮 + 之 | 市 柿 闹 鬧 |
| 4 | no strokes | 录 | 金 彔 | 金 + 彔 | 剥 录 碌 绿 |
| 4 | no strokes | 從 | 辵 | 辵 + 从 | 從 縱 聳 蹤 |
| 4 | no strokes | 或 | 員 | 戈 + 員 | 國 域 惑 或 |
| 4 | no strokes | 执 | 㚔 丮 | 㚔 + 丮 | 势 垫 执 挚 |
| 4 | no strokes | 斥 | 广 屰 | 广 + 屰 | 拆 斥 訴 诉 |
| 4 | no strokes | 昚 | 心 真 | 心 + 真 | 僚 潦 療 遼 |
| 4 | no strokes | 朝 | 屮 | 屮 + 日 + 月 | 嘲 廟 朝 潮 |
| 4 | no strokes | 爰 | 丨 | 爫 + 丨 + 又 | 援 暖 緩 缓 |
| 4 | no strokes | 电 | 雨 申 | 雨 + 申 | 掩 淹 电 電 |
| 4 | no strokes | 童 | 䇂 見 | 䇂 + 見 | 幢 撞 童 鐘 |
| 4 | no strokes | 與 | 舁 牙 | 舁 + 牙 | 嶼 與 舉 譽 |
| 4 | no strokes | 色 | 爪 卩 | 爪 + 卩 | 绝 色 艳 艷 |
| 4 | no strokes | 食 | 亼 皀 | 亼 + 皀 | 癢 食 養 餐 |
| 4 | no strokes | 𡨄 | 工 廾 | 宀 + 工 + 廾 | 塞 寨 賽 赛 |
| 4 | no parts | 冓 |  | Ideogrammic compound (會意 /会意) – two fish (魚) with their mouths facing each other | 構 溝 講 購 |
| 4 | no parts | 奏 |  | Ideogrammic compound (會意 /会意): two hands (廾) holding an object, perhaps a musica | 凑 奏 揍 湊 |
| 4 | sound far | 㒸 | 豕 | suì vs shǐ | 墜 遂 隊 隧 |
| 4 | sound far | 代 | 弋 | dài vs yì | 代 袋 貸 贷 |
| 4 | sound far | 君 | 尹 | jūn vs yǐn | 君 窘 群 裙 |
| 4 | sound far | 宛 | 夗 | wǎn vs yuàn | 婉 惋 碗 腕 |
| 4 | sound far | 巟 | 亡 | huāng vs wáng | 慌 荒 謊 谎 |
| 4 | sound far | 星 | 生 | xīng vs shēng | 星 猩 腥 醒 |
| 4 | sound far | 留 | 卯 | liú vs mǎo | 溜 留 瘤 遛 |
| 4 | sound far | 苟 | 句 | gǒu vs jù | 擎 敬 警 驚 |
| 4 | sound far | 贊 | 兟 | zàn vs shēn | 攢 讚 贊 鑽 |
| 4 | sound far | 邦 | 丰 | bāng vs fēng | 帮 綁 绑 邦 |
| 4 | no story | 㝉 | 宁 |  | 濱 繽 賓 贮 |
| 4 | no story | 卂 | 卂 |  | 汛 訊 讯 迅 |
| 4 | simplification | 难 |  | Unorthodox variant Simplified from 難 (elimination of left component to 又) found in the Ming dynasty orthographic dictionary 《俗書刊誤》. | 摊 滩 瘫 难 |
| 3 | no strokes | ⻌ | 止 | 止 | 過 遺 遼 |
| 3 | no strokes | 全 | 入 玉 | 入 + 玉 | 全 拴 栓 |
| 3 | no strokes | 刍 | 勹 屮 | 勹 + 屮 | 急 皱 趋 |
| 3 | no strokes | 卬 | 匕 | 匕 + 卩 | 仰 昂 迎 |
| 3 | no strokes | 叚 | 爪 石 | 爪 + 又 + 石 | 假 蝦 霞 |
| 3 | no strokes | 向 | 宀 | 宀 + 口 | 向 响 嚮 |
| 3 | no strokes | 埶 | 木 丮 | 木 + 丮 | 勢 熱 藝 |
| 3 | no strokes | 執 | 㚔 丮 | 㚔 + 丮 | 執 墊 摯 |
| 3 | no strokes | 夏 | 日 頁 | 日 + 頁 | 厦 夏 廈 |
| 3 | no strokes | 奉 | 丰 廾 | 丰 + 廾 | 奉 捧 棒 |
| 3 | no strokes | 宾 | 𡧍 貝 | 𡧍 + 貝 | 宾 滨 缤 |
| 3 | no strokes | 射 | 弓 矢 | 弓 + 矢 | 射 謝 谢 |
| 3 | no strokes | 屬 | 㞑 蜀 | 㞑 + 蜀 | 囑 屬 矚 |
| 3 | no strokes | 差 | 來 𠂇 | 來 + 𠂇 | 差 搓 磋 |
| 3 | no strokes | 当 | 尚 田 | 尚 + 田 | 当 挡 档 |
| 3 | no strokes | 樂 | 絲 | 絲 + 木 | 樂 爍 藥 |
| 3 | no strokes | 武 | 戈 | 戈 + 止 | 武 賦 赋 |
| 3 | no strokes | 畏 | 卜 鬼 | 卜 + 鬼 | 喂 畏 餵 |
| 3 | no strokes | 益 | 水 | 水 + 皿 | 溢 益 隘 |
| 3 | no strokes | 离 | 离 隹 | 离 + 隹 | 璃 离 離 |
| 3 | no strokes | 老 | 人 毛 | 人 + 毛 + 匕 | 嗜 姥 老 |
| 3 | no strokes | 舍 | 余 | 余 + 口 | 捨 舍 舒 |
| 3 | no strokes | 蒦 | 雈 | 雈 + 又 | 獲 穫 護 |
| 3 | no strokes | 賓 | 𡧍 | 𡧍 + 貝 | 濱 繽 賓 |
| 3 | no strokes | 赤 | 大 火 | 大 + 火 | 嚇 赤 赫 |
| 3 | no strokes | 遣 | 又 又 𠂤 | 又 + 又 + 𠂤 | 譴 谴 遣 |
| 3 | no strokes | 那 | 冄 邑 | 冄 + 邑 | 哪 挪 那 |
| 3 | no strokes | 鄉 | 𠨍 皀 | 𠨍 + 皀 | 嚮 鄉 響 |
| 3 | too few strokes | 宿 |  | 5/11 strokes | 宿 縮 缩 |
| 3 | no parts | 北 |  | Ideogrammic compound (會意 /会意) – two men back to back. Originally meaning “back”; | 乖 北 背 |
| 3 | no parts | 尼 |  | Ideogrammic compound (會意 /会意). The character does not appear as an independent c | 呢 尼 泥 |
| 3 | no parts | 昷 |  |  | 温 瘟 蕴 |
| 3 | no parts | 曹 |  | Originally 㯥 (cáo), an ideogrammic compound (會意 /会意): two bundles 東. The origina | 槽 糟 遭 |
| 3 | no parts | 章 |  | Ideogrammic compound (會意 /会意): A chisel 辛 piercing a piece of untreated jade in  | 彰 章 障 |
| 3 | sound far | 壯 | 爿 | zhuàng vs qiáng | 壯 莊 裝 |
| 3 | sound far | 委 | 禾 | wěi vs hé | 委 矮 萎 |
| 3 | sound far | 宅 | 乇 | zhái vs tuō | 宅 詫 诧 |
| 3 | sound far | 安 | 女 | ān vs nǚ | 安 按 案 |
| 3 | sound far | 感 | 咸 | gǎn vs xián | 感 憾 撼 |
| 3 | sound far | 番 | 釆 | fān vs biàn | 播 番 翻 |
| 3 | sound far | 署 | 者 | shǔ vs zhě | 曙 署 薯 |
| 3 | sound far | 義 | 我 | yì vs wǒ | 儀 義 議 |
| 3 | sound far | 臧 | 戕 | zāng vs qiāng | 臟 藏 贓 |
| 3 | sound far | 覽 | 監 | lǎn vs jiān | 攬 纜 覽 |
| 3 | sound far | 賁 | 卉 | bì vs huì | 噴 墳 憤 |
| 3 | no story | 夏 | 夏 |  | 厦 夏 廈 |
| 3 | no story | 宁 | 宁 |  | 宁 拧 貯 |
| 3 | no story | 首 | 𩠐 |  | 導 道 首 |
| 3 | simplification | 关 |  | Simplified from 関 (elimination of 門). | 关 联 送 |
| 2 | no strokes | 㝵 | 石 疑 | 石 + 疑 | 得 碍 |
| 2 | no strokes | 丞 | 卩 廾 凵 | 卩 + 廾 + 凵 | 拯 蒸 |
| 2 | no strokes | 为 | 又 象 | 又 + 象 | 为 伪 |
| 2 | no strokes | 之 | 止 一 | 止 + 一 | 之 芝 |
| 2 | no strokes | 乐 | 絲 木 | 絲 + 木 | 乐 烁 |
| 2 | no strokes | 买 | 羅 貝 | 羅 + 貝 | 买 卖 |
| 2 | no strokes | 会 | 合 𡆧 | 合 + 𡆧 | 会 绘 |
| 2 | no strokes | 冗 | 宀 儿 | 宀 + 儿 | 冗 沉 |
| 2 | no strokes | 写 | 宀 舄 | 宀 + 舄 | 写 泻 |
| 2 | no strokes | 农 | 林 辰 | 林 + 辰 | 农 浓 |
| 2 | no strokes | 冡 | 𠔼 | 𠔼 + 豕 | 朦 蒙 |
| 2 | no strokes | 制 | 朱 | 朱 + 刀 | 制 製 |
| 2 | no strokes | 匆 | 囪 心 | 囪 + 心 | 匆 葱 |
| 2 | no strokes | 县 | 目 木 糸 | 目 + 木 + 糸 | 县 悬 |
| 2 | no strokes | 唐 | 庚 | 庚 + 口 | 塘 糖 |
| 2 | no strokes | 啚 | 㐭 | 囗 + 㐭 | 圖 鄙 |
| 2 | no strokes | 善 | 誩 | 誩 + 羊 | 善 膳 |
| 2 | no strokes | 夜 | 亦 | 亦 + 夕 | 夜 液 |
| 2 | no strokes | 奄 | 盍 甲 | 盍 + 甲 | 掩 淹 |
| 2 | no strokes | 孛 | 𣎵 | 𣎵 + 子 | 勃 脖 |
| 2 | no strokes | 屋 | 𡉉 室 | 𡉉 + 室 | 屋 握 |
| 2 | no strokes | 岁 | 步 戉 | 步 + 戉 | 岁 秽 |
| 2 | no strokes | 巽 | 𠨎 丌 | 𠨎 + 丌 | 撰 選 |
| 2 | no strokes | 希 | 爻 | 爻 + 巾 | 希 稀 |
| 2 | no strokes | 度 | 石 | 石 + 又 | 度 渡 |
| 2 | no strokes | 康 | 庚 米 | 庚 + 米 | 康 慷 |
| 2 | no strokes | 庸 | 庚 同 | 庚 + 同 | 傭 庸 |
| 2 | no strokes | 御 | 午 | 午 + 卩 | 御 禦 |
| 2 | no strokes | 散 | 肉 𢽳 | 肉 + 𢽳 | 撒 散 |
| 2 | no strokes | 昏 | 日 | 氏 + 日 + 日 | 婚 昏 |
| 2 | no strokes | 春 | 艸 屯 | 艸 + 屯 + 日 | 春 蠢 |
| 2 | no strokes | 會 | 合 𡆧 | 合 + 𡆧 | 會 繪 |
| 2 | no strokes | 歲 | 步 戉 | 步 + 戉 | 歲 穢 |
| 2 | no strokes | 毀 | 𬛸 | 𬛸 + 殳 | 毀 燬 |
| 2 | no strokes | 炭 | 岸 | 火 + 岸 | 炭 碳 |
| 2 | no strokes | 為 | 又 象 | 又 + 象 | 偽 為 |
| 2 | no strokes | 然 | 肰 | 肰 + 火 | 然 燃 |
| 2 | no strokes | 畫 | 規 | 聿 + 規 | 劃 畫 |
| 2 | no strokes | 睘 | 目 袁 | 目 + 袁 | 環 還 |
| 2 | no strokes | 秃 | 毛 儿 | 毛 + 儿 | 秃 颓 |
| 2 | no strokes | 索 | 𣎳 | 糸 + 𣎳 | 嗦 索 |
| 2 | no strokes | 縣 | 木 | 目 + 木 + 糸 | 懸 縣 |
| 2 | no strokes | 習 | 彗 | 彗 + 日 | 摺 習 |
| 2 | no strokes | 聽 | 𡈼 㥁 | 𡈼 + 耳 + 㥁 | 廳 聽 |
| 2 | no strokes | 肯 | 冎 肉 | 冎 + 肉 | 啃 肯 |
| 2 | no strokes | 臺 | 喬 室 | 喬 + 室 | 檯 臺 |
| 2 | no strokes | 菐 | 丵 廾 | 丵 + 廾 | 撲 樸 |
| 2 | no strokes | 葬 | 茻 | 茻 + 死 | 葬 髒 |
| 2 | no strokes | 蔑 | 𦰋 | 𦰋 + 戈 | 蔑 襪 |
| 2 | no strokes | 表 | 衣 毛 | 衣 + 毛 | 表 錶 |
| 2 | no strokes | 袁 | 衣 又 | 衣 + 又 | 園 遠 |
| 2 | no strokes | 賴 | 剌 | 剌 + 貝 | 懶 賴 |
| 2 | no strokes | 退 | 皀 夊 | 皀 + 夊 | 腿 退 |
| 2 | no strokes | 遀 | 隓 肉 | 隓 + 肉 | 隨 髓 |
| 2 | no strokes | 隆 | 降 | 降 + 生 | 窿 隆 |
| 2 | no strokes | 香 | 黍 口 | 黍 + 口 | 香 馨 |
| 2 | no strokes | 𡱒 | ⺼ 殿 | ⺼ + 殿 | 殿 澱 |
| 2 | no strokes | 𢇇 | 絲 卝 | 絲 + 卝 | 聯 關 |
| 2 | no strokes | 𤔔 | 糸 𠬪 | 糸 + 冂 + 𠬪 | 亂 辭 |
| 2 | no strokes | 𥄳 | 目 | 目 | 壞 懷 |
| 2 | too few strokes | 熏 |  | 4/14 strokes | 熏 薰 |
| 2 | too few strokes | 累 |  | 0/11 strokes | 累 螺 |
| 2 | too few strokes | 阴 |  | 0/6 strokes | 荫 阴 |
| 2 | no parts | 乎 |  | Ideogrammic compound (會意 /会意) and phono-semantic compound (形聲 /形声, OC *ɢaː): sem | 乎 呼 |
| 2 | no parts | 備 |  | Phono-semantic (形聲 /形声, OC *brɯɡs) and ideogrammic compound (會意 /会意): a person ( | 備 憊 |
| 2 | no parts | 兴 |  |  | 举 兴 |
| 2 | no parts | 圣 |  | Unorthodox variant of 聖 found in the Ming dynasty orthographic dictionaries 《俗書刊 | 圣 怪 |
| 2 | no parts | 太 |  | Phono-semantic compound (形聲 /形声): a differentiated form of 大 (OC *daːds, *daːds, | 太 汰 |
| 2 | no parts | 奚 |  | Ideogrammic compound (會意 /会意): a hand (爪) grabbing a person (大) by their braids  | 溪 雞 |
| 2 | no parts | 敢 |  | ideogrammic compound (會意 /会意): a hand (又) using a capturing tool (𰅱) to hunt a  | 嚴 敢 |
| 2 | no parts | 猒 |  | In bronze inscriptions, ideogrammic compound (會意 /会意): a dog 犬 eating 口 (“mouth” | 厭 壓 |
| 2 | no parts | 赫 |  | Phono-semantic compound (形聲 /形声, OC *qʰraːɡ): Duplication of 赤 (“red”), with 赤 ( | 嚇 赫 |
| 2 | no parts | 頻 |  | Originally 瀕, ideogrammic compound (會意 /会意): a person 頁 near the water's edge 涉, | 蘋 頻 |
| 2 | sound far | 你 | 尔 | nǐ vs ěr | 你 您 |
| 2 | sound far | 匡 | 王 | kuāng vs wáng | 框 筐 |
| 2 | sound far | 厓 | 圭 | yá vs guī | 崖 涯 |
| 2 | sound far | 厨 | 豆 | chú vs dòu | 厨 橱 |
| 2 | sound far | 壮 | 丬 | zhuàng vs qiáng | 壮 装 |
| 2 | sound far | 完 | 元 | wán vs yuán | 完 院 |
| 2 | sound far | 宣 | 亘 | xuān vs gèn | 喧 宣 |
| 2 | sound far | 察 | 祭 | chá vs jì | 察 擦 |
| 2 | sound far | 岛 | 鸟 | dǎo vs niǎo | 岛 捣 |
| 2 | sound far | 島 | 鳥 | dǎo vs niǎo | 島 搗 |
| 2 | sound far | 巷 | 共 | xiàng vs gòng | 巷 港 |
| 2 | sound far | 库 | 车 | kù vs chē | 库 裤 |
| 2 | sound far | 店 | 占 | diàn vs zhàn | 店 惦 |
| 2 | sound far | 庫 | 車 | kù vs chē | 庫 褲 |
| 2 | sound far | 彎 | 䜌 | wān vs luán | 彎 灣 |
| 2 | sound far | 敄 | 矛 | wù vs máo | 務 霧 |
| 2 | sound far | 朔 | 屰 | shuò vs nì | 塑 溯 |
| 2 | sound far | 條 | 攸 | tiáo vs yōu | 條 滌 |
| 2 | sound far | 波 | 皮 | bō vs pí | 婆 波 |
| 2 | sound far | 淮 | 隹 | huái vs zhuī | 匯 準 |
| 2 | sound far | 疾 | 疒 | jí vs nè | 嫉 疾 |
| 2 | sound far | 疾 | 大 | jí vs dà | 嫉 疾 |
| 2 | sound far | 羕 | 𦍌 | yàng vs rèn | 樣 漾 |
| 2 | sound far | 荅 | 合 | dā vs hé | 塔 搭 |
| 2 | sound far | 萧 | 艹 | xiāo vs cǎo | 潇 萧 |
| 2 | sound far | 蕭 | 艹 | xiāo vs cǎo | 瀟 蕭 |
| 2 | sound far | 貇 | 艮 | kūn vs gěn | 墾 懇 |
| 2 | sound far | 賈 | 覀 | jiǎ vs xī | 價 賈 |
| 2 | sound far | 贲 | 卉 | bì vs huì | 喷 愤 |
| 2 | sound far | 赞 | 兟 | zàn vs shēn | 攒 赞 |
| 2 | sound far | 路 | 各 | lù vs gè | 路 露 |
| 2 | sound far | 阿 | 可 | ā vs kě | 啊 阿 |
| 2 | sound far | 顛 | 真 | diān vs zhēn | 巔 顛 |
| 2 | sound far | 颠 | 真 | diān vs zhēn | 巅 颠 |
| 2 | sound far | 養 | 𦍌 | yǎng vs rèn | 癢 養 |
| 2 | no story | 为 | 爲 |  | 为 伪 |
| 2 | no story | 為 | 爲 |  | 偽 為 |
| 2 | no story | 率 | 率 |  | 摔 率 |
| 2 | no story | 粦 | 粦 |  | 憐 鄰 |
| 2 | simplification | 务 |  | Simplified from 務 (elimination of 矛) | 务 雾 |
| 2 | simplification | 壳 |  | Simplified from 殻 (elimination of 殳). | 壳 殼 |
| 2 | simplification | 备 |  | Simplified from 俻 (elimination of 亻), a variant of 備. Officially adopted as the simplified form of 備 in the Chinese Character Simplification Scheme (《漢字簡化方案》) in 1956. | 备 惫 |
| 2 | simplification | 岛 |  | Simplified from 島 (bottom component 山 (shān) remains unchanged) based on radical simplification of 鳥 /鸟 to 鸟. | 岛 捣 |
| 2 | simplification | 竞 |  | Simplified from 競 (elimination of 竞), a duplication of this character. | 竞 競 |
| 2 | simplification | 罢 |  | Simplified from 𮊒 (elimination of 䏍). Officially adopted as the simplified form of 罷 in the Chinese Character Simplification Scheme (《漢字簡化方案》) in 1956. | 摆 罢 |
| 2 | simplification | 虑 |  | Simplified from 慮 (elimination of 田). | 滤 虑 |
| 1 | no strokes | 㐌 | 爪 卩 | 爪 + 卩 | 拖 |
| 1 | no strokes | 丝 | 糸 糸 | 糸 + 糸 | 丝 |
| 1 | no strokes | 严 | 喦 敢 | 喦 + 敢 | 严 |
| 1 | no strokes | 丧 | 桑 㗊 | 桑 + 㗊 | 丧 |
| 1 | no strokes | 丱 | 石 廣 | 石 + 廣 | 虛 |
| 1 | no strokes | 临 | 臣 人 品 | 臣 + 人 + 品 | 临 |
| 1 | no strokes | 举 | 舉 | 舉 | 举 |
| 1 | no strokes | 习 | 彗 日 | 彗 + 日 | 习 |
| 1 | no strokes | 书 | 聿 者 | 聿 + 者 | 书 |
| 1 | no strokes | 乾 | 倝 | 倝 + 乙 | 乾 |
| 1 | no strokes | 事 | 又 中 | 又 + 中 | 事 |
| 1 | no strokes | 亟 | 人 | 人 + 二 | 極 |
| 1 | no strokes | 亮 | 人 京 | 人 + 京 | 亮 |
| 1 | no strokes | 伙 | 火 | 人 + 火 + 火 | 伙 |
| 1 | no strokes | 佩 | 凡 | 人 + 凡 + 巾 | 佩 |
| 1 | no strokes | 侵 | 帚 | 人 + 帚 + 又 | 侵 |
| 1 | no strokes | 修 | 攸 | 攸 + 彡 | 修 |
| 1 | no strokes | 候 | 矦 | 亻 + 矦 | 候 |
| 1 | no strokes | 倝 | 旦 㫃 | 旦 + 㫃 | 幹 |
| 1 | no strokes | 先 | 止 儿 | 止 + 儿 | 鑽 |
| 1 | no strokes | 兓 | 兂 兂 | 兂 + 兂 | 潛 |
| 1 | no strokes | 兜 | 𠑹 皃 | 𠑹 + 皃 | 兜 |
| 1 | no strokes | 典 | 冊 丌 | 冊 + 丌 | 典 |
| 1 | no strokes | 兽 | 單 犬 | 單 + 犬 | 兽 |
| 1 | no strokes | 冶 | 呂 刀 | 呂 + 刀 + 口 | 冶 |
| 1 | no strokes | 刚 | 山 刚 | 山 + 刚 | 刚 |
| 1 | no strokes | 剎 | 殺 | 殺 + 刂 | 剎 |
| 1 | no strokes | 剛 | 刚 | 山 + 刚 | 剛 |
| 1 | no strokes | 剷 | 金 產 | 金 + 產 | 剷 |
| 1 | no strokes | 勝 | 朕 | 朕 + 力 | 勝 |
| 1 | no strokes | 勻 | 螾 呂 | 螾 + 呂 | 勻 |
| 1 | no strokes | 命 | 令 | 口 + 令 | 命 |
| 1 | no strokes | 哀 | 衣 | 衣 + 口 | 哀 |
| 1 | no strokes | 响 | 鄉 音 | 鄉 + 音 | 响 |
| 1 | no strokes | 商 | 章 | 冏 + 章 | 商 |
| 1 | no strokes | 啟 | 又 | 戶 + 又 | 啟 |
| 1 | no strokes | 啬 | 來 㐭 | 來 + 㐭 | 墙 |
| 1 | no strokes | 喪 | 桑 㗊 | 桑 + 㗊 | 喪 |
| 1 | no strokes | 嗇 | 來 㐭 | 來 + 㐭 | 牆 |
| 1 | no strokes | 嚴 | 喦 | 喦 + 敢 | 嚴 |
| 1 | no strokes | 囊 | 㯻 襄 | 㯻 + 襄 | 囊 |
| 1 | no strokes | 头 | 豆 頁 | 豆 + 頁 | 头 |
| 1 | no strokes | 夺 | 衣 雀 又 | 衣 + 雀 + 又 | 夺 |
| 1 | no strokes | 奔 | 止 | 人 + 止 | 奔 |
| 1 | no strokes | 奖 | 將 犬 | 將 + 犬 | 奖 |
| 1 | no strokes | 奪 | 衣 雀 又 | 衣 + 雀 + 又 | 奪 |
| 1 | no strokes | 嬰 | 癭 | 貝 + 癭 | 嬰 |
| 1 | no strokes | 存 | 才 | 才 + 子 | 存 |
| 1 | no strokes | 孰 | 𦎫 丮 | 𦎫 + 丮 | 熟 |
| 1 | no strokes | 宪 | 心 𡩜 | 心 + 𡩜 | 宪 |
| 1 | no strokes | 寒 | 人 茻 | 宀 + 人 + 茻 | 寒 |
| 1 | no strokes | 寢 | 𠬶 | 宀 + 爿 + 𠬶 | 寢 |
| 1 | no strokes | 對 | 丵 又 | 丵 + 土 + 又 | 對 |
| 1 | no strokes | 尽 | 聿 灬 皿 | 聿 + 灬 + 皿 | 尽 |
| 1 | no strokes | 局 | 句 | 尸 + 句 | 局 |
| 1 | no strokes | 展 | 𧝑 | 尸 + 𧝑 | 展 |
| 1 | no strokes | 岸 | 屵 | 屵 + 干 | 岸 |
| 1 | no strokes | 年 | 禾 人 | 禾 + 人 | 年 |
| 1 | no strokes | 庄 | 艸 壯 | 艸 + 壯 | 庄 |
| 1 | no strokes | 庆 | 廌 心 | 廌 + 心 | 庆 |
| 1 | no strokes | 应 | 䧹 心 | 䧹 + 心 | 应 |
| 1 | no strokes | 庶 | 石 | 石 + 火 | 遮 |
| 1 | no strokes | 強 | 𪪺 | 虫 + 𪪺 | 強 |
| 1 | no strokes | 强 | 𪪺 | 虫 + 𪪺 | 强 |
| 1 | no strokes | 归 | 𠂤 帚 | 𠂤 + 帚 | 归 |
| 1 | no strokes | 彗 | 甡 又 | 甡 + 又 | 慧 |
| 1 | no strokes | 彙 | 㣇 胃 | 㣇 + 胃 | 彙 |
| 1 | no strokes | 彥 | 彣 | 厂 + 彣 | 顏 |
| 1 | no strokes | 彦 | 厂 彣 | 厂 + 彣 | 颜 |
| 1 | no strokes | 彻 | 鬲 又 | 鬲 + 又 | 彻 |
| 1 | no strokes | 往 | 止 | 止 + 王 | 往 |
| 1 | no strokes | 後 | 夊 | 幺 + 夊 | 後 |
| 1 | no strokes | 徒 | 辵 | 辵 + 土 | 徒 |
| 1 | no strokes | 徹 | 鬲 又 | 鬲 + 又 | 徹 |
| 1 | no strokes | 徽 | 微 | 微 + 糸 | 徽 |
| 1 | no strokes | 惰 | 隋 | 忄 + 隋 | 惰 |
| 1 | no strokes | 愛 | 旡 | 旡 + 心 | 愛 |
| 1 | no strokes | 愣 | 楞 | 忄 + 楞 | 愣 |
| 1 | no strokes | 慶 | 廌 | 廌 + 心 | 慶 |
| 1 | no strokes | 截 | 雀 | 雀 + 戈 | 截 |
| 1 | no strokes | 扁 | 戶 冊 | 戶 + 冊 | 編 |
| 1 | no strokes | 承 | 卩 廾 | 卩 + 廾 | 承 |
| 1 | no strokes | 拋 | 𡯄 | 手 + 𡯄 | 拋 |
| 1 | no strokes | 拜 | 𠦪 | 扌 + 𠦪 | 拜 |
| 1 | no strokes | 撤 | 徹 | 扌 + 徹 | 撤 |
| 1 | no strokes | 斑 | 班 | 文 + 班 | 斑 |
| 1 | no strokes | 旅 | 㫃 从 | 㫃 + 从 | 旅 |
| 1 | no strokes | 旉 | 尃 攵 | 尃 + 攵 | 敷 |
| 1 | no strokes | 旋 | 㫃 〇 | 㫃 + 止 + 〇 | 旋 |
| 1 | no strokes | 旧 | 雈 臼 | 雈 + 臼 | 旧 |
| 1 | no strokes | 晉 | 臸 | 臸 + 日 | 晉 |
| 1 | no strokes | 智 | 子 | 大 + 口 + 子 | 智 |
| 1 | no strokes | 来 | 來 | 來 | 来 |
| 1 | no strokes | 桌 | 卓 | 卓 + 木 | 桌 |
| 1 | no strokes | 棄 | 子 𠀠 廾 | 子 + 𠀠 + 廾 | 棄 |
| 1 | no strokes | 款 | 柰 | 柰 + 欠 | 款 |
| 1 | no strokes | 歸 | 𠂤 | 𠂤 + 帚 | 歸 |
| 1 | no strokes | 殼 | 㱿 | 几 + 㱿 | 殼 |
| 1 | no strokes | 毕 | 田 𠦒 | 田 + 𠦒 | 毕 |
| 1 | no strokes | 法 | 廌 盍 | 氵 + 廌 + 盍 | 法 |
| 1 | no strokes | 渠 | 榘 | 水 + 榘 | 渠 |
| 1 | no strokes | 準 | 隼 | 水 + 隼 | 準 |
| 1 | no strokes | 滕 | 朕 | 朕 + 水 | 藤 |
| 1 | no strokes | 灭 | 氵 烕 | 氵 + 烕 | 灭 |
| 1 | no strokes | 灵 | 霝 玉 | 霝 + 玉 | 灵 |
| 1 | no strokes | 營 | 熒 宮 | 熒 + 宮 | 營 |
| 1 | no strokes | 爱 | 旡 心 | 旡 + 心 | 爱 |
| 1 | no strokes | 犀 | 尾 | 尾 + 牛 | 遲 |
| 1 | no strokes | 獄 | 㹜 | 㹜 + 言 | 獄 |
| 1 | no strokes | 玨 | 玉 玉 | 玉 + 玉 | 琴 |
| 1 | no strokes | 班 | 珏 | 珏 + 刀 | 班 |
| 1 | no strokes | 瑩 | 熒 | 熒 + 玉 | 瑩 |
| 1 | no strokes | 瓣 | 辡 | 辡 + 瓜 | 瓣 |
| 1 | no strokes | 產 | 彥 | 彥 + 生 | 產 |
| 1 | no strokes | 畝 | 每 | 田 + 每 | 畝 |
| 1 | no strokes | 畢 | 𠦒 | 田 + 𠦒 | 畢 |
| 1 | no strokes | 畺 | 三 畕 | 三 + 畕 | 疆 |
| 1 | no strokes | 疆 | 彊 | 土 + 彊 | 疆 |
| 1 | no strokes | 疊 | 宜 | 畾 + 宜 | 疊 |
| 1 | no strokes | 疌 | 屮 又 | 屮 + 又 + 止 | 捷 |
| 1 | no strokes | 盐 | 監 鹵 | 監 + 鹵 | 盐 |
| 1 | no strokes | 着 | 艸 者 | 艸 + 者 | 着 |
| 1 | no strokes | 瞿 | 䀠 | 䀠 + 隹 | 懼 |
| 1 | no strokes | 稽 | 頁 | 旨 + 頁 | 稽 |
| 1 | no strokes | 競 | 誩 | 誩 + 儿 + 儿 | 競 |
| 1 | no strokes | 範 | 笵 | 車 + 笵 | 範 |
| 1 | no strokes | 籲 | 籥 | 籥 + 頁 | 籲 |
| 1 | no strokes | 类 | 頪 犬 | 頪 + 犬 | 类 |
| 1 | no strokes | 罔 | 网 | 网 + 亡 | 網 |
| 1 | no strokes | 罰 | 詈 | 詈 + 刀 | 罰 |
| 1 | no strokes | 羲 | 𫤫 義 | 𫤫 + 義 | 犧 |
| 1 | no strokes | 聖 | 呈 | 耳 + 呈 | 聖 |
| 1 | no strokes | 肇 | 肁 | 肁 + 攵 | 肇 |
| 1 | no strokes | 股 | 肉 夃 | 肉 + 夃 | 股 |
| 1 | no strokes | 肥 | 肉 妃 | 肉 + 妃 | 肥 |
| 1 | no strokes | 肴 | 爻 | 爻 + ⺼ | 淆 |
| 1 | no strokes | 肿 | 肉 重 | 肉 + 重 | 肿 |
| 1 | no strokes | 胜 | 朕 力 | 朕 + 力 | 胜 |
| 1 | no strokes | 脑 | 匕 巛 囟 | 匕 + 巛 + 囟 | 脑 |
| 1 | no strokes | 膚 | 肉 盧 | 肉 + 盧 | 膚 |
| 1 | no strokes | 臱 | 丙 | 自 + 丙 | 邊 |
| 1 | no strokes | 舂 | 廾 午 | 廾 + 午 + 臼 | 樁 |
| 1 | no strokes | 舞 | 無 | 無 + 舛 | 舞 |
| 1 | no strokes | 船 | 㕣 | 舟 + 㕣 | 船 |
| 1 | no strokes | 节 | 竹 即 | 竹 + 即 | 节 |
| 1 | no strokes | 茶 | 余 | 艹 + 余 | 茶 |
| 1 | no strokes | 荊 | 井 刅 | 艹 + 井 + 刅 | 荊 |
| 1 | no strokes | 莽 | 茻 茻 犬 | 茻 + 犬 + 茻 + 犬 | 莽 |
| 1 | no strokes | 营 | 熒 宮 | 熒 + 宮 | 营 |
| 1 | no strokes | 藹 | 葛 | 言 + 葛 | 藹 |
| 1 | no strokes | 虐 | 虎 人 | 虎 + 人 | 虐 |
| 1 | no strokes | 虛 | 丘 | 虍 + 丘 | 虛 |
| 1 | no strokes | 衡 | 角 | 行 + 角 + 大 | 衡 |
| 1 | no strokes | 豁 | 戈 刀 | 戈 + 刀 | 豁 |
| 1 | no strokes | 豪 | 高 | 高 + 豕 | 豪 |
| 1 | no strokes | 賊 | 則 | 則 + 戈 | 賊 |
| 1 | no strokes | 輿 | 舁 | 舁 + 車 | 輿 |
| 1 | no strokes | 轍 | 徹 | 車 + 徹 | 轍 |
| 1 | no strokes | 辨 | 辡 | 辡 + 刀 | 辨 |
| 1 | no strokes | 还 | 土 烏 | 土 + 烏 | 还 |
| 1 | no strokes | 逸 | 止 㚔 | 止 + 㚔 | 逸 |
| 1 | no strokes | 鑿 | 𥽿 | 金 + 𥽿 | 鑿 |
| 1 | no strokes | 阵 | 東 東 攴 | 東 + 東 + 攴 | 阵 |
| 1 | no strokes | 陣 | 東 東 攴 | 東 + 東 + 攴 | 陣 |
| 1 | no strokes | 隋 | 隓 肉 | 隓 + 肉 | 墮 |
| 1 | no strokes | 隨 | 𡐦 | 辵 + 𡐦 | 隨 |
| 1 | no strokes | 雍 | 邕 | 邕 | 擁 |
| 1 | no strokes | 雖 | 唯 | 虫 + 唯 | 雖 |
| 1 | no strokes | 雜 | 衣 集 | 衣 + 集 | 雜 |
| 1 | no strokes | 類 | 頪 | 頪 + 犬 | 類 |
| 1 | no strokes | 飾 | 飤 | 飤 + 巾 | 飾 |
| 1 | no strokes | 騰 | 朕 | 朕 + 馬 | 騰 |
| 1 | no strokes | 鬱 | 大 勹 | 林 + 大 + 勹 | 鬱 |
| 1 | no strokes | 鹽 | 監 | 監 + 鹵 | 鹽 |
| 1 | no strokes | 麦 | 麥 來 | 麥 + 來 + 夂 | 麦 |
| 1 | no strokes | 黎 | 黍 利 | 黍 + 利 | 黎 |
| 1 | no strokes | 龸 | 八 向 | 八 + 向 | 尝 |
| 1 | no strokes | 𠮛 | 匕 甘 | 匕 + 甘 | 兽 |
| 1 | no strokes | 𧶠 | 𡍬 | 𡍬 + 貝 | 贖 |
| 1 | too few strokes | 䙴 |  | 2/11 strokes | 遷 |
| 1 | too few strokes | 叠 |  | 0/13 strokes | 叠 |
| 1 | too few strokes | 廛 |  | 3/15 strokes | 纏 |
| 1 | too few strokes | 惱 |  | 3/12 strokes | 惱 |
| 1 | too few strokes | 枣 |  | 0/8 strokes | 枣 |
| 1 | too few strokes | 环 |  | 0/8 strokes | 环 |
| 1 | too few strokes | 选 |  | 0/9 strokes | 选 |
| 1 | too few strokes | 阳 |  | 0/6 strokes | 阳 |
| 1 | too few strokes | 陋 |  | 2/8 strokes | 陋 |
| 1 | no parts | 丽 |  | Ideogrammic compound (會意 /会意) - Two people. Current form resembles the upper par | 丽 |
| 1 | no parts | 侃 |  | Multiple explanations. Most consider the character an Ideogrammic compound (會意). | 侃 |
| 1 | no parts | 凿 |  | Ideogrammic compound (會意 /会意) – (⿱丵臼*) A chisel inside of a mortar, an ancient f | 凿 |
| 1 | no parts | 听 |  | From 𠯸 (phonetic 厅 (tīng)). | 听 |
| 1 | no parts | 墾 |  | Phono-semantic compound (形聲 /形声, OC *kʰɯːnʔ): phonetic 貇 + 土 (“earth/soil”). | 墾 |
| 1 | no parts | 尋 |  | Ideogrammic compound (會意 /会意): two hands (now 彐 and 寸 ) stretched out measuring  | 尋 |
| 1 | no parts | 床 |  | Originally an unorthodox variant of 牀. Now made up of 广 (“house”) + 木 (“tree”),  | 床 |
| 1 | no parts | 得 |  | Ideogrammic compound (會意 /会意). The ancient form of 得 is 㝵, composed of 貝 (“cowry | 得 |
| 1 | no parts | 戾 |  | Ideogrammic compound (會意 /会意): a dog 犬 bending to enter through a door 戶 – to be | 淚 |
| 1 | no parts | 扫 |  | Simplified from 掃 (冖 → ∅ and 巾 → ∅). Compare 妇 from 婦. | 扫 |
| 1 | no parts | 掃 |  | Ideogrammic compound (會意 /会意) – a 手 (“hand”) with a 帚 (“broomstick”). | 掃 |
| 1 | no parts | 歌 |  |  | 歌 |
| 1 | no parts | 毫 |  | Phono-semantic compound (形聲 /形声, OC *ɡaːw): abbreviated 高 + 毛. | 毫 |
| 1 | no parts | 溫 |  | Originally written as 𥁕 (OC *quːn), later a phono-semantic compound (形聲 /形声) wi | 溫 |
| 1 | no parts | 甦 |  | Variant form of 蘇. Ideogrammic compound (會意 /会意): from 更生 (“to be reborn”). | 甦 |
| 1 | no parts | 省 |  | Originally 眚. In oracle bone script, an phono-semantic compound (形聲 /形声, OC *sre | 省 |
| 1 | no parts | 竊 |  | In the Warring States period, the character existed in the forms 𢿑 and 𱡡; the  | 竊 |
| 1 | no parts | 興 |  | Ideogrammic compound (會意 /会意) – four hands (舁) lifting an object. | 興 |
| 1 | no parts | 苏 |  | Simplified from 蘇 (穌 → 办) via the cursive script. | 苏 |
| 1 | no parts | 闖 |  | Ideogrammic compound (會意 /会意) – a horse (馬) rushing through a gate (門). | 闖 |
| 1 | no parts | 闯 |  |  | 闯 |
| 1 | no parts | 频 |  | Simplified from 頻 (頁 → 页). | 频 |
| 1 | sound far | 䖒 | 虍 | xī vs hū | 戲 |
| 1 | sound far | 丕 | 不 | pī vs bù | 胚 |
| 1 | sound far | 些 | 此 | xiē vs cǐ | 些 |
| 1 | sound far | 仆 | 卜 | pú vs bo | 仆 |
| 1 | sound far | 仇 | 九 | chóu vs jiǔ | 仇 |
| 1 | sound far | 仍 | 乃 | réng vs nǎi | 仍 |
| 1 | sound far | 他 | 也 | tā vs yě | 他 |
| 1 | sound far | 仙 | 山 | xiān vs shān | 仙 |
| 1 | sound far | 位 | 立 | wèi vs lì | 位 |
| 1 | sound far | 作 | 乍 | zuò vs zhà | 作 |
| 1 | sound far | 佳 | 圭 | jiā vs guī | 佳 |
| 1 | sound far | 侈 | 多 | chǐ vs duō | 侈 |
| 1 | sound far | 侮 | 每 | wǔ vs měi | 侮 |
| 1 | sound far | 俄 | 我 | é vs wǒ | 俄 |
| 1 | sound far | 信 | 亻 | xìn vs rén | 信 |
| 1 | sound far | 倍 | 咅 | bèi vs pǒu | 倍 |
| 1 | sound far | 倔 | 屈 | jué vs qū | 倔 |
| 1 | sound far | 借 | 昔 | jiè vs xī | 借 |
| 1 | sound far | 债 | 责 | zhài vs zé | 债 |
| 1 | sound far | 偶 | 禺 | ǒu vs yú | 偶 |
| 1 | sound far | 偷 | 俞 | tōu vs yú | 偷 |
| 1 | sound far | 債 | 責 | zhài vs zé | 債 |
| 1 | sound far | 决 | 夬 | jué vs guài | 决 |
| 1 | sound far | 况 | 兄 | kuàng vs xiōng | 况 |
| 1 | sound far | 净 | 争 | jìng vs zhēng | 净 |
| 1 | sound far | 凉 | 京 | liáng vs jīng | 凉 |
| 1 | sound far | 凝 | 疑 | níng vs yí | 凝 |
| 1 | sound far | 凯 | 几 | kǎi vs jǐ | 凯 |
| 1 | sound far | 凱 | 几 | kǎi vs jǐ | 凱 |
| 1 | sound far | 划 | 戈 | huà vs gē | 划 |
| 1 | sound far | 创 | 仓 | chuàng vs cāng | 创 |
| 1 | sound far | 刻 | 亥 | kè vs hài | 刻 |
| 1 | sound far | 剝 | 彔 | bō vs lù | 剝 |
| 1 | sound far | 割 | 害 | gē vs hài | 割 |
| 1 | sound far | 創 | 倉 | chuàng vs cāng | 創 |
| 1 | sound far | 劉 | 卯 | liú vs mǎo | 瀏 |
| 1 | sound far | 助 | 且 | zhù vs qiě | 助 |
| 1 | sound far | 劫 | 去 | jié vs qù | 劫 |
| 1 | sound far | 勋 | 员 | xūn vs yuán | 勋 |
| 1 | sound far | 勘 | 甚 | kān vs shén | 勘 |
| 1 | sound far | 勛 | 員 | xūn vs yuán | 勛 |
| 1 | sound far | 匠 | 匚 | jiàng vs fāng | 匠 |
| 1 | sound far | 匿 | 若 | nì vs ruò | 匿 |
| 1 | sound far | 协 | 十 | xié vs shí | 协 |
| 1 | sound far | 協 | 十 | xié vs shí | 協 |
| 1 | sound far | 博 | 尃 | bó vs fū | 博 |
| 1 | sound far | 厦 | 夏 | shà vs xià | 厦 |
| 1 | sound far | 反 | 厂 | fǎn vs chǎng | 販 |
| 1 | sound far | 収 | 丩 | shōu vs jiū | 竖 |
| 1 | sound far | 叢 | 取 | cóng vs qǔ | 叢 |
| 1 | sound far | 叶 | 十 | yè vs shí | 叶 |
| 1 | sound far | 否 | 不 | fǒu vs bù | 否 |
| 1 | sound far | 含 | 今 | hán vs jīn | 含 |
| 1 | sound far | 吼 | 孔 | hǒu vs kǒng | 吼 |
| 1 | sound far | 呕 | 区 | ǒu vs qū | 呕 |
| 1 | sound far | 呛 | 仓 | qiāng vs cāng | 呛 |
| 1 | sound far | 咖 | 加 | kā vs jiā | 咖 |
| 1 | sound far | 咬 | 交 | yǎo vs jiāo | 咬 |
| 1 | sound far | 哇 | 圭 | wa vs guī | 哇 |
| 1 | sound far | 哨 | 肖 | shào vs xiào | 哨 |
| 1 | sound far | 唉 | 矣 | āi vs yǐ | 唉 |
| 1 | sound far | 唯 | 隹 | wéi vs zhuī | 唯 |
| 1 | sound far | 唾 | 垂 | tuò vs chuí | 唾 |
| 1 | sound far | 啤 | 卑 | pí vs bēi | 啤 |
| 1 | sound far | 啸 | 肃 | xiào vs sù | 啸 |
| 1 | sound far | 喊 | 咸 | hǎn vs xián | 喊 |
| 1 | sound far | 喷 | 贲 | pēn vs bì | 喷 |
| 1 | sound far | 嗅 | 臭 | xiù vs chòu | 嗅 |
| 1 | sound far | 嗆 | 倉 | qiāng vs cāng | 嗆 |
| 1 | sound far | 嗽 | 欶 | sòu vs shuò | 嗽 |
| 1 | sound far | 嘔 | 區 | ǒu vs qū | 嘔 |
| 1 | sound far | 嘯 | 肅 | xiào vs sù | 嘯 |
| 1 | sound far | 噴 | 賁 | pēn vs bì | 噴 |
| 1 | sound far | 嚇 | 赫 | xià vs hè | 嚇 |
| 1 | sound far | 嚷 | 襄 | rǎng vs xiāng | 嚷 |
| 1 | sound far | 圼 | 日 | niè vs rì | 捏 |
| 1 | sound far | 垫 | 执 | diàn vs zhí | 垫 |
| 1 | sound far | 埋 | 里 | mái vs lǐ | 埋 |
| 1 | sound far | 域 | 或 | yù vs huò | 域 |
| 1 | sound far | 堪 | 甚 | kān vs shén | 堪 |
| 1 | sound far | 堵 | 者 | dǔ vs zhě | 堵 |
| 1 | sound far | 塊 | 鬼 | kuài vs guǐ | 塊 |
| 1 | sound far | 塑 | 朔 | sù vs shuò | 塑 |
| 1 | sound far | 填 | 真 | tián vs zhēn | 填 |
| 1 | sound far | 墅 | 野 | shù vs yě | 墅 |
| 1 | sound far | 墊 | 執 | diàn vs zhí | 墊 |
| 1 | sound far | 墙 | 啬 | qiáng vs sè | 墙 |
| 1 | sound far | 墨 | 黑 | mò vs hēi | 墨 |
| 1 | sound far | 墮 | 隋 | duò vs suí | 墮 |
| 1 | sound far | 墳 | 賁 | fén vs bì | 墳 |
| 1 | sound far | 壤 | 襄 | rǎng vs xiāng | 壤 |
| 1 | sound far | 够 | 句 | gòu vs jù | 够 |
| 1 | sound far | 夠 | 句 | gòu vs jù | 夠 |
| 1 | sound far | 奸 | 干 | jiān vs gàn | 奸 |
| 1 | sound far | 她 | 也 | tā vs yě | 她 |
| 1 | sound far | 妆 | 丬 | zhuāng vs qiáng | 妆 |
| 1 | sound far | 妙 | 少 | miào vs shǎo | 妙 |
| 1 | sound far | 妝 | 爿 | zhuāng vs qiáng | 妝 |
| 1 | sound far | 始 | 台 | shǐ vs tái | 始 |
| 1 | sound far | 姓 | 生 | xìng vs shēng | 姓 |
| 1 | sound far | 姜 | 𦍌 | jiāng vs rèn | 姜 |
| 1 | sound far | 娃 | 圭 | wá vs guī | 娃 |
| 1 | sound far | 娥 | 我 | é vs wǒ | 娥 |
| 1 | sound far | 婦 | 帚 | fù vs zhǒu | 婦 |
| 1 | sound far | 嫩 | 敕 | nèn vs chì | 嫩 |
| 1 | sound far | 寂 | 叔 | jì vs shū | 寂 |
| 1 | sound far | 寨 | 𡨄 | zhài vs xià | 寨 |
| 1 | sound far | 尬 | 介 | gà vs jiè | 尬 |
| 1 | sound far | 尴 | 监 | gān vs jiān | 尴 |
| 1 | sound far | 尷 | 監 | gān vs jiān | 尷 |
| 1 | sound far | 屠 | 者 | tú vs zhě | 屠 |
| 1 | sound far | 崛 | 屈 | jué vs qū | 崛 |
| 1 | sound far | 嵒 | 品 | yán vs pǐn | 癌 |
| 1 | sound far | 巡 | 巛 | xún vs chuān | 巡 |
| 1 | sound far | 巧 | 丂 | qiǎo vs kǎo | 巧 |
| 1 | sound far | 帖 | 占 | tiē vs zhàn | 帖 |
| 1 | sound far | 幢 | 童 | chuáng vs tóng | 幢 |
| 1 | sound far | 幫 | 封 | bāng vs fēng | 幫 |
| 1 | sound far | 庞 | 龙 | páng vs lóng | 庞 |
| 1 | sound far | 廈 | 夏 | shà vs xià | 廈 |
| 1 | sound far | 廟 | 朝 | miào vs cháo | 廟 |
| 1 | sound far | 弛 | 也 | chí vs yě | 弛 |
| 1 | sound far | 弥 | 尔 | mí vs ěr | 弥 |
| 1 | sound far | 弧 | 瓜 | hú vs guā | 弧 |
| 1 | sound far | 彌 | 爾 | mí vs ěr | 彌 |
| 1 | sound far | 彥 | 厂 | yàn vs chǎng | 顏 |
| 1 | sound far | 待 | 寺 | dài vs sì | 待 |
| 1 | sound far | 徘 | 非 | pái vs fēi | 徘 |
| 1 | sound far | 怎 | 乍 | zěn vs zhà | 怎 |
| 1 | sound far | 怕 | 白 | pà vs bái | 怕 |
| 1 | sound far | 怡 | 台 | yí vs tái | 怡 |
| 1 | sound far | 性 | 生 | xìng vs shēng | 性 |
| 1 | sound far | 怪 | 圣 | guài vs shèng | 怪 |
| 1 | sound far | 恆 | 亙 | héng vs gèn | 恆 |
| 1 | sound far | 恥 | 耳 | chǐ vs ěr | 恥 |
| 1 | sound far | 恩 | 因 | ēn vs yīn | 恩 |
| 1 | sound far | 恰 | 合 | qià vs hé | 恰 |
| 1 | sound far | 恶 | 亚 | è vs yà | 恶 |
| 1 | sound far | 悅 | 兌 | yuè vs duì | 悅 |
| 1 | sound far | 悔 | 每 | huǐ vs měi | 悔 |
| 1 | sound far | 悼 | 卓 | dào vs zhuō | 悼 |
| 1 | sound far | 惠 | 叀 | huì vs zhuān | 惠 |
| 1 | sound far | 惡 | 亞 | è vs yà | 惡 |
| 1 | sound far | 愁 | 秋 | chóu vs qiū | 愁 |
| 1 | sound far | 愤 | 贲 | fèn vs bì | 愤 |
| 1 | sound far | 態 | 能 | tài vs néng | 態 |
| 1 | sound far | 慑 | 聂 | shè vs niè | 慑 |
| 1 | sound far | 慨 | 既 | kǎi vs jì | 慨 |
| 1 | sound far | 憑 | 馮 | píng vs féng | 憑 |
| 1 | sound far | 憤 | 賁 | fèn vs bì | 憤 |
| 1 | sound far | 懾 | 聶 | shè vs niè | 懾 |
| 1 | sound far | 戚 | 尗 | qī vs shū | 戚 |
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
| 1 | sound far | 投 | 殳 | tóu vs shū | 投 |
| 1 | sound far | 抠 | 区 | kōu vs qū | 抠 |
| 1 | sound far | 抢 | 仓 | qiǎng vs cāng | 抢 |
| 1 | sound far | 押 | 甲 | yā vs jiǎ | 押 |
| 1 | sound far | 拓 | 石 | tà vs shí | 拓 |
| 1 | sound far | 拙 | 出 | zhuō vs chū | 拙 |
| 1 | sound far | 拨 | 发 | bō vs fā | 拨 |
| 1 | sound far | 择 | 𠬤 | zé vs yì | 择 |
| 1 | sound far | 拼 | 并 | pīn vs bìng | 拼 |
| 1 | sound far | 拽 | 曳 | zhuāi vs yè | 拽 |
| 1 | sound far | 拾 | 合 | shí vs hé | 拾 |
| 1 | sound far | 挑 | 兆 | tiāo vs zhào | 挑 |
| 1 | sound far | 挟 | 夹 | xié vs jiā | 挟 |
| 1 | sound far | 挥 | 军 | huī vs jūn | 挥 |
| 1 | sound far | 挨 | 矣 | āi vs yǐ | 挨 |
| 1 | sound far | 挽 | 免 | wǎn vs miǎn | 挽 |
| 1 | sound far | 挾 | 夾 | xié vs jiā | 挾 |
| 1 | sound far | 捉 | 足 | zhuō vs zú | 捉 |
| 1 | sound far | 捎 | 肖 | shāo vs xiào | 捎 |
| 1 | sound far | 损 | 员 | sǔn vs yuán | 损 |
| 1 | sound far | 掉 | 卓 | diào vs zhuō | 掉 |
| 1 | sound far | 掐 | 臽 | qiā vs xiàn | 掐 |
| 1 | sound far | 排 | 非 | pái vs fēi | 排 |
| 1 | sound far | 掘 | 屈 | jué vs qū | 掘 |
| 1 | sound far | 掠 | 京 | lüè vs jīng | 掠 |
| 1 | sound far | 措 | 昔 | cuò vs xī | 措 |
| 1 | sound far | 揣 | 耑 | chuāi vs duān | 揣 |
| 1 | sound far | 揭 | 曷 | jiē vs hé | 揭 |
| 1 | sound far | 揮 | 軍 | huī vs jūn | 揮 |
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
| 1 | sound far | 撰 | 巽 | zhuàn vs xùn | 撰 |
| 1 | sound far | 擇 | 睪 | zé vs yì | 擇 |
| 1 | sound far | 擴 | 廣 | kuò vs guǎng | 擴 |
| 1 | sound far | 攘 | 襄 | rǎng vs xiāng | 攘 |
| 1 | sound far | 攜 | 巂 | xié vs guī | 攜 |
| 1 | sound far | 攝 | 聶 | shè vs niè | 攝 |
| 1 | sound far | 收 | 丩 | shōu vs jiū | 收 |
| 1 | sound far | 敲 | 高 | qiāo vs gāo | 敲 |
| 1 | sound far | 數 | 婁 | shù vs lóu | 數 |
| 1 | sound far | 斜 | 余 | xié vs yú | 斜 |
| 1 | sound far | 施 | 也 | shī vs yě | 施 |
| 1 | sound far | 旭 | 九 | xù vs jiǔ | 旭 |
| 1 | sound far | 昨 | 乍 | zuó vs zhà | 昨 |
| 1 | sound far | 晓 | 尧 | xiǎo vs yáo | 晓 |
| 1 | sound far | 晚 | 免 | wǎn vs miǎn | 晚 |
| 1 | sound far | 晝 | 聿 | zhòu vs yù | 晝 |
| 1 | sound far | 暑 | 者 | shǔ vs zhě | 暑 |
| 1 | sound far | 暗 | 音 | àn vs yīn | 暗 |
| 1 | sound far | 曉 | 堯 | xiǎo vs yáo | 曉 |
| 1 | sound far | 曝 | 暴 | pù vs bào | 曝 |
| 1 | sound far | 曬 | 麗 | shài vs lì | 曬 |
| 1 | sound far | 最 | 取 | zuì vs qǔ | 最 |
| 1 | sound far | 朁 | 兓 | cǎn vs jīn | 潛 |
| 1 | sound far | 朴 | 卜 | pǔ vs bo | 朴 |
| 1 | sound far | 朽 | 丂 | xiǔ vs kǎo | 朽 |
| 1 | sound far | 枕 | 冘 | zhěn vs yín | 枕 |
| 1 | sound far | 枪 | 仓 | qiāng vs cāng | 枪 |
| 1 | sound far | 柜 | 巨 | guì vs jù | 柜 |
| 1 | sound far | 柳 | 卯 | liǔ vs mǎo | 柳 |
| 1 | sound far | 柴 | 此 | chái vs cǐ | 柴 |
| 1 | sound far | 梁 | 刅 | liáng vs chuāng | 梁 |
| 1 | sound far | 梢 | 肖 | shāo vs xiào | 梢 |
| 1 | sound far | 棒 | 奉 | bàng vs fèng | 棒 |
| 1 | sound far | 棵 | 果 | kē vs guǒ | 棵 |
| 1 | sound far | 椒 | 叔 | jiāo vs shū | 椒 |
| 1 | sound far | 楷 | 皆 | kǎi vs jiē | 楷 |
| 1 | sound far | 概 | 既 | gài vs jì | 概 |
| 1 | sound far | 槍 | 倉 | qiāng vs cāng | 槍 |
| 1 | sound far | 槐 | 鬼 | huái vs guǐ | 槐 |
| 1 | sound far | 槛 | 监 | kǎn vs jiān | 槛 |
| 1 | sound far | 樁 | 舂 | zhuāng vs chōng | 樁 |
| 1 | sound far | 檻 | 監 | kǎn vs jiān | 檻 |
| 1 | sound far | 歇 | 曷 | xiē vs hé | 歇 |
| 1 | sound far | 残 | 戋 | cán vs jiān | 残 |
| 1 | sound far | 殘 | 戔 | cán vs jiān | 殘 |
| 1 | sound far | 殴 | 区 | ōu vs qū | 殴 |
| 1 | sound far | 毆 | 區 | ōu vs qū | 毆 |
| 1 | sound far | 江 | 工 | jiāng vs gōng | 江 |
| 1 | sound far | 池 | 也 | chí vs yě | 池 |
| 1 | sound far | 污 | 亏 | wū vs kuī | 污 |
| 1 | sound far | 決 | 夬 | jué vs guài | 決 |
| 1 | sound far | 沃 | 夭 | wò vs yāo | 沃 |
| 1 | sound far | 沛 | 巿 | pèi vs fú | 沛 |
| 1 | sound far | 沮 | 且 | jǔ vs qiě | 沮 |
| 1 | sound far | 治 | 台 | zhì vs tái | 治 |
| 1 | sound far | 況 | 兄 | kuàng vs xiōng | 況 |
| 1 | sound far | 泄 | 世 | xiè vs shì | 泄 |
| 1 | sound far | 泊 | 白 | pō vs bái | 泊 |
| 1 | sound far | 泰 | 大 | tài vs dà | 泰 |
| 1 | sound far | 泼 | 发 | pō vs fā | 泼 |
| 1 | sound far | 泽 | 𠬤 | zé vs yì | 泽 |
| 1 | sound far | 洒 | 西 | sǎ vs xī | 洒 |
| 1 | sound far | 洛 | 各 | luò vs gè | 落 |
| 1 | sound far | 洩 | 曳 | xiè vs yè | 洩 |
| 1 | sound far | 洽 | 合 | qià vs hé | 洽 |
| 1 | sound far | 浇 | 尧 | jiāo vs yáo | 浇 |
| 1 | sound far | 海 | 每 | hǎi vs měi | 海 |
| 1 | sound far | 涛 | 寿 | tāo vs shòu | 涛 |
| 1 | sound far | 涡 | 呙 | wō vs guō | 涡 |
| 1 | sound far | 涤 | 条 | dí vs tiáo | 涤 |
| 1 | sound far | 涼 | 京 | liáng vs jīng | 涼 |
| 1 | sound far | 淆 | 肴 | xiáo vs yáo | 淆 |
| 1 | sound far | 淨 | 爭 | jìng vs zhēng | 淨 |
| 1 | sound far | 渐 | 斩 | jiàn vs zhǎn | 渐 |
| 1 | sound far | 渗 | 参 | shèn vs cān | 渗 |
| 1 | sound far | 渦 | 咼 | wō vs guō | 渦 |
| 1 | sound far | 港 | 巷 | gǎng vs xiàng | 港 |
| 1 | sound far | 湿 | 显 | shī vs xiǎn | 湿 |
| 1 | sound far | 溉 | 既 | gài vs jì | 溉 |
| 1 | sound far | 溯 | 朔 | sù vs shuò | 溯 |
| 1 | sound far | 滌 | 條 | dí vs tiáo | 滌 |
| 1 | sound far | 滑 | 骨 | huá vs gǔ | 滑 |
| 1 | sound far | 滞 | 带 | zhì vs dài | 滞 |
| 1 | sound far | 滥 | 监 | làn vs jiān | 滥 |
| 1 | sound far | 滯 | 帶 | zhì vs dài | 滯 |
| 1 | sound far | 滲 | 參 | shèn vs cān | 滲 |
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
| 1 | sound far | 焰 | 臽 | yàn vs xiàn | 焰 |
| 1 | sound far | 熱 | 埶 | rè vs yì | 熱 |
| 1 | sound far | 爍 | 樂 | shuò vs lè | 爍 |
| 1 | sound far | 牌 | 卑 | pái vs bēi | 牌 |
| 1 | sound far | 牚 | 尚 | chēng vs shàng | 撐 |
| 1 | sound far | 特 | 寺 | tè vs sì | 特 |
| 1 | sound far | 牽 | 玄 | qiān vs xuán | 牽 |
| 1 | sound far | 状 | 丬 | zhuàng vs qiáng | 状 |
| 1 | sound far | 狀 | 爿 | zhuàng vs qiáng | 狀 |
| 1 | sound far | 狗 | 句 | gǒu vs jù | 狗 |
| 1 | sound far | 猜 | 青 | cāi vs qīng | 猜 |
| 1 | sound far | 猶 | 酋 | yóu vs qiú | 猶 |
| 1 | sound far | 猾 | 骨 | huá vs gǔ | 猾 |
| 1 | sound far | 獻 | 鬳 | xiàn vs yàn | 獻 |
| 1 | sound far | 玩 | 元 | wán vs yuán | 玩 |
| 1 | sound far | 玻 | 皮 | bō vs pí | 玻 |
| 1 | sound far | 珤 | 缶 | bǎo vs fǒu | 寶 |
| 1 | sound far | 琢 | 豖 | zuó vs chù | 琢 |
| 1 | sound far | 瑞 | 耑 | ruì vs duān | 瑞 |
| 1 | sound far | 環 | 睘 | huán vs qióng | 環 |
| 1 | sound far | 略 | 各 | lüè vs gè | 略 |
| 1 | sound far | 疼 | 冬 | téng vs dōng | 疼 |
| 1 | sound far | 瘾 | 乚 | yǐn vs gōu | 瘾 |
| 1 | sound far | 癌 | 嵒 | ái vs yán | 癌 |
| 1 | sound far | 的 | 勺 | de vs sháo | 的 |
| 1 | sound far | 皱 | 刍 | zhòu vs chú | 皱 |
| 1 | sound far | 皺 | 芻 | zhòu vs chú | 皺 |
| 1 | sound far | 盏 | 戋 | zhǎn vs jiān | 盏 |
| 1 | sound far | 盞 | 戔 | zhǎn vs jiān | 盞 |
| 1 | sound far | 盼 | 分 | pàn vs fēn | 盼 |
| 1 | sound far | 眇 | 少 | miǎo vs shǎo | 渺 |
| 1 | sound far | 眼 | 艮 | yǎn vs gěn | 眼 |
| 1 | sound far | 睹 | 者 | dǔ vs zhě | 睹 |
| 1 | sound far | 瞅 | 秋 | chǒu vs qiū | 瞅 |
| 1 | sound far | 瞎 | 害 | xiā vs hài | 瞎 |
| 1 | sound far | 矮 | 委 | ǎi vs wěi | 矮 |
| 1 | sound far | 砍 | 欠 | kǎn vs qiàn | 砍 |
| 1 | sound far | 硬 | 更 | yìng vs gèng | 硬 |
| 1 | sound far | 确 | 角 | què vs jiǎo | 确 |
| 1 | sound far | 碎 | 卒 | suì vs zú | 碎 |
| 1 | sound far | 碰 | 並 | pèng vs bìng | 碰 |
| 1 | sound far | 確 | 隺 | què vs hú | 確 |
| 1 | sound far | 磋 | 差 | cuō vs chà | 磋 |
| 1 | sound far | 礙 | 疑 | ài vs yí | 礙 |
| 1 | sound far | 礼 | 乚 | lǐ vs gōu | 礼 |
| 1 | sound far | 祈 | 斤 | qí vs jīn | 祈 |
| 1 | sound far | 祖 | 且 | zǔ vs qiě | 祖 |
| 1 | sound far | 祥 | 羊 | xiáng vs yáng | 祥 |
| 1 | sound far | 祷 | 寿 | dǎo vs shòu | 祷 |
| 1 | sound far | 禱 | 壽 | dǎo vs shòu | 禱 |
| 1 | sound far | 秒 | 少 | miǎo vs shǎo | 秒 |
| 1 | sound far | 租 | 且 | zū vs qiě | 租 |
| 1 | sound far | 移 | 多 | yí vs duō | 移 |
| 1 | sound far | 稍 | 肖 | shāo vs xiào | 稍 |
| 1 | sound far | 積 | 責 | jī vs zé | 積 |
| 1 | sound far | 穩 | 㥯 | wěn vs yǐn | 穩 |
| 1 | sound far | 穵 | 乙 | wā vs yǐ | 挖 |
| 1 | sound far | 窝 | 呙 | wō vs guō | 窝 |
| 1 | sound far | 窩 | 咼 | wō vs guō | 窩 |
| 1 | sound far | 窮 | 躬 | qióng vs gōng | 窮 |
| 1 | sound far | 竭 | 曷 | jié vs hé | 竭 |
| 1 | sound far | 笑 | 夭 | xiào vs yāo | 笑 |
| 1 | sound far | 笛 | 由 | dí vs yóu | 笛 |
| 1 | sound far | 筆 | 聿 | bǐ vs yù | 筆 |
| 1 | sound far | 等 | 寺 | děng vs sì | 等 |
| 1 | sound far | 答 | 合 | dá vs hé | 答 |
| 1 | sound far | 篮 | 监 | lán vs jiān | 篮 |
| 1 | sound far | 籃 | 監 | lán vs jiān | 籃 |
| 1 | sound far | 粗 | 且 | cū vs qiě | 粗 |
| 1 | sound far | 粹 | 卒 | cuì vs zú | 粹 |
| 1 | sound far | 約 | 勺 | yuē vs sháo | 約 |
| 1 | sound far | 紐 | 丑 | niǔ vs chǒu | 紐 |
| 1 | sound far | 組 | 且 | zǔ vs qiě | 組 |
| 1 | sound far | 絕 | 巴 | jué vs bā | 絕 |
| 1 | sound far | 絜 | 㓞 | jié vs qià | 潔 |
| 1 | sound far | 絡 | 各 | luò vs gè | 絡 |
| 1 | sound far | 給 | 合 | gěi vs hé | 給 |
| 1 | sound far | 綻 | 定 | zhàn vs dìng | 綻 |
| 1 | sound far | 緊 | 臤 | jǐn vs qiān | 緊 |
| 1 | sound far | 緒 | 者 | xù vs zhě | 緒 |
| 1 | sound far | 線 | 泉 | xiàn vs quán | 線 |
| 1 | sound far | 縕 | 皿 | yūn vs mǐn | 蘊 |
| 1 | sound far | 績 | 責 | jī vs zé | 績 |
| 1 | sound far | 繁 | 敏 | fán vs mǐn | 繁 |
| 1 | sound far | 繡 | 肅 | xiù vs sù | 繡 |
| 1 | sound far | 繩 | 黽 | shéng vs miǎn | 繩 |
| 1 | sound far | 约 | 勺 | yuē vs sháo | 约 |
| 1 | sound far | 纽 | 丑 | niǔ vs chǒu | 纽 |
| 1 | sound far | 组 | 且 | zǔ vs qiě | 组 |
| 1 | sound far | 给 | 合 | gěi vs hé | 给 |
| 1 | sound far | 络 | 各 | luò vs gè | 络 |
| 1 | sound far | 绝 | 色 | jué vs sè | 绝 |
| 1 | sound far | 绩 | 责 | jī vs zé | 绩 |
| 1 | sound far | 绪 | 者 | xù vs zhě | 绪 |
| 1 | sound far | 绳 | 黾 | shéng vs miǎn | 绳 |
| 1 | sound far | 绽 | 定 | zhàn vs dìng | 绽 |
| 1 | sound far | 缊 | 昷 | yūn vs wēn | 蕴 |
| 1 | sound far | 缺 | 夬 | quē vs guài | 缺 |
| 1 | sound far | 羞 | 丑 | xiū vs chǒu | 羞 |
| 1 | sound far | 翁 | 公 | wēng vs gōng | 翁 |
| 1 | sound far | 翘 | 尧 | qiào vs yáo | 翘 |
| 1 | sound far | 翠 | 卒 | cuì vs zú | 翠 |
| 1 | sound far | 翹 | 堯 | qiào vs yáo | 翹 |
| 1 | sound far | 耀 | 翟 | yào vs dí | 耀 |
| 1 | sound far | 耐 | 而 | nài vs ér | 耐 |
| 1 | sound far | 耕 | 井 | gēng vs jǐng | 耕 |
| 1 | sound far | 耽 | 冘 | dān vs yín | 耽 |
| 1 | sound far | 聊 | 卯 | liáo vs mǎo | 聊 |
| 1 | sound far | 聲 | 殸 | shēng vs qìng | 聲 |
| 1 | sound far | 胖 | 半 | pàng vs bàn | 胖 |
| 1 | sound far | 胥 | 疋 | xū vs pǐ | 婿 |
| 1 | sound far | 脚 | 却 | jiǎo vs què | 脚 |
| 1 | sound far | 脫 | 兌 | tuō vs duì | 脫 |
| 1 | sound far | 脱 | 兑 | tuō vs duì | 脱 |
| 1 | sound far | 脾 | 卑 | pí vs bēi | 脾 |
| 1 | sound far | 腊 | 昔 | là vs xī | 腊 |
| 1 | sound far | 腎 | 臤 | shèn vs qiān | 腎 |
| 1 | sound far | 腔 | 空 | qiāng vs kōng | 腔 |
| 1 | sound far | 腳 | 卻 | jiǎo vs què | 腳 |
| 1 | sound far | 腺 | 泉 | xiàn vs quán | 腺 |
| 1 | sound far | 腻 | 弍 | nì vs èr | 腻 |
| 1 | sound far | 膊 | 尃 | bó vs fū | 膊 |
| 1 | sound far | 膠 | 翏 | jiāo vs liù | 膠 |
| 1 | sound far | 膩 | 貳 | nì vs èr | 膩 |
| 1 | sound far | 舜 | 舛 | shùn vs chuǎn | 瞬 |
| 1 | sound far | 舵 | 它 | duò vs tā | 舵 |
| 1 | sound far | 艰 | 艮 | jiān vs gěn | 艰 |
| 1 | sound far | 艱 | 艮 | jiān vs gěn | 艱 |
| 1 | sound far | 茂 | 戊 | mào vs wù | 茂 |
| 1 | sound far | 萑 | 隹 | huán vs zhuī | 舊 |
| 1 | sound far | 蓋 | 盍 | gài vs hé | 蓋 |
| 1 | sound far | 蓝 | 监 | lán vs jiān | 蓝 |
| 1 | sound far | 蔔 | 匐 | bó vs fú | 蔔 |
| 1 | sound far | 薄 | 溥 | báo vs pǔ | 薄 |
| 1 | sound far | 藍 | 監 | lán vs jiān | 藍 |
| 1 | sound far | 藥 | 樂 | yào vs lè | 藥 |
| 1 | sound far | 虔 | 文 | qián vs wén | 虔 |
| 1 | sound far | 虧 | 雐 | kuī vs hū | 虧 |
| 1 | sound far | 蛇 | 它 | shé vs tā | 蛇 |
| 1 | sound far | 蛙 | 圭 | wā vs guī | 蛙 |
| 1 | sound far | 蜡 | 昔 | là vs xī | 蜡 |
| 1 | sound far | 蝇 | 黾 | yíng vs miǎn | 蝇 |
| 1 | sound far | 蠅 | 黽 | yíng vs miǎn | 蠅 |
| 1 | sound far | 蠻 | 䜌 | mán vs luán | 蠻 |
| 1 | sound far | 衅 | 半 | xìn vs bàn | 衅 |
| 1 | sound far | 衔 | 钅 | xián vs jīn | 衔 |
| 1 | sound far | 街 | 圭 | jiē vs guī | 街 |
| 1 | sound far | 衡 | 行 | héng vs xíng | 衡 |
| 1 | sound far | 袖 | 由 | xiù vs yóu | 袖 |
| 1 | sound far | 袜 | 末 | wà vs mò | 袜 |
| 1 | sound far | 袞 | 㕣 | gǔn vs yǎn | 滾 |
| 1 | sound far | 被 | 皮 | bèi vs pí | 被 |
| 1 | sound far | 襪 | 蔑 | wà vs miè | 襪 |
| 1 | sound far | 襯 | 親 | chèn vs qīn | 襯 |
| 1 | sound far | 訓 | 川 | xùn vs chuān | 訓 |
| 1 | sound far | 訛 | 化 | é vs huà | 訛 |
| 1 | sound far | 訣 | 夬 | jué vs guài | 訣 |
| 1 | sound far | 訴 | 斥 | sù vs chì | 訴 |
| 1 | sound far | 詫 | 宅 | chà vs zhái | 詫 |
| 1 | sound far | 詳 | 羊 | xiáng vs yáng | 詳 |
| 1 | sound far | 誓 | 折 | shì vs zhé | 誓 |
| 1 | sound far | 誘 | 秀 | yòu vs xiù | 誘 |
| 1 | sound far | 說 | 兌 | shuō vs duì | 說 |
| 1 | sound far | 課 | 果 | kè vs guǒ | 課 |
| 1 | sound far | 調 | 周 | diào vs zhōu | 調 |
| 1 | sound far | 諒 | 京 | liàng vs jīng | 諒 |
| 1 | sound far | 諜 | 枼 | dié vs yè | 諜 |
| 1 | sound far | 諱 | 韋 | huì vs wéi | 諱 |
| 1 | sound far | 講 | 冓 | jiǎng vs gòu | 講 |
| 1 | sound far | 謝 | 射 | xiè vs shè | 謝 |
| 1 | sound far | 變 | 䜌 | biàn vs luán | 變 |
| 1 | sound far | 讓 | 襄 | ràng vs xiāng | 讓 |
| 1 | sound far | 训 | 川 | xùn vs chuān | 训 |
| 1 | sound far | 讳 | 韦 | huì vs wéi | 讳 |
| 1 | sound far | 讹 | 化 | é vs huà | 讹 |
| 1 | sound far | 诀 | 夬 | jué vs guài | 诀 |
| 1 | sound far | 诉 | 斥 | sù vs chì | 诉 |
| 1 | sound far | 详 | 羊 | xiáng vs yáng | 详 |
| 1 | sound far | 诧 | 宅 | chà vs zhái | 诧 |
| 1 | sound far | 诱 | 秀 | yòu vs xiù | 诱 |
| 1 | sound far | 说 | 兑 | shuō vs duì | 说 |
| 1 | sound far | 课 | 果 | kè vs guǒ | 课 |
| 1 | sound far | 调 | 周 | diào vs zhōu | 调 |
| 1 | sound far | 谅 | 京 | liàng vs jīng | 谅 |
| 1 | sound far | 谍 | 枼 | dié vs yè | 谍 |
| 1 | sound far | 谢 | 射 | xiè vs shè | 谢 |
| 1 | sound far | 貧 | 分 | pín vs fēn | 貧 |
| 1 | sound far | 貪 | 今 | tān vs jīn | 貪 |
| 1 | sound far | 貯 | 宁 | zhù vs níng | 貯 |
| 1 | sound far | 貶 | 乏 | biǎn vs fá | 貶 |
| 1 | sound far | 貼 | 占 | tiē vs zhàn | 貼 |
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
| 1 | sound far | 贾 | 覀 | jiǎ vs xī | 贾 |
| 1 | sound far | 贿 | 有 | huì vs yǒu | 贿 |
| 1 | sound far | 赁 | 任 | lìn vs rèn | 赁 |
| 1 | sound far | 赂 | 各 | lù vs gè | 赂 |
| 1 | sound far | 赌 | 者 | dǔ vs zhě | 赌 |
| 1 | sound far | 赚 | 兼 | zhuàn vs jiān | 赚 |
| 1 | sound far | 赛 | 𡨄 | sài vs xià | 赛 |
| 1 | sound far | 赢 | 𣎆 | yíng vs luò | 赢 |
| 1 | sound far | 赴 | 卜 | fù vs bo | 赴 |
| 1 | sound far | 跌 | 失 | diē vs shī | 跌 |
| 1 | sound far | 跪 | 危 | guì vs wēi | 跪 |
| 1 | sound far | 跳 | 兆 | tiào vs zhào | 跳 |
| 1 | sound far | 踹 | 耑 | chuài vs duān | 踹 |
| 1 | sound far | 蹟 | 責 | jī vs zé | 蹟 |
| 1 | sound far | 躍 | 翟 | yuè vs dí | 躍 |
| 1 | sound far | 軌 | 九 | guǐ vs jiǔ | 軌 |
| 1 | sound far | 輝 | 軍 | huī vs jūn | 輝 |
| 1 | sound far | 轄 | 害 | xiá vs hài | 轄 |
| 1 | sound far | 轨 | 九 | guǐ vs jiǔ | 轨 |
| 1 | sound far | 辉 | 军 | huī vs jūn | 辉 |
| 1 | sound far | 辖 | 害 | xiá vs hài | 辖 |
| 1 | sound far | 辣 | 束 | là vs shù | 辣 |
| 1 | sound far | 辫 | 辛 | biàn vs xīn | 辫 |
| 1 | sound far | 辮 | 辛 | biàn vs xīn | 辮 |
| 1 | sound far | 迎 | 卬 | yíng vs áng | 迎 |
| 1 | sound far | 迫 | 白 | pò vs bái | 迫 |
| 1 | sound far | 迭 | 失 | dié vs shī | 迭 |
| 1 | sound far | 透 | 秀 | tòu vs xiù | 透 |
| 1 | sound far | 這 | 言 | zhè vs yán | 這 |
| 1 | sound far | 逝 | 折 | shì vs zhé | 逝 |
| 1 | sound far | 逮 | 隶 | dǎi vs lì | 逮 |
| 1 | sound far | 逼 | 畐 | bī vs fú | 逼 |
| 1 | sound far | 遗 | 贵 | yí vs guì | 遗 |
| 1 | sound far | 遮 | 庶 | zhē vs shù | 遮 |
| 1 | sound far | 遺 | 貴 | yí vs guì | 遺 |
| 1 | sound far | 邀 | 敫 | yāo vs jiǎo | 邀 |
| 1 | sound far | 還 | 睘 | hái vs qióng | 還 |
| 1 | sound far | 邪 | 牙 | xié vs yá | 邪 |
| 1 | sound far | 部 | 咅 | bù vs pǒu | 部 |
| 1 | sound far | 都 | 者 | dōu vs zhě | 都 |
| 1 | sound far | 鄭 | 奠 | zhèng vs diàn | 鄭 |
| 1 | sound far | 酌 | 勺 | zhuó vs sháo | 酌 |
| 1 | sound far | 酒 | 酉 | jiǔ vs yǒu | 酒 |
| 1 | sound far | 酷 | 告 | kù vs gào | 酷 |
| 1 | sound far | 酸 | 夋 | suān vs qūn | 酸 |
| 1 | sound far | 醋 | 昔 | cù vs xī | 醋 |
| 1 | sound far | 醞 | 皿 | yùn vs mǐn | 醞 |
| 1 | sound far | 針 | 十 | zhēn vs shí | 針 |
| 1 | sound far | 釣 | 勺 | diào vs sháo | 釣 |
| 1 | sound far | 鉗 | 甘 | qián vs gān | 鉗 |
| 1 | sound far | 鉛 | 㕣 | qiān vs yǎn | 鉛 |
| 1 | sound far | 鉤 | 句 | gōu vs jù | 鉤 |
| 1 | sound far | 銀 | 艮 | yín vs gěn | 銀 |
| 1 | sound far | 銜 | 金 | xián vs jīn | 銜 |
| 1 | sound far | 錯 | 昔 | cuò vs xī | 錯 |
| 1 | sound far | 鏽 | 肅 | xiù vs sù | 鏽 |
| 1 | sound far | 鑄 | 壽 | zhù vs shòu | 鑄 |
| 1 | sound far | 针 | 十 | zhēn vs shí | 针 |
| 1 | sound far | 钓 | 勺 | diào vs sháo | 钓 |
| 1 | sound far | 钳 | 甘 | qián vs gān | 钳 |
| 1 | sound far | 铅 | 㕣 | qiān vs yǎn | 铅 |
| 1 | sound far | 银 | 艮 | yín vs gěn | 银 |
| 1 | sound far | 铸 | 寿 | zhù vs shòu | 铸 |
| 1 | sound far | 错 | 昔 | cuò vs xī | 错 |
| 1 | sound far | 閘 | 甲 | zhá vs jiǎ | 閘 |
| 1 | sound far | 閱 | 兌 | yuè vs duì | 閱 |
| 1 | sound far | 閻 | 臽 | yán vs xiàn | 閻 |
| 1 | sound far | 闆 | 品 | bǎn vs pǐn | 闆 |
| 1 | sound far | 闸 | 甲 | zhá vs jiǎ | 闸 |
| 1 | sound far | 阅 | 兑 | yuè vs duì | 阅 |
| 1 | sound far | 阎 | 臽 | yán vs xiàn | 阎 |
| 1 | sound far | 阑 | 柬 | lán vs jiǎn | 澜 |
| 1 | sound far | 阻 | 且 | zǔ vs qiě | 阻 |
| 1 | sound far | 陈 | 东 | chén vs dōng | 陈 |
| 1 | sound far | 陌 | 百 | mò vs bǎi | 陌 |
| 1 | sound far | 限 | 艮 | xiàn vs gěn | 限 |
| 1 | sound far | 院 | 完 | yuàn vs wán | 院 |
| 1 | sound far | 陳 | 東 | chén vs dōng | 陳 |
| 1 | sound far | 隘 | 益 | ài vs yì | 隘 |
| 1 | sound far | 隸 | 柰 | lì vs nài | 隸 |
| 1 | sound far | 雁 | 厂 | yàn vs chǎng | 雁 |
| 1 | sound far | 雄 | 厷 | xióng vs gōng | 雄 |
| 1 | sound far | 雕 | 周 | diāo vs zhōu | 雕 |
| 1 | sound far | 霜 | 相 | shuāng vs xiāng | 霜 |
| 1 | sound far | 静 | 争 | jìng vs zhēng | 静 |
| 1 | sound far | 靜 | 爭 | jìng vs zhēng | 靜 |
| 1 | sound far | 靴 | 化 | xuē vs huà | 靴 |
| 1 | sound far | 鞋 | 圭 | xié vs guī | 鞋 |
| 1 | sound far | 鞠 | 革 | jū vs gé | 鞠 |
| 1 | sound far | 項 | 工 | xiàng vs gōng | 項 |
| 1 | sound far | 順 | 川 | shùn vs chuān | 順 |
| 1 | sound far | 頑 | 元 | wán vs yuán | 頑 |
| 1 | sound far | 頒 | 分 | bān vs fēn | 頒 |
| 1 | sound far | 顆 | 果 | kē vs guǒ | 顆 |
| 1 | sound far | 项 | 工 | xiàng vs gōng | 项 |
| 1 | sound far | 顺 | 川 | shùn vs chuān | 顺 |
| 1 | sound far | 顽 | 元 | wán vs yuán | 顽 |
| 1 | sound far | 颁 | 分 | bān vs fēn | 颁 |
| 1 | sound far | 颗 | 果 | kē vs guǒ | 颗 |
| 1 | sound far | 餒 | 妥 | něi vs tuǒ | 餒 |
| 1 | sound far | 餓 | 我 | è vs wǒ | 餓 |
| 1 | sound far | 饿 | 我 | è vs wǒ | 饿 |
| 1 | sound far | 馁 | 妥 | něi vs tuǒ | 馁 |
| 1 | sound far | 馨 | 殸 | xīn vs qìng | 馨 |
| 1 | sound far | 馮 | 冫 | féng vs bīng | 憑 |
| 1 | sound far | 馱 | 大 | tuó vs dà | 馱 |
| 1 | sound far | 馳 | 也 | chí vs yě | 馳 |
| 1 | sound far | 馴 | 川 | xún vs chuān | 馴 |
| 1 | sound far | 駁 | 爻 | bó vs yáo | 駁 |
| 1 | sound far | 驗 | 僉 | yàn vs qiān | 驗 |
| 1 | sound far | 驟 | 聚 | zhòu vs jù | 驟 |
| 1 | sound far | 驮 | 大 | tuó vs dà | 驮 |
| 1 | sound far | 驯 | 川 | xún vs chuān | 驯 |
| 1 | sound far | 驰 | 也 | chí vs yě | 驰 |
| 1 | sound far | 驳 | 爻 | bó vs yáo | 驳 |
| 1 | sound far | 验 | 佥 | yàn vs qiān | 验 |
| 1 | sound far | 骤 | 聚 | zhòu vs jù | 骤 |
| 1 | sound far | 鬳 | 虍 | yàn vs hū | 獻 |
| 1 | sound far | 魄 | 白 | pò vs bái | 魄 |
| 1 | sound far | 鴨 | 甲 | yā vs jiǎ | 鴨 |
| 1 | sound far | 鵝 | 我 | é vs wǒ | 鵝 |
| 1 | sound far | 鸭 | 甲 | yā vs jiǎ | 鸭 |
| 1 | sound far | 鹅 | 我 | é vs wǒ | 鹅 |
| 1 | sound far | 黏 | 占 | nián vs zhàn | 黏 |
| 1 | sound far | 默 | 黑 | mò vs hēi | 默 |
| 1 | sound far | 點 | 占 | diǎn vs zhàn | 點 |
| 1 | sound far | 龐 | 龍 | páng vs lóng | 龐 |
| 1 | no story | 叒 | 叒 |  | 叠 |
| 1 | simplification | 堕 |  | Simplified from 墮 (elimination of 工). | 堕 |
| 1 | simplification | 奋 |  | Simplified from 奮 (elimination of 隹). Compare 夺. This was traced back to a blockprint of 《嶺南逸史》 from 1862-92. | 奋 |
| 1 | simplification | 寻 |  | Simplified from 尋 (elimination of 工 and 口) | 寻 |
| 1 | simplification | 庆 |  | Simplified from 慶 (elimination of bottom right component to 大) in the 1956 Chinese Character Simplification Scheme by the People's Republic of China. This character is not known to have existed prior to that. | 庆 |
| 1 | simplification | 旷 |  | Simplified from 曠 (elimination of 黃). | 旷 |
| 1 | simplification | 汉 |  | Simplified from 漢 (elimination of right component to 又 (yòu)) in the 1956 Chinese Character Simplification Scheme by the People's Republic of China. Not known to have existed prior to that. | 汉 |
| 1 | simplification | 灭 |  | Simplified from 滅 (elimination of 氵 and 戊) | 灭 |
| 1 | simplification | 盘 |  | Simplified from 盤 (elimination of 殳) | 盘 |
| 1 | simplification | 粪 |  | Simplified from 糞 (elimination of 田). First appears in the 1956 Chinese Character Simplification Scheme. | 粪 |
| 1 | simplification | 雾 |  | Simplified from 霧 (elimination of 矛) | 雾 |
