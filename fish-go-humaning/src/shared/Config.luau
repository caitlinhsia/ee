-- Numbers worth tweaking while you test.
return {
	-- The world. The sea floor is y = 0. The beach starts at z = 0 and goes inland (-z).
	HalfWidth = 120,
	SeaDepth = 120,
	BeachDepth = 130,
	BeachY = 50,
	WaterY = 47,

	-- Casting
	MinCast = 12,
	MaxCast = { 70, 106 }, -- how far each rod reaches: starter, Big Rod
	ChargeTime = 1.3, -- seconds for the marker to slide all the way out
	SteerSpeed = 45, -- how fast you can slide the marker sideways
	SteerRange = 45, -- how far sideways from yourself you can aim
	FlyTime = 1,

	-- Biting
	LureRadius = 18, -- anything inside the circle comes for the sandwich
	BoredTime = 4, -- if nothing was inside, the nearest thing comes after this long
	LureSpeed = 14,
	NibbleMin = 0.5,
	NibbleMax = 1.4,
	BiteWindow = 1.5, -- how long you have to hook it
	ResultTime = 25, -- how long you have to choose keep or sell (then it's kept)

	PreyCount = 18, -- how many things are on the beach at once
	MaxHuge = 3,
	YankSpeed = 20, -- how hard huge catches drag you
	HelpRange = 35, -- how close friends must be to help with a huge catch
	HelpShare = 0.25, -- helpers earn this much of its value

	-- The one upgrade
	RodPrice = 200,
	RodGrip = { 1, 0.8 }, -- how fast tension builds with each rod

	-- Reefs
	Plots = 6,
	PlotSpacing = 40,
	PlotWidth = 34,
	ReefFront = 56,
	ReefBack = 108,
	ReefMax = 20, -- how many catches you can keep
}
