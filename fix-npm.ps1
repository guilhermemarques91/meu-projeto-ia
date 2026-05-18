# ============================================================
#  fix-npm.ps1 — Instala/corrige Node.js e npm no Windows
#  Execute como ADMINISTRADOR
# ============================================================

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "   FIX NPM - ERP System Setup              " -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# ── 1. Verifica se já está instalado ─────────────────────
Write-Host "[1/5] Verificando Node.js atual..." -ForegroundColor Yellow

$nodeOk = $false
try {
    $nodeVersion = node --version 2>$null
    $npmVersion  = npm  --version 2>$null
    Write-Host "  Node.js: $nodeVersion" -ForegroundColor Green
    Write-Host "  npm:     $npmVersion"  -ForegroundColor Green
    $nodeOk = $true
} catch {
    Write-Host "  Node.js/npm NAO encontrado. Instalando..." -ForegroundColor Red
}

# ── 2. Baixa e instala Node.js LTS via winget ─────────────
if (-not $nodeOk) {
    Write-Host ""
    Write-Host "[2/5] Baixando Node.js LTS..." -ForegroundColor Yellow

    $wingetOk = Get-Command winget -ErrorAction SilentlyContinue
    if ($wingetOk) {
        Write-Host "  Usando winget..." -ForegroundColor Gray
        winget install OpenJS.NodeJS.LTS --accept-package-agreements --accept-source-agreements
    } else {
        # Fallback: baixa o instalador .msi direto
        Write-Host "  winget nao disponivel. Baixando instalador MSI..." -ForegroundColor Gray
        $url     = "https://nodejs.org/dist/lts/node-v20.14.0-x64.msi"
        $outFile = "$env:TEMP\node-lts.msi"
        Invoke-WebRequest -Uri $url -OutFile $outFile -UseBasicParsing
        Write-Host "  Instalando Node.js LTS..." -ForegroundColor Gray
        Start-Process msiexec.exe -ArgumentList "/i `"$outFile`" /quiet /norestart" -Wait
        Remove-Item $outFile -Force
    }
} else {
    Write-Host "[2/5] Node.js ja instalado. Pulando download." -ForegroundColor Green
}

# ── 3. Atualiza PATH da sessão atual ──────────────────────
Write-Host ""
Write-Host "[3/5] Atualizando PATH..." -ForegroundColor Yellow

$nodePaths = @(
    "C:\Program Files\nodejs",
    "$env:APPDATA\npm"
)
foreach ($p in $nodePaths) {
    if ((Test-Path $p) -and ($env:PATH -notlike "*$p*")) {
        $env:PATH += ";$p"
        Write-Host "  Adicionado ao PATH: $p" -ForegroundColor Gray
    }
}

# Persiste no PATH do sistema
$currentPath = [Environment]::GetEnvironmentVariable("PATH", "Machine")
foreach ($p in $nodePaths) {
    if ((Test-Path $p) -and ($currentPath -notlike "*$p*")) {
        [Environment]::SetEnvironmentVariable("PATH", "$currentPath;$p", "Machine")
        Write-Host "  PATH do sistema atualizado." -ForegroundColor Gray
    }
}

# ── 4. Atualiza npm para a versão mais recente ────────────
Write-Host ""
Write-Host "[4/5] Atualizando npm..." -ForegroundColor Yellow
try {
    npm install -g npm@latest
    Write-Host "  npm atualizado!" -ForegroundColor Green
} catch {
    Write-Host "  Nao foi possivel atualizar npm (nao critico)." -ForegroundColor DarkYellow
}

# ── 5. Instala dependências do projeto ────────────────────
Write-Host ""
Write-Host "[5/5] Instalando dependencias do projeto..." -ForegroundColor Yellow

$projectRoot = Split-Path -Parent $MyInvocation.MyCommand.Path

$folders = @("backend", "frontend")
foreach ($folder in $folders) {
    $path = Join-Path $projectRoot $folder
    if (Test-Path "$path\package.json") {
        Write-Host ""
        Write-Host "  -> $folder..." -ForegroundColor Cyan
        Push-Location $path
        npm install
        Pop-Location
    } else {
        Write-Host "  -> $folder\package.json nao encontrado. Pulando." -ForegroundColor DarkYellow
    }
}

# ── Resultado ─────────────────────────────────────────────
Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  CONCLUIDO!" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Versoes instaladas:" -ForegroundColor White
try { Write-Host "  node : $(node --version)" -ForegroundColor Green } catch { Write-Host "  node : REINICIE o PowerShell e teste novamente" -ForegroundColor Yellow }
try { Write-Host "  npm  : $(npm  --version)" -ForegroundColor Green } catch {}
Write-Host ""
Write-Host "Proximo passo:" -ForegroundColor White
Write-Host "  1. FECHE este PowerShell"                          -ForegroundColor Gray
Write-Host "  2. Abra um NOVO PowerShell (pode ser normal)"      -ForegroundColor Gray
Write-Host "  3. Execute: npm --version"                         -ForegroundColor Gray
Write-Host "  4. Se ok: cd E:\IA\meu-projeto-ia && docker-compose up" -ForegroundColor Gray
Write-Host ""
