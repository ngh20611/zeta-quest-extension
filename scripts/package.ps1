Set-Location (Join-Path $PSScriptRoot '..')
$ErrorActionPreference='Stop'
$dest='dist/zeta-quest'
New-Item -ItemType Directory -Force -Path $dest,"$dest/demo","$dest/lib","$dest/assets","$dest/src" | Out-Null
Copy-Item manifest.json,popup.html,GUIDE.md $dest
Copy-Item src/*.js "$dest/src"
Copy-Item assets/*.mp4,assets/*.mp3,assets/*.webp,assets/PretendardVariable.woff2,assets/Pretendard_LICENSE.txt "$dest/assets"
Copy-Item demo/sandbox.*,demo/endings.*,demo/chapter.html,demo/morning.js,demo/letter.html,demo/letter.js "$dest/demo"
Copy-Item lib/three.* "$dest/lib"
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root=(Resolve-Path $dest).Path
$out=Join-Path (Resolve-Path dist).Path 'zeta-quest.zip'
$stream=[IO.File]::Open($out,[IO.FileMode]::Create)
$archive=New-Object IO.Compression.ZipArchive($stream,[IO.Compression.ZipArchiveMode]::Create)
try {
  foreach ($item in (Get-ChildItem $root -Recurse -File)) {
    $name=$item.FullName.Substring($root.Length+1).Replace('\','/')
    if ($name -match '^(GUIDE\.md|manifest\.json|popup\.html|src/[^/]+\.js|lib/three\.(min\.js|LICENSE)|demo/chapter\.html|demo/morning\.js|demo/(letter|endings)\.(js|html)|demo/sandbox\.(js|html|stories\.js|endings\.js)|assets/(PretendardVariable\.woff2|Pretendard_LICENSE\.txt|[^/]+\.(mp3|mp4|webp)))$') {
      [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($archive,$item.FullName,$name) | Out-Null
    }
  }
} finally { $archive.Dispose(); $stream.Dispose() }
Get-Item $out | Select-Object Name,Length
