-- Loads and saves each player's coins, rod, collection and reef.
local DataStoreService = game:GetService("DataStoreService")
local Catches = require(game:GetService("ReplicatedStorage"):WaitForChild("Shared").Catches)
local Config = require(game:GetService("ReplicatedStorage"):WaitForChild("Shared").Config)

export type Profile = {
	coins: number,
	rod: number, -- 1 = starter, 2 = Big Rod
	caught: { [string]: boolean }, -- every kind ever caught
	reef: { [string]: number }, -- how many of each kind are kept
	canSave: boolean,
}

local Data = {}

local opened, store = pcall(function()
	return DataStoreService:GetDataStore("FishGoHumaning_v1")
end)

local function try(action: () -> any): (boolean, any)
	local ok, result
	for attempt = 1, 3 do
		ok, result = pcall(action)
		if ok then
			return true, result
		end
		if attempt < 3 then
			task.wait(attempt)
		end
	end
	return false, result
end

local function whole(value: any, most: number): number
	if type(value) ~= "number" or value ~= value then
		return 0
	end
	return math.clamp(math.floor(value), 0, most)
end

function Data.load(userId: number): Profile
	local profile: Profile = { coins = 0, rod = 1, caught = {}, reef = {}, canSave = false }
	if not opened then
		return profile
	end
	local ok, saved = try(function()
		return (store :: any):GetAsync("player_" .. userId)
	end)
	if not ok then
		-- Never save after a failed load, or an empty profile could replace a real one.
		warn("Couldn't load saved progress: " .. tostring(saved))
		return profile
	end
	profile.canSave = true
	if type(saved) == "table" then
		profile.coins = whole(saved.coins, 1e9)
		profile.rod = math.clamp(whole(saved.rod, 2), 1, 2)
		local room = Config.ReefMax
		for _, kind in Catches.Order do
			if type(saved.caught) == "table" and saved.caught[kind] == true then
				profile.caught[kind] = true
			end
			local kept = whole(if type(saved.reef) == "table" then saved.reef[kind] else 0, room)
			if kept > 0 then
				profile.reef[kind] = kept
				room -= kept
			end
		end
	end
	return profile
end

function Data.save(userId: number, profile: Profile): boolean
	if not opened or not profile.canSave then
		return false
	end
	local copy = {
		coins = profile.coins, rod = profile.rod,
		caught = table.clone(profile.caught), reef = table.clone(profile.reef),
	}
	local ok, problem = try(function()
		return (store :: any):SetAsync("player_" .. userId, copy)
	end)
	if not ok then
		warn("Couldn't save progress: " .. tostring(problem))
	end
	return ok
end

return Data
