# Fish Go Humaning (Roblox prototype)

You're a fish. Cast a sandwich up onto the beach and reel people down into the sea.

**Play it:** open `FishGoHumaning.rbxlx` in Roblox Studio and press Play. The map is built when the game starts.

One button does everything: click or **E** on PC, the big yellow button on phones, **RT** on controllers.

## Stages

- [x] **1. Casting and reeling**, with 4 catches (flamingo, Steve, mailman, cow)
- [ ] **2. All 15 catches**, reefs, keep or sell, chaos, friends helping with huge catches
- [ ] **3. Coins, the rod upgrade, saving**

## Where things are

- `src/shared/Config.luau`: timing, distances, how many things are on the beach
- `src/shared/Catches.luau`: the catch table
- `src/shared/Reel.luau`: the reeling rules
- `src/shared/Models.luau`: placeholder models
- `src/server/Game.server.luau`: decides bites, reeling and catches
- `src/client/Client.client.luau`: input, camera, screen and animation

To rebuild the place from `src` with [Rojo](https://rojo.space) (this overwrites edits made in Studio):

```bash
rojo build -o FishGoHumaning.rbxlx
```
