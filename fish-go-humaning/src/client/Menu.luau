-- The goal, your coins, the keep/sell choice, and the "My Catches" inventory.
local GuiService = game:GetService("GuiService")
local Players = game:GetService("Players")
local Shared = game:GetService("ReplicatedStorage"):WaitForChild("Shared")
local Catches = require(Shared:WaitForChild("Catches"))
local Config = require(Shared:WaitForChild("Config"))
local Action = game:GetService("ReplicatedStorage"):WaitForChild("Action") :: RemoteEvent
local player = Players.LocalPlayer

local INK = Color3.fromRGB(27, 42, 53)
local WHITE = Color3.fromRGB(242, 243, 243)
local GREEN = Color3.fromRGB(75, 151, 75)
local BLUE = Color3.fromRGB(13, 105, 172)
local GREY = Color3.fromRGB(120, 130, 140)
local YELLOW = Color3.fromRGB(245, 205, 48)

local Menu = { scales = {} :: { UIScale } }

local function number(name: string): number
	return (player:GetAttribute(name) or 0) :: number
end

-- What to do next, so there's always a reason to cast again.
local function nextStep(): string
	local found = number("Found")
	if found >= #Catches.Order then
		return "You caught EVERYTHING. The land fears you."
	elseif found == 0 then
		return "Cast at the beach and catch something!"
	elseif number("Rod") < 2 then
		if number("Coins") >= Config.RodPrice then
			return "You can afford the BIG ROD! Open My Catches"
		end
		return `Sell catches: {number("Coins")}/{Config.RodPrice} coins for the Big Rod`
	elseif not player:GetAttribute("FoundBus") then
		return "There's a school bus at the back of the beach..."
	elseif not player:GetAttribute("FoundHouse") then
		return "Final boss: the ENTIRE HOUSE at the back of the beach"
	end
	return `Only {#Catches.Order - found} left to find!`
end

function Menu.create(gui: ScreenGui, box: (string, Instance, UDim2, UDim2, Color3) -> any)
	local function shrink(item: Instance)
		local scale = Instance.new("UIScale")
		scale.Parent = item
		table.insert(Menu.scales, scale)
	end
	local function corner(item: any, x: number)
		item.AnchorPoint = Vector2.new(x, 0)
		shrink(item)
	end

	-- Goal, top left
	local goal = box("TextLabel", gui, UDim2.fromOffset(330, 84), UDim2.new(0, 10, 0, 10), INK)
	corner(goal, 0)
	goal.TextSize = 18
	goal.TextWrapped = true
	goal.BackgroundTransparency = 0.15

	-- Inventory button, top right
	local open = box("TextButton", gui, UDim2.fromOffset(190, 50), UDim2.new(1, -10, 0, 10), BLUE)
	corner(open, 1)
	open.TextSize = 22

	-- Keep or sell, shown after a catch
	local choice = box("Frame", gui, UDim2.fromOffset(460, 60), UDim2.new(0.5, 0, 0, 260), INK)
	choice.BackgroundTransparency = 1
	choice.BorderSizePixel = 0
	shrink(choice)
	local keep = box("TextButton", choice, UDim2.fromOffset(222, 56), UDim2.fromOffset(111, 0), GREEN)
	local sell = box("TextButton", choice, UDim2.fromOffset(222, 56), UDim2.fromOffset(349, 0), YELLOW)
	sell.TextColor3 = INK
	keep.TextSize, sell.TextSize = 20, 20
	keep.Activated:Connect(function()
		Action:FireServer("keep")
	end)
	sell.Activated:Connect(function()
		Action:FireServer("sell")
	end)

	-- The inventory itself
	local panel = box("Frame", gui, UDim2.fromOffset(700, 500), UDim2.fromScale(0.5, 0.5), INK)
	panel.AnchorPoint = Vector2.new(0.5, 0.5)
	panel.Active = true
	panel.Visible = false
	panel.ZIndex = 10
	shrink(panel)
	local title = box("TextLabel", panel, UDim2.fromOffset(560, 40), UDim2.new(0.5, -40, 0, 8), INK)
	title.BorderSizePixel = 0
	local close = box("TextButton", panel, UDim2.fromOffset(44, 40), UDim2.new(1, -32, 0, 8), Color3.fromRGB(196, 40, 28))
	close.Text = "X"
	local rod = box("TextButton", panel, UDim2.fromOffset(676, 46), UDim2.new(0.5, 0, 0, 56), GREEN)
	rod.TextSize = 20
	rod.Activated:Connect(function()
		Action:FireServer("buyRod")
	end)

	local cells: { [string]: { name: any, sell: any } } = {}
	for i, kind in Catches.Order do
		local column, row = (i - 1) % 5, (i - 1) // 5
		local cell = box("TextLabel", panel, UDim2.fromOffset(128, 116), UDim2.fromOffset(76 + column * 137, 114 + row * 126), WHITE)
		cell.TextSize = 17
		cell.TextWrapped = true
		cell.TextYAlignment = Enum.TextYAlignment.Top
		cell.TextColor3 = INK
		cell.BorderColor3 = Catches.Rarities[Catches.List[kind].rarity].color
		local button = box("TextButton", cell, UDim2.fromOffset(116, 32), UDim2.new(0.5, 0, 1, -38), YELLOW)
		button.TextSize = 17
		button.TextColor3 = INK
		button.Activated:Connect(function()
			Action:FireServer("sellKept", kind)
		end)
		cells[kind] = { name = cell, sell = button }
	end

	function Menu.isOpen(): boolean
		return panel.Visible
	end

	function Menu.toggle()
		panel.Visible = not panel.Visible
		-- Gives controllers something to start from.
		GuiService.SelectedObject = if panel.Visible and Menu.gamepad then close else nil
	end
	open.Activated:Connect(Menu.toggle)
	close.Activated:Connect(Menu.toggle)

	function Menu.refresh()
		local found, coins = number("Found"), number("Coins")
		goal.Text = `GOAL: CATCH ALL {#Catches.Order}   ({found}/{#Catches.Order})\nCoins: {coins}\n{nextStep()}`
		open.Text = `My Catches ({number("Kept")})`
		title.TextSize = 22
		title.Text = if player:GetAttribute("Saving") == false then "Saving is off until this game is published" else `Found {found}/{#Catches.Order}    Reef {number("Kept")}/{Config.ReefMax}    Coins {coins}`
		if number("Rod") >= 2 then
			rod.Text, rod.BackgroundColor3 = "BIG ROD: yours! Reaches the back of the beach", GREY
		else
			rod.Text = `BUY THE BIG ROD for {Config.RodPrice} coins: casts further, snaps less`
			rod.BackgroundColor3 = if coins >= Config.RodPrice then GREEN else GREY
		end
		for kind, cell in cells do
			local catch, kept = Catches.List[kind], number("Kept" .. kind)
			local known = player:GetAttribute("Found" .. kind) == true
			cell.name.Text = if known then `{catch.name}\n{catch.rarity}\n{if kept > 0 then "In reef: " .. kept else "Not in reef"}`
				else `???\n{catch.rarity}`
			cell.name.BackgroundColor3 = if known then WHITE else GREY
			cell.sell.Visible = kept > 0
			cell.sell.Text = `Sell 1 (+{catch.value})`
		end
	end

	-- catch: what's being decided on, or nil to hide the buttons. keys: button hints.
	function Menu.showChoice(catch: Catches.Catch?, keepKey: string, sellKey: string)
		choice.Visible = catch ~= nil and not panel.Visible
		if catch then
			local full = number("Kept") >= Config.ReefMax
			keep.Text = if full then "REEF IS FULL" else `KEEP IT{keepKey}`
			keep.BackgroundColor3 = if full then GREY else GREEN
			sell.Text = `SELL +{catch.value}{sellKey}`
		end
	end

	player.AttributeChanged:Connect(Menu.refresh)
	Menu.refresh()
end

Menu.gamepad = false
Menu.isOpen = function(): boolean
	return false
end
Menu.toggle = function() end
Menu.refresh = function() end
Menu.showChoice = function(_catch: Catches.Catch?, _keepKey: string, _sellKey: string) end

return Menu
