<#
.SYNOPSIS
    Reserva Deployment Script for IIS (reserva.parkfood.com)

.DESCRIPTION
    Deploys backend API and/or frontend to IIS with backup and rollback support.

.PARAMETER BackendOnly
    Deploy only the backend API

.PARAMETER FrontendOnly
    Deploy only the frontend

.PARAMETER SourcePath
    Path to published files (default: current directory)

.EXAMPLE
    .\deploy-reserva.ps1
    # Full deployment (backend + frontend)

.EXAMPLE
    .\deploy-reserva.ps1 -BackendOnly
    # Deploy only backend

.EXAMPLE
    .\deploy-reserva.ps1 -FrontendOnly
    # Deploy only frontend
#>

param(
    [switch]$BackendOnly,
    [switch]$FrontendOnly,
    [string]$SourcePath = "."
)

$ErrorActionPreference = "Stop"

# Configuration
$config = @{
    ApiPath = "C:\inetpub\reserva\api"
    WebPath = "C:\inetpub\reserva\web"
    BackupPath = "C:\Backups\reserva\app"
    ApiSiteName = "ReservaAPI"
    WebSiteName = "ReservaWeb"
    ApiPoolName = "ReservaAPI"
    WebPoolName = "ReservaWeb"
}

# Ensure backup directory exists
New-Item -ItemType Directory -Force -Path $config.BackupPath | Out-Null

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupDir = Join-Path $config.BackupPath $timestamp

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  RESERVA DEPLOYMENT SCRIPT" -ForegroundColor Cyan
Write-Host "  Domain: reserva.parkfood.com" -ForegroundColor Cyan
Write-Host "  Timestamp: $timestamp" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# --- BACKEND DEPLOYMENT ---
if (-not $FrontendOnly) {
    Write-Host "[BACKEND] Starting deployment..." -ForegroundColor Yellow
    
    # Check source exists
    $apiSource = Join-Path $SourcePath "api"
    if (-not (Test-Path $apiSource)) {
        $apiSource = $SourcePath
        if (-not (Test-Path (Join-Path $apiSource "Reserva.API.dll"))) {
            Write-Host "[ERROR] Cannot find API source files. Expected Reserva.API.dll in $apiSource" -ForegroundColor Red
            exit 1
        }
    }
    
    # Backup current
    Write-Host "[BACKEND] Backing up current deployment..." -ForegroundColor Gray
    $apiBackup = Join-Path $backupDir "api"
    New-Item -ItemType Directory -Force -Path $apiBackup | Out-Null
    
    if (Test-Path $config.ApiPath) {
        Get-ChildItem -Path $config.ApiPath -Exclude "logs","appsettings.Production.json" | 
            Copy-Item -Destination $apiBackup -Recurse -Force
    }
    
    # Stop site
    Write-Host "[BACKEND] Stopping IIS site..." -ForegroundColor Gray
    try {
        Stop-WebSite -Name $config.ApiSiteName -ErrorAction SilentlyContinue
        Start-Sleep -Seconds 2
    } catch {
        Write-Host "[WARNING] Could not stop site (may not exist yet)" -ForegroundColor Yellow
    }
    
    # Copy new files (preserve appsettings.Production.json and logs)
    Write-Host "[BACKEND] Copying new files..." -ForegroundColor Gray
    Get-ChildItem -Path $apiSource -Exclude "appsettings.Production.json","logs" |
        Copy-Item -Destination $config.ApiPath -Recurse -Force
    
    # Ensure logs directory exists
    $logsPath = Join-Path $config.ApiPath "logs"
    New-Item -ItemType Directory -Force -Path $logsPath | Out-Null
    
    # Set permissions
    Write-Host "[BACKEND] Setting permissions..." -ForegroundColor Gray
    icacls $logsPath /grant "IIS AppPool\$($config.ApiPoolName):(OI)(CI)F" /Q
    
    # Start site
    Write-Host "[BACKEND] Starting IIS site..." -ForegroundColor Gray
    Start-WebSite -Name $config.ApiSiteName
    
    Write-Host "[BACKEND] Deployment complete!" -ForegroundColor Green
    Write-Host ""
}

# --- FRONTEND DEPLOYMENT ---
if (-not $BackendOnly) {
    Write-Host "[FRONTEND] Starting deployment..." -ForegroundColor Yellow
    
    # Check source exists
    $webSource = Join-Path $SourcePath "web"
    if (-not (Test-Path $webSource)) {
        $webSource = Join-Path $SourcePath "dist"
        if (-not (Test-Path $webSource)) {
            $webSource = $SourcePath
        }
    }
    
    if (-not (Test-Path (Join-Path $webSource "index.html"))) {
        Write-Host "[ERROR] Cannot find frontend source files. Expected index.html in $webSource" -ForegroundColor Red
        exit 1
    }
    
    # Backup current
    Write-Host "[FRONTEND] Backing up current deployment..." -ForegroundColor Gray
    $webBackup = Join-Path $backupDir "web"
    New-Item -ItemType Directory -Force -Path $webBackup | Out-Null
    
    if (Test-Path $config.WebPath) {
        Get-ChildItem -Path $config.WebPath -Exclude "web.config" | 
            Copy-Item -Destination $webBackup -Recurse -Force
    }
    
    # Copy new files (preserve web.config)
    Write-Host "[FRONTEND] Copying new files..." -ForegroundColor Gray
    Get-ChildItem -Path $webSource -Exclude "web.config" |
        Copy-Item -Destination $config.WebPath -Recurse -Force
    
    # Copy web.config if it doesn't exist
    $webConfigDest = Join-Path $config.WebPath "web.config"
    if (-not (Test-Path $webConfigDest)) {
        $webConfigSource = Join-Path $webSource "web.config"
        if (Test-Path $webConfigSource) {
            Copy-Item $webConfigSource $webConfigDest
        } else {
            Write-Host "[WARNING] web.config not found in source. Please copy manually." -ForegroundColor Yellow
        }
    }
    
    Write-Host "[FRONTEND] Deployment complete!" -ForegroundColor Green
    Write-Host ""
}

# --- SUMMARY ---
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  DEPLOYMENT COMPLETE" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Backup saved to: $backupDir" -ForegroundColor Gray
Write-Host ""
Write-Host "Verify deployment:" -ForegroundColor Yellow
Write-Host "  - Frontend: https://reserva.parkfood.com" -ForegroundColor White
Write-Host "  - API Health: http://localhost:5000/api/auth/me" -ForegroundColor White
Write-Host ""
Write-Host "To rollback, copy files from backup directory." -ForegroundColor Gray
Write-Host ""
