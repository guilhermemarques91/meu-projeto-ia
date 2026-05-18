# ═══════════════════════════════════════════════════════════════
#  ERP System + IA  —  1 comando para tudo
#
#  Iniciar:  .\start.ps1
#  Parar:    .\start.ps1 -Stop
#  Setup DB: .\start.ps1 -Setup   (só na primeira vez)
# ═══════════════════════════════════════════════════════════════

param(
    [switch]$Stop,
    [switch]$Setup
)

$Root = $PSScriptRoot

function Step  { param($n, $t) Write-Host "`n  [$n/6] $t" -ForegroundColor Cyan }
function Ok    { param($t)     Write-Host "        $t" -ForegroundColor Green }
function Warn  { param($t)     Write-Host "        ! $t" -ForegroundColor Yellow }

# ── PARAR TUDO ──────────────────────────────────────────────────
if ($Stop) {
    Write-Host "`n  Parando servicos..." -ForegroundColor Yellow
    docker compose -f "$Root\docker-compose.yml" stop postgres redis pgadmin 2>&1 | Out-Null
    Get-Process -Name "node" -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
    Write-Host "  Pronto.`n" -ForegroundColor Green
    exit 0
}

Clear-Host
Write-Host ""
Write-Host "  ERP System + IA (qwen2:7b)" -ForegroundColor Blue
Write-Host "  ════════════════════════════════════════════" -ForegroundColor DarkBlue

# ── 1. DEPENDENCIAS NPM ─────────────────────────────────────────
Step 1 "Dependencias npm"

if (-not (Test-Path "$Root\backend\node_modules")) {
    Warn "Instalando backend (aguarde)..."
    npm install --prefix "$Root\backend" --silent 2>&1 | Out-Null
}
Ok "Backend OK"

if (-not (Test-Path "$Root\frontend\node_modules")) {
    Warn "Instalando frontend (aguarde)..."
    npm install --prefix "$Root\frontend" --silent 2>&1 | Out-Null
}
Ok "Frontend OK"

# ── 2. BANCO DE DADOS ───────────────────────────────────────────
Step 2 "Banco de dados (PostgreSQL + Redis)"

$dockerOk = $false
try {
    docker info 2>&1 | Out-Null
    if ($LASTEXITCODE -eq 0) { $dockerOk = $true }
} catch {}

if ($dockerOk) {
    docker compose -f "$Root\docker-compose.yml" up postgres redis pgadmin -d --quiet-pull 2>&1 | Out-Null
    Ok "PostgreSQL, Redis e pgAdmin rodando"

    if ($Setup) {
        Warn "Aguardando banco ficar pronto..."
        Start-Sleep -Seconds 8
        Warn "Executando migrations..."
        npm run db:migrate --prefix "$Root\backend" 2>&1 | Out-Null
        Warn "Executando seeds..."
        npm run db:seed --prefix "$Root\backend" 2>&1 | Out-Null
        Ok "Banco configurado"
    }
} else {
    Warn "Docker nao encontrado — instale Docker Desktop para o banco"
}

# ── 3. OLLAMA + MODELO ──────────────────────────────────────────
Step 3 "Ollama + qwen2:7b"

$ollamaExe = "$env:LOCALAPPDATA\Programs\Ollama\ollama.exe"
$ollamaCmd = Get-Command ollama -ErrorAction SilentlyContinue
if ($ollamaCmd) { $ollamaExe = $ollamaCmd.Source }

if (Test-Path $ollamaExe) {
    if (-not (Get-Process ollama -ErrorAction SilentlyContinue)) {
        Start-Process $ollamaExe -WindowStyle Minimized
        Start-Sleep -Seconds 3
    }
    $lista = & $ollamaExe list 2>&1
    if ($lista -notmatch 'qwen2:7b') {
        Warn "Baixando qwen2:7b (primeira vez pode levar minutos)..."
        & $ollamaExe pull qwen2:7b
    }
    Ok "qwen2:7b disponivel"
} else {
    Warn "Ollama nao instalado — IA desabilitada (baixe em https://ollama.com)"
}

# ── 4. BACKEND ──────────────────────────────────────────────────
Step 4 "Backend (porta 3000)"

Start-Process powershell -WindowStyle Minimized -ArgumentList @(
    "-NoLogo", "-NoProfile", "-Command",
    "Set-Location '$Root\backend'; npm run dev"
)
Ok "Backend iniciado"

# Aguarda backend subir
Start-Sleep -Seconds 4

# ── 5. FRONTEND ─────────────────────────────────────────────────
Step 5 "Frontend (porta 5173)"

Start-Process powershell -WindowStyle Minimized -ArgumentList @(
    "-NoLogo", "-NoProfile", "-Command",
    "Set-Location '$Root\frontend'; npm run dev"
)
Ok "Frontend iniciado"

# ── ABRIR BROWSER ───────────────────────────────────────────────
Write-Host ""
Write-Host "  Aguardando o frontend iniciar..." -ForegroundColor DarkGray
Start-Sleep -Seconds 5
Start-Process "http://localhost:5173"

# ── 6. CLAUDE CODE ──────────────────────────────────────────────
Step 6 "Claude Code (programacao)"

Start-Process powershell -ArgumentList @(
    "-NoLogo", "-NoProfile", "-NoExit", "-Command",
    "Set-Location '$Root'; Write-Host '  Claude Code — ERP' -ForegroundColor Cyan; claude"
) -WindowStyle Normal
Ok "Claude Code aberto em $Root"

Write-Host ""
Write-Host "  ════════════════════════════════════════════" -ForegroundColor DarkBlue
Write-Host "  Sistema pronto!" -ForegroundColor Green
Write-Host ""
Write-Host "  Frontend   http://localhost:5173" -ForegroundColor White
Write-Host "  Backend    http://localhost:3000" -ForegroundColor White
Write-Host "  pgAdmin    http://localhost:5050" -ForegroundColor White
Write-Host "  IA Chat    botao no canto inferior direito do ERP" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Parar tudo:     .\start.ps1 -Stop" -ForegroundColor DarkGray
Write-Host "  Primeira vez:   .\start.ps1 -Setup" -ForegroundColor DarkGray
Write-Host ""
