-- Camera, letter tiles, the word preview, and bouncing.
local ContextActionService = game:GetService("ContextActionService")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local SoundService = game:GetService("SoundService")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Layout = require(Shared:WaitForChild("Layout"))
local Words = require(Shared:WaitForChild("Words"))
local Say = ReplicatedStorage:WaitForChild("Say") :: RemoteEvent
local Restart = ReplicatedStorage:WaitForChild("Restart") :: RemoteEvent
local Update = ReplicatedStorage:WaitForChild("Update") :: RemoteEvent
local player = Players.LocalPlayer

local INK = Color3.fromRGB(27, 42, 53)
local WHITE = Color3.fromRGB(242, 243, 243)
local GREEN = Color3.fromRGB(75, 151, 75)
local RED = Color3.fromRGB(196, 40, 28)
local BLUE = Color3.fromRGB(13, 105, 172)
local YELLOW = Color3.fromRGB(245, 205, 48)

local typed = ""
local used: { [string]: boolean } = {}
local facing = 1
local lastSaid = 0
local finished = false
local best: number? = nil

local function beep(pitch: number)
	local sound = Instance.new("Sound")
	sound.SoundId = "rbxasset://sounds/electronicpingshort.wav"
	sound.PlaybackSpeed = pitch
	sound.Volume = 0.4
	sound.PlayOnRemove = true
	sound.Parent = SoundService
	sound:Destroy()
end

---------------------------------------------------------------- screen

local gui = Instance.new("ScreenGui")
gui.Name = "SaySomething"
gui.ResetOnSpawn = false
gui.Parent = player:WaitForChild("PlayerGui")

local function box(class: string, parent: Instance, size: UDim2, position: UDim2, color: Color3, text: string?): any
	local item = Instance.new(class) :: any
	item.AnchorPoint = Vector2.new(0.5, 0)
	item.Size = size
	item.Position = position
	item.BackgroundColor3 = color
	item.BorderSizePixel = 2
	item.BorderColor3 = INK
	if text then
		item.Text = text
		item.Font = Enum.Font.Cartoon
		item.TextSize = 24
		item.TextColor3 = if color == WHITE or color == YELLOW then INK else WHITE
	end
	item.Parent = parent
	return item
end

local status = box("TextLabel", gui, UDim2.fromOffset(330, 34), UDim2.new(0.5, 0, 0, 8), INK, "")
status.TextSize = 20

-- Tiles go at the bottom, or up top on phones so they don't cover the thumbstick.
local TILE = 44
local tray = Instance.new("Frame")
tray.BackgroundTransparency = 1
tray.AnchorPoint = Vector2.new(0.5, 0)
tray.Size = UDim2.fromOffset(8 * (TILE + 6), 150)
tray.Position = if UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled
	then UDim2.new(0.5, 0, 0, 48)
	else UDim2.new(0.5, 0, 1, -160)
tray.Parent = gui

local wordLabel = box("TextLabel", tray, UDim2.fromOffset(210, 40), UDim2.new(0.5, -40, 0, 26), WHITE, "")
wordLabel.TextSize = 30
local message = box("TextLabel", tray, UDim2.fromOffset(340, 22), UDim2.new(0.5, 0, 0, 0), WHITE, "")
message.BackgroundTransparency = 1
message.BorderSizePixel = 0
message.TextColor3 = WHITE
message.TextStrokeTransparency = 0
message.TextSize = 20
local backButton = box("TextButton", tray, UDim2.fromOffset(40, 40), UDim2.new(0.5, 92, 0, 26), RED, "<")
local sayButton = box("TextButton", tray, UDim2.fromOffset(64, 40), UDim2.new(0.5, 150, 0, 26), GREEN, "SAY")

local tiles: { [string]: TextButton } = {}
for i, letter in Config.Letters do
	tiles[letter] = box("TextButton", tray, UDim2.fromOffset(TILE, TILE),
		UDim2.new(0, (i - 0.5) * (TILE + 6), 0, 76), YELLOW, letter)
	tiles[letter].TextSize = 30
end

local restartButton = box("TextButton", gui, UDim2.fromOffset(100, 30), UDim2.new(1, -60, 0, 8), BLUE, "Start over")
restartButton.TextSize = 18

local winBox = box("TextLabel", gui, UDim2.fromOffset(420, 230), UDim2.new(0.5, 0, 0.5, -130), WHITE, "")
winBox.TextWrapped = true
winBox.TextSize = 22
winBox.Visible = false
local againButton = box("TextButton", winBox, UDim2.fromOffset(140, 38), UDim2.new(0.5, 0, 1, -48), GREEN, "Climb again")

---------------------------------------------------------------- where am I?

local function getBody(): (BasePart?, Humanoid?)
	local character = player.Character
	local root = character and character:FindFirstChild("HumanoidRootPart")
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	return root :: BasePart?, humanoid
end

local function feetOf(root: BasePart, humanoid: Humanoid): number
	if humanoid.RigType == Enum.HumanoidRigType.R6 then
		return root.Position.Y - root.Size.Y / 2 - 2
	end
	return root.Position.Y - root.Size.Y / 2 - humanoid.HipHeight
end

-- Why the current word can't be said, or nil if it can.
local function wordProblem(feet: number, slots: { Layout.Slot }): string?
	if #typed < 2 then
		return "Pick some letters"
	end
	local ruleProblem = Layout.ruleProblem(typed, Config.ruleAt(feet))
	if ruleProblem then
		return ruleProblem
	elseif not Words[typed] then
		return "Not a word (yet)"
	elseif used[typed] then
		return "You already said that"
	end
	return Layout.problem(slots)
end

---------------------------------------------------------------- typing

local function addLetter(letter: string)
	if not finished and not string.find(typed, letter, 1, true) then
		typed ..= letter
		beep(0.8 + #typed * 0.1)
	end
end

local function backspace()
	typed = string.sub(typed, 1, -2)
end

local function say()
	local root, humanoid = getBody()
	if finished or not root or not humanoid or humanoid.Health <= 0 then
		return
	end
	if os.clock() - lastSaid < Config.Cooldown then
		return
	end
	local feet = feetOf(root, humanoid)
	if wordProblem(feet, Layout.place(typed, root.Position.X, feet, facing)) then
		beep(0.4)
		return
	end
	lastSaid = os.clock()
	Say:FireServer(typed, root.Position.X, feet, facing)
	typed = ""
end

for letter, tile in tiles do
	tile.Activated:Connect(function()
		addLetter(letter)
	end)
end
backButton.Activated:Connect(backspace)
sayButton.Activated:Connect(say)
local function restart()
	Restart:FireServer()
end
restartButton.Activated:Connect(restart)
againButton.Activated:Connect(restart)

-- W and S are letters here, so they're taken away from walking. A and D still walk.
local keys: { Enum.KeyCode } = { Enum.KeyCode.Return, Enum.KeyCode.Backspace }
for _, letter in Config.Letters do
	table.insert(keys, (Enum.KeyCode :: any)[letter])
end
ContextActionService:BindActionAtPriority("SayLetters", function(_, state, input)
	if state == Enum.UserInputState.Begin then
		if input.KeyCode == Enum.KeyCode.Return then
			say()
		elseif input.KeyCode == Enum.KeyCode.Backspace then
			backspace()
		else
			addLetter(input.KeyCode.Name)
		end
	end
	return Enum.ContextActionResult.Sink
end, false, Enum.ContextActionPriority.High.Value + 100, table.unpack(keys))

---------------------------------------------------------------- news from the server

Update.OnClientEvent:Connect(function(event: string, said: { string }, checkpoint: number)
	used = {}
	for _, word in said do
		used[word] = true
	end
	if event == "win" then
		finished = true
		typed = ""
		best = math.min(best or #said, #said)
		winBox.Text = `YOU MADE IT!\n\nYour speech: "{string.lower(table.concat(said, " "))}"\n\n{#said} words. Best: {best}\n\n`
		winBox.Visible = true
		beep(1.5)
	elseif event == "restart" then
		finished = false
		typed = ""
		winBox.Visible = false
	elseif event == "checkpoint" then
		beep(1.3)
	elseif event == "fell" then
		beep(0.5)
	end
end)

-- Letters pop into place, each one a higher note than the last.
workspace:WaitForChild("Spoken").DescendantAdded:Connect(function(item)
	if item:IsA("Model") and item.Parent then
		beep(0.8 + #item.Parent:GetChildren() * 0.12)
	elseif item:IsA("Part") and item.Name == "Block" then
		local size = item.Size
		item.Size = size * 0.4
		TweenService:Create(item, TweenInfo.new(0.12, Enum.EasingStyle.Back), { Size = size }):Play()
	end
end)

---------------------------------------------------------------- bouncing

local lastBounce = 0
local function bounceIfOnO(root: BasePart, humanoid: Humanoid, feet: number)
	if root.AssemblyLinearVelocity.Y > 5 or os.clock() - lastBounce < 0.2 or not player.Character then
		return
	end
	-- Feel for an O just under your feet.
	local params = RaycastParams.new()
	params.FilterDescendantsInstances = { player.Character }
	local hit = workspace:Blockcast(CFrame.new(root.Position), Vector3.new(1.6, 0.2, 1),
		Vector3.new(0, feet - root.Position.Y - 0.5, 0), params)
	if hit and hit.Instance:GetAttribute("Bouncy") then
		lastBounce = os.clock()
		humanoid:ChangeState(Enum.HumanoidStateType.Freefall)
		local v = root.AssemblyLinearVelocity
		root.AssemblyLinearVelocity = Vector3.new(v.X, Config.BounceSpeed, v.Z)
		beep(1.8)
	end
end

---------------------------------------------------------------- every frame

local ghosts: { Part } = {}
local function drawPreview(slots: { Layout.Slot }, ok: boolean)
	for i = 1, math.max(#slots, #ghosts) do
		local slot, ghost = slots[i], ghosts[i]
		if slot and not ghost then
			ghost = Instance.new("Part")
			ghost.Anchored = true
			ghost.CanCollide = false
			ghost.CanTouch = false
			ghost.CanQuery = false
			ghost.CastShadow = false
			ghost.Material = Enum.Material.SmoothPlastic
			ghost.Parent = workspace
			ghosts[i] = ghost
		end
		ghost.Transparency = if slot then 0.75 else 1
		if slot then
			ghost.Size = Vector3.new(slot.width, slot.height, 1)
			ghost.Position = Vector3.new(slot.left + slot.width / 2, slot.bottom + slot.height / 2, 0)
			ghost.Color = if ok then GREEN else RED
		end
	end
end

local cameraSpot: Vector3? = nil
RunService:BindToRenderStep("SaySomething", Enum.RenderPriority.Camera.Value + 1, function(dt)
	local root, humanoid = getBody()
	local camera = workspace.CurrentCamera
	if not root or not humanoid or not camera then
		return
	end

	-- Side-on camera that follows smoothly.
	local target = Vector3.new(root.Position.X, root.Position.Y + 4, 0)
	local from = cameraSpot or target
	local spot = from:Lerp(target, 1 - math.exp(-8 * dt))
	cameraSpot = spot
	camera.CameraType = Enum.CameraType.Scriptable
	camera.FieldOfView = 60
	camera.CFrame = CFrame.lookAt(spot + Vector3.new(0, 3, 48), spot)

	if math.abs(humanoid.MoveDirection.X) > 0.1 then
		facing = if humanoid.MoveDirection.X > 0 then 1 else -1
	end

	local feet = feetOf(root, humanoid)
	bounceIfOnO(root, humanoid, feet)
	local slots = Layout.place(typed, root.Position.X, feet, facing)
	local problem = wordProblem(feet, slots)
	drawPreview(slots, problem == nil)

	local count = 0
	for _ in used do
		count += 1
	end
	status.Text = `Height {math.max(0, math.floor(feet))}   Words {count}   {Config.ruleAt(feet).text}`
	status.Size = UDim2.fromOffset(status.TextBounds.X + 30, 34)
	wordLabel.Text = typed
	message.Text = problem or "Press Enter or SAY"
	sayButton.BackgroundColor3 = if problem then Color3.fromRGB(120, 130, 120) else GREEN
	for letter, tile in tiles do
		local taken = string.find(typed, letter, 1, true) ~= nil
		tile.BackgroundColor3 = if taken then Color3.fromRGB(163, 162, 165) else YELLOW
	end
end)
