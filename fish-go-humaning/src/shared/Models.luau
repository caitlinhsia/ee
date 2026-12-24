-- Blocky placeholder models. Offsets are measured from the ground under the middle
-- of the model, and models face -z.
-- limb: parts sharing a limb name move together, hinged at `joint` (from the first one).
local Models = {}

local function rgb(r: number, g: number, b: number): Color3
	return Color3.fromRGB(r, g, b)
end
local function v(x: number, y: number, z: number): Vector3
	return Vector3.new(x, y, z)
end

local SKIN, INK, WHITE = rgb(245, 205, 48), rgb(27, 42, 53), rgb(242, 243, 243)

type Piece = {
	size: Vector3, at: Vector3, color: Color3,
	limb: string?, joint: Vector3?, studs: boolean?, tilt: number?,
}

local function person(shirt: Color3, trousers: Color3, skin: Color3, extras: { Piece }?): { Piece }
	local pieces: { Piece } = {
		{ size = v(2, 2, 1), at = v(0, 3, 0), color = shirt },
		{ size = v(1.2, 1.2, 1.2), at = v(0, 4.6, 0), color = skin, limb = "Head", joint = v(0, 4, 0), studs = true },
		{ size = v(0.2, 0.3, 0.1), at = v(-0.25, 4.75, -0.62), color = INK, limb = "Head" },
		{ size = v(0.2, 0.3, 0.1), at = v(0.25, 4.75, -0.62), color = INK, limb = "Head" },
		{ size = v(0.5, 0.15, 0.1), at = v(0, 4.35, -0.62), color = INK, limb = "Head" },
		{ size = v(1, 2, 1), at = v(-1.5, 3, 0), color = skin, limb = "LeftArm", joint = v(-1.5, 3.9, 0) },
		{ size = v(1, 2, 1), at = v(1.5, 3, 0), color = skin, limb = "RightArm", joint = v(1.5, 3.9, 0) },
		{ size = v(1, 2, 1), at = v(-0.5, 1, 0), color = trousers, limb = "LeftLeg", joint = v(-0.5, 2, 0) },
		{ size = v(1, 2, 1), at = v(0.5, 1, 0), color = trousers, limb = "RightLeg", joint = v(0.5, 2, 0) },
	}
	for _, extra in extras or {} do
		table.insert(pieces, extra)
	end
	return pieces
end

local PINK = rgb(255, 120, 170)

Models.List = {
	Flamingo = {
		{ size = v(1.6, 1.5, 2.4), at = v(0, 3.2, 0), color = PINK, studs = true },
		{ size = v(0.5, 2.2, 0.5), at = v(0, 4.8, -1.1), color = PINK, limb = "Neck", joint = v(0, 3.8, -1.1) },
		{ size = v(0.8, 0.7, 1), at = v(0, 6, -1.3), color = PINK, limb = "Neck" },
		{ size = v(0.4, 0.4, 0.7), at = v(0, 5.8, -2.1), color = INK, limb = "Neck" },
		{ size = v(0.2, 2.5, 0.2), at = v(-0.4, 1.25, 0), color = rgb(163, 162, 165), limb = "LeftLeg", joint = v(-0.4, 2.5, 0) },
		{ size = v(0.2, 2.5, 0.2), at = v(0.4, 1.25, 0), color = rgb(163, 162, 165), limb = "RightLeg", joint = v(0.4, 2.5, 0) },
	},
	Sunbather = person(rgb(235, 90, 80), rgb(0, 143, 156), rgb(235, 90, 80), {
		{ size = v(1.3, 0.35, 0.2), at = v(0, 4.75, -0.75), color = INK, limb = "Head" }, -- sunglasses
		{ size = v(2.02, 0.4, 1.02), at = v(0, 2.2, 0), color = WHITE }, -- tan line
	}),
	Mailman = person(rgb(13, 105, 172), rgb(27, 42, 53), SKIN, {
		{ size = v(1.4, 0.5, 1.4), at = v(0, 5.4, 0), color = rgb(13, 105, 172), limb = "Head" },
		{ size = v(1.4, 0.15, 0.7), at = v(0, 5.2, -0.9), color = INK, limb = "Head" },
		{ size = v(1.6, 1.4, 0.8), at = v(0, 2.6, 0.9), color = rgb(105, 64, 40) }, -- mail bag
		{ size = v(1, 0.7, 0.1), at = v(0, 3.5, 0.9), color = WHITE },
	}),
	Cow = {
		{ size = v(5, 5, 9), at = v(0, 5.5, 0), color = WHITE, studs = true },
		{ size = v(5.1, 2.5, 3), at = v(0, 6, 2), color = INK },
		{ size = v(5.1, 2, 2), at = v(0, 4.8, -2.4), color = INK },
		{ size = v(1.6, 0.8, 1.6), at = v(0, 2.7, 2.5), color = PINK },
		{ size = v(3, 3, 3), at = v(0, 8, -5.8), color = WHITE, limb = "Head", joint = v(0, 7.5, -4.4) },
		{ size = v(2.4, 1.3, 1), at = v(0, 7.2, -7.6), color = PINK, limb = "Head" },
		{ size = v(0.5, 0.7, 0.1), at = v(-0.8, 8.6, -7.32), color = INK, limb = "Head" },
		{ size = v(0.5, 0.7, 0.1), at = v(0.8, 8.6, -7.32), color = INK, limb = "Head" },
		{ size = v(0.5, 1.2, 0.5), at = v(-1.2, 10, -5.8), color = SKIN, limb = "Head" },
		{ size = v(0.5, 1.2, 0.5), at = v(1.2, 10, -5.8), color = SKIN, limb = "Head" },
		{ size = v(1.3, 3, 1.3), at = v(-1.7, 1.5, -3.5), color = WHITE, limb = "LeftArm", joint = v(-1.7, 3, -3.5) },
		{ size = v(1.3, 3, 1.3), at = v(1.7, 1.5, -3.5), color = WHITE, limb = "RightArm", joint = v(1.7, 3, -3.5) },
		{ size = v(1.3, 3, 1.3), at = v(-1.7, 1.5, 3.5), color = WHITE, limb = "LeftLeg", joint = v(-1.7, 3, 3.5) },
		{ size = v(1.3, 3, 1.3), at = v(1.7, 1.5, 3.5), color = WHITE, limb = "RightLeg", joint = v(1.7, 3, 3.5) },
		{ size = v(0.4, 3, 0.4), at = v(0, 5.8, 4.8), color = INK, limb = "Tail", joint = v(0, 7.2, 4.8) },
	},
	Cone = {
		{ size = v(2.6, 0.4, 2.6), at = v(0, 0.2, 0), color = rgb(255, 110, 30) },
		{ size = v(1.8, 1.2, 1.8), at = v(0, 1, 0), color = rgb(255, 110, 30) },
		{ size = v(1.3, 0.8, 1.3), at = v(0, 2, 0), color = WHITE },
		{ size = v(0.8, 1.1, 0.8), at = v(0, 2.9, 0), color = rgb(255, 110, 30), studs = true },
	},
	Seagull = {
		{ size = v(1.3, 1.3, 2.4), at = v(0, 1.6, 0), color = WHITE, studs = true },
		{ size = v(1, 1, 1), at = v(0, 2.6, -1.3), color = WHITE, limb = "Head", joint = v(0, 2.1, -1) },
		{ size = v(0.4, 0.3, 0.9), at = v(0, 2.5, -2.2), color = rgb(255, 150, 30), limb = "Head" },
		{ size = v(1.05, 0.25, 0.25), at = v(0, 2.8, -1.6), color = INK, limb = "Head" },
		{ size = v(2.2, 0.25, 1.3), at = v(-1.7, 2, 0), color = rgb(163, 162, 165), limb = "LeftWing", joint = v(-0.6, 2, 0) },
		{ size = v(2.2, 0.25, 1.3), at = v(1.7, 2, 0), color = rgb(163, 162, 165), limb = "RightWing", joint = v(0.6, 2, 0) },
		{ size = v(0.2, 1, 0.2), at = v(-0.3, 0.5, 0), color = rgb(255, 150, 30), limb = "LeftLeg", joint = v(-0.3, 1, 0) },
		{ size = v(0.2, 1, 0.2), at = v(0.3, 0.5, 0), color = rgb(255, 150, 30), limb = "RightLeg", joint = v(0.3, 1, 0) },
	},
	Dog = {
		{ size = v(1.6, 1.6, 3.4), at = v(0, 2.2, 0), color = rgb(170, 110, 60), studs = true },
		{ size = v(1.7, 1.7, 0.5), at = v(0, 2.2, -1.2), color = rgb(196, 40, 28) },
		{ size = v(1.5, 1.4, 1.4), at = v(0, 3.6, -2), color = rgb(170, 110, 60), limb = "Head", joint = v(0, 3, -1.5) },
		{ size = v(0.8, 0.6, 0.8), at = v(0, 3.3, -3), color = rgb(215, 160, 100), limb = "Head" },
		{ size = v(0.4, 0.3, 0.2), at = v(0, 3.6, -3.45), color = INK, limb = "Head" },
		{ size = v(0.3, 1.1, 0.8), at = v(-0.9, 3.6, -1.9), color = rgb(105, 64, 40), limb = "Head" },
		{ size = v(0.3, 1.1, 0.8), at = v(0.9, 3.6, -1.9), color = rgb(105, 64, 40), limb = "Head" },
		{ size = v(0.5, 1.4, 0.5), at = v(-0.5, 0.7, -1.2), color = rgb(170, 110, 60), limb = "LeftArm", joint = v(-0.5, 1.4, -1.2) },
		{ size = v(0.5, 1.4, 0.5), at = v(0.5, 0.7, -1.2), color = rgb(170, 110, 60), limb = "RightArm", joint = v(0.5, 1.4, -1.2) },
		{ size = v(0.5, 1.4, 0.5), at = v(-0.5, 0.7, 1.2), color = rgb(170, 110, 60), limb = "LeftLeg", joint = v(-0.5, 1.4, 1.2) },
		{ size = v(0.5, 1.4, 0.5), at = v(0.5, 0.7, 1.2), color = rgb(170, 110, 60), limb = "RightLeg", joint = v(0.5, 1.4, 1.2) },
		{ size = v(0.4, 1.4, 0.4), at = v(0, 3.4, 1.8), color = rgb(105, 64, 40), limb = "Tail", joint = v(0, 2.8, 1.8) },
	},
	Lifeguard = person(rgb(196, 40, 28), rgb(196, 40, 28), rgb(204, 142, 105), {
		{ size = v(0.4, 1.3, 0.1), at = v(0, 3, -0.55), color = WHITE },
		{ size = v(1.3, 0.4, 0.1), at = v(0, 3, -0.55), color = WHITE },
		{ size = v(1.4, 0.4, 1.4), at = v(0, 5.3, 0), color = rgb(245, 205, 48), limb = "Head" },
		{ size = v(3, 0.8, 0.8), at = v(1.5, 2, -0.8), color = rgb(255, 110, 30), limb = "RightArm" },
	}),
	Grandma = person(rgb(170, 110, 200), rgb(120, 80, 150), rgb(234, 184, 146), {
		{ size = v(1.5, 0.7, 1.5), at = v(0, 5.4, 0.1), color = rgb(225, 225, 230), limb = "Head" },
		{ size = v(0.8, 0.8, 0.8), at = v(0, 5.9, 0.5), color = rgb(225, 225, 230), limb = "Head" },
		{ size = v(1.25, 0.15, 0.15), at = v(0, 4.75, -0.7), color = INK, limb = "Head" },
		{ size = v(2.4, 1.2, 1.4), at = v(0, 1.8, 0), color = rgb(170, 110, 200) },
		{ size = v(1.2, 1.2, 0.7), at = v(1.6, 1.5, -0.2), color = rgb(196, 40, 28), limb = "RightArm" }, -- handbag
	}),
	IceCream = {
		{ size = v(3, 3, 5), at = v(0, 2.8, 0), color = WHITE, studs = true },
		{ size = v(3.1, 0.8, 5.1), at = v(0, 2, 0), color = PINK },
		{ size = v(0.3, 4, 0.3), at = v(0, 6, 0), color = rgb(163, 162, 165) },
		{ size = v(5, 0.5, 5), at = v(0, 8, 0), color = PINK, studs = true },
		{ size = v(0.4, 1.6, 1.6), at = v(-1.5, 0.8, 1.4), color = INK },
		{ size = v(0.4, 1.6, 1.6), at = v(1.5, 0.8, 1.4), color = INK },
		{ size = v(0.4, 1.6, 1.6), at = v(-1.5, 0.8, -1.4), color = INK },
		{ size = v(0.4, 1.6, 1.6), at = v(1.5, 0.8, -1.4), color = INK },
		{ size = v(0.8, 1, 0.8), at = v(0, 4.8, -1.6), color = rgb(215, 160, 90) },
		{ size = v(1.1, 0.9, 1.1), at = v(0, 5.7, -1.6), color = rgb(255, 200, 220) },
	},
	Businessman = person(rgb(60, 65, 75), rgb(45, 48, 56), rgb(234, 184, 146), {
		{ size = v(0.4, 1.5, 0.1), at = v(0, 3.2, -0.55), color = rgb(196, 40, 28) },
		{ size = v(1.3, 0.35, 1.3), at = v(0, 5.3, 0), color = rgb(105, 64, 40), limb = "Head" },
		{ size = v(0.4, 1.1, 1.7), at = v(1.6, 1.5, 0), color = rgb(105, 64, 40), limb = "RightArm" },
	}),
	Fisherman = person(rgb(120, 130, 80), rgb(80, 85, 55), rgb(234, 184, 146), {
		{ size = v(2.2, 0.2, 2.2), at = v(0, 5.3, 0), color = rgb(160, 150, 90), limb = "Head" },
		{ size = v(1.3, 0.7, 1.3), at = v(0, 5.7, 0), color = rgb(160, 150, 90), limb = "Head" },
		{ size = v(1.1, 0.8, 0.3), at = v(0, 4.1, -0.7), color = rgb(225, 225, 230), limb = "Head" }, -- beard
		{ size = v(0.2, 0.2, 5), at = v(1.5, 2.2, -2.5), color = rgb(105, 64, 40), limb = "RightArm" }, -- his own rod
	}),
	Potty = {
		{ size = v(3.6, 7, 3.6), at = v(0, 3.5, 0), color = rgb(0, 143, 156) },
		{ size = v(4, 0.6, 4), at = v(0, 7.3, 0), color = WHITE, studs = true },
		{ size = v(2.4, 5.6, 0.2), at = v(0, 3.2, -1.85), color = rgb(110, 200, 210), limb = "Door", joint = v(-1.2, 3.2, -1.85) },
		{ size = v(0.3, 0.6, 0.2), at = v(0.8, 3.2, -2), color = INK, limb = "Door" },
		{ size = v(1.2, 0.5, 0.1), at = v(0, 5, -2), color = WHITE, limb = "Door" },
	},
	Bus = {
		{ size = v(6, 5.5, 16), at = v(0, 4.5, 0), color = rgb(255, 176, 0), studs = true },
		{ size = v(5.6, 3, 3), at = v(0, 3.2, -9.4), color = rgb(255, 176, 0) },
		{ size = v(6.1, 1.8, 13), at = v(0, 5.6, 0.6), color = rgb(150, 210, 240) },
		{ size = v(6.15, 0.4, 16.05), at = v(0, 3.8, 0), color = INK },
		{ size = v(5, 2, 0.2), at = v(0, 5.8, -8.05), color = rgb(150, 210, 240) },
		{ size = v(1, 1, 0.3), at = v(-1.8, 3.2, -10.95), color = WHITE },
		{ size = v(1, 1, 0.3), at = v(1.8, 3.2, -10.95), color = WHITE },
		{ size = v(0.8, 2.4, 2.4), at = v(-2.9, 1.2, -5), color = INK },
		{ size = v(0.8, 2.4, 2.4), at = v(2.9, 1.2, -5), color = INK },
		{ size = v(0.8, 2.4, 2.4), at = v(-2.9, 1.2, 5), color = INK },
		{ size = v(0.8, 2.4, 2.4), at = v(2.9, 1.2, 5), color = INK },
		{ size = v(0.2, 1.8, 1.8), at = v(-3.6, 4, -4), color = rgb(196, 40, 28), limb = "Stop", joint = v(-3.1, 4, -3) },
	},
	House = {
		{ size = v(13, 8, 11), at = v(0, 4, 0), color = rgb(234, 205, 160) },
		{ size = v(14.5, 1.6, 12.5), at = v(0, 8.8, 0), color = rgb(196, 40, 28) },
		{ size = v(10.5, 1.6, 12.5), at = v(0, 10.4, 0), color = rgb(196, 40, 28) },
		{ size = v(6.5, 1.6, 12.5), at = v(0, 12, 0), color = rgb(196, 40, 28), studs = true },
		{ size = v(1.6, 4, 1.6), at = v(4, 12.5, 2), color = rgb(150, 80, 60) },
		{ size = v(2.4, 4.6, 0.2), at = v(0, 2.3, -5.6), color = rgb(105, 64, 40), limb = "Door", joint = v(-1.2, 2.3, -5.6) },
		{ size = v(0.3, 0.3, 0.3), at = v(0.8, 2.3, -5.8), color = rgb(245, 205, 48), limb = "Door" },
		{ size = v(2.4, 2.4, 0.2), at = v(-4, 5, -5.6), color = rgb(150, 210, 240) },
		{ size = v(2.4, 2.4, 0.2), at = v(4, 5, -5.6), color = rgb(150, 210, 240) },
		{ size = v(1, 1, 0.1), at = v(-4, 5, -5.75), color = INK }, -- the windows look back
		{ size = v(1, 1, 0.1), at = v(4, 5, -5.75), color = INK },
	},
	Sandwich = {
		{ size = v(3, 0.8, 3), at = v(0, 0.4, 0), color = rgb(215, 160, 90) },
		{ size = v(3.4, 0.3, 3.4), at = v(0, 0.95, 0), color = rgb(75, 180, 75) },
		{ size = v(3.2, 0.4, 3.2), at = v(0, 1.3, 0), color = rgb(196, 40, 28) },
		{ size = v(3, 0.8, 3), at = v(0, 1.9, 0), color = rgb(215, 160, 90), studs = true },
	},
	-- The player. Goes over the top half of the body, so the human legs stick out.
	Fish = {
		{ size = v(2.6, 3.2, 4.4), at = v(0, 3.8, 0), color = rgb(255, 128, 40), studs = true },
		{ size = v(2.7, 3.25, 0.7), at = v(0, 3.8, 0.6), color = WHITE },
		{ size = v(0.6, 3.4, 1.8), at = v(0, 4, 3), color = rgb(255, 170, 60) },
		{ size = v(0.5, 1.4, 2.2), at = v(0, 6, 0.3), color = rgb(255, 170, 60) },
		{ size = v(0.4, 1.3, 1.4), at = v(-1.6, 3.4, 0), color = rgb(255, 170, 60), tilt = 20 },
		{ size = v(0.4, 1.3, 1.4), at = v(1.6, 3.4, 0), color = rgb(255, 170, 60), tilt = -20 },
		{ size = v(0.3, 1.1, 1.1), at = v(-1.4, 4.5, -1.4), color = WHITE },
		{ size = v(0.3, 1.1, 1.1), at = v(1.4, 4.5, -1.4), color = WHITE },
		{ size = v(0.3, 0.5, 0.5), at = v(-1.5, 4.5, -1.6), color = INK },
		{ size = v(0.3, 0.5, 0.5), at = v(1.5, 4.5, -1.6), color = INK },
		{ size = v(1.4, 0.4, 0.4), at = v(0, 3, -2.3), color = rgb(196, 40, 28) },
	},
} :: { [string]: { Piece } }

export type Limb = { joint: Vector3, parts: { BasePart } }
export type Built = {
	model: Model,
	body: BasePart,
	loose: { BasePart }, -- parts that aren't in a limb, body first
	limbs: { [string]: Limb },
	offsets: { [BasePart]: CFrame },
}

function Models.build(kind: string): Built
	local model = Instance.new("Model")
	model.Name = kind
	local loose: { BasePart }, limbs: { [string]: Limb }, offsets = {}, {}, {}

	local function add(size: Vector3, offset: CFrame, color: Color3, limbName: string?, joint: Vector3?): Part
		local p = Instance.new("Part")
		p.Anchored = true
		p.CanCollide = false
		p.CanTouch = false
		p.CanQuery = false
		p.Size = size
		p.Color = color
		p.Material = Enum.Material.Plastic
		p.TopSurface = Enum.SurfaceType.Smooth
		p.BottomSurface = Enum.SurfaceType.Smooth
		p.CFrame = offset
		p.Parent = model
		offsets[p] = offset
		if limbName then
			local limb = limbs[limbName] or { joint = joint or offset.Position, parts = {} }
			limbs[limbName] = limb
			table.insert(limb.parts, p)
		else
			table.insert(loose, p)
		end
		return p
	end

	for _, piece in Models.List[kind] do
		add(piece.size, CFrame.new(piece.at) * CFrame.Angles(0, 0, math.rad(piece.tilt or 0)),
			piece.color, piece.limb, piece.joint)
		if piece.studs then
			local columns, rows = math.max(1, math.floor(piece.size.X)), math.max(1, math.floor(piece.size.Z))
			for column = 1, columns do
				for row = 1, rows do
					local at = piece.at + v(
						(column - 0.5 - columns / 2) * piece.size.X / columns,
						piece.size.Y / 2 + 0.08,
						(row - 0.5 - rows / 2) * piece.size.Z / rows
					)
					local stud = add(v(0.2, 0.55, 0.55), CFrame.new(at) * CFrame.Angles(0, 0, math.pi / 2),
						piece.color, piece.limb)
					stud.Shape = Enum.PartType.Cylinder
				end
			end
		end
	end

	model.PrimaryPart = loose[1]
	return { model = model, body = loose[1], loose = loose, limbs = limbs, offsets = offsets }
end

-- Puts every part in place. swing says how far each limb is bent.
-- Pass parts and frames to collect the moves for workspace:BulkMoveTo, which is much
-- faster than moving parts one at a time.
function Models.pose(built: Built, root: CFrame, swing: (string) -> CFrame, parts: { BasePart }?, frames: { CFrame }?)
	local function put(p: BasePart, frame: CFrame)
		if parts and frames then
			table.insert(parts, p)
			table.insert(frames, frame)
		else
			p.CFrame = frame
		end
	end
	for _, p in built.loose do
		put(p, root * built.offsets[p])
	end
	for name, limb in built.limbs do
		local joint = CFrame.new(limb.joint)
		local bent = root * joint * swing(name) * joint:Inverse()
		for _, p in limb.parts do
			put(p, bent * built.offsets[p])
		end
	end
end

local function weld(a: BasePart, b: BasePart)
	local w = Instance.new("WeldConstraint")
	w.Part0 = a
	w.Part1 = b
	w.Parent = a
end

-- Lets go of the model so physics takes over, with floppy limbs.
function Models.ragdoll(built: Built, push: Vector3)
	for i, p in built.loose do
		if i > 1 then
			weld(built.body, p)
		end
	end
	for _, limb in built.limbs do
		local main = limb.parts[1]
		for i, p in limb.parts do
			if i > 1 then
				weld(main, p)
			end
		end
		local a, b = Instance.new("Attachment"), Instance.new("Attachment")
		a.Position = built.offsets[built.body]:PointToObjectSpace(limb.joint)
		b.Position = built.offsets[main]:PointToObjectSpace(limb.joint)
		a.Parent = built.body
		b.Parent = main
		local socket = Instance.new("BallSocketConstraint")
		socket.LimitsEnabled = true
		socket.UpperAngle = 80
		socket.Attachment0 = a
		socket.Attachment1 = b
		socket.Parent = built.body
		local ignore = Instance.new("NoCollisionConstraint")
		ignore.Part0 = built.body
		ignore.Part1 = main
		ignore.Parent = built.body
		main.CanCollide = true
	end
	built.body.CanCollide = true
	for p in built.offsets do
		p.Anchored = false
	end
	built.body.AssemblyLinearVelocity = push
	built.body.AssemblyAngularVelocity = Vector3.new(4, 2, 5)
end

return Models
