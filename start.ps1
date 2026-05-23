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
# PostgreSQL e Redis sao servicos nativos do Windows e permanecem
# rodando — aqui apenas encerramos os processos node (backend/frontend).
if ($Stop) {
    Write-Host "`n  Parando servicos..." -ForegroundColor Yellow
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

# PostgreSQL e Redis rodam como servicos nativos do Windows.
# Procura qualquer servico cujo nome comece com o prefixo informado.
function Test-WindowsService {
    param($Prefix)
    $svc = Get-Service -Name "$Prefix*" -ErrorAction SilentlyContinue | Select-Object -First 1
    if (-not $svc) { return $null }
    if ($svc.Status -ne 'Running') {
        try { Start-Service -Name $svc.Name -ErrorAction Stop } catch {}
        $svc.Refresh()
    }
    return $svc
}

$pg = Test-WindowsService "postgresql"
if ($pg) {
    if ($pg.Status -eq 'Running') { Ok "PostgreSQL rodando ($($pg.Name))" }
    else { Warn "Servico PostgreSQL '$($pg.Name)' encontrado mas nao esta rodando" }
} else {
    Warn "PostgreSQL nao encontrado — instale o PostgreSQL nativo (veja SETUP_WINDOWS.md)"
}

$redis = Test-WindowsService "Redis"
if (-not $redis) { $redis = Test-WindowsService "Memurai" }
if ($redis) {
    if ($redis.Status -eq 'Running') { Ok "Redis rodando ($($redis.Name))" }
    else { Warn "Servico Redis '$($redis.Name)' encontrado mas nao esta rodando" }
} else {
    Warn "Redis nao encontrado — instale Redis para Windows ou Memurai (veja SETUP_WINDOWS.md)"
}

if ($Setup) {
    if ($pg -and $pg.Status -eq 'Running') {
        Warn "Executando migrations..."
        npm run db:migrate --prefix "$Root\backend" 2>&1 | Out-Null
        Warn "Executando seeds..."
        npm run db:seed --prefix "$Root\backend" 2>&1 | Out-Null
        Ok "Banco configurado"
    } else {
        Warn "Setup ignorado — PostgreSQL precisa estar rodando para migrar/semear"
    }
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
Write-Host "  IA Chat    botao no canto inferior direito do ERP" -ForegroundColor Cyan
Write-Host ""
Write-Host "  Parar tudo:     .\start.ps1 -Stop" -ForegroundColor DarkGray
Write-Host "  Primeira vez:   .\start.ps1 -Setup" -ForegroundColor DarkGray
Write-Host ""
