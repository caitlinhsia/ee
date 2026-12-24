-- Works out where each letter of a word goes. The server uses this to build words
-- and the client uses it to draw the preview, so the two always agree.
local Config = require(script.Parent.Config)

local Layout = {}

-- 1 = solid. Letters without a special power are built straight from these.
Layout.Glyphs = {
	E = { "11111", "11000", "11110", "11000", "11111" },
	N = { "11011", "11111", "11111", "11111", "11011" },
	O = { "11111", "11011", "11011", "11011", "11111" },
	S = { "11111", "11000", "11111", "00011", "11111" },
	T = { "11111", "11111", "01110", "01110", "01110" },
	W = { "10101", "10101", "10101", "11111", "11111" },
	I = { "111111111111", "111111111111" }, -- fell over: it's a bridge
	L = { "11111" }, -- just the foot; the tall part is a ladder
}
Layout.LadderHeight = 12

export type Slot = { letter: string, left: number, bottom: number, width: number, height: number }

function Layout.size(letter: string): (number, number)
	local glyph = Layout.Glyphs[letter]
	local height = if letter == "L" then Layout.LadderHeight else #glyph
	return #glyph[1], height
end

-- x, feetY: where the speaker is. dir: 1 = facing right, -1 = facing left.
-- The letter nearest the speaker is always the lowest step.
function Layout.place(word: string, x: number, feetY: number, dir: number): { Slot }
	local slots = {}
	local edge = x + dir * Config.StartGap
	for step = 1, #word do
		local index = if dir > 0 then step else #word - step + 1
		local letter = string.sub(word, index, index)
		local width, height = Layout.size(letter)
		table.insert(slots, {
			letter = letter,
			left = if dir > 0 then edge else edge - width,
			bottom = feetY + (step - 1) * Config.Rise,
			width = width,
			height = height,
		})
		edge += dir * (width + Config.Gap)
	end
	return slots
end

-- Returns nil if the word fits, or the reason it doesn't.
function Layout.problem(slots: { Slot }): string?
	for _, slot in slots do
		local right, top = slot.left + slot.width, slot.bottom + slot.height
		if slot.left < -Config.HalfWidth or right > Config.HalfWidth then
			return "No room. Try the other way"
		end
		for _, ledge in Config.Ledges do
			local half = ledge.width / 2
			if right > ledge.x - half and slot.left < ledge.x + half
				and top > ledge.y - 2 and slot.bottom < ledge.y - 0.1 then
				return "There's a ledge in the way"
			end
		end
	end
	return nil
end

-- Returns nil if the rule allows the word, or the reason it doesn't.
function Layout.ruleProblem(word: string, rule: any): string?
	if rule.maxLength and #word > rule.maxLength then
		return "Shhh! Too long"
	end
	if rule.banned and string.find(word, rule.banned, 1, true) then
		return "No " .. rule.banned .. " up here"
	end
	return nil
end

return Layout
