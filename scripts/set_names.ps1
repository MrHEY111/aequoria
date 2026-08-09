param(
  [string]$SystemJson = "data/System.json"
)

$ErrorActionPreference = "Stop"

if (!(Test-Path $SystemJson)) {
  throw "Nicht gefunden: $SystemJson (im Projektordner ausführen!)"
}

# Backup
$ts = Get-Date -Format "yyyyMMdd_HHmmss"
Copy-Item $SystemJson "$SystemJson.bak.$ts" -Force

$text = Get-Content -Raw -Encoding UTF8 $SystemJson

function Escape-JsonString([string]$s) {
  return ($s -replace '\\', '\\\\' -replace '"', '\"')
}

function Build-JsonArray([string[]]$items, [int]$minSize) {
  # MZ nutzt Index 0 als leeren Eintrag; wir füllen ab 0..minSize
  $arr = New-Object System.Collections.Generic.List[string]
  for ($i=0; $i -le $minSize; $i++) { $arr.Add("") }

  # items: Tuple-like "index:name" in dieser Funktion nicht; wir setzen später direkt.
  return $arr
}

# --- Ziel: Arrays switches/variables so groß machen, dass Index 8 existiert ---
# Wir bauen die Arrays vollständig neu (mit vielen leeren Strings) und setzen dann die gewünschten Indizes.

$minSwitch = 20
$minVar    = 20

$switches = New-Object System.Collections.Generic.List[string]
for ($i=0; $i -le $minSwitch; $i++) { $switches.Add("") }

$variables = New-Object System.Collections.Generic.List[string]
for ($i=0; $i -le $minVar; $i++) { $variables.Add("") }

# ---- Schalter (0001..0006) ----
$switches[1] = "Rune1_ok"
$switches[2] = "Rune2_ok"
$switches[3] = "Rune3_ok"
$switches[4] = "Rune4_ok"
$switches[5] = "Rune5_ok"
$switches[6] = "TextRune_ok"

# ---- Variablen (0001..0008) ----
$variables[1] = "a"
$variables[2] = "b"
$variables[3] = "c"
$variables[4] = "x_soll"
$variables[5] = "x_eingabe"
$variables[6] = "Energie"
$variables[7] = "Fachpunkte"
$variables[8] = "Code"

# JSON-Array-Text erzeugen
$swJson = "[" + (($switches | ForEach-Object { '"' + (Escape-JsonString $_) + '"' }) -join ",") + "]"
$vaJson = "[" + (($variables | ForEach-Object { '"' + (Escape-JsonString $_) + '"' }) -join ",") + "]"

# switches-array im System.json ersetzen (multiline-sicher)
$patternSw = '"switches"\s*:\s*\[[\s\S]*?\]'
$patternVa = '"variables"\s*:\s*\[[\s\S]*?\]'

if ($text -notmatch $patternSw) { throw "Konnte switches-Array nicht finden." }
if ($text -notmatch $patternVa) { throw "Konnte variables-Array nicht finden." }

$text2 = [regex]::Replace($text, $patternSw, '"switches":' + $swJson, 1)
$text3 = [regex]::Replace($text2, $patternVa, '"variables":' + $vaJson, 1)

# UTF-8 ohne BOM schreiben
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[System.IO.File]::WriteAllText((Resolve-Path $SystemJson), $text3, $utf8NoBom)

Write-Host "OK: switches/variables in $SystemJson ersetzt. Backup: $SystemJson.bak.$ts"