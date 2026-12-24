-- Everything you might want to tweak lives here.
local Config = {
	Letters = { "E", "I", "L", "N", "O", "S", "T", "W" },
	MaxWordsOut = 3, -- say one more and your oldest word disappears
	Cooldown = 0.5, -- seconds between words
	Rise = 2, -- how much higher each letter sits than the one before
	Gap = 0.4, -- space between letters
	StartGap = 2, -- space between you and the first letter
	BounceSpeed = 75, -- how hard O launches you
	WobbleTime = 1, -- how long W holds you
	FallLimit = 12, -- fall this far below a checkpoint and you go back to it

	HalfWidth = 60, -- the cliff runs from -60 to 60
	Depth = 6, -- how deep letters and ledges are
	Start = Vector3.new(-45, 0, 0),
}

-- Each ledge is a checkpoint. y is the height of its top. The last one is the finish.
Config.Ledges = {
	{ x = 40, y = 35, width = 24 },
	{ x = -40, y = 70, width = 24 },
	{ x = 40, y = 105, width = 24 },
}

-- Rules[1] applies from the ground, Rules[2] from the first ledge, and so on.
Config.Rules = {
	{ text = "Say anything!" },
	{ text = "Shhh! Words of 4 letters or fewer", maxLength = 4 },
	{ text = "The E fell off. No words with E", banned = "E" },
}

function Config.ruleAt(y: number): any
	local index = 1
	for i, ledge in Config.Ledges do
		if y >= ledge.y - 1 and Config.Rules[i + 1] then
			index = i + 1
		end
	end
	return Config.Rules[index]
end

return Config
