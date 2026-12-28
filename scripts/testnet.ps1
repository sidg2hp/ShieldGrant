param([ValidateSet("status","deploy","rehearse","estimate","pilot","estimate-pilot")][string]$Action = "status")
$ErrorActionPreference="Stop"
Set-Location (Join-Path $PSScriptRoot '..')
if (!$IsWindows) { throw "Use PowerShell 7 on Windows. Local test keys use Windows DPAPI." }
$dir=Join-Path $env:LOCALAPPDATA 'ShieldGrant-testnet'
New-Item -ItemType Directory -Force -Path $dir | Out-Null
function Get-LocalTestKey([string]$name){
 $file=Join-Path $dir "$name.dpapi"
 if (!(Test-Path -LiteralPath $file)){
   $random=[Security.Cryptography.RandomNumberGenerator]::GetBytes(32)
   $protected=[Security.Cryptography.ProtectedData]::Protect($random,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)
   $stream=[IO.File]::Open($file,[IO.FileMode]::CreateNew)
   try { $stream.Write($protected,0,$protected.Length) } finally { $stream.Dispose() }
 }
 $value=[Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($file),$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)
 return "0x"+[Convert]::ToHexString($value).ToLowerInvariant()
}
$env:SG_TEST_DIR=$dir
try {
 foreach ($role in @('SPONSOR','SIGNER','PAYEE')){
   [Environment]::SetEnvironmentVariable("SG_TEMP_$role",(Get-LocalTestKey $role),"Process")
 }
 node scripts/testnet.mjs $Action
 if($LASTEXITCODE){ throw "Testnet step did not complete." }
} finally {
 foreach ($role in @('SPONSOR','SIGNER','PAYEE')){
   [Environment]::SetEnvironmentVariable("SG_TEMP_$role",$null,"Process")
 }
}
