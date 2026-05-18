# Backup PostgreSQL — salva dump comprimido com timestamp
# Uso: .\scripts\backup.ps1
# Requer: pg_dump no PATH (vem com a instalação do PostgreSQL)

param(
  [string]$OutputDir = ".\backups"
)

$envFile = Join-Path $PSScriptRoot "..\\.env"
if (Test-Path $envFile) {
  Get-Content $envFile | ForEach-Object {
    if ($_ -match '^\s*([^#][^=]+)=(.*)$') {
      [System.Environment]::SetEnvironmentVariable($Matches[1].Trim(), $Matches[2].Trim(), 'Process')
    }
  }
}

$host_    = if ($env:DB_HOST)     { $env:DB_HOST }     else { "localhost" }
$port_    = if ($env:DB_PORT)     { $env:DB_PORT }     else { "5432" }
$db_      = if ($env:DB_NAME)     { $env:DB_NAME }     else { "erp_db" }
$user_    = if ($env:DB_USER)     { $env:DB_USER }     else { "postgres" }
$pass_    = if ($env:DB_PASSWORD) { $env:DB_PASSWORD } else { "" }

if (-not (Test-Path $OutputDir)) {
  New-Item -ItemType Directory -Path $OutputDir | Out-Null
}

$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$outFile   = Join-Path $OutputDir "erp_backup_$timestamp.sql.gz"

$env:PGPASSWORD = $pass_

Write-Host "Iniciando backup: $db_ -> $outFile"

pg_dump -h $host_ -p $port_ -U $user_ -d $db_ --no-password -Fp `
  | gzip > $outFile

if ($LASTEXITCODE -eq 0) {
  $size = (Get-Item $outFile).Length / 1KB
  Write-Host "✓ Backup concluído: $outFile ($([math]::Round($size, 1)) KB)"
} else {
  Write-Error "✗ Falha no backup (código $LASTEXITCODE)"
  exit 1
}

# Mantém apenas os últimos 7 backups
$old = Get-ChildItem $OutputDir -Filter "erp_backup_*.sql.gz" |
       Sort-Object LastWriteTime -Descending |
       Select-Object -Skip 7
if ($old) {
  $old | Remove-Item -Force
  Write-Host "  Removidos $($old.Count) backup(s) antigo(s)"
}
