param([Parameter(Mandatory=$true)][string]$Topic,[string]$HubRoot='')
$ErrorActionPreference='Stop'
$project=Split-Path -Parent $PSScriptRoot
if($Topic -notmatch '^[-\w.]+$') { throw 'Literal topic directory required.' }
if(!$HubRoot) { $HubRoot=[IO.Path]::GetFullPath((Join-Path $project '..\..\..\python\#READ_ME_FIRST#')) }
. (Join-Path $HubRoot 'scripts\invoke_hub_test.ps1')
$script:topicWorker=$null
$topicEvidenceDirectory=Join-Path $project ('docs\internal\'+$Topic+'-review')
$result=Invoke-HubOwnedTest -ProjectRoot $project -Purpose ('Desktop/narrow reader, image, Mermaid and navigation observations for '+$Topic) -MaxBytes 500MB -Action {
    param($run)
    $runFile=Join-Path $run.Work 'test-run.json'
    [IO.File]::WriteAllText($runFile,($run | ConvertTo-Json),(New-Object Text.UTF8Encoding($false)))
    Register-HubArtifact -Run $run -Path $runFile -Producer 'Registered topic browser test identity'
    $savedOutput=$env:WEB_TEST_OUTPUT
    $savedRun=$env:WEB_TEST_RUN_FILE
    $savedHub=$env:WEB_TEST_HUB_ROOT
    try {
        $env:WEB_TEST_OUTPUT=Join-Path $run.Work 'browser'
        $env:WEB_TEST_RUN_FILE=$runFile
        $env:WEB_TEST_HUB_ROOT=$HubRoot
        New-Item -ItemType Directory -Path $env:WEB_TEST_OUTPUT | Out-Null
        $node=(Get-Command node -CommandType Application | Select-Object -First 1).Source
        $script:topicWorker=Start-Process -FilePath $node -WindowStyle Hidden -PassThru -ArgumentList @(('"{0}"' -f (Join-Path $PSScriptRoot 'test_web_runtime.mjs')),('--topic='+$Topic)) -RedirectStandardOutput (Join-Path $run.Work 'stdout.txt') -RedirectStandardError (Join-Path $run.Work 'stderr.txt')
        [void]$script:topicWorker.Handle
        Register-HubTestProcess -Run $run -ProcessId $script:topicWorker.Id
        if(!$script:topicWorker.WaitForExit(300000)) { throw 'Topic browser observation timed out.' }
        Get-Content -LiteralPath (Join-Path $run.Work 'stdout.txt') -Encoding UTF8
        Get-Content -LiteralPath (Join-Path $run.Work 'stderr.txt') -Encoding UTF8
        if($script:topicWorker.ExitCode -ne 0) { throw ('Topic browser exit '+$script:topicWorker.ExitCode) }
    } finally {
        $env:WEB_TEST_OUTPUT=$savedOutput
        $env:WEB_TEST_RUN_FILE=$savedRun
        $env:WEB_TEST_HUB_ROOT=$savedHub
    }
} -Teardown {
    param($run)
    $record=Read-HubTestRun $run.Root
    foreach($identity in $record.processes) {
        if(Test-HubProcessAlive $identity) {
            Stop-Process -Id $identity.pid -ErrorAction Stop
            Wait-Process -Id $identity.pid -Timeout 15 -ErrorAction SilentlyContinue
        }
    }
} -CollectArtifacts {
    param($run)
    foreach($name in @('stdout.txt','stderr.txt','test-run.json')) {
        $path=Join-Path $run.Work $name
        if(Test-Path -LiteralPath $path) { Register-HubArtifact -Run $run -Path $path -Producer 'Owned topic runner output' }
    }
    $browserOutput=Join-Path $run.Work 'browser'
    if(Test-Path -LiteralPath $browserOutput) {
        foreach($file in Get-ChildItem -LiteralPath $browserOutput -File -Recurse -Force) {
            Register-HubArtifact -Run $run -Path $file.FullName -Producer 'Fresh isolated Chromium topic observation output'
        }
    }
} -Evidence {
    param($run)
    New-Item -ItemType Directory -Path $topicEvidenceDirectory -Force | Out-Null
    foreach($name in @('stdout.txt','stderr.txt','browser\results-topic.json','browser\topic-desktop.png','browser\topic-configuration.png','browser\topic-narrow.png','browser\topic-product-static.png','browser\topic-product-flow.png','browser\topic-product-vendor-static.png','browser\topic-product-vendor-breathing.png','browser\topic-product-narrow.png','browser\topic-product-viewer.png','browser\topic-protocol-desktop.png','browser\topic-protocol-narrow.png','browser\topic-board.png','browser\topic-libusb.png','browser\topic-libusb-narrow.png','browser\topic-resources-desktop.png','browser\topic-partitions-desktop.png','browser\topic-partitions-narrow.png','browser\topic-data-flash-desktop.png','browser\topic-data-flash-narrow.png','browser\topic-clock-desktop.png','browser\topic-clock-narrow.png','browser\topic-pll-desktop.png','browser\topic-pll-narrow.png','browser\topic-spi-desktop.png','browser\topic-spi-narrow.png','browser\topic-df-desktop.png','browser\topic-df-narrow.png','browser\view-failure.png')) {
        $path=Join-Path $run.Work $name
        if(Test-Path -LiteralPath $path) { Copy-Item -LiteralPath $path -Destination (Join-Path $topicEvidenceDirectory (Split-Path -Leaf $name)) }
    }
}
$result.Output | ForEach-Object { Write-Host $_ }
$result | Select-Object Success,Outcome,CleanupRemoved,Errors | ConvertTo-Json -Depth 5
if(!$result.Success) { exit 1 }
