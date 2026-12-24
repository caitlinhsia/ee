# Fish Go Humaning (Roblox prototype)

You're a fish. Cast a sandwich up onto the beach and reel people down into the sea.

**Play it:** open `FishGoHumaning.rbxlx` in Roblox Studio and press Play. The map is built when the game starts.

One button does everything: click or **E** on PC, the big yellow button on phones, **RT** on controllers.

**The goal:** catch all 15 things, ending with an entire house. Sell catches to afford the Big Rod, which reaches the back of the beach where the bus and house live.

| | PC | Controller | Phone |
|---|---|---|---|
| Cast, hook, reel, help a friend | click or E | RT | yellow button |
| Keep / sell | K / L | X / B | buttons |
| My Catches | C | Y | blue button |

## Turning on saving in Studio

Roblox only saves for published games. A published game can stay private.

1. File > Publish to Roblox
2. In the game's settings, under Security, turn on "Enable Studio Access to API Services"
3. Press Play again

## Where things are

- `src/shared/Config.luau`: timing, distances, how many things are on the beach
- `src/shared/Catches.luau`: the catch table
- `src/shared/Reel.luau`: the reeling rules
- `src/shared/Models.luau`: placeholder models
- `src/server/Game.server.luau`: decides bites, reeling, catches and coins
- `src/server/Reefs.luau`: what catches do in your reef
- `src/server/Data.luau`: saving
- `src/client/Menu.luau`: goal, inventory and shop
- `src/client/Client.client.luau`: input, camera, screen and animation

To rebuild the place from `src` with [Rojo](https://rojo.space) (this overwrites edits made in Studio):

```bash
rojo build -o FishGoHumaning.rbxlx
```
