param([Parameter(Mandatory=$true)][string]$ScratchRoot)
$ErrorActionPreference='Stop'
. (Join-Path $PSScriptRoot 'web_publish.ps1')
$scratch=[IO.Path]::GetFullPath($ScratchRoot)
if(!(Test-Path -LiteralPath $scratch -PathType Container)){throw 'Supply an existing owned test workspace.'}
$case=Join-Path $scratch ('scope-'+[guid]::NewGuid().ToString('N').Substring(0,8))
$root=Join-Path $case 'released.github.io';$remote=Join-Path $case 'origin.git'
New-Item -ItemType Directory -Path $root|Out-Null
function Write-Fixture([string]$Name,[string]$Text){
 $file=Join-Path $root $Name
 New-Item -ItemType Directory -Path (Split-Path -Parent $file) -Force|Out-Null
 [IO.File]::WriteAllText($file,$Text,(New-Object Text.UTF8Encoding($false)))
}
function Check($Value,[string]$Message){if(!$Value){throw $Message}}
function Reject([scriptblock]$Action,[string]$Pattern){
 try{& $Action}catch{if($_.Exception.Message -notmatch $Pattern){throw};return}
 throw ('Expected rejection: '+$Pattern)
}
[void](Invoke-WebGit $case @('init','--bare',$remote))
[void](Invoke-WebGit $remote @('config','core.longpaths','true'))
[void](Invoke-WebGit $root @('init','-b','main'))
[void](Invoke-WebGit $root @('config','core.longpaths','true'))
[void](Invoke-WebGit $root @('config','user.name','Publication scope fixture'))
[void](Invoke-WebGit $root @('config','user.email','fixture@example.invalid'))
[void](Invoke-WebGit $root @('remote','add','origin',$remote))
Write-Fixture 'slide_boot_loader_for_RA6/index.md' 'initial'
Write-Fixture 'retired.md' 'initial'
# Only baseline validators are stubs. The dispatcher and Git scope logic are actual sources.
foreach($script in @('verify_web.mjs','verify_consolidation.mjs','sync_web_runtime.mjs','deploy_web_contracts.mjs')){Write-Fixture ('scripts/'+$script) 'process.exit(0);'}
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'verify_publish.ps1') -Destination (Join-Path $root 'scripts/verify_publish.ps1')
Copy-Item -LiteralPath (Join-Path $PSScriptRoot 'web_publish.ps1') -Destination (Join-Path $root 'scripts/web_publish.ps1')
Write-Fixture 'slide_boot_loader_for_RA6/scripts/verify_publish.ps1' 'param([string]$ReferenceRoot); if($ReferenceRoot -cne "fixture-reference"){exit 8}; [IO.File]::WriteAllText((Join-Path $PSScriptRoot "called.local"),"called"); exit 7'
Write-Fixture '.gitignore' '*.local'
[void](Invoke-WebGit $root @('add','--','slide_boot_loader_for_RA6/index.md','retired.md','scripts','slide_boot_loader_for_RA6/scripts/verify_publish.ps1','.gitignore'))
[void](Invoke-WebGit $root @('commit','-m','seed fixture'))
[void](Invoke-WebGit $root @('push','-u','origin','main'))
$base=Get-WebHead $root
Write-Fixture 'slide_boot_loader_for_RA6/index.md' 'candidate'
$scope=Get-WebPublicationCheckScope $root
Check ($scope.Paths -contains 'slide_boot_loader_for_RA6/index.md') 'Unstaged edit was skipped'
[void](Invoke-WebGit $root @('add','--','slide_boot_loader_for_RA6/index.md'))
$scope=Get-WebPublicationCheckScope $root
Check ($scope.Paths -contains 'slide_boot_loader_for_RA6/index.md') 'Staged edit was skipped'
[void](Invoke-WebGit $root @('commit','-m','candidate fixture'))
$candidate=Get-WebHead $root
Check (!(Invoke-WebGit $root @('status','--porcelain')).Text) 'Expected a clean candidate worktree'
$scope=Get-WebPublicationCheckScope $root
Check ($scope.BaseCommit -ceq $base -and $scope.CandidateCommit -ceq $candidate) 'Wrong candidate identities'
Check ($scope.Paths.Count -eq 1 -and $scope.Paths[0] -ceq 'slide_boot_loader_for_RA6/index.md') 'Committed candidate was skipped'
try{
 $ErrorActionPreference='Continue'
 $dispatchOutput=& powershell.exe -NoProfile -ExecutionPolicy Bypass -File (Join-Path $root 'scripts/verify_publish.ps1') -ReferenceRoot fixture-reference -BaseCommit $base -CandidateCommit $candidate 2>&1|Out-String
 $dispatchCode=$LASTEXITCODE
}finally{$ErrorActionPreference='Stop'}
Check ($dispatchCode -ne 0 -and (Test-Path -LiteralPath (Join-Path $root 'slide_boot_loader_for_RA6/scripts/called.local'))) 'Actual dispatcher skipped the committed RA6 hook'
[void](Invoke-WebGit $root @('rm','--','retired.md'))
Write-Fixture 'new-reader.md' 'untracked'
$scope=Get-WebPublicationCheckScope $root
Check ($scope.Paths -contains 'retired.md' -and $scope.Paths -contains 'new-reader.md') 'Delete or untracked path was skipped'
Reject {Get-WebPublicationCheckScope $root $base $base} 'current candidate HEAD'
Reject {Get-WebPublicationCheckScope $root ('f'*40) $candidate} 'failed'
$tree=(Invoke-WebGit $root @('rev-parse','HEAD^{tree}')).Text
$unrelated=(Invoke-WebGit $root @('commit-tree',$tree,'-m','unrelated fixture root')).Text
Reject {Get-WebPublicationCheckScope $root $unrelated $candidate} 'failed'
[void](Invoke-WebGit $root @('push','origin','main'))
Reject {Assert-WebRemoteAncestry @(@{Path=$root;Branch='main';Head=$candidate;Name='fixture';CheckedBaseCommit=$base})} 'Remote changed after'
Check ((Get-WebHead $root) -ceq $candidate) 'Checks mutated candidate HEAD'
Write-Host 'PASS publication scope: unstaged, staged, committed clean tree, delete, untracked, identity/ancestry failures, actual RA6 dispatcher refusal and remote drift guard.'
Write-Host ('Fixture retained for owner cleanup: '+$case)
