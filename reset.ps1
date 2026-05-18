# reset.ps1 - Mata os processos do ERP e reinicia tudo
# Uso: powershell -ExecutionPolicy Bypass -File reset.ps1
# Flags opcionais:
#   -Migrate : roda db:migrate antes de subir o backend
#   -Seed    : roda db:seed antes de subir o backend

param(
    [switch]$Migrate,
    [switch]$Seed
)

$root     = $PSScriptRoot
$backend  = Join-Path $root "backend"
$frontend = Join-Path $root "frontend"

function Write-Step { param([string]$msg) Write-Host "" ; Write-Host ">> $msg" -ForegroundColor Cyan }
function Write-Ok   { param([string]$msg) Write-Host "   OK  $msg" -ForegroundColor Green }
function Write-Warn { param([string]$msg) Write-Host "   --  $msg" -ForegroundColor Yellow }

# 1. Matar processos nas portas 3000 e 5173
Write-Step "Encerrando processos nas portas 3000 e 5173..."

foreach ($port in @(3000, 5173)) {
    $found = netstat -ano | Select-String ":$port\s"
    $pidList = $found | ForEach-Object { ($_ -split '\s+')[-1] } | Sort-Object -Unique

    foreach ($p in $pidList) {
        if ($p -match '^\d+$' -and $p -ne '0') {
            try {
                Stop-Process -Id ([int]$p) -Force -ErrorAction Stop
                Write-Ok "Processo $p (porta $port) encerrado"
            } catch {
                Write-Warn "Nao foi possivel encerrar PID $p"
            }
        }
    }

    if (-not $pidList) {
        Write-Warn "Nenhum processo encontrado na porta $port"
    }
}

Start-Sleep -Seconds 1

# 2. Garantir que o banco erp_db existe
Write-Step "Verificando banco de dados erp_db..."

$dbScript = Join-Path $backend "scripts\ensure-db.js"
$dbCheck  = & node $dbScript 2>&1

if ($dbCheck -match 'CRIADO') {
    Write-Ok "Banco erp_db criado - rodando migrations e seed automaticamente"
    $Migrate = $true
} elseif ($dbCheck -match 'EXISTE') {
    Write-Ok "Banco erp_db ja existe"
} else {
    Write-Warn "Aviso na verificacao do banco: $dbCheck"
}

# 3. Migrations
if ($Migrate) {
    Write-Step "Rodando migrations..."
    Push-Location $backend
    & npm run db:migrate
    Pop-Location
}

# 4. Seed (sempre roda para garantir dados iniciais)
Write-Step "Rodando seeds..."
Push-Location $backend
& npm run db:seed
Pop-Location

# 5. Iniciar backend em nova janela
Write-Step "Iniciando backend (porta 3000)..."
$backendCmd = "Set-Location '$backend'; Write-Host 'BACKEND' -ForegroundColor Cyan; npm run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $backendCmd

# 6. Iniciar frontend em nova janela
Write-Step "Iniciando frontend (porta 5173)..."
$frontendCmd = "Set-Location '$frontend'; Write-Host 'FRONTEND' -ForegroundColor Green; npm run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", $frontendCmd

# 7. Aguardar backend e confirmar
Write-Step "Aguardando backend ficar pronto..."
$ready = $false

for ($i = 0; $i -lt 15; $i++) {
    Start-Sleep -Seconds 2
    try {
        $res = Invoke-WebRequest -Uri "http://localhost:3000/health" -UseBasicParsing -TimeoutSec 2 -ErrorAction Stop
        if ($res.StatusCode -eq 200) {
            $ready = $true
            break
        }
    } catch {
        # ainda subindo
    }
    Write-Host "   aguardando..." -ForegroundColor DarkGray
}

Write-Host ""
if ($ready) {
    Write-Host "============================================" -ForegroundColor Green
    Write-Host "  SISTEMA PRONTO                           " -ForegroundColor Green
    Write-Host "  Frontend : http://localhost:5173         " -ForegroundColor Green
    Write-Host "  Backend  : http://localhost:3000/api     " -ForegroundColor Green
    Write-Host "  Login    : admin@erp.local / Admin2024@  " -ForegroundColor Green
    Write-Host "============================================" -ForegroundColor Green
} else {
    Write-Host "  AVISO: backend demorou para responder."    -ForegroundColor Yellow
    Write-Host "  Verifique a janela do backend por erros."  -ForegroundColor Yellow
}
