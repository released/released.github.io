param([string]$ReferenceRoot='')
$ErrorActionPreference='Stop'
& node (Join-Path $PSScriptRoot 'check_content.mjs')
if($LASTEXITCODE){throw 'RA6 documentation source/evidence checks failed.'}
