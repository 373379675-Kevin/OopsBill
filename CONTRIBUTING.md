# Write a story / 剧本创作

A good puzzle changes your mind about a purchase you made two stops ago. Start with a conflict between two benefits, write the prices, then make the story work in both languages.

好的关卡能让人回过头来重新考虑前两站的选择。先找两个不能同时兑现的好处，再把数字算清楚。

1. In Workshop, use a built-in story as your template. Set a unique ID. Use fictional businesses and no personal information.
2. Write four stops with three equally valid offers each. State every condition in the player-facing terms. Keep variable prices out of prose.
3. Add one or more modifiers from earlier stops. The preview checks every possible history for impossible conditions and negative prices.
4. Try the classic and variable price audits. Include one route you can calculate by hand and a case where different prices flip the best pick.
5. Export a JSON file. Include it in a pull request under `community/` with a short note about the dilemma. A downloaded story can be imported and played in Workshop without changing the built-in tournament.

在工坊选「使用当前模板」，改写中英文内容，配置四站、每站三项，填写后付与联动。请给出一条可手算复核的路线，再给一个价格变化会改变最优选择的例子。导出的剧本 JSON 可以直接交给另一位玩家导入工坊。请勿包含真实订单、个人信息、商标素材或未授权图片。

## Project map

- `src/engine.js` validates the schema, draws deterministic prices, scores paths and verifies replays. [Schema and functions](docs/FORMAT.md)
- `src/catalog.js` and `src/stories.js` hold the five official stories. Workshop imports stay local.
- `src/analysis.js` checks scenario diversity. `src/league.js` defines the curated Blind spots set and league accounting.
- `src/rival.js` is generated. Change `tools/train.mjs` to change training. Regenerate and recheck the curated cases after any rule change.
- `src/app.js`, `review.js`, `editor.js` and `poster.js` implement play, post-game analysis, editing and artwork export.
- `tools/build.mjs` packs the fixed module graph. Add new modules to its ordering when extending the game.

## Check a change

```sh
node --test tests/*.test.js
node tools/build.mjs
node tools/bench.mjs --seeds classic,smoke
```

For an optional browser pass, install Playwright locally with `npm install --no-save --package-lock=false playwright`. With Google Chrome installed, run `node tools/local-check.cjs` after the build. This checks the offline file and a temporary local HTTP server. Screenshots land in `dist/qa/`.

Contributions are submitted under the repository's AGPL-3.0-only license. Explain your test cases and only submit material you are allowed to share.
