-- Builds the cliff, turns words into letters, and keeps track of each climb.
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local TweenService = game:GetService("TweenService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared.Config)
local Layout = require(Shared.Layout)
local Words = require(Shared.Words)
local Say = ReplicatedStorage:WaitForChild("Say") :: RemoteEvent
local Restart = ReplicatedStorage:WaitForChild("Restart") :: RemoteEvent
local Update = ReplicatedStorage:WaitForChild("Update") :: RemoteEvent

local COLORS = {
	E = Color3.fromRGB(196, 40, 28),
	I = Color3.fromRGB(245, 205, 48),
	L = Color3.fromRGB(105, 64, 40),
	N = Color3.fromRGB(13, 105, 172),
	O = Color3.fromRGB(218, 133, 65),
	S = Color3.fromRGB(75, 151, 75),
	T = Color3.fromRGB(107, 50, 124),
	W = Color3.fromRGB(163, 162, 165),
}

local function part(parent: Instance, size: Vector3, position: Vector3, color: Color3): Part
	local p = Instance.new("Part")
	p.Anchored = true
	p.Size = size
	p.Position = position
	p.Color = color
	p.Material = Enum.Material.Plastic
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Parent = parent
	return p
end

---------------------------------------------------------------- the cliff

local map = Instance.new("Folder")
map.Name = "Map"
map.Parent = workspace

local HALF, DEPTH = Config.HalfWidth, Config.Depth
local TOP = Config.Ledges[#Config.Ledges].y

local function sign(text: string, position: Vector3, size: Vector3)
	local board = part(map, size, position, Color3.fromRGB(242, 243, 243))
	board.CanCollide = false
	local gui = Instance.new("SurfaceGui")
	gui.Face = Enum.NormalId.Back -- faces the camera
	gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	gui.PixelsPerStud = 30
	gui.Parent = board
	local label = Instance.new("TextLabel")
	label.Size = UDim2.fromScale(1, 1)
	label.BackgroundTransparency = 1
	label.Font = Enum.Font.Cartoon
	label.TextScaled = true
	label.TextColor3 = Color3.fromRGB(27, 42, 53)
	label.Text = text
	label.Parent = gui
end

local function buildMap()
	part(map, Vector3.new(300, 4, 60), Vector3.new(0, -2, 20), Color3.fromRGB(75, 151, 75))

	-- One slab per rule, so you can see where the rules change.
	local slabColors = {
		Color3.fromRGB(163, 162, 165),
		Color3.fromRGB(110, 153, 202),
		Color3.fromRGB(215, 197, 154),
	}
	local bottom = 0
	for i, ledge in Config.Ledges do
		local height = ledge.y - bottom
		part(map, Vector3.new(HALF * 2, height, 10),
			Vector3.new(0, bottom + height / 2, -DEPTH / 2 - 5), slabColors[i] or slabColors[1])
		part(map, Vector3.new(ledge.width, 2, DEPTH),
			Vector3.new(ledge.x, ledge.y - 1, 0), Color3.fromRGB(248, 248, 248))
		sign(Config.Rules[i].text,
			Vector3.new(0, bottom + 12, -DEPTH / 2), Vector3.new(34, 5, 0.4))
		bottom = ledge.y
	end
	sign("I = bridge     O = bouncy\nL = ladder     W = breaks",
		Vector3.new(-38, 20, -DEPTH / 2), Vector3.new(30, 7, 0.4))
	sign("THE END (you did it)",
		Vector3.new(40, TOP + 10, -DEPTH / 2), Vector3.new(24, 5, 0.4))

	-- Invisible walls keep everyone on the letters.
	local wallHeight = TOP + 120
	local function wall(size: Vector3, position: Vector3)
		local w = part(map, size, position, Color3.new())
		w.Transparency = 1
	end
	wall(Vector3.new(HALF * 2 + 4, wallHeight, 2), Vector3.new(0, wallHeight / 2, DEPTH / 2 + 1))
	wall(Vector3.new(HALF * 2 + 4, wallHeight - TOP, 2),
		Vector3.new(0, TOP + (wallHeight - TOP) / 2, -DEPTH / 2 - 1))
	for _, side in { -1, 1 } do
		wall(Vector3.new(2, wallHeight, DEPTH + 4), Vector3.new(side * (HALF + 1), wallHeight / 2, 0))
	end

	local spawnPad = Instance.new("SpawnLocation")
	spawnPad.Anchored = true
	spawnPad.Size = Vector3.new(6, 0.4, DEPTH)
	spawnPad.Position = Config.Start + Vector3.new(0, 0.2, 0)
	spawnPad.Color = Color3.fromRGB(13, 105, 172)
	spawnPad.TopSurface = Enum.SurfaceType.Smooth
	spawnPad.Duration = 0
	spawnPad.Parent = map
end

---------------------------------------------------------------- letters

local spoken = Instance.new("Folder")
spoken.Name = "Spoken"
spoken.Parent = workspace

local function removeSoon(model: Instance)
	for _, p in model:GetDescendants() do
		if p:IsA("BasePart") then
			p.CanCollide = false
			TweenService:Create(p, TweenInfo.new(0.4), {
				Transparency = 1,
				Position = p.Position - Vector3.new(0, 6, 0),
			}):Play()
		end
	end
	task.delay(0.5, function()
		model:Destroy()
	end)
end

local function makeBreakable(model: Model)
	local triggered = false
	for _, p in model:GetChildren() do
		if p:IsA("BasePart") then
			p.Touched:Connect(function(hit)
				local character = hit.Parent
				if triggered or not character or not character:FindFirstChildOfClass("Humanoid") then
					return
				end
				triggered = true
				local home = model:GetPivot()
				local started = os.clock()
				while os.clock() - started < Config.WobbleTime and model.Parent do
					model:PivotTo(home * CFrame.Angles(0, 0, math.sin(os.clock() * 40) * 0.04))
					task.wait()
				end
				if model.Parent then
					removeSoon(model)
				end
			end)
		end
	end
end

local function buildLetter(slot: Layout.Slot, parent: Instance)
	local model = Instance.new("Model")
	model.Name = slot.letter
	local color = COLORS[slot.letter]

	for row, line in Layout.Glyphs[slot.letter] do
		local rows = #Layout.Glyphs[slot.letter]
		local y = slot.bottom + rows - row + 0.5
		-- Join neighbouring cells into one part.
		local column = 1
		while column <= #line do
			local first, last = string.find(line, "1+", column)
			if not first or not last then
				break
			end
			local length = last - first + 1
			local p = part(model, Vector3.new(length, 1, DEPTH),
				Vector3.new(slot.left + first - 1 + length / 2, y, 0), color)
			p.Name = "Block"
			column = last + 1
		end
	end

	-- Studs along the top edge, for the old-school look.
	local topLine = Layout.Glyphs[slot.letter][1]
	local topY = slot.bottom + #Layout.Glyphs[slot.letter]
	for column = 1, #topLine do
		local underLadder = slot.letter == "L" and column <= 2
		if string.sub(topLine, column, column) == "1" and not underLadder then
			local stud = part(model, Vector3.new(0.2, 0.6, 0.6),
				Vector3.new(slot.left + column - 0.5, topY + 0.1, DEPTH / 2 - 0.5), color)
			stud.Name = "Stud"
			stud.Shape = Enum.PartType.Cylinder
			stud.Orientation = Vector3.new(0, 0, 90)
			stud.CanCollide = false
			stud.CanTouch = false
		end
	end

	if slot.letter == "L" then
		for z = -2, 2, 2 do
			local ladder = Instance.new("TrussPart")
			ladder.Anchored = true
			ladder.Size = Vector3.new(2, Layout.LadderHeight, 2)
			ladder.Position = Vector3.new(slot.left + 1, slot.bottom + Layout.LadderHeight / 2, z)
			ladder.Color = color
			ladder.Parent = model
		end
	elseif slot.letter == "O" then
		for _, p in model:GetChildren() do
			p:SetAttribute("Bouncy", true) -- the client does the bouncing
		end
	elseif slot.letter == "W" then
		makeBreakable(model)
	end
	model.Parent = parent
end

---------------------------------------------------------------- players

type Climb = {
	used: { [string]: boolean },
	said: { string },
	out: { Instance },
	checkpoint: number,
	lastSaid: number,
	finished: boolean,
}
local climbs: { [Player]: Climb } = {}

local function newClimb(): Climb
	return { used = {}, said = {}, out = {}, checkpoint = 0, lastSaid = 0, finished = false }
end

local function send(player: Player, event: string)
	local climb = climbs[player]
	if climb then
		Update:FireClient(player, event, climb.said, climb.checkpoint)
	end
end

local function clearWords(climb: Climb)
	for _, word in climb.out do
		removeSoon(word)
	end
	climb.out = {}
end

local function toCheckpoint(player: Player)
	local climb, character = climbs[player], player.Character
	if not climb or not character then
		return
	end
	local ledge = Config.Ledges[climb.checkpoint]
	local spot = if ledge then Vector3.new(ledge.x, ledge.y, 0) else Config.Start
	character:PivotTo(CFrame.new(spot + Vector3.new(0, 4, 0)))
	local root = character:FindFirstChild("HumanoidRootPart")
	if root and root:IsA("BasePart") then
		root.AssemblyLinearVelocity = Vector3.zero
	end
end

Say.OnServerEvent:Connect(function(player, word, x, feetY, dir)
	local climb = climbs[player]
	local character = player.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	if not climb or climb.finished or not root or not root:IsA("BasePart") then
		return
	end
	-- Never trust what a client sends.
	if type(word) ~= "string" or type(x) ~= "number" or type(feetY) ~= "number" then
		return
	end
	if x ~= x or feetY ~= feetY or (dir ~= 1 and dir ~= -1) then
		return
	end
	if (Vector2.new(x, feetY + 3) - Vector2.new(root.Position.X, root.Position.Y)).Magnitude > 20 then
		return
	end
	if not Words[word] or climb.used[word] or os.clock() - climb.lastSaid < Config.Cooldown * 0.8 then
		return
	end
	local slots = Layout.place(word, x, feetY, dir)
	if Layout.ruleProblem(word, Config.ruleAt(feetY)) or Layout.problem(slots) then
		return
	end

	climb.lastSaid = os.clock()
	climb.used[word] = true
	table.insert(climb.said, word)

	local folder = Instance.new("Folder")
	folder.Name = word
	folder.Parent = spoken
	table.insert(climb.out, folder)
	if #climb.out > Config.MaxWordsOut then
		removeSoon(table.remove(climb.out, 1) :: Instance)
	end
	send(player, "said")

	for _, slot in slots do
		if not folder.Parent then
			break
		end
		buildLetter(slot, folder)
		task.wait(0.05)
	end
end)

Restart.OnServerEvent:Connect(function(player)
	local climb = climbs[player]
	if climb then
		clearWords(climb)
		climbs[player] = newClimb()
		toCheckpoint(player)
		send(player, "restart")
	end
end)

local function addPlayer(player: Player)
	if climbs[player] then
		return
	end
	climbs[player] = newClimb()
	player.CharacterAdded:Connect(function(character)
		character:WaitForChild("HumanoidRootPart")
		task.wait() -- let Roblox finish its own spawn placement first
		toCheckpoint(player)
	end)
end

buildMap()
Players.PlayerAdded:Connect(addPlayer)
for _, player in Players:GetPlayers() do
	addPlayer(player)
end
Players.PlayerRemoving:Connect(function(player)
	local climb = climbs[player]
	if climb then
		clearWords(climb)
		climbs[player] = nil
	end
end)

-- Checkpoints, falling, and finishing.
while true do
	task.wait(0.1)
	for player, climb in climbs do
		local character = player.Character
		local root = character and character:FindFirstChild("HumanoidRootPart")
		if not root or not root:IsA("BasePart") then
			continue
		end
		local position = root.Position
		for i, ledge in Config.Ledges do
			local above = position.Y - ledge.y
			if i > climb.checkpoint and above > 1.5 and above < 4.5
				and math.abs(position.X - ledge.x) < ledge.width / 2 then
				climb.checkpoint = i
				climb.finished = i == #Config.Ledges
				send(player, if climb.finished then "win" else "checkpoint")
			end
		end
		local ledge = Config.Ledges[climb.checkpoint]
		if ledge and position.Y < ledge.y - Config.FallLimit then
			toCheckpoint(player)
			send(player, "fell")
		end
	end
end
