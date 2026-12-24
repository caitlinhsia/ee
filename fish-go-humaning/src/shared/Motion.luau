-- Where things are. The server and every client use the same maths, so the server
-- only has to say "walking from here to there since this time" and it all lines up.
local Config = require(script.Parent.Config)

local Motion = {}

function Motion.walk(from: Vector3, goal: Vector3, speed: number, elapsed: number): Vector3
	local offset = goal - from
	local distance = offset.Magnitude
	if distance < 0.01 then
		return goal
	end
	return from + offset * math.clamp(speed * elapsed / distance, 0, 1)
end

-- The route of a hooked catch: along the sand, over the edge, down to the fish.
function Motion.reelPath(start: Vector3, fish: Vector3, progress: number): Vector3
	local edge = Vector3.new(start.X, Config.BeachY, 4)
	local finish = Vector3.new(fish.X, math.max(fish.Y - 3, 0), fish.Z - 6)
	local sand, drop = (edge - start).Magnitude, (finish - edge).Magnitude
	local travelled = progress * (sand + drop)
	if travelled < sand then
		return start:Lerp(edge, travelled / sand)
	end
	return edge:Lerp(finish, (travelled - sand) / math.max(drop, 0.01))
end

-- The sandwich's flight up out of the sea.
function Motion.castPath(from: Vector3, to: Vector3, alpha: number): Vector3
	local flat = from:Lerp(to, alpha)
	local peak = math.max(to.Y - from.Y, 0) * 0.5 + 15
	return flat + Vector3.new(0, 4 * peak * alpha * (1 - alpha), 0)
end

return Motion
