-- One reef per player, and what the things living in it get up to.
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Shared")
local Config = require(Shared.Config)
local Critters = require(script.Parent.Critters)

export type Reef = { plot: number, owner: Player, x: number, critters: { Critters.Critter } }

local Reefs = {}
local reefs: { [Player]: Reef } = {}
local signs: { TextLabel } = {}
local folder: Instance
local FLOOR = 0.3

local function plotX(plot: number): number
	return (plot - (Config.Plots + 1) / 2) * Config.PlotSpacing
end

function Reefs.build(preyFolder: Instance)
	folder = preyFolder
	for plot = 1, Config.Plots do
		local depth = Config.ReefBack - Config.ReefFront
		local floor = Instance.new("Part")
		floor.Name = "Reef"
		floor.Anchored = true
		floor.Size = Vector3.new(Config.PlotWidth, FLOOR, depth)
		floor.Position = Vector3.new(plotX(plot), FLOOR / 2, Config.ReefFront + depth / 2)
		floor.Color = Color3.fromHSV((plot - 1) / Config.Plots, 0.35, 0.95)
		floor.TopSurface = Enum.SurfaceType.Smooth
		floor.Parent = workspace

		local board = Instance.new("Part")
		board.Name = "ReefSign"
		board.Anchored = true
		board.CanCollide = false
		board.Size = Vector3.new(16, 3, 0.5)
		board.Position = Vector3.new(plotX(plot), 13, Config.ReefFront)
		board.Color = Color3.fromRGB(105, 64, 40)
		board.Parent = workspace
		local gui = Instance.new("SurfaceGui")
		gui.Face = Enum.NormalId.Front
		gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
		gui.PixelsPerStud = 25
		gui.Parent = board
		local label = Instance.new("TextLabel")
		label.Size = UDim2.fromScale(1, 1)
		label.BackgroundTransparency = 1
		label.Font = Enum.Font.Cartoon
		label.TextScaled = true
		label.TextColor3 = Color3.fromRGB(242, 243, 243)
		label.Text = "Empty reef"
		label.Parent = gui
		signs[plot] = label
	end
end

function Reefs.spawnPoint(player: Player): Vector3?
	local reef = reefs[player]
	return if reef then Vector3.new(reef.x, 4, 40) else nil
end

local function spotIn(reef: Reef, height: number?): Vector3
	local side = Config.PlotWidth / 2 - 4
	return Vector3.new(
		reef.x + (math.random() * 2 - 1) * side,
		FLOOR + (height or 0),
		Config.ReefFront + 5 + math.random() * (Config.ReefBack - Config.ReefFront - 10)
	)
end

function Reefs.add(player: Player, kind: string)
	local reef = reefs[player]
	if reef then
		table.insert(reef.critters, Critters.new(folder, kind, spotIn(reef), "reef", player))
	end
end

function Reefs.remove(player: Player, kind: string)
	local reef = reefs[player]
	if not reef then
		return
	end
	for i, c in reef.critters do
		if c.kind == kind then
			c.info:Destroy()
			table.remove(reef.critters, i)
			return
		end
	end
end

function Reefs.open(player: Player, kept: { [string]: number })
	local taken = {}
	for _, reef in reefs do
		taken[reef.plot] = true
	end
	local plot = 1
	for i, option in { 3, 4, 2, 5, 1, 6 } do
		if not taken[option] then
			plot = option
			break
		end
	end
	reefs[player] = { plot = plot, owner = player, x = plotX(plot), critters = {} }
	signs[plot].Text = player.DisplayName .. "'s reef"
	for kind, count in kept do
		for _ = 1, count do
			Reefs.add(player, kind)
		end
	end
end

function Reefs.close(player: Player)
	local reef = reefs[player]
	if reef then
		for _, c in reef.critters do
			c.info:Destroy()
		end
		signs[reef.plot].Text = "Empty reef"
		reefs[player] = nil
	end
end

---------------------------------------------------------------- behaviors

-- Where the owner is, if they're standing in their own reef.
local function visitor(reef: Reef): Vector3?
	local character = reef.owner.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	if root and root:IsA("BasePart") then
		local at = root.Position
		if math.abs(at.X - reef.x) < Config.PlotWidth / 2 and at.Z > Config.ReefFront - 4 then
			return Vector3.new(at.X, FLOOR, at.Z)
		end
	end
	return nil
end

-- Each behavior sends the critter somewhere and returns how long until its next idea.
local behaviors: { [string]: (Critters.Critter, Reef) -> number } = {}

local function roam(speed: number, rest: number, height: number?): (Critters.Critter, Reef) -> number
	return function(c, reef)
		local up = if height then 5 + math.random() * height else 0
		return Critters.send(c, spotIn(reef, up), speed) + math.random() * rest
	end
end

behaviors.Wander = roam(3, 4)
behaviors.Zoomies = roam(34, 0.3)
behaviors.Fly = roam(13, 1, 8)
behaviors.Roll = roam(14, 1)
behaviors.Panic = roam(18, 0.1)
behaviors.Hop = roam(6, 2)
behaviors.Drag = roam(20, 0.5)
behaviors.Stomp = roam(4, 3)
behaviors.Bow = roam(5, 5)

local function follow(speed: number): (Critters.Critter, Reef) -> number
	return function(c, reef)
		local target = visitor(reef)
		if target then
			Critters.send(c, target, speed)
			return 0.4
		end
		return Critters.send(c, spotIn(reef), 4) + math.random() * 3
	end
end
behaviors.Chase = follow(13)
behaviors.Rescue = follow(11)

-- Runs to the cliff, climbs, nearly makes it, falls off, trudges home. Every time.
behaviors.Escape = function(c, reef)
	c.step = c.step % 5 + 1
	local here = Critters.position(c)
	if c.step == 1 then
		return Critters.send(c, Vector3.new(reef.x - 14, 0, 2), 20)
	elseif c.step == 2 then
		return Critters.send(c, Vector3.new(here.X, Config.WaterY - 4, 2), 5) + 0.6
	elseif c.step == 3 then
		return Critters.send(c, Vector3.new(here.X, 0, 3), 45) + 2
	elseif c.step == 4 then
		return Critters.send(c, spotIn(reef), 5)
	end
	return 4 + math.random() * 8 -- thinking up the next attempt
end

function Reefs.update()
	local now = Critters.now()
	for _, reef in reefs do
		for _, c in reef.critters do
			local behavior = behaviors[c.catch.behavior]
			if behavior and now >= c.restUntil then
				c.restUntil = now + math.max(behavior(c, reef), 0.2)
			end
		end
	end
end

return Reefs
