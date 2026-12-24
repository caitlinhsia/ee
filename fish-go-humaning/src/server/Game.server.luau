-- Runs the game. The server decides what bites, how the reel goes, what you caught,
-- and every coin. Clients only ever ask ("cast here", "hook", "sell this").
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Catches = require(Shared.Catches)
local Motion = require(Shared.Motion)
local Reel = require(Shared.Reel)
local Costume = require(script.Parent.Costume)
local Critters = require(script.Parent.Critters)
local Data = require(script.Parent.Data)
local Reefs = require(script.Parent.Reefs)
local World = require(script.Parent.World)
local Action = ReplicatedStorage:WaitForChild("Action") :: RemoteEvent

type Critter = Critters.Critter
local now = Critters.now
local random = Random.new()
local function roll(): number
	return random:NextNumber()
end

local preyFolder = Instance.new("Folder")
preyFolder.Name = "Prey"
preyFolder.Parent = workspace
local lineFolder = Instance.new("Folder")
lineFolder.Name = "Lines"
lineFolder.Parent = workspace

---------------------------------------------------------------- players' stuff

local profiles: { [Player]: Data.Profile } = {}

local function total(counts: { [string]: any }): number
	local sum = 0
	for _, value in counts do
		sum += if type(value) == "number" then value else 1
	end
	return sum
end

-- Copies a profile onto the player as attributes, which the client's screen reads.
local function publish(player: Player)
	local profile = profiles[player]
	if not profile then
		return
	end
	player:SetAttribute("Coins", profile.coins)
	player:SetAttribute("Rod", profile.rod)
	player:SetAttribute("Found", total(profile.caught))
	player:SetAttribute("Kept", total(profile.reef))
	player:SetAttribute("Saving", profile.canSave)
	for _, kind in Catches.Order do
		player:SetAttribute("Found" .. kind, profile.caught[kind] == true)
		player:SetAttribute("Kept" .. kind, profile.reef[kind] or 0)
	end
	if total(profile.caught) == #Catches.Order and player.Character then
		Costume.crown(player.Character)
	end
end

---------------------------------------------------------------- the beach

local prey: { [Critter]: boolean } = {}

local function beachSpot(catch: Catches.Catch): Vector3
	return Vector3.new(
		random:NextNumber(-Config.HalfWidth + 15, Config.HalfWidth - 15),
		Config.BeachY,
		-random:NextNumber(catch.near, catch.far)
	)
end

local function pickKind(): string
	local huge, here = 0, {}
	for p in prey do
		here[p.kind] = true
		if p.catch.huge then
			huge += 1
		end
	end
	-- Each rarity's chance is shared between the kinds that have it.
	local sharing: { [string]: number } = {}
	for _, catch in Catches.List do
		sharing[catch.rarity] = (sharing[catch.rarity] or 0) + 1
	end
	local options, sum = {}, 0
	for kind, catch in Catches.List do
		if not catch.huge or (huge < Config.MaxHuge and not here[kind]) then
			local chance = Catches.Rarities[catch.rarity].chance / sharing[catch.rarity]
			-- Things somebody still needs turn up more, so the last few aren't a slog.
			for _, profile in profiles do
				if not profile.caught[kind] and not here[kind] then
					chance *= 3
					break
				end
			end
			sum += chance
			table.insert(options, { kind = kind, chance = chance })
		end
	end
	local pick = roll() * sum
	for _, option in options do
		pick -= option.chance
		if pick <= 0 then
			return option.kind
		end
	end
	return options[1].kind
end

local function addPrey(kind: string)
	prey[Critters.new(preyFolder, kind, beachSpot(Catches.List[kind]), "roam")] = true
end

local function removePrey(p: Critter)
	prey[p] = nil
	p.info:Destroy()
end

local function release(p: Critter)
	p.hunter = nil
	p.info:SetAttribute("State", "roam")
	-- Run home, offended.
	local here = Critters.position(p)
	local inland = math.clamp(-here.Z + 30, p.catch.near, p.catch.far)
	Critters.send(p, Vector3.new(here.X, Config.BeachY, -inland), 16)
	p.restUntil = now() + 4
end

local function wander()
	local time = now()
	for p in prey do
		if not p.hunter and time > p.restUntil then
			if p.catch.speed > 0 then
				local here, spot = Critters.position(p), beachSpot(p.catch)
				local offset = spot - here
				if offset.Magnitude > 25 then
					spot = here + offset.Unit * 25
				end
				p.restUntil = time + Critters.send(p, spot, p.catch.speed) + 1 + roll() * 3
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
	prey: Critter?,
	nibble: number,
	holding: boolean,
	reel: Reel.State?,
	helping: Player?, -- whose huge catch this player is helping with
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

-- The player has a catch in front of them: keep it or sell it.
local function decide(player: Player, line: Line, keep: boolean)
	local p, profile = line.prey, profiles[player]
	if line.state ~= "landed" or not p or not profile then
		return
	end
	if keep and total(profile.reef) >= Config.ReefMax then
		keep = false
	end
	if keep then
		profile.reef[p.kind] = (profile.reef[p.kind] or 0) + 1
		Reefs.add(player, p.kind)
	else
		profile.coins += p.catch.value
	end
	removePrey(p)
	line.prey = nil
	reset(line, "")
	publish(player)
end

local function nearestPrey(spot: Vector3, radius: number, reach: number): Critter?
	local best: Critter?, bestDistance = nil, radius
	for p in prey do
		local at = Critters.position(p)
		local distance = (at - spot).Magnitude
		if not p.hunter and distance <= bestDistance and -at.Z <= reach + 4 then
			best, bestDistance = p, distance
		end
	end
	return best
end

local function helpersOf(player: Player, root: BasePart): { Player }
	local helpers = {}
	for friend, line in lines do
		if line.helping == player then
			local friendRoot = rootOf(friend)
			if friendRoot and line.state == "idle" and (friendRoot.Position - root.Position).Magnitude <= Config.HelpRange then
				table.insert(helpers, friend)
			else
				line.helping = nil
			end
		end
	end
	return helpers
end

local function updateLine(player: Player, line: Line, dt: number)
	if line.state == "idle" then
		return
	end
	local profile, root = profiles[player], rootOf(player)
	if line.state == "landed" then
		if now() - line.since > Config.ResultTime then
			decide(player, line, true)
		end
		return
	elseif not root then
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
		local radius = if elapsed > Config.BoredTime then math.huge else Config.LureRadius
		local found = nearestPrey(line.lure, radius, Config.MaxCast[profile.rod])
		if found then
			found.hunter = player
			line.prey = found
			line.nibble = random:NextNumber(Config.NibbleMin, Config.NibbleMax)
			found.info:SetAttribute("State", "lured")
			line.nibble += Critters.send(found, line.lure, Config.LureSpeed)
			line.info:SetAttribute("Prey", found.info.Name)
			setState(line, "lured")
		end
	elseif line.state == "lured" and p then
		if elapsed >= line.nibble then
			p.info:SetAttribute("State", "bite")
			setState(line, "bite")
		end
	elseif line.state == "bite" then
		if elapsed > Config.BiteWindow then
			reset(line, "missed")
		end
	elseif line.state == "reeling" and p and line.reel then
		local reel = line.reel
		local helpers = if p.catch.huge then helpersOf(player, root) else {}
		local grip = Config.RodGrip[profile.rod] * math.max(1 - 0.25 * #helpers, 0.4)
		local outcome = Reel.step(reel, dt, line.holding, p.catch.weight, p.catch.fight, roll, grip, 1 + 0.5 * #helpers)
		line.info:SetAttribute("Progress", reel.progress)
		line.info:SetAttribute("Tension", reel.tension)
		line.info:SetAttribute("Phase", reel.phase)
		line.info:SetAttribute("Helpers", #helpers)
		if outcome == "snapped" then
			-- It scrambles back up from wherever it got to.
			local spot = Motion.reelPath(line.lure, root.Position, reel.progress)
			Critters.place(p, Vector3.new(spot.X, Config.BeachY, math.min(spot.Z, -2)))
			reset(line, "snapped")
		elseif outcome == "caught" then
			p.info:SetAttribute("State", "landed")
			line.info:SetAttribute("New", not profile.caught[p.kind])
			profile.caught[p.kind] = true
			for _, friend in helpers do
				profiles[friend].coins += math.floor(p.catch.value * Config.HelpShare)
				lines[friend].helping = nil
				publish(friend)
			end
			setState(line, "landed")
			publish(player)
		end
	end
end

---------------------------------------------------------------- what players ask for

local function isNumber(value: unknown): boolean
	return type(value) == "number" and value == value and math.abs(value) < 1e4
end

local actions: { [string]: (Player, Line, Data.Profile, unknown, unknown) -> () } = {}

function actions.cast(player, line, profile, a, b)
	local root = rootOf(player)
	if not root or line.state ~= "idle" or not isNumber(a) or not isNumber(b) then
		return
	end
	local x = math.clamp(a :: number, root.Position.X - Config.SteerRange - 5, root.Position.X + Config.SteerRange + 5)
	x = math.clamp(x, -Config.HalfWidth + 5, Config.HalfWidth - 5)
	local distance = math.clamp(b :: number, Config.MinCast, Config.MaxCast[profile.rod])
	line.helping = nil
	line.lure = Vector3.new(x, Config.BeachY, -distance)
	line.info:SetAttribute("Lure", line.lure)
	line.info:SetAttribute("Result", "")
	setState(line, "flying")
end

function actions.hook(_, line)
	local p = line.prey
	if line.state ~= "bite" or not p then
		return
	end
	line.holding = true
	line.reel = Reel.new(p.catch.fight, roll)
	line.info:SetAttribute("Progress", 0)
	line.info:SetAttribute("Tension", 0.1)
	line.info:SetAttribute("Phase", "calm")
	line.info:SetAttribute("Helpers", 0)
	p.info:SetAttribute("State", "hooked")
	setState(line, "reeling")
end

function actions.hold(_, line, _, on)
	line.holding = on == true
end

-- userId: whose huge catch to help with, or nil to let go.
function actions.help(player, line, _, userId)
	line.helping = nil
	if type(userId) == "number" and line.state == "idle" then
		for friend, theirs in lines do
			if friend ~= player and friend.UserId == userId and theirs.state == "reeling" then
				line.helping = friend
			end
		end
	end
end

function actions.keep(player, line)
	decide(player, line, true)
end

function actions.sell(player, line)
	decide(player, line, false)
end

function actions.sellKept(player, _, profile, kind)
	local catch = if type(kind) == "string" then Catches.List[kind] else nil
	if not catch or (profile.reef[kind :: string] or 0) < 1 then
		return
	end
	local left = profile.reef[kind :: string] - 1
	profile.reef[kind :: string] = if left > 0 then left else nil
	profile.coins += catch.value
	Reefs.remove(player, kind :: string)
	publish(player)
end

function actions.buyRod(player, _, profile)
	if profile.rod == 1 and profile.coins >= Config.RodPrice then
		profile.coins -= Config.RodPrice
		profile.rod = 2
		publish(player)
	end
end

Action.OnServerEvent:Connect(function(player: Player, action: unknown, a: unknown, b: unknown)
	local line, profile = lines[player], profiles[player]
	local handler = if type(action) == "string" then actions[action] else nil
	if line and profile and handler then
		handler(player, line, profile, a, b)
	end
end)

---------------------------------------------------------------- joining and leaving

local joined: { [Player]: boolean } = {}
local savesLeft = 0

local function dress(player: Player, character: Model)
	Costume.wear(character)
	task.wait() -- let Roblox finish its own spawn placement first
	local spot = Reefs.spawnPoint(player)
	if spot then
		character:PivotTo(CFrame.new(spot))
	end
	publish(player)
end

local function addPlayer(player: Player)
	if joined[player] then
		return
	end
	joined[player] = true
	local profile = Data.load(player.UserId)
	if not joined[player] then
		return -- left while loading
	end
	profiles[player] = profile
	Reefs.open(player, profile.reef)
	publish(player)

	local info = Instance.new("Configuration")
	info.Name = tostring(player.UserId)
	info:SetAttribute("State", "idle")
	info:SetAttribute("Since", now())
	info:SetAttribute("Lure", Vector3.zero)
	info:SetAttribute("Result", "")
	info.Parent = lineFolder
	lines[player] = {
		info = info, state = "idle", since = now(), lure = Vector3.zero, prey = nil,
		nibble = 0, holding = false, reel = nil, helping = nil,
	}
	player.CharacterAdded:Connect(function(character)
		dress(player, character)
	end)
	if player.Character then
		task.spawn(dress, player, player.Character)
	end
end

local function removePlayer(player: Player)
	joined[player] = nil
	local line, profile = lines[player], profiles[player]
	if line then
		decide(player, line, true) -- don't lose a catch you hadn't chosen for yet
		if line.prey then
			release(line.prey)
		end
		line.info:Destroy()
		lines[player] = nil
	end
	Reefs.close(player)
	if profile then
		profiles[player] = nil
		savesLeft += 1
		Data.save(player.UserId, profile)
		savesLeft -= 1
	end
end

World.build()
Reefs.build(preyFolder)
Players.PlayerAdded:Connect(addPlayer)
for _, player in Players:GetPlayers() do
	task.spawn(addPlayer, player)
end
Players.PlayerRemoving:Connect(removePlayer)

-- When the server shuts down (including pressing Stop in Studio), finish saving first.
game:BindToClose(function()
	for player in table.clone(profiles) do
		task.spawn(removePlayer, player)
	end
	local started = os.clock()
	while savesLeft > 0 and os.clock() - started < 20 do
		task.wait(0.1)
	end
end)

---------------------------------------------------------------- every frame

for _ = 1, Config.PreyCount do
	addPrey(pickKind())
end

local nextSave = os.clock() + 60
RunService.Heartbeat:Connect(function(dt)
	wander()
	Reefs.update()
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
	if os.clock() > nextSave then
		nextSave = os.clock() + 60
		for player, profile in profiles do
			task.spawn(Data.save, player.UserId, profile)
		end
	end
end)
