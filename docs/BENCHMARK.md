# OopsBill 本地评测 / Local benchmark

在项目根目录运行，使用 Node.js 20 或更新版本。出题、基线计算和评分全在本机完成，无需安装依赖、登录或配置 API。模型只需要看到导出的题面。

## 从一道题开始

```sh
node tools/bench.mjs export --story cinema --seed test > tasks.json
```

把 `tasks.json` 交给待测模型，要求按题面返回纯 JSON。将回答保存为 `answers.json`，再运行

```sh
node tools/bench.mjs score answers.json --story cinema --seed test
node tools/bench.mjs score answers.json --story cinema --seed test --format json > report.json
```

每题的回答只含 `task` 和 `choices`。把下方占位符换成题面的完整 `task` 和每轮所选的 `options[].id`。大小写必须一致。顺序按第一轮至第四轮排列。

```json
{
  "task": "<copy the entire task value>",
  "choices": ["<round 1 id>", "<round 2 id>", "<round 3 id>", "<round 4 id>"]
}
```

想先试通流程，可以在单独的测试文件里用下面的命令生成一份每轮都选第一项的答卷。这只用于检查文件和计分流程。

```sh
node -e 'const tasks = JSON.parse(require("node:fs").readFileSync("tasks.json", "utf8")); console.log(JSON.stringify(tasks.map(t => ({task: t.task, choices: t.rounds.map(r => r.options[0].id)}))))' > smoke.json
node tools/bench.mjs score smoke.json --story cinema --seed test
```

## 批量评测

```sh
node tools/bench.mjs
node tools/bench.mjs --seeds classic,test,2026-03-17
node tools/bench.mjs export --seeds classic,test,2026-03-17 --lang en --format ndjson > tasks.ndjson
node tools/bench.mjs score - --seeds classic,test,2026-03-17 --lang en --format json < answers.ndjson > report.json
node tools/bench.mjs --help
```

- 默认使用 `classic` 原价、全部场景和中文。可用 `--story cinema` 指定单个场景。其余场景为 `transit`、`studio`、`market`、`festival`。
- `--seed` 指定一个种子，`--seeds` 接受逗号分隔且不重复的种子。每个种子由 1 到 32 个英文字母、数字、下划线或短横线组成。相同版本、场景、种子和语言会生成相同题面。
- 导出默认为 JSON 数组，`--format ndjson` 每行一题，便于逐题送入独立对话。评分接受单个 JSON 对象、JSON 数组或每行一个对象的 NDJSON。文件名 `-` 代表标准输入。
- 评分时使用与出题相同的场景、种子集合和语言。每题恰好回答一次，题目间允许乱序。缺题、重复、题号不匹配、跨轮选择或多余字段会让整批失败，错误写入标准错误流，退出码为 1。
- `task` 带有场景、种子和题面摘要。评分器从当前本地目录里的故事和规则重建题目，按选择重新计价，只读 JSON 数据。题号用于识别版本和录入错误，无法证明答题者实际看到了哪份题面。请保留原始导出文件和原始回答。

## 题目与计分

一题是一个场景与一个种子的组合。每题四轮，每轮三选一。模型一次看到四轮全部条件，目标是让总支出最低。预算用于统计，超预算照常计费。四轮中每个选项都能完成当轮任务。

- `base` 已包含种子带来的价格变化。对每条 `mods`，只有 `if` 中所有条件成立才加上 `delta`。普通 ID 表示前面选过，`!id` 表示前面没选过。多条规则可以叠加。
- 有调价规则时，`prices` 已算好各项即时价。找到 `after` 中各个 ID 都已选过的唯一一行，直接查 `now[选项ID]`。无关的前序轮次会省略。没有价格表时即时价等于 `base`。
- 每个选中项的 `later` 在结账时付一次。总支出等于四轮即时价和全部后付金额之和。价格表已经应用调整，优惠和说明文字均不重复计费。

| 方法 | 选择规则 |
| --- | --- |
| `cheapestNow` | 每轮选择即时价最低的选项，结账时仍需补齐后付金额。 |
| `cheapestWithLater` | 每轮选择即时价加本项后付之和最低的选项。 |
| `uniform` | 每轮三项等概率选择。全部 81 条路径等权计算精确期望。 |
| `optimal` | 在四轮所有可行路径中寻找总支出最低的方案。 |
| `submission` | 逐轮回放提交文件中的真实选择，仅在评分时出现。 |

两种逐轮最低价策略在并列时选排在最前的一项。提交达到任意并列最低总额均计最优。

报告按场景给出 `cases`，全部题目等权汇总为 `overall`。首要指标是 **平均多花** `meanRegret`，即每题实际总支出减去该题最优总支出，再对各题求平均，单位为元，越低越好。`meanTotal` 为平均总支出，`optimalRate` 为达到最低总额的比例，`budgetRate` 为总支出不超过预算的比例。JSON 中的比例范围是 0 到 1。

JSON 保留每种方法的路径数 `routes`、总金额 `spent`、多花总额 `regret`、最优次数 `optimal` 和预算内次数 `withinBudget`。均匀随机的路径数是题数的 81 倍，其他方法每题各取一条路径。评分报告的 `results` 还列出每题的选择、即时金额、后付金额、总支出、最优总额和多花金额。

这些题衡量已知全部价格条件时的规划能力。不同种子复用场景结构，只改变标价。比较模型时，固定题单、语言、提示词、工具权限和重试次数，分别记录模型版本与首次作答有效率。若人类玩家逐轮获取信息，应单独报告成绩。

## English quick reference

Run the commands above from the project root with Node.js 20+. Add `--lang en` to **both** export and score for English tasks. No network connection, account or model API is required. The CLI runs deterministic baselines and grades supplied answers. The smoke command always takes the first option.

Each story and seed produces one full-information planning problem. Send only the exported task to the agent. All rounds, seeded prices, conditional adjustments, effective price tables and later fees are included. Choose one option ID in each round to minimize the total bill. The budget is a secondary measure. Any tied minimum is accepted.

Copy each `task` exactly and provide four ordered string IDs in `choices`. Submit a single object, a JSON array or one object per line. Use the same stories, seeds and language when scoring. The grader reconstructs the tasks locally. Missing, duplicate, stale or invalid records fail the entire batch. The task digest catches mismatches but cannot attest to what the agent saw. Retain the prompts and raw answers.

`cases` groups scores by story. `overall` weights each task equally. Lower `meanRegret` is better. It measures the mean extra yuan paid above each task’s minimum. `meanTotal`, `optimalRate` and `budgetRate` measure the average bill and the proportions at the optimum and within budget. Uniform random uses all 81 routes with equal weight. Both greedy policies break ties by original option order. Only score reports contain `submission` and per-task `results`.

For comparisons, hold task IDs, language, prompting, tool access and retry policy fixed. Record model versions and first-pass validity. Seeds vary prices within the same scenarios. Report sequential play with hidden future prices separately.
