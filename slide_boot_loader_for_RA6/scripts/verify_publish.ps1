param([string]$ReferenceRoot='')
$ErrorActionPreference='Stop'
if(!$ReferenceRoot){$ReferenceRoot=$env:WEB_PUBLISH_REFERENCE_ROOT}
if(!$ReferenceRoot){$ReferenceRoot=$env:FIRMWARE_TOOL_ROOT}
if(!$ReferenceRoot){throw 'Set ReferenceRoot to verify the canonical Markdown/JavaScript guide sources.'}
$entry=Join-Path $ReferenceRoot 'scripts/sync_bootloader_guides.mjs'
if(!(Test-Path -LiteralPath $entry -PathType Leaf)){throw 'ReferenceRoot is missing the common guide source entry.'}
& node $entry (Split-Path -Parent (Split-Path -Parent $PSScriptRoot)) --check
if($LASTEXITCODE){throw 'Canonical guide sources differ; synchronize and review before publication.'}
& node (Join-Path $PSScriptRoot 'check_content.mjs')
if($LASTEXITCODE){throw 'RA6 documentation source/evidence checks failed.'}
