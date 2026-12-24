-- Every word the game accepts. All of them use E I L N O S T W, each letter once.
-- To add a word, just type it into the list.
local list = [[
to in is it on not we so one no new now its into two own lot let set went line
news lost win low west list son town site won sent oil lose ones listen ten note
lines sit lots slow lie notes stone wine lies wins snow noise wet lets nose tie
wise tone tons silent soil lowest stolen towns sin ties twin sole ton lion stole
lit lions lens ion slot wont lone nest toe til tin toes wit towel isle nets lint
wines lent onset owes tile tow oil oils tiles towels stein lest lite ions stew
slit inlet inlets lows sew owls owl sow enlist woes slew nil wits woe lesion
wilt lien sewn stowe nit nits tins toil toils sown twine onsite snot islet lots
inset loins insole tinsel twos liens tine tines wile wiles newt newts owe tie sine
stile tonsil sinew sloe wilts stow nowt eons eon silo silt
tows two wen wens lei leis toile welt welts wets intel lines noel
lose steno stole swine sent lest nite ole
]]

local Words = {}
for word in string.gmatch(string.upper(list), "%a+") do
	Words[word] = true
end
return Words
