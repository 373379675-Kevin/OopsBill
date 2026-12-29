# OopsBill

**Can you beat a neural network at spending ¥100?**

**[Play OopsBill](https://373379675-kevin.github.io/OopsBill/)** · [中文说明](README.zh-CN.md) · [Local rival](docs/RIVAL.md) · [Agent benchmark](docs/BENCHMARK.md) · [Write a story](CONTRIBUTING.md)

Buy a cinema ticket, pick up dinner, take a photo and get home. Each stop has three perfectly valid offers. One charges you tomorrow. Another knocks ¥12 off the last bus. Your cheapest next click can make the whole evening more expensive.

[![OopsBill showing the Midnight Premiere challenge](docs/en.webp)](https://373379675-kevin.github.io/OopsBill/)

## Play

Open the game and choose **EN** in the top right.

Start in **Blind spots**. Each of its five price sheets was picked because the local model really got it wrong. It can lose by just ¥1. See if you can do better before opening the route map.

Run from the project root with Node.js 20 or later. The game, solver, training and build use no third-party packages.

```sh
node tools/serve.mjs
```

Open [localhost](http://127.0.0.1:4173) and select **EN**. For a portable offline copy, run `node tools/build.mjs` and open `dist/OopsBill.html` in your browser. All five illustrations and the model weights are embedded.

- **Classic** keeps the same prices for practice. The local AI plays all five perfectly.
- **Daily** uses the UTC date as the seed. Roll the dice for another set of quotes.
- **VS AI** compares your latest locally completed run in each story with the local rival on the exact same price sheet.
- **Challenge** shares the prices without your answers. **Replay code** includes your route. Paste either into **Enter code**. Replay checks detect changed stories or typos. Scores are local and editable.
- **Workshop** lets you change offers, create conditional rules, check solvability and playtest a JSON story. Export your draft before changing devices.

All five stories are fictional. Payments, credits, refunds and renewals are simulated. Nothing is sent to a model automatically. Progress and the latest 100 distinct receipts stay in this browser, subject to its storage settings.

## Five stories, five different decisions

| Story | Why a local bargain can backfire |
| --- | --- |
| Midnight Premiere | A voucher can be worth less than its face value when a different ride is cheaper. |
| A river between flights | Forwarding a suitcase changes the price of your final ride. |
| The ceramic cup brief | Two shoots can cross both an editing storage tier and a delivery tier. |
| Lunch for four | A stamp can unlock free value on another item or contribute nothing. |
| Riverside festival | A deposit comes back only if you leave through the right gate. |

## See which choice mattered

A story has 81 complete routes. After each decision the scorer computes the cheapest remaining way to finish, including the money already committed. The increase in that minimum is the extra cost of the decision. These increases add up to the exact gap between your receipt and the cheapest route.

For example, if you pay ¥23 for dinner when a ¥26 offer would cut the rest of your bill from ¥29 to ¥24, the cheaper dinner costs you ¥2 overall. The route lab lets you change a single selection and inspect the downstream adjustments.

<p align="center"><img src="docs/map.webp" alt="Interactive map of all 81 routes" width="60%"> <img src="docs/poster.webp" alt="Downloadable receipt poster" width="35%"></p>

## Model and evaluation

Five small classifiers learned from 25,000 synthetic price sheets labeled by an exhaustive solver. At play time each classifier sees twelve base prices and predicts one route before billing. On 5,000 held-out inputs under the same five rule sets, it achieved the minimum bill 4,949 times. This measures price optimization on known rules. It says nothing about language understanding. The curated Blind spots set is separate. [Read the training protocol and limitations](docs/RIVAL.md).

```sh
node --test tests/*.test.js
node tools/bench.mjs --seeds classic,example
node tools/bench.mjs export --lang en --story cinema --seed example > tasks.json
node tools/bench.mjs score answers.json --lang en --story cinema --seed example
```

The last command expects your own model's answers. See [the JSON contract](docs/BENCHMARK.md). The browser has a separate copy-and-paste challenge in **Bring an AI**. The participant supplies the response. No external model identity is verified.

## Publish and contribute

Serve the root of this repository on a static host. For [GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site), choose the main branch and root folder. Standard project Pages URLs get a link back to their repository automatically. There is no backend.

[Contribute an original puzzle](CONTRIBUTING.md) or share a counterexample. If you found the game useful, a GitHub star helps people discover it.

[AGPL-3.0-only](LICENSE) · The fictional scenarios and illustrations were created for this project with AI assistance.
