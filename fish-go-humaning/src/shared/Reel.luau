-- The reeling rules. Pure maths, run by the server.
--   Hold to reel. Holding raises the tension; letting go lowers it.
--   Now and then the catch pulls. Hold through a pull and the line snaps.
local Reel = {}

Reel.WarnTime = 0.6 -- "it's about to pull!" shows for this long first

export type State = {
	progress: number, -- 0 = still on the beach, 1 = caught
	tension: number, -- 1 = snap
	phase: string, -- "calm", "warn" or "pull"
	left: number, -- seconds left in this phase
}

local function calmTime(fight: number, random: () -> number): number
	return (2.8 - 1.0 * fight) * (0.75 + 0.5 * random())
end

function Reel.new(fight: number, random: () -> number): State
	return { progress = 0, tension = 0.1, phase = "calm", left = calmTime(fight, random) }
end

-- grip: how fast tension builds (lower is better). power: reeling speed. Friends improve both.
-- Moves the reel on by dt seconds. Returns "caught", "snapped" or nil.
function Reel.step(state: State, dt: number, holding: boolean, weight: number, fight: number, random: () -> number, grip: number?, power: number?): string?
	state.left -= dt
	if state.left <= 0 then
		if state.phase == "calm" then
			state.phase, state.left = "warn", Reel.WarnTime
		elseif state.phase == "warn" then
			state.phase, state.left = "pull", 0.6 + 0.8 * fight
		else
			state.phase, state.left = "calm", calmTime(fight, random)
		end
	end

	local pulling = state.phase == "pull"
	if holding then
		state.tension += dt * (if pulling then 0.5 + 0.9 * fight else 0.18 + 0.1 * fight) * (grip or 1)
		state.progress += dt * (power or 1) / (2 + 0.7 * weight)
	else
		state.tension -= dt * (if pulling then 0.25 else 0.7)
		state.progress -= dt * (if pulling then 0.03 * fight else 0.01)
	end
	state.tension = math.max(state.tension, 0)
	state.progress = math.clamp(state.progress, 0, 1)

	if state.tension >= 1 then
		return "snapped"
	elseif state.progress >= 1 then
		return "caught"
	end
	return nil
end

return Reel
