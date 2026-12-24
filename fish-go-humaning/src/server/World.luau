-- Builds the beach, the sea and the sea floor.
local Config = require(game:GetService("ReplicatedStorage"):WaitForChild("Shared").Config)

local World = {}

function World.build()
	local map = Instance.new("Folder")
	map.Name = "Map"

	local function block(size: Vector3, at: Vector3, color: Color3): Part
		local p = Instance.new("Part")
		p.Anchored = true
		p.Size = size
		p.Position = at
		p.Color = color
		p.Material = Enum.Material.Plastic
		p.TopSurface = Enum.SurfaceType.Smooth
		p.BottomSurface = Enum.SurfaceType.Smooth
		p.Parent = map
		return p
	end

	local W, SEA, LAND = Config.HalfWidth * 2, Config.SeaDepth, Config.BeachDepth
	local TOP, WATER = Config.BeachY, Config.WaterY
	local SAND, WET = Color3.fromRGB(245, 222, 150), Color3.fromRGB(200, 180, 125)
	local random = Random.new(7) -- same beach every time

	-- Land: a tall cliff underwater, sand on top, grass at the back.
	block(Vector3.new(W, TOP - 2, LAND), Vector3.new(0, (TOP - 2) / 2, -LAND / 2), WET)
	block(Vector3.new(W, 2, LAND), Vector3.new(0, TOP - 1, -LAND / 2), SAND)
	block(Vector3.new(W + 200, TOP + 2, 120), Vector3.new(0, (TOP + 2) / 2, -LAND - 60), Color3.fromRGB(75, 151, 75))

	-- Sea floor and water.
	block(Vector3.new(W, 4, SEA), Vector3.new(0, -2, SEA / 2), Color3.fromRGB(225, 205, 145))
	local water = block(Vector3.new(W + 200, 1, SEA + 200), Vector3.new(0, WATER - 0.5, SEA / 2 + 100), Color3.fromRGB(60, 160, 220))
	water.Transparency = 0.45
	water.CanCollide = false
	water.CanQuery = false

	-- Beach clutter, kept to the sides and back so nothing walks through it much.
	for i = -5, 5 do
		local x, z = i * 22, -LAND + 6
		block(Vector3.new(2, 14, 2), Vector3.new(x, TOP + 7, z), Color3.fromRGB(105, 64, 40))
		for turn = 0, 1 do
			local leaf = block(Vector3.new(12, 0.6, 3), Vector3.new(x, TOP + 14, z), Color3.fromRGB(40, 127, 71))
			leaf.Orientation = Vector3.new(0, turn * 90, 8)
		end
	end
	for _ = 1, 12 do
		local towel = block(Vector3.new(4, 0.15, 7),
			Vector3.new(random:NextNumber(-100, 100), TOP + 0.07, random:NextNumber(-LAND + 20, -12)),
			Color3.fromHSV(random:NextNumber(), 0.7, 0.95))
		towel.Orientation = Vector3.new(0, random:NextNumber(0, 360), 0)
	end

	-- Coral between the reefs. No collision, so it never gets in the way.
	for i = 0, Config.Plots do
		for _ = 1, 7 do
			local height = random:NextNumber(2, 9)
			local x = (i - Config.Plots / 2) * Config.PlotSpacing + random:NextNumber(-1.5, 1.5)
			local coral = block(Vector3.new(2, height, 2),
				Vector3.new(math.clamp(x, -W / 2 + 2, W / 2 - 2), height / 2, random:NextNumber(Config.ReefFront + 2, 114)),
				Color3.fromHSV(random:NextNumber(), 0.65, 0.95))
			coral.CanCollide = false
			local arm = block(Vector3.new(4, 1.4, 1.4), coral.Position + Vector3.new(0, height * 0.2, 0), coral.Color)
			arm.CanCollide = false
		end
	end

	-- Invisible walls and a lid, so nobody gets dragged out of the sea.
	local function wall(size: Vector3, at: Vector3)
		local w = block(size, at, Color3.new())
		w.Transparency = 1
		w.CanQuery = false
	end
	wall(Vector3.new(4, 60, SEA), Vector3.new(-W / 2 - 2, 30, SEA / 2))
	wall(Vector3.new(4, 60, SEA), Vector3.new(W / 2 + 2, 30, SEA / 2))
	wall(Vector3.new(W, 60, 4), Vector3.new(0, 30, SEA + 2))
	wall(Vector3.new(W, 2, SEA), Vector3.new(0, WATER - 2, SEA / 2))

	local spawnPad = Instance.new("SpawnLocation")
	spawnPad.Anchored = true
	spawnPad.Size = Vector3.new(12, 0.4, 12)
	spawnPad.Position = Vector3.new(0, 0.2, 40)
	spawnPad.Color = Color3.fromRGB(13, 105, 172)
	spawnPad.TopSurface = Enum.SurfaceType.Smooth
	spawnPad.Duration = 0
	spawnPad.Parent = map

	map.Parent = workspace
end

return World
