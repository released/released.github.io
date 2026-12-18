# Explicit authoring entry. The registered Chromium runner owns the parser profile.
param([switch]$MigrateSingleLanguage,[string]$HubRoot='')
$phase=if($MigrateSingleLanguage){'static-migrate'}else{'static-author'}
$arguments=@('-NoProfile','-ExecutionPolicy','Bypass','-File',(Join-Path $PSScriptRoot 'test_site_ux.ps1'),'-Phase',$phase)
if($HubRoot){$arguments+=@('-HubRoot',$HubRoot)}
& powershell.exe @arguments
exit $LASTEXITCODE
