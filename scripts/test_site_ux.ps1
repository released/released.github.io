param([ValidateSet('all','benchmark','corpus','journeys','calculator','contracts','adc','static-author','static-migrate','static-corpus','static-benchmark','localized-author','localized-corpus','localized-benchmark','mermaid-pilot')][string]$Phase='all', [ValidateSet('all','image','home','pilot-final','pilot-recovery')][string]$Sample='all', [string]$BaselineCommit='', [string]$HubRoot='')
$ErrorActionPreference='Stop'
$project=Split-Path -Parent $PSScriptRoot
if(!$HubRoot){$HubRoot=[IO.Path]::GetFullPath((Join-Path $project '..\..\..\python\#READ_ME_FIRST#'))}
. (Join-Path $HubRoot 'scripts\invoke_hub_test.ps1')
$uxEvidenceDir=Join-Path $project ('docs\internal\site-ux-'+$Phase+'-'+[DateTime]::UtcNow.ToString('yyyyMMdd-HHmmss'))
$result=Invoke-HubOwnedTest -ProjectRoot $project -Purpose ('Shared site UX '+$Phase+'; owned installed Chromium; baseline '+$BaselineCommit) -MaxBytes 500MB -Action {
    param($run)
    $runFile=Join-Path $run.Work 'test-run.json'
    [IO.File]::WriteAllText($runFile,($run|ConvertTo-Json),(New-Object Text.UTF8Encoding($false)))
    Register-HubArtifact -Run $run -Path $runFile -Producer 'Owned Chromium test identity'
    $old=@{}
    foreach($name in @('WEB_TEST_OUTPUT','WEB_TEST_RUN_FILE','WEB_TEST_HUB_ROOT','WEB_UX_BASE_COMMIT','WEB_UX_PHASE','WEB_UX_SAMPLE')){$old[$name]=[Environment]::GetEnvironmentVariable($name,'Process')}
    try {
        $env:WEB_TEST_OUTPUT=Join-Path $run.Work 'browser'
        $env:WEB_TEST_RUN_FILE=$runFile
        $env:WEB_TEST_HUB_ROOT=$HubRoot
        $env:WEB_UX_BASE_COMMIT=$BaselineCommit
        $env:WEB_UX_PHASE=$Phase
        $env:WEB_UX_SAMPLE=$Sample
        New-Item -ItemType Directory -Path $env:WEB_TEST_OUTPUT | Out-Null
        $exe=(Get-Command node -CommandType Application | Select-Object -First 1).Source
        $arguments=if($Phase -eq 'calculator'){@(('"{0}"' -f (Join-Path $project 'option_byte_calculator\tests\browser-smoke.mjs')))}elseif($Phase -eq 'contracts'){@(('"{0}"' -f (Join-Path $PSScriptRoot 'test_web_contracts.mjs')))}else{@(('"{0}"' -f (Join-Path $PSScriptRoot 'test_web_runtime.mjs')),'--site-ux')}
        $worker=Start-Process -FilePath $exe -WindowStyle Hidden -PassThru -ArgumentList $arguments -RedirectStandardOutput (Join-Path $run.Work 'stdout.txt') -RedirectStandardError (Join-Path $run.Work 'stderr.txt')
        [void]$worker.Handle
        Register-HubTestProcess -Run $run -ProcessId $worker.Id
        Write-Host ('Registered run: '+$run.Root)
        $until=[DateTime]::UtcNow.AddMinutes(18)
        $reported=0
        while(!$worker.WaitForExit(5000)){
            if([DateTime]::UtcNow -gt $until){throw 'Site UX browser verification timed out.'}
            $lines=@(Get-Content -LiteralPath (Join-Path $run.Work 'stdout.txt') -Encoding UTF8)
            if($lines.Count -gt $reported){$lines|Select-Object -Skip $reported|ForEach-Object {Write-Host $_};$reported=$lines.Count}
        }
        $lines=@(Get-Content -LiteralPath (Join-Path $run.Work 'stdout.txt') -Encoding UTF8)
        $lines|Select-Object -Skip $reported|ForEach-Object {Write-Host $_}
        Get-Content -LiteralPath (Join-Path $run.Work 'stderr.txt') -Encoding UTF8
        if($worker.ExitCode -ne 0){throw ('Site UX browser exit '+$worker.ExitCode)}
    } finally {
        foreach($name in $old.Keys){[Environment]::SetEnvironmentVariable($name,$old[$name],'Process')}
    }
} -Teardown {
    param($run)
    foreach($identity in (Read-HubTestRun $run.Root).processes){if(Test-HubProcessAlive $identity){Stop-Process -Id $identity.pid -ErrorAction Stop;Wait-Process -Id $identity.pid -Timeout 15 -ErrorAction SilentlyContinue}}
    Start-Sleep -Seconds 2
} -CollectArtifacts {
    param($run)
    Register-HubArtifactTree -Run $run -Producer 'Fresh owned site UX browser profile, results and captures'
} -Evidence {
    param($run)
    if(Test-Path -LiteralPath $uxEvidenceDir){throw 'Evidence destination already exists'}
    New-Item -ItemType Directory -Path $uxEvidenceDir | Out-Null
    foreach($name in @('stdout.txt','stderr.txt','browser\ux-performance.json','browser\ux-pages.json','browser\home-mobile.png','browser\diagram-mobile.png','browser\view-failure.png','browser\adc-performance.json','browser\adc-desktop.png','browser\adc-mobile.png','browser\adc-preview.png','browser\static-corpus.json','browser\static-performance.json','browser\static-home-mobile.png','browser\static-debug.png','browser\localized-corpus.json','browser\localized-performance.json','browser\localized-en-mobile.png','browser\localized-en-desktop.png','browser\mermaid-pilot-performance.json','browser\mermaid-pilot-recovery.json','browser\pilot-ra6-zh-Hant.png','browser\pilot-ra6-en.png','browser\pilot-isp-zh-Hant.png','browser\pilot-isp-en.png')) {
        $file=Join-Path $run.Work $name
        if(Test-Path -LiteralPath $file){Copy-Item -LiteralPath $file -Destination (Join-Path $uxEvidenceDir (Split-Path -Leaf $file))}
    }
}
$result.Output|ForEach-Object {Write-Host $_}
$result|Select-Object Success,Outcome,CleanupRemoved,Errors,RunRoot,ManualReport|ConvertTo-Json -Depth 5
if(!$result.Success){exit 1}
