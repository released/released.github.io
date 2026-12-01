param([string]$ReferenceRoot='')
$ErrorActionPreference='Stop'
& node (Join-Path $PSScriptRoot 'build_pages.mjs') --check
if($LASTEXITCODE) { throw 'NUC980 reader shells differ from their source.' }
& node (Join-Path $PSScriptRoot 'verify_web.mjs') (Split-Path -Parent $PSScriptRoot)
if($LASTEXITCODE) { throw 'NUC980 content baseline failed.' }
