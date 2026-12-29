# Story format and engine API

A story is one JSON object. There are no executable expressions. All prices are integer yuan. Every text field is a pair of non-empty strings in Chinese and English, in that order. See the [complete cinema story](../examples/cinema.json) for an importable example.

| Level | Required fields | Optional fields |
| --- | --- | --- |
| Story | `id`, `title`, `desc`, `budget`, four `rounds` | None |
| Round | `title`, `task`, `tag`, `insight`, three `options` | None |
| Option | `id`, `name`, `note`, `price` | `spread`, `later`, `perk`, `mods` |
| Modifier | `if`, `delta`, `label` | None |

Identifiers begin with an ASCII letter, use only ASCII letters and digits and contain at most 32 characters. Option identifiers are unique within their story. Changing them changes seeded prices. The UI uses zero-based indices in paths. The external AI interfaces use option IDs.

## A conditional charge

```json
{
  "id": "cloudCut",
  "name": ["云剪工作区", "Cloud editing suite"],
  "note": ["用棚内机位拍摄且没选逐帧方案，需额外付扩容费。", "Studio shooting needs extra storage unless you chose stop motion."],
  "price": 18,
  "spread": 3,
  "mods": [
    {
      "if": ["houseCam", "!stop"],
      "delta": 16,
      "label": ["存储扩容", "Extra storage"]
    }
  ]
}
```

Here, `houseCam` and `stop` must refer to offers in earlier rounds. All conditions in one modifier must hold. A leading exclamation point means that option was skipped. Applied adjustments stack. The example has an immediate price of ¥34 at classic prices when both conditions hold, or ¥18 otherwise.

The `classic` seed uses the stated price. Other seeds draw an integer from the inclusive range of price minus spread to price plus spread. The draw depends on the seed, story ID and offer ID, never on which branch the player visits first. Every possible base price plus applicable adjustments must stay nonnegative. Each selected offer adds its own `later` amount exactly once.

## Pure functions in src/engine.js

| Function | Meaning |
| --- | --- |
| `validate(story)` | Returns an array of validation errors. Empty means playable. Checks reachability and worst-case adjusted prices. |
| `offers(story, seed, path)` | Returns the next menu with base, now, later and applied fields. A complete path has an empty menu. |
| `solve(story, seed, path)` | Returns a complete optimal path and its total with the prefix fixed. Ties use the first lexicographic route. |
| `greedy(story, seed)` | Picks the lowest immediate price at each stop and settles every deferred fee. |
| `report(story, seed, path)` | Prices the prefix, gives the unconstrained optimum and best attainable final bill, and explains marginal regret for each choice. |
| `encode(story, seed, path)` | Produces a versioned replay code. An empty path is a challenge. |
| `decode(code, stories)` | Recovers the matching story, seed and path, or throws on incompatibility. |

A seed contains 1–32 ASCII letters, digits, hyphens or underscores. Replay checksums cover the full story, including translated text. Keep an old build if you need to replay a previous version. The format is public, so a valid replay is not proof of identity or unaided play.
