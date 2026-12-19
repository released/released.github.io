# Explicit authoring; the owned Chromium parser is shared with static readers.
param([string]$HubRoot='')
$arguments=@('-NoProfile','-ExecutionPolicy','Bypass','-File',(Join-Path $PSScriptRoot 'test_site_ux.ps1'),'-Phase','localized-author')
if($HubRoot){$arguments+=@('-HubRoot',$HubRoot)}
& powershell.exe @arguments
exit $LASTEXITCODE
