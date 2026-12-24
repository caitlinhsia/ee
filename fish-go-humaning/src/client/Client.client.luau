-- Input, camera, screen, and drawing everything on the beach.
local ContextActionService = game:GetService("ContextActionService")
local Lighting = game:GetService("Lighting")
local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local SoundService = game:GetService("SoundService")
local UserInputService = game:GetService("UserInputService")

local Shared = ReplicatedStorage:WaitForChild("Shared")
local Config = require(Shared:WaitForChild("Config"))
local Catches = require(Shared:WaitForChild("Catches"))
local Models = require(Shared:WaitForChild("Models"))
local Motion = require(Shared:WaitForChild("Motion"))
local Action = ReplicatedStorage:WaitForChild("Action") :: RemoteEvent

local player = Players.LocalPlayer
local preyFolder = workspace:WaitForChild("Prey")
local lineFolder = workspace:WaitForChild("Lines")
local myLine = lineFolder:WaitForChild(tostring(player.UserId))

local INK = Color3.fromRGB(27, 42, 53)
local WHITE = Color3.fromRGB(242, 243, 243)
local RED = Color3.fromRGB(196, 40, 28)
local YELLOW = Color3.fromRGB(245, 205, 48)
local GREEN = Color3.fromRGB(75, 151, 75)

local scenery = Instance.new("Folder")
scenery.Name = "ClientOnly"
scenery.Parent = workspace

local function play(file: string, pitch: number?, volume: number?)
	local sound = Instance.new("Sound")
	sound.SoundId = "rbxasset://sounds/" .. file
	sound.PlaybackSpeed = pitch or 1
	sound.Volume = volume or 0.5
	sound.PlayOnRemove = true
	sound.Parent = SoundService
	sound:Destroy()
end

local function rootOf(who: Player): BasePart?
	local character = who.Character
	return (character and character:FindFirstChild("HumanoidRootPart")) :: BasePart?
end

---------------------------------------------------------------- screen

local gui = Instance.new("ScreenGui")
gui.Name = "Fishing"
gui.ResetOnSpawn = false
gui.Parent = player:WaitForChild("PlayerGui")

local function box(class: string, parent: Instance, size: UDim2, position: UDim2, color: Color3): any
	local item = Instance.new(class) :: any
	item.AnchorPoint = Vector2.new(0.5, 0)
	item.Size = size
	item.Position = position
	item.BackgroundColor3 = color
	item.BorderSizePixel = 3
	item.BorderColor3 = INK
	if class ~= "Frame" then
		item.Font = Enum.Font.Cartoon
		item.TextSize = 26
		item.TextColor3 = WHITE
		item.Text = ""
	end
	item.Parent = parent
	return item
end

local message = box("TextLabel", gui, UDim2.fromOffset(700, 60), UDim2.new(0.5, 0, 0, 50), INK)
message.BackgroundTransparency = 1
message.BorderSizePixel = 0
message.TextStrokeTransparency = 0
message.TextSize = 44

local panel = box("Frame", gui, UDim2.fromOffset(440, 84), UDim2.new(0.5, 0, 0, 120), INK)
local function bar(y: number, name: string): (Frame, TextLabel)
	local back = box("Frame", panel, UDim2.fromOffset(420, 30), UDim2.new(0.5, 0, 0, y), Color3.fromRGB(60, 75, 90))
	back.BorderSizePixel = 0
	local fill = box("Frame", back, UDim2.fromScale(0, 1), UDim2.fromScale(0, 0), GREEN)
	fill.AnchorPoint = Vector2.zero
	fill.BorderSizePixel = 0
	local label = box("TextLabel", back, UDim2.fromScale(1, 1), UDim2.fromScale(0.5, 0), INK)
	label.BackgroundTransparency = 1
	label.BorderSizePixel = 0
	label.TextSize = 20
	label.TextStrokeTransparency = 0.3
	label.Text = name
	return fill, label
end
local tensionFill, tensionLabel = bar(8, "LINE")
local progressFill, progressLabel = bar(46, "DISTANCE")
progressFill.BackgroundColor3 = Color3.fromRGB(13, 105, 172)

local card = box("TextLabel", gui, UDim2.fromOffset(460, 130), UDim2.new(0.5, 0, 0, 90), WHITE)
card.TextColor3 = INK
card.TextSize = 32
card.Visible = false

local onPhone = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled
local button = box("TextButton", gui,
	if onPhone then UDim2.fromOffset(150, 150) else UDim2.fromOffset(400, 60),
	if onPhone then UDim2.new(1, -230, 1, -190) else UDim2.new(0.5, 0, 1, -90), YELLOW)
button.TextColor3 = INK
button.TextWrapped = true
button.AutoButtonColor = false

local function buttonName(): string
	local last = UserInputService:GetLastInputType()
	if string.find(last.Name, "Gamepad") then
		return "RT"
	elseif onPhone or last == Enum.UserInputType.Touch then
		return "here"
	end
	return "click or E"
end

-- Shrink everything together on small screens.
local scales: { UIScale } = {}
for _, item in { message, panel, card, button } do
	local scale = Instance.new("UIScale")
	scale.Parent = item
	table.insert(scales, scale)
end

---------------------------------------------------------------- one button does everything

local down = false -- is the button held?
local charging = false
local chargeStart = 0
local aimX = 0
local castSentAt = 0

local function charge(): number -- slides out and back, 0 to 1 to 0
	local t = (os.clock() - chargeStart) / Config.ChargeTime
	return 1 - math.abs((t % 2) - 1)
end

local function aimSpot(): Vector3
	return Vector3.new(aimX, Config.BeachY, -(Config.MinCast + charge() * (Config.MaxCast - Config.MinCast)))
end

local function press()
	if down then
		return
	end
	down = true
	local state = myLine:GetAttribute("State")
	local root = rootOf(player)
	if state == "idle" and root and os.clock() - castSentAt > 0.5 then
		charging = true
		chargeStart = os.clock()
		aimX = root.Position.X
	elseif state == "bite" then
		Action:FireServer("hook")
		play("snap.mp3", 1.2)
	elseif state == "reeling" then
		Action:FireServer("hold", true)
	end
end

local function letGo()
	if not down then
		return
	end
	down = false
	if charging then
		charging = false
		castSentAt = os.clock()
		local spot = aimSpot()
		Action:FireServer("cast", spot.X, -spot.Z)
		play("swordslash.wav", 0.7)
	else
		Action:FireServer("hold", false)
	end
end

local holdingInput: InputObject? = nil
ContextActionService:BindAction("Fish", function(_, state, input)
	if state == Enum.UserInputState.Begin then
		holdingInput = input
		press()
	end
	return Enum.ContextActionResult.Pass
end, false, Enum.UserInputType.MouseButton1, Enum.KeyCode.E, Enum.KeyCode.ButtonR2)

button.InputBegan:Connect(function(input: InputObject)
	if input.UserInputType == Enum.UserInputType.Touch or input.UserInputType == Enum.UserInputType.MouseButton1 then
		holdingInput = input
		press()
	end
end)
UserInputService.InputEnded:Connect(function(input)
	local held = holdingInput
	if held and (input == held or (input.UserInputType == held.UserInputType and input.KeyCode == held.KeyCode
		and input.UserInputType ~= Enum.UserInputType.Touch)) then
		holdingInput = nil
		letGo()
	end
end)
UserInputService.WindowFocusReleased:Connect(letGo)

---------------------------------------------------------------- drawing the beach

type Actor = {
	info: Instance,
	kind: string,
	built: Models.Built,
	bubble: TextLabel,
	sayUntil: number,
	place: Vector3,
	yaw: number,
	seed: number,
	ragdolled: boolean,
}
local actors: { [string]: Actor } = {}

local function speak(actor: Actor, text: string)
	actor.bubble.Text = text
	actor.sayUntil = os.clock() + 2.5
end

local function addActor(info: Instance)
	local kind = info:GetAttribute("Kind") :: string
	local catch = Catches.List[kind]
	if not catch or actors[info.Name] then
		return
	end
	local built = Models.build(kind)
	built.model.Parent = scenery

	local billboard = Instance.new("BillboardGui")
	billboard.Size = UDim2.fromOffset(280, 40)
	billboard.StudsOffsetWorldSpace = Vector3.new(0, if catch.huge then 9 else 5, 0)
	billboard.AlwaysOnTop = true
	billboard.Adornee = built.body
	billboard.Parent = built.model
	local bubble = box("TextLabel", billboard, UDim2.fromScale(1, 1), UDim2.fromScale(0.5, 0), WHITE)
	bubble.TextColor3 = INK
	bubble.TextSize = 20

	local actor: Actor = {
		info = info, kind = kind, built = built, bubble = bubble, sayUntil = 0,
		place = info:GetAttribute("From") :: Vector3, yaw = math.random() * 6,
		seed = math.random() * 10, ragdolled = false,
	}
	actors[info.Name] = actor
	info:GetAttributeChangedSignal("State"):Connect(function()
		local state = info:GetAttribute("State")
		if state == "lured" then
			speak(actor, catch.says.lure)
		elseif state == "hooked" then
			speak(actor, catch.says.hook)
		elseif state == "landed" then
			speak(actor, catch.says.land)
			actor.ragdolled = true
			-- Stand it up clear of the sea floor first so nothing starts stuck in the ground.
			local lift = Vector3.new(0, if catch.huge then 5 else 2, 0)
			Models.pose(built, CFrame.new(actor.place + lift), function()
				return CFrame.identity
			end)
			Models.ragdoll(built, Vector3.new(math.random(-8, 8), 22, 14))
			play("splat.wav", if catch.huge then 0.6 else 1)
		end
	end)
end

preyFolder.ChildAdded:Connect(addActor)
for _, info in preyFolder:GetChildren() do
	addActor(info)
end
preyFolder.ChildRemoved:Connect(function(info)
	local actor = actors[info.Name]
	if actor then
		actor.built.model:Destroy()
		actors[info.Name] = nil
	end
end)

-- One sandwich, one line and one smoothed reel per player.
type Tackle = { sandwich: Models.Built, upper: Part, lower: Part, progress: number }
local tackles: { [string]: Tackle } = {}

local function stringPart(): Part
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.Material = Enum.Material.Neon
	p.Color = WHITE
	p.Parent = scenery
	return p
end

local function stretch(p: Part, a: Vector3, b: Vector3)
	local length = (b - a).Magnitude
	if length > 0.05 then
		p.Size = Vector3.new(0.15, 0.15, length)
		p.CFrame = CFrame.lookAt((a + b) / 2, b)
	end
end

lineFolder.ChildRemoved:Connect(function(info)
	local tackle = tackles[info.Name]
	if tackle then
		tackle.sandwich.model:Destroy()
		tackle.upper:Destroy()
		tackle.lower:Destroy()
		tackles[info.Name] = nil
	end
end)

local AWAY = CFrame.new(0, -200, 0)
local function still(): CFrame
	return CFrame.identity
end

local function drawLine(info: Instance, dt: number)
	local tackle: Tackle = tackles[info.Name]
	if not tackle then
		tackle = { sandwich = Models.build("Sandwich"), upper = stringPart(), lower = stringPart(), progress = 0 }
		tackle.sandwich.model.Parent = scenery
		tackles[info.Name] = tackle
	end
	local owner = Players:GetPlayerByUserId(tonumber(info.Name) or 0)
	local root = owner and rootOf(owner)
	local state = info:GetAttribute("State")
	if not root or state == "idle" or state == "landed" then
		tackle.progress = 0
		tackle.upper.CFrame, tackle.lower.CFrame = AWAY, AWAY
		Models.pose(tackle.sandwich, AWAY, still)
		return
	end

	local fish = root.Parent and root.Parent:FindFirstChild("Fish")
	local rod = fish and fish:FindFirstChild("Rod")
	local tipPoint = rod and rod:FindFirstChild("Tip")
	local tip = if tipPoint and tipPoint:IsA("Attachment") then tipPoint.WorldPosition else root.Position + Vector3.new(0, 5, 0)
	local lure = info:GetAttribute("Lure") :: Vector3
	local since = info:GetAttribute("Since") :: number
	local hook = lure

	if state == "flying" then
		local alpha = math.clamp((workspace:GetServerTimeNow() - since) / Config.FlyTime, 0, 1)
		hook = Motion.castPath(tip, lure, alpha)
	elseif state == "reeling" then
		local target = (info:GetAttribute("Progress") or 0) :: number
		tackle.progress += (target - tackle.progress) * (1 - math.exp(-12 * dt))
		hook = Motion.reelPath(lure, root.Position, tackle.progress)
	end
	if state ~= "flying" and state ~= "reeling" and lure.Z < 0 then
		-- Bend the line over the edge of the beach.
		local edge = Vector3.new(lure.X, Config.BeachY + 0.3, 1)
		stretch(tackle.lower, tip, edge)
		stretch(tackle.upper, edge, hook + Vector3.new(0, 1, 0))
	elseif state == "reeling" and hook.Z < 1 then
		local edge = Vector3.new(hook.X, Config.BeachY + 0.3, 1)
		stretch(tackle.lower, tip, edge)
		stretch(tackle.upper, edge, hook + Vector3.new(0, 2, 0))
	else
		stretch(tackle.lower, tip, hook + Vector3.new(0, 1, 0))
		tackle.upper.CFrame = AWAY
	end
	local spin = if state == "flying" then CFrame.Angles(os.clock() * 9, os.clock() * 5, 0) else CFrame.identity
	Models.pose(tackle.sandwich, if state == "reeling" then AWAY else CFrame.new(hook) * spin, still)

	-- Whatever's on the hook goes where the hook goes.
	local caught = actors[tostring(info:GetAttribute("Prey"))]
	if caught and state == "reeling" then
		caught.place = hook
	end
end

local function drawActor(actor: Actor, dt: number)
	actor.bubble.Visible = os.clock() < actor.sayUntil
	if actor.ragdolled then
		return
	end
	local info = actor.info
	local state = info:GetAttribute("State")
	local clock = os.clock() + actor.seed
	local catch = Catches.List[actor.kind]
	local root: CFrame
	local swing: (string) -> CFrame

	if state == "hooked" then
		-- Feet first and flailing.
		local spin = if actor.place.Y < Config.BeachY - 1 then clock * 3 else math.sin(clock * 5) * 0.6
		root = CFrame.new(actor.place + Vector3.new(0, 1.5, 0))
			* CFrame.Angles(0, spin, 0) * CFrame.Angles(math.rad(-70) + math.sin(clock * 9) * 0.25, 0, 0)
		swing = function(limb)
			local offset = #limb * 1.7 + (string.byte(limb) or 0)
			return CFrame.Angles(math.sin(clock * 17 + offset) * 1.3, 0, math.cos(clock * 13 + offset) * 0.8)
		end
	else
		local from, goal = info:GetAttribute("From") :: Vector3, info:GetAttribute("Goal") :: Vector3
		local speed = info:GetAttribute("Speed") :: number
		local elapsed = workspace:GetServerTimeNow() - (info:GetAttribute("Departed") :: number)
		local place = Motion.walk(from, goal, speed, elapsed)
		actor.place = place
		local toGo = goal - place
		local walking = toGo.Magnitude > 0.1 and speed > 0
		if walking then
			local yaw = math.atan2(-toGo.X, -toGo.Z)
			local turn = (yaw - actor.yaw + math.pi) % (2 * math.pi) - math.pi
			actor.yaw += turn * (1 - math.exp(-10 * dt))
		end
		-- Things that can't walk hop instead.
		local hop = if walking and catch.speed == 0 then math.abs(math.sin(clock * 9)) * 2 else 0
		local munch = if state == "bite" then math.sin(clock * 30) * 0.15 else 0
		root = CFrame.new(place + Vector3.new(0, hop, 0)) * CFrame.Angles(0, actor.yaw, 0) * CFrame.Angles(munch, 0, 0)
		local stride = if walking then math.min(speed, 12) else 0
		swing = function(limb)
			if limb == "Head" or limb == "Neck" then
				return CFrame.Angles(if state == "bite" then -0.6 else math.sin(clock * 2) * 0.06, 0, 0)
			end
			local side = if limb == "LeftArm" or limb == "RightLeg" then 1 else -1
			return CFrame.Angles(side * math.sin(clock * (3 + stride * 0.6)) * stride * 0.07, 0, 0)
		end
	end
	Models.pose(actor.built, root, swing)
end

-- The circle that shows where your cast will land.
local marker = stringPart()
marker.Shape = Enum.PartType.Cylinder
marker.Size = Vector3.new(0.3, Config.LureRadius * 2, Config.LureRadius * 2)
marker.Color = YELLOW
marker.Transparency = 0.6

---------------------------------------------------------------- noises when things change

local resultText, resultUntil = "", 0
local HUGE_LINES = { "IT'S PULLING YOU IN!", "IT IS SO STRONG", "WHO'S FISHING WHO?!" }
local hugeLine = 1

local function myCatch(): Catches.Catch?
	local actor = actors[tostring(myLine:GetAttribute("Prey"))]
	return if actor then Catches.List[actor.kind] else nil
end

myLine:GetAttributeChangedSignal("State"):Connect(function()
	local state = myLine:GetAttribute("State")
	local result = myLine:GetAttribute("Result")
	if state == "bite" then
		play("electronicpingshort.wav", 1.6, 1)
	elseif state == "reeling" then
		Action:FireServer("hold", down) -- in case you let go before the server answered
	elseif state == "landed" then
		play("victory.wav")
	elseif state == "idle" and result ~= "" then
		resultText = if result == "snapped" then "SNAP! Let go when it pulls" else "Too slow! It ate your sandwich"
		resultUntil = os.clock() + 2.5
		play(if result == "snapped" then "snap.mp3" else "uuhhh.mp3", 0.8)
	end
end)
myLine:GetAttributeChangedSignal("Phase"):Connect(function()
	local phase = myLine:GetAttribute("Phase")
	if phase == "warn" then
		play("electronicpingshort.wav", 0.7, 0.8)
	elseif phase == "pull" then
		hugeLine = hugeLine % #HUGE_LINES + 1
	end
end)

---------------------------------------------------------------- every frame

local cameraFrame: CFrame? = nil
local function moveCamera(dt: number, state: any, root: BasePart)
	local camera = workspace.CurrentCamera
	local focus: Vector3?, back = nil, Vector3.new(0, 24, 40)
	if charging then
		local spot = aimSpot()
		focus = Vector3.new(spot.X, Config.BeachY, -45 + (spot.Z + 60) * 0.35)
		back = Vector3.new(0, 48, 62)
	elseif state == "flying" or state == "waiting" or state == "lured" or state == "bite" then
		focus = myLine:GetAttribute("Lure") :: Vector3
	elseif state == "reeling" then
		local actor = actors[tostring(myLine:GetAttribute("Prey"))]
		focus = if actor then actor.place else myLine:GetAttribute("Lure") :: Vector3
		back = Vector3.new(0, 14, 40)
	elseif state == "landed" then
		focus = root.Position + Vector3.new(0, 1, -4)
		back = Vector3.new(0, 12, 28)
	end

	if focus then
		local goal = CFrame.lookAt(focus + back, focus)
		local from = cameraFrame or camera.CFrame
		cameraFrame = from:Lerp(goal, 1 - math.exp(-6 * dt))
		camera.CameraType = Enum.CameraType.Scriptable
		local shake = if state == "reeling" and myLine:GetAttribute("Phase") == "pull" then 0.4 else 0
		camera.CFrame = (cameraFrame :: CFrame)
			* CFrame.new((math.random() - 0.5) * shake, (math.random() - 0.5) * shake, 0)
	elseif cameraFrame then
		cameraFrame = nil
		camera.CameraType = Enum.CameraType.Custom
	end

	-- Blue and murky below the surface, clear above it.
	local under = camera.CFrame.Position.Y < Config.WaterY
	Lighting.FogColor = if under then Color3.fromRGB(50, 140, 200) else Color3.fromRGB(190, 225, 245)
	Lighting.FogEnd = if under then 190 else 1200
	local size = math.clamp(math.min(camera.ViewportSize.X / 900, camera.ViewportSize.Y / 640), 0.55, 1.2)
	for _, scale in scales do
		scale.Scale = size
	end
end

local function drawScreen(state: any)
	local text, color, label = "", WHITE, ""
	local pullPhase = myLine:GetAttribute("Phase")
	local catch = myCatch()
	if charging then
		text, label = "Aim with left and right", "LET GO TO CAST"
	elseif state == "idle" then
		text = if os.clock() < resultUntil then resultText else ""
		label = "HOLD TO CAST (" .. buttonName() .. ")"
	elseif state == "flying" or state == "waiting" then
		label = "Waiting for a bite..."
	elseif state == "lured" then
		text, label = "Something's coming...", "Wait for it..."
	elseif state == "bite" then
		text, color, label = "BITE!!!", YELLOW, "HOOK IT! (" .. buttonName() .. ")"
	elseif state == "reeling" then
		label = if down then "REELING..." else "HOLD TO REEL"
		if pullPhase == "warn" then
			text, color = "It's about to pull...", YELLOW
		elseif pullPhase == "pull" then
			text, color, label = if catch and catch.huge then HUGE_LINES[hugeLine] else "LET GO!", RED, "LET GO!"
		end
	end
	message.Text = text
	message.TextColor3 = color
	button.Visible = state ~= "landed"
	button.Text = label
	button.BackgroundColor3 = if label == "LET GO!" then RED elseif down then Color3.fromRGB(200, 165, 30) else YELLOW

	panel.Visible = state == "reeling"
	if state == "reeling" then
		local tension = (myLine:GetAttribute("Tension") or 0) :: number
		tensionFill.Size = UDim2.fromScale(math.clamp(tension, 0, 1), 1)
		tensionFill.BackgroundColor3 = GREEN:Lerp(RED, math.clamp(tension * 1.2 - 0.2, 0, 1))
		tensionLabel.Text = if tension > 0.75 then "LINE: ABOUT TO SNAP" else "LINE"
		progressFill.Size = UDim2.fromScale((myLine:GetAttribute("Progress") or 0) :: number, 1)
		progressLabel.Text = if catch then "REELING IN: " .. string.upper(catch.name) else ""
	end
	card.Visible = state == "landed"
	if state == "landed" and catch then
		card.Text = `YOU CAUGHT:\n{string.upper(catch.name)}\n{catch.rarity}  -  catch #{player:GetAttribute("Caught") or 1}`
		card.BorderColor3 = Catches.Rarities[catch.rarity].color
	end
end

RunService:BindToRenderStep("Fishing", Enum.RenderPriority.Camera.Value + 1, function(dt)
	local root = rootOf(player)
	local character = player.Character
	local humanoid = character and character:FindFirstChildOfClass("Humanoid")
	local camera = workspace.CurrentCamera
	if not root or not humanoid or not camera then
		charging = false
		return
	end
	local state: any = myLine:GetAttribute("State")

	-- Stand still while aiming, so left and right slide the marker instead.
	humanoid.WalkSpeed = if charging then 0 elseif state == "reeling" then 8 else 18
	humanoid.JumpHeight = if charging then 0 else 12
	if charging then
		local limit = Config.HalfWidth - 5
		aimX = math.clamp(aimX + humanoid.MoveDirection.X * Config.SteerSpeed * dt,
			math.max(root.Position.X - Config.SteerRange, -limit), math.min(root.Position.X + Config.SteerRange, limit))
		marker.CFrame = CFrame.new(aimSpot() + Vector3.new(0, 0.2, 0)) * CFrame.Angles(0, 0, math.pi / 2)
	else
		marker.CFrame = AWAY
	end

	-- Huge catches drag you towards the beach if you keep holding on.
	local catch = myCatch()
	if state == "reeling" and catch and catch.huge and down and myLine:GetAttribute("Phase") == "pull" then
		local actor = actors[tostring(myLine:GetAttribute("Prey"))]
		if actor then
			local pull = actor.place - root.Position
			if pull.Magnitude > 8 then
				root.AssemblyLinearVelocity = pull.Unit * Config.YankSpeed + Vector3.new(0, 12, 0)
			end
		end
	end

	for _, info in lineFolder:GetChildren() do
		drawLine(info, dt)
	end
	for _, actor in actors do
		drawActor(actor, dt)
	end
	moveCamera(dt, state, root)
	drawScreen(state)
end)
