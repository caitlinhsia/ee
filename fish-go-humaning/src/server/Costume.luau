-- Turns a normal character into a fish with human legs.
local Models = require(game:GetService("ReplicatedStorage"):WaitForChild("Shared").Models)

return function(character: Model)
	local root = character:WaitForChild("HumanoidRootPart") :: BasePart
	local humanoid = character:WaitForChild("Humanoid") :: Humanoid

	local function dress(item: Instance)
		if item:IsA("BodyColors") or item:IsA("Accessory") or item:IsA("Decal") then
			task.defer(item.Destroy, item)
		elseif item:IsA("BasePart") and item ~= root and not item:FindFirstAncestor("Fish") then
			if string.find(item.Name, "Leg") or string.find(item.Name, "Foot") then
				item.Color = Color3.fromRGB(245, 205, 48)
			else
				item.Transparency = 1
			end
		end
	end

	-- How far the feet are below the middle of the body.
	local drop = root.Size.Y / 2 + (if humanoid.RigType == Enum.HumanoidRigType.R6 then 2 else humanoid.HipHeight)
	local fish = Models.build("Fish")
	Models.pose(fish, root.CFrame * CFrame.new(0, -drop, 0), function()
		return CFrame.identity
	end)

	local rod = Instance.new("Part")
	rod.Name = "Rod"
	rod.Size = Vector3.new(0.3, 0.3, 8)
	rod.Color = Color3.fromRGB(105, 64, 40)
	rod.CanCollide = false
	rod.CanQuery = false
	rod.CFrame = root.CFrame * CFrame.new(1.9, 1.5, -2) * CFrame.Angles(math.rad(50), 0, 0) * CFrame.new(0, 0, -3)
	rod.Parent = fish.model
	local tip = Instance.new("Attachment")
	tip.Name = "Tip"
	tip.Position = Vector3.new(0, 0, -4)
	tip.Parent = rod

	for _, p in fish.model:GetChildren() do
		if p:IsA("BasePart") then
			p.Massless = true
			p.Anchored = false
			local weld = Instance.new("WeldConstraint")
			weld.Part0 = root
			weld.Part1 = p
			weld.Parent = p
		end
	end
	fish.model.Parent = character

	for _, item in character:GetDescendants() do
		dress(item)
	end
	character.DescendantAdded:Connect(dress)
end
