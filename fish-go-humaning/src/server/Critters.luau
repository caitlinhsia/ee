-- Anything catchable, on the beach or in a reef. Critters have no parts on the
-- server, only attributes saying where they're walking. Each client draws its own.
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Shared")
local Catches = require(Shared.Catches)
local Motion = require(Shared.Motion)

export type Critter = {
	info: Configuration,
	kind: string,
	catch: Catches.Catch,
	from: Vector3,
	goal: Vector3,
	speed: number,
	departed: number,
	restUntil: number,
	hunter: Player?, -- whoever is currently catching it
	step: number, -- used by reef behaviors that happen in stages
}

local Critters = {}
local nextId = 0

function Critters.now(): number
	return workspace:GetServerTimeNow()
end

function Critters.position(c: Critter): Vector3
	return Motion.walk(c.from, c.goal, c.speed, Critters.now() - c.departed)
end

-- Returns how long the trip takes.
function Critters.send(c: Critter, goal: Vector3, speed: number): number
	c.from = Critters.position(c)
	c.goal = goal
	c.speed = speed
	c.departed = Critters.now()
	c.info:SetAttribute("From", c.from)
	c.info:SetAttribute("Goal", goal)
	c.info:SetAttribute("Speed", speed)
	c.info:SetAttribute("Departed", c.departed)
	return if speed > 0 then (goal - c.from).Magnitude / speed else 0
end

function Critters.place(c: Critter, spot: Vector3)
	c.from, c.goal = spot, spot
end

function Critters.new(folder: Instance, kind: string, spot: Vector3, state: string, owner: Player?): Critter
	nextId += 1
	local info = Instance.new("Configuration")
	info.Name = tostring(nextId)
	local c: Critter = {
		info = info, kind = kind, catch = Catches.List[kind], from = spot, goal = spot, speed = 0,
		departed = 0, restUntil = Critters.now() + math.random() * 2, hunter = nil, step = 0,
	}
	info:SetAttribute("Kind", kind)
	info:SetAttribute("State", state)
	info:SetAttribute("Owner", if owner then owner.UserId else nil)
	info:SetAttribute("Born", Critters.now())
	Critters.send(c, spot, 0)
	info.Parent = folder
	return c
end

return Critters
