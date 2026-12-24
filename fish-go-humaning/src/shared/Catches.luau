-- Everything you can catch. To add one: add an entry here and a model in Models.
-- weight: 1 to 10, how long it takes to reel in
-- fight:  0 to 1, how hard it pulls
-- value and behavior aren't used yet. They're for the reef and shop stage.
export type Catch = {
	name: string,
	rarity: string,
	weight: number,
	value: number,
	behavior: string,
	fight: number,
	speed: number, -- how fast it strolls around the beach
	huge: boolean?,
	says: { lure: string, hook: string, land: string },
}

local Catches: { [string]: Catch } = {
	Flamingo = {
		name = "Lawn Flamingo", rarity = "Common", weight = 1, value = 5, behavior = "Decoration",
		fight = 0.1, speed = 0,
		says = { lure = "(plastic noises)", hook = "(ALARMED plastic noises)", land = "(wet plastic noises)" },
	},
	Sunbather = {
		name = "Sunburnt Steve", rarity = "Common", weight = 3, value = 12, behavior = "Nap",
		fight = 0.35, speed = 4,
		says = { lure = "ooh, floor sandwich", hook = "NOT A FLOOR SANDWICH", land = "do you guys have towels" },
	},
	Mailman = {
		name = "Mailman", rarity = "Uncommon", weight = 4, value = 30, behavior = "Escape",
		fight = 0.55, speed = 9,
		says = { lure = "is this for me??", hook = "RETURN TO SENDER", land = "this is NOT on my route" },
	},
	Cow = {
		name = "Cow", rarity = "Huge", weight = 9, value = 150, behavior = "Wander", huge = true,
		fight = 1, speed = 3,
		says = { lure = "moo?", hook = "MOOOOOOOOOO", land = "...moo." },
	},
}

local Rarities = {
	Common = { chance = 60, color = Color3.fromRGB(242, 243, 243) },
	Uncommon = { chance = 30, color = Color3.fromRGB(75, 151, 75) },
	Rare = { chance = 12, color = Color3.fromRGB(13, 105, 172) },
	Huge = { chance = 14, color = Color3.fromRGB(245, 205, 48) },
}

return { List = Catches, Rarities = Rarities }
