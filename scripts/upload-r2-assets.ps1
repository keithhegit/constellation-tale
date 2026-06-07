param(
  [string]$Bucket = "astral-wings-assets",
  [string]$AssetsDir = "web/assets"
)

$root = Resolve-Path $AssetsDir
$files = Get-ChildItem -LiteralPath $root -Recurse -File

foreach ($file in $files) {
  $relative = $file.FullName.Substring($root.Path.Length + 1).Replace('\', '/')
  $key = "assets/$relative"
  Write-Host "Uploading $key"
  npx wrangler@latest r2 object put "$Bucket/$key" --file "$($file.FullName)"
}
