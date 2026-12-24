-- Runs the fishing. The server decides what bites, how the reel goes and what you
-- caught. Clients only ever say "cast here", "hook" and "holding / not holding".
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Catches = require(Shared.Catches)
local Motion = require(Shared.Motion)
local Reel = require(Shared.Reel)
local World = require(script.Parent.World)
local Costume = require(script.Parent.Costume)
local Action = ReplicatedStorage:WaitForChild("Action") :: RemoteEvent

local random = Random.new()
local function roll(): number
	return random:NextNumber()
end
local function now(): number
	return workspace:GetServerTimeNow()
end

local preyFolder = Instance.new("Folder")
preyFolder.Name = "Prey"
preyFolder.Parent = workspace
local lineFolder = Instance.new("Folder")
lineFolder.Name = "Lines"
lineFolder.Parent = workspace

---------------------------------------------------------------- things on the beach

-- Prey have no parts on the server, only attributes. Each client draws its own.
type Prey = {
	info: Configuration,
	kind: string,
	catch: Catches.Catch,
	from: Vector3,
	goal: Vector3,
	speed: number,
	departed: number,
	restUntil: number,
	hunter: Player?, -- whoever is currently catching it
}
local prey: { [Prey]: boolean } = {}
local nextId = 0

local function beachSpot(): Vector3
	return Vector3.new(
		random:NextNumber(-Config.HalfWidth + 15, Config.HalfWidth - 15),
		Config.BeachY,
		-random:NextNumber(12, Config.MaxCast)
	)
end

local function preyPosition(p: Prey): Vector3
	return Motion.walk(p.from, p.goal, p.speed, now() - p.departed)
end

local function sendTo(p: Prey, goal: Vector3, speed: number)
	p.from = preyPosition(p)
	p.goal = goal
	p.speed = speed
	p.departed = now()
	p.info:SetAttribute("From", p.from)
	p.info:SetAttribute("Goal", goal)
	p.info:SetAttribute("Speed", speed)
	p.info:SetAttribute("Departed", p.departed)
end

local function pickKind(): string
	local huge = 0
	for p in prey do
		if p.catch.huge then
			huge += 1
		end
	end
	-- Each rarity's chance is shared between the kinds that have it.
	local sharing: { [string]: number } = {}
	for _, catch in Catches.List do
		sharing[catch.rarity] = (sharing[catch.rarity] or 0) + 1
	end
	local options, total = {}, 0
	for kind, catch in Catches.List do
		if not catch.huge or huge < Config.MaxHuge then
			local chance = Catches.Rarities[catch.rarity].chance / sharing[catch.rarity]
			total += chance
			table.insert(options, { kind = kind, chance = chance })
		end
	end
	local pick = roll() * total
	for _, option in options do
		pick -= option.chance
		if pick <= 0 then
			return option.kind
		end
	end
	return options[1].kind
end

local function addPrey(kind: string)
	nextId += 1
	local spot = beachSpot()
	local info = Instance.new("Configuration")
	info.Name = tostring(nextId)
	local p: Prey = {
		info = info, kind = kind, catch = Catches.List[kind],
		from = spot, goal = spot, speed = 0, departed = now(), restUntil = now() + roll() * 3, hunter = nil,
	}
	prey[p] = true
	info:SetAttribute("Kind", kind)
	info:SetAttribute("State", "roam")
	sendTo(p, spot, 0)
	info.Parent = preyFolder
end

local function removePrey(p: Prey)
	prey[p] = nil
	p.info:Destroy()
end

local function release(p: Prey)
	p.hunter = nil
	p.info:SetAttribute("State", "roam")
	-- Run away from the water, offended.
	local here = preyPosition(p)
	sendTo(p, Vector3.new(here.X, Config.BeachY, math.max(here.Z - 30, -Config.MaxCast)), 16)
	p.restUntil = now() + 3
end

local function wander()
	local time = now()
	for p in prey do
		if not p.hunter and time > p.restUntil then
			local spot = beachSpot()
			if p.catch.speed > 0 then
				local here = preyPosition(p)
				local offset = spot - here
				if offset.Magnitude > 25 then
					spot = here + offset.Unit * 25
				end
				sendTo(p, spot, p.catch.speed)
				p.restUntil = time + (spot - here).Magnitude / p.catch.speed + 1 + roll() * 3
			else
				p.restUntil = math.huge
			end
		end
	end
end

---------------------------------------------------------------- fishing lines

type Line = {
	info: Configuration,
	state: string, -- idle, flying, waiting, lured, bite, reeling, landed
	since: number,
	lure: Vector3,
	prey: Prey?,
	nibble: number,
	holding: boolean,
	reel: Reel.State?,
	start: Vector3,
}
local lines: { [Player]: Line } = {}

local function rootOf(player: Player): BasePart?
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	local root = character and character:FindFirstChild("HumanoidRootPart")
	if humanoid and humanoid.Health > 0 and root and root:IsA("BasePart") then
		return root
	end
	return nil
end

local function setState(line: Line, state: string)
	line.state = state
	line.since = now()
	line.info:SetAttribute("Since", line.since)
	line.info:SetAttribute("State", state)
end

-- result: why the line came back ("missed", "snapped", "" for nothing to say)
local function reset(line: Line, result: string)
	if line.prey then
		release(line.prey)
	end
	line.prey = nil
	line.reel = nil
	line.holding = false
	line.info:SetAttribute("Prey", nil)
	line.info:SetAttribute("Result", result)
	setState(line, "idle")
end

local function nearestPrey(spot: Vector3, radius: number): Prey?
	local best: Prey?, bestDistance = nil, radius
	for p in prey do
		local distance = (preyPosition(p) - spot).Magnitude
		if not p.hunter and distance <= bestDistance then
			best, bestDistance = p, distance
		end
	end
	return best
end

local function lureIn(player: Player, line: Line, p: Prey)
	p.hunter = player
	line.prey = p
	line.nibble = random:NextNumber(Config.NibbleMin, Config.NibbleMax)
	p.info:SetAttribute("State", "lured")
	sendTo(p, line.lure, Config.LureSpeed)
	line.info:SetAttribute("Prey", p.info.Name)
	setState(line, "lured")
end

local function updateLine(player: Player, line: Line, dt: number)
	if line.state == "idle" then
		return
	end
	local root = rootOf(player)
	if not root then
		if line.state == "landed" and line.prey then
			removePrey(line.prey)
			line.prey = nil
		end
		reset(line, "")
		return
	end

	local elapsed = now() - line.since
	local p = line.prey
	if line.state == "flying" then
		if elapsed >= Config.FlyTime then
			setState(line, "waiting")
		end
	elseif line.state == "waiting" then
		local found = nearestPrey(line.lure, if elapsed > Config.BoredTime then math.huge else Config.LureRadius)
		if found then
			lureIn(player, line, found)
		end
	elseif line.state == "lured" and p then
		local walkTime = (p.goal - p.from).Magnitude / p.speed
		if elapsed >= walkTime + line.nibble then
			p.info:SetAttribute("State", "bite")
			setState(line, "bite")
		end
	elseif line.state == "bite" then
		if elapsed > Config.BiteWindow then
			reset(line, "missed")
		end
	elseif line.state == "reeling" and p and line.reel then
		local reel = line.reel
		local outcome = Reel.step(reel, dt, line.holding, p.catch.weight, p.catch.fight, roll)
		line.info:SetAttribute("Progress", reel.progress)
		line.info:SetAttribute("Tension", reel.tension)
		line.info:SetAttribute("Phase", reel.phase)
		if outcome == "snapped" then
			-- It scrambles back up from wherever it got to.
			local spot = Motion.reelPath(line.start, root.Position, reel.progress)
			p.from = Vector3.new(spot.X, Config.BeachY, math.min(spot.Z, -2))
			p.goal = p.from
			reset(line, "snapped")
		elseif outcome == "caught" then
			p.info:SetAttribute("State", "landed")
			local count = ((player:GetAttribute("Caught") or 0) :: number) + 1
			player:SetAttribute("Caught", count)
			setState(line, "landed")
		end
	elseif line.state == "landed" and elapsed > Config.ResultTime then
		if p then
			removePrey(p)
			line.prey = nil
		end
		reset(line, "")
	end
end

---------------------------------------------------------------- what players ask for

local function isNumber(value: unknown): boolean
	return type(value) == "number" and value == value and math.abs(value) < 1e4
end

Action.OnServerEvent:Connect(function(player: Player, action: unknown, a: unknown, b: unknown)
	local line = lines[player]
	local root = rootOf(player)
	if not line or not root then
		return
	end
	if action == "cast" then
		if line.state ~= "idle" or not isNumber(a) or not isNumber(b) then
			return
		end
		local x = math.clamp(a :: number, root.Position.X - Config.SteerRange - 5, root.Position.X + Config.SteerRange + 5)
		x = math.clamp(x, -Config.HalfWidth + 5, Config.HalfWidth - 5)
		local distance = math.clamp(b :: number, Config.MinCast, Config.MaxCast)
		line.lure = Vector3.new(x, Config.BeachY, -distance)
		line.info:SetAttribute("Lure", line.lure)
		line.info:SetAttribute("Result", "")
		setState(line, "flying")
	elseif action == "hook" then
		local p = line.prey
		if line.state ~= "bite" or not p then
			return
		end
		line.start = line.lure
		line.holding = true
		line.reel = Reel.new(p.catch.fight, roll)
		line.info:SetAttribute("Progress", 0)
		line.info:SetAttribute("Tension", 0.1)
		line.info:SetAttribute("Phase", "calm")
		p.info:SetAttribute("State", "hooked")
		setState(line, "reeling")
	elseif action == "hold" then
		line.holding = a == true
	end
end)

---------------------------------------------------------------- start

World.build()
for _ = 1, Config.PreyCount do
	addPrey(pickKind())
end

local function addPlayer(player: Player)
	if lines[player] then
		return
	end
	local info = Instance.new("Configuration")
	info.Name = tostring(player.UserId)
	info:SetAttribute("State", "idle")
	info:SetAttribute("Since", now())
	info:SetAttribute("Lure", Vector3.zero)
	info:SetAttribute("Result", "")
	info.Parent = lineFolder
	lines[player] = {
		info = info, state = "idle", since = now(), lure = Vector3.zero, prey = nil,
		nibble = 0, holding = false, reel = nil, start = Vector3.zero,
	}
	player.CharacterAdded:Connect(Costume)
	if player.Character then
		task.spawn(Costume, player.Character)
	end
end

Players.PlayerAdded:Connect(addPlayer)
for _, player in Players:GetPlayers() do
	addPlayer(player)
end
Players.PlayerRemoving:Connect(function(player)
	local line = lines[player]
	if line then
		if line.prey then
			release(line.prey)
		end
		line.info:Destroy()
		lines[player] = nil
	end
end)

RunService.Heartbeat:Connect(function(dt)
	wander()
	for player, line in lines do
		updateLine(player, line, math.min(dt, 0.1))
	end
	local count = 0
	for _ in prey do
		count += 1
	end
	if count < Config.PreyCount then
		addPrey(pickKind())
	end
end)
