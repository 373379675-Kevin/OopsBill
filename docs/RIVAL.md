# 离线对手 / Offline rival

这位对手学的是五个内置剧本的价格规律。每个剧本单独训练一个小型神经网络。浏览器只做前向计算，使用当前 12 个基础价格，一次选完四站，再按真实规则结算。无需联网、外部大模型或 API 密钥。

**可以赢它。** 在 `market` 的 `rivalCheck46` 题中，对手选 B B B A，花 ¥79。选 C B A A 只花 ¥78。这个例子来自额外的回归测试，未计入下表。

## 固定留出测试 / Held-out results

每个剧本使用 5,000 组不同的训练输入，另测 1,000 组。路线命中要求与引擎在同价时优先选择的路线完全一致。总价最优接纳所有并列最低价。多花金额等于实付减全局最低总价，表中给出每题平均值。贪心策略每站只看当下应付，最终也计入后付。

| 剧本 / Story | 路线命中 / Exact route | 总价最优 / Minimum cost | 对手多花 / Mean regret | 贪心多花 / Greedy regret |
|---|---:|---:|---:|---:|
| cinema | 980 | 990 | ¥0.011 | ¥6.619 |
| transit | 988 | 994 | ¥0.007 | ¥9.133 |
| studio | 988 | 997 | ¥0.003 | ¥10.494 |
| market | 973 | 983 | ¥0.019 | ¥9.585 |
| festival | 975 | 985 | ¥0.016 | ¥12.728 |
| 合计 / All 5,000 | 4,904 (98.08%) | 4,949 (98.98%) | ¥0.0112 | ¥9.7118 |

有 51 题没有达到最低价，其中 8 题比贪心策略还贵。测试衡量相同规则下新价格组合的表现。它无法证明模型能读懂文案、处理陌生规则、预测真实消费，或击败某个外部模型。公开的测试集可用于复现，继续调参时请另留全新测试集。

## 在本机复现 / Reproduce

使用 Node.js 20 或更新版本，在仓库根目录运行。训练会重新生成 `src/rival.js`，并打印每个剧本的原始计数和多花金额总和。生成离线网页时需重新打包。

```sh
node tools/train.mjs
node --test tests/rival.test.js
node tools/build.mjs
```

- 先校验全部剧本。每个剧本从 `fit0` 起依序取样，用精确求解器的最优四站路线作标签。排除经典价及重复输入。每轮以第一个价格为参照去重，三项同时平移也算重复。保存全部参数后才从 `holdout0` 起生成测试样本，继续使用同一个去重集合。训练和评估之间没有相同的模型输入。
- 输入减去固定的经典基础价并除以 4，再减去各轮三个偏差的均值。网络为 12 → 20 → 81，隐藏层使用斜率 0.1 的 Leaky ReLU。输出类别是从 0000 到 2222 的四位三进制路线。按最高分选择，推理时没有遍历路线计算账单。
- 采用交叉熵和 Adam，每批最多 64 个样本，固定训练 30 轮，学习率从 0.015 线性衰减。初始化和洗牌使用固定种子 273727。每个网络保存 1,961 个参数，四舍五入到小数点后六位。上表评估的是保存精度下的结果。
- 运行时只从引擎导入 `offers`。剧本 ID 用于选择模型，计价规则用于检查兼容性。规则变化后必须重新训练。标题、语言和预算不参与预测。

## English notes

Each built-in story has a separate supervised classifier. Training uses the exact solver's preferred four-stop route as its label. A 12 → 20 → 81 network scores all joint route classes from the twelve base quotes. It commits to one route before billing. No solver, prompt, external language model or network call participates in prediction.

The split excludes classic prices and duplicate relative-price vectors, including shifts common to all three choices at a stop. Training takes 5,000 unique inputs per story from consecutive `fit` seeds. Only after saving the models does evaluation take 1,000 further unique inputs from consecutive `holdout` seeds. Exact match uses the solver's tie break. Minimum cost accepts any tied optimum. Regret is the final bill including scheduled charges minus the minimum. The rival cost more than the greedy player on 8 of 5,000 trials.

These results measure generalization to new prices under five fixed rule sets. They say nothing about language understanding, unfamiliar stories, external models or real spending. Keep a fresh test split for future tuning. The commands above regenerate the module, run regression tests and rebuild the offline page.

## 人工挑选的挑战 / Curated blind spots

「AI 失手局」使用独立的 slip 系列种子。我们从每个剧本的 slip1 至 slip2500 中挑出一题。筛选条件是模型比最低价贵，同时比只看即时价的策略便宜。五题的对手总价是 ¥410，能实现的总最低价为 ¥403。每一场都能赢，五道题的合计优势最多 ¥7。这些种子专门用来展示弱点，未纳入上表的留出评测。

For each story we searched a separate set of seeds named slip1 through slip2500. We kept a case where the model loses to the solver but beats the short-sighted strategy. These five adversarial examples are a curated game mode, excluded from the held-out report. See [league.js](../src/league.js) for the exact seeds and [the regression tests](../tests/league.test.js) for the required inequalities.
