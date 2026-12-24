# Say Something (Roblox prototype)

Whatever you say falls out of your mouth as giant letters. Climb them.

**Play it:** open `SaySomething.rbxlx` in Roblox Studio and press Play.

- **A / D** or arrow keys to walk, **Space** to jump
- Type or click letters, then **Enter** or SAY. The word appears in the direction you're facing.
- **I** is a bridge, **O** is bouncy, **L** is a ladder, **W** breaks
- Each word works once per climb, and only your last 3 words stay up

**Change it:** numbers, ledges and rules are in `src/shared/Config.luau`, words in `Words.luau`, and letter shapes in `Layout.luau`.
You can edit these in Studio under ReplicatedStorage > Shared. To rebuild the place from `src` with [Rojo](https://rojo.space), run this (it overwrites edits made in Studio):

```bash
rojo build -o SaySomething.rbxlx
```
