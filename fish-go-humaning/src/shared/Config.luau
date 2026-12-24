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
	MaxCast = 110,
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
	ResultTime = 3.5, -- how long the catch flops around in front of you

	PreyCount = 10, -- how many things are on the beach at once
	MaxHuge = 2,
	YankSpeed = 20, -- how hard huge catches drag you
}
