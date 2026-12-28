param([ValidateSet("web","worker","check")][string]$Mode="check")
$ErrorActionPreference="Stop"
Set-Location (Join-Path $PSScriptRoot '..')
$pilot = Get-Content -Raw .local/pilot-97.json | ConvertFrom-Json
$env:SG_MODE="live"
$env:SG_PILOT="1"
$env:PORT="3117"
$env:TESTNET_RPC="https://data-seed-prebsc-1-s1.bnbchain.org:8545"
$env:MAINNET_RPC="https://bsc-dataseed.bnbchain.org"
$env:BENEFICIARY=$pilot.beneficiary
$env:MATCH_ADDRESS=$pilot.match
$env:VERIFIER_ADDRESS=$pilot.verifier
if ($Mode -eq "web") { node scripts/start.mjs; exit $LASTEXITCODE }
function Get-PilotKey([string]$Role) {
  $path=Join-Path $env:LOCALAPPDATA "ShieldGrant-testnet/$Role.dpapi"
  $bytes=[Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes($path),$null,[Security.Cryptography.DataProtectionScope]::CurrentUser)
  return "0x"+[Convert]::ToHexString($bytes).ToLowerInvariant()
}
try {
  $env:RELAY_TEST_KEY=Get-PilotKey SPONSOR
  $env:VERIFIER_TEST_KEY=Get-PilotKey SIGNER
  if ($Mode -eq "worker") { node scripts/worker.mjs }
  else { node --input-type=module -e "import {service} from './lib/service.mjs'; console.log(await service(true).handle({action:'summary'}));" }
  if ($LASTEXITCODE) {throw 'Pilot failed'}
} finally {
  $env:RELAY_TEST_KEY=$null
  $env:VERIFIER_TEST_KEY=$null
}
