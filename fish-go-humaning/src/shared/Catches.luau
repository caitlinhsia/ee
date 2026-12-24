-- Everything you can catch. To add one: add an entry here and a model in Models.
-- weight:   1 to 10, how long it takes to reel in
-- fight:    0 to 1, how hard it pulls
-- behavior: what it does in your reef (see Reefs on the server)
-- near/far: how far inland it lives. The starter rod reaches 70, the Big Rod 106.
export type Catch = {
	order: number,
	name: string,
	rarity: string,
	weight: number,
	value: number,
	behavior: string,
	fight: number,
	speed: number, -- how fast it strolls around the beach
	near: number,
	far: number,
	huge: boolean?,
	says: { lure: string, hook: string, land: string, reef: string },
}

local Catches: { [string]: Catch } = {
	Cone = {
		order = 1, name = "Traffic Cone", rarity = "Common", weight = 1, value = 5, behavior = "Decoration",
		fight = 0, speed = 0, near = 12, far = 100,
		says = { lure = "(cone)", hook = "(CONE!!)", land = "(damp cone)", reef = "(cone)" },
	},
	Flamingo = {
		order = 2, name = "Lawn Flamingo", rarity = "Common", weight = 1, value = 6, behavior = "Decoration",
		fight = 0.1, speed = 0, near = 12, far = 100,
		says = { lure = "(plastic noises)", hook = "(ALARMED plastic noises)", land = "(wet plastic noises)", reef = "(content plastic noises)" },
	},
	Seagull = {
		order = 3, name = "Seagull", rarity = "Common", weight = 2, value = 10, behavior = "Fly",
		fight = 0.3, speed = 6, near = 12, far = 100,
		says = { lure = "MINE", hook = "NOT MINE. NOT MINE", land = "mine?", reef = "MINE. MINE. MINE" },
	},
	Sunbather = {
		order = 4, name = "Sunburnt Steve", rarity = "Common", weight = 3, value = 12, behavior = "Nap",
		fight = 0.35, speed = 4, near = 12, far = 100,
		says = { lure = "ooh, floor sandwich", hook = "NOT A FLOOR SANDWICH", land = "do you guys have towels", reef = "honestly? kinda nice down here" },
	},
	Dog = {
		order = 5, name = "Very Good Dog", rarity = "Uncommon", weight = 3, value = 25, behavior = "Zoomies",
		fight = 0.45, speed = 12, near = 12, far = 100,
		says = { lure = "SANDWICH", hook = "WORTH IT", land = "again!! again!!", reef = "ZOOMIES" },
	},
	Mailman = {
		order = 6, name = "Mailman", rarity = "Uncommon", weight = 4, value = 30, behavior = "Escape",
		fight = 0.55, speed = 9, near = 12, far = 100,
		says = { lure = "is this for me??", hook = "RETURN TO SENDER", land = "this is NOT on my route", reef = "I have deliveries!!" },
	},
	Lifeguard = {
		order = 7, name = "Lifeguard", rarity = "Uncommon", weight = 4, value = 30, behavior = "Rescue",
		fight = 0.55, speed = 7, near = 12, far = 100,
		says = { lure = "is that sandwich drowning?", hook = "THIS IS IRONIC", land = "nobody panic", reef = "HANG ON, LITTLE FISH" },
	},
	Grandma = {
		order = 8, name = "Grandma", rarity = "Uncommon", weight = 4, value = 35, behavior = "Chase",
		fight = 0.65, speed = 3, near = 12, far = 100,
		says = { lure = "who left this here", hook = "OH YOU LITTLE--", land = "you are in SO much trouble", reef = "COME HERE, YOU" },
	},
	IceCream = {
		order = 9, name = "Ice Cream Cart", rarity = "Rare", weight = 5, value = 55, behavior = "Roll",
		fight = 0.5, speed = 5, near = 12, far = 100,
		says = { lure = "(jingle)", hook = "(FAST JINGLE)", land = "(underwater jingle)", reef = "(jingle)" },
	},
	Businessman = {
		order = 10, name = "Businessman", rarity = "Rare", weight = 5, value = 60, behavior = "Panic",
		fight = 0.75, speed = 11, near = 12, far = 100,
		says = { lure = "ah, lunch", hook = "I HAVE A 3 O'CLOCK", land = "you'll hear from my lawyer", reef = "CAN YOU HEAR ME? HELLO?" },
	},
	Potty = {
		order = 11, name = "Porta-Potty", rarity = "Rare", weight = 6, value = 65, behavior = "Hop",
		fight = 0.6, speed = 0, near = 12, far = 100,
		says = { lure = "(someone's in here)", hook = "HEY. SOMEONE'S IN HERE", land = "is it raining??", reef = "how do I get OUT of this thing" },
	},
	Fisherman = {
		order = 12, name = "Fisherman", rarity = "Rare", weight = 6, value = 75, behavior = "Bow",
		fight = 0.8, speed = 4, near = 12, far = 100,
		says = { lure = "wait. I know this trick", hook = "I DID NOT KNOW THIS TRICK", land = "I deserve this", reef = "all hail the fish" },
	},
	Cow = {
		order = 13, name = "Cow", rarity = "Huge", weight = 9, value = 100, behavior = "Wander", huge = true,
		fight = 0.9, speed = 3, near = 35, far = 68,
		says = { lure = "moo?", hook = "MOOOOOOOOOO", land = "...moo.", reef = "moo" },
	},
	Bus = {
		order = 14, name = "School Bus", rarity = "Huge", weight = 9, value = 180, behavior = "Drag", huge = true,
		fight = 1, speed = 8, near = 78, far = 104,
		says = { lure = "(honk?)", hook = "HONNNNNNNK", land = "field trip!!!", reef = "HONK HONK" },
	},
	House = {
		order = 15, name = "Entire House", rarity = "Huge", weight = 10, value = 300, behavior = "Stomp", huge = true,
		fight = 1, speed = 0, near = 82, far = 104,
		says = { lure = "(creeeak)", hook = "HEY! WE LIVE HERE", land = "well, property values are down", reef = "honey, there's a fish outside" },
	},
}

local Rarities = {
	Common = { chance = 45, color = Color3.fromRGB(242, 243, 243) },
	Uncommon = { chance = 35, color = Color3.fromRGB(75, 151, 75) },
	Rare = { chance = 18, color = Color3.fromRGB(13, 105, 172) },
	Huge = { chance = 22, color = Color3.fromRGB(245, 205, 48) },
}

local Order: { string } = {}
for kind in Catches do
	table.insert(Order, kind)
end
table.sort(Order, function(a, b)
	return Catches[a].order < Catches[b].order
end)

return { List = Catches, Rarities = Rarities, Order = Order }
