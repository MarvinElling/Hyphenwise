-- LuaTeX führt die Silbentrennung auf einer Liste von Zeichenknoten aus.
-- Ein einfacher Zeichensatz genügt, da kein Seitenumbruch berechnet wird.
local language = lang.new(1)
local options = assert(io.open("settings.txt"))
local alphabet = options:read("*l")
local left, right = options:read("*n", "*n")
options:close()
local characters = {}
for _, code in utf8.codes(alphabet) do
  tex.setlccode(code, code)
  characters[code] = {width = 100}
end
local fontId = font.define({name = "reference", characters = characters, hyphenchar = 45})
local patterns = assert(io.open("original.tex"))
local texdata = patterns:read("*a"):gsub("%%[^\n]*", "")
patterns:close()
language:patterns(assert(texdata:match("\\patterns%s*{([^}]*)}")))
local exceptions = texdata:match("\\hyphenation%s*{([^}]*)}")
if exceptions then language:hyphenation(exceptions) end

local function hyphenate(word)
  local head = node.new("glue")
  local tail = head
  local function append(n)
    tail.next, n.prev = n, tail
    tail = n
  end
  for _, code in utf8.codes(word) do
    local g = node.new("glyph")
    g.subtype, g.char, g.font = 1, code, fontId
    g.lang, g.left, g.right, g.uchyph = language:id(), left, right, 1
    append(g)
  end
  append(node.new("glue"))
  lang.hyphenate(head, tail)
  local result = {}
  for n in node.traverse(head) do
    if n.id == node.id("disc") then table.insert(result, "-")
    elseif n.id == node.id("glyph") then table.insert(result, utf8.char(n.char)) end
  end
  node.flush_list(head)
  return table.concat(result)
end

local out = assert(io.open("result.txt", "w"))
for word in io.lines("words.txt") do out:write(hyphenate(word), "\n") end
out:close()
