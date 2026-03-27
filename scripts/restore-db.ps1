<#
.SYNOPSIS
    Reserva Database Restore Script

.DESCRIPTION
    Restores the PostgreSQL reserva database from a backup file.

.PARAMETER BackupFile
    Path to the backup file to restore

.PARAMETER ListBackups
    List available backups without restoring

.EXAMPLE
    .\restore-db.ps1 -ListBackups
    # List available backups

.EXAMPLE
    .\restore-db.ps1 -BackupFile "C:\Backups\reserva\db\reserva_20240327-120000.backup"
    # Restore from specific backup
#>

param(
    [string]$BackupFile,
    [switch]$ListBackups
)

$ErrorActionPreference = "Stop"

# Configuration
$config = @{
    BackupPath = "C:\Backups\reserva\db"
    PgBinPath = "C:\PostgreSQL\16\bin"
    DbHost = "localhost"
    DbPort = "5432"
    DbName = "reserva"
    DbUser = "postgres"
}

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  RESERVA DATABASE RESTORE" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# List backups if requested
if ($ListBackups -or -not $BackupFile) {
    Write-Host "[INFO] Available backups:" -ForegroundColor Cyan
    Write-Host ""
    
    $backups = Get-ChildItem -Path $config.BackupPath -Filter "reserva_*.backup" -ErrorAction SilentlyContinue | 
        Sort-Object LastWriteTime -Descending
    
    if ($backups.Count -eq 0) {
        Write-Host "No backups found in $($config.BackupPath)" -ForegroundColor Yellow
        exit 0
    }
    
    $i = 1
    foreach ($backup in $backups) {
        $size = [math]::Round($backup.Length / 1MB, 2)
        Write-Host "  [$i] $($backup.Name) - $size MB - $($backup.LastWriteTime)" -ForegroundColor White
        $i++
    }
    
    Write-Host ""
    
    if (-not $BackupFile) {
        Write-Host "Usage: .\restore-db.ps1 -BackupFile <path>" -ForegroundColor Gray
        Write-Host ""
        exit 0
    }
}

# Validate backup file
if (-not (Test-Path $BackupFile)) {
    Write-Host "[ERROR] Backup file not found: $BackupFile" -ForegroundColor Red
    exit 1
}

# Find pg_restore
$pgRestore = Join-Path $config.PgBinPath "pg_restore.exe"
if (-not (Test-Path $pgRestore)) {
    $altPaths = @(
        "C:\PostgreSQL\18\bin\pg_restore.exe",
        "C:\PostgreSQL\17\bin\pg_restore.exe",
        "C:\PostgreSQL\15\bin\pg_restore.exe",
        "C:\Program Files\PostgreSQL\16\bin\pg_restore.exe"
    )
    
    foreach ($path in $altPaths) {
        if (Test-Path $path) {
            $pgRestore = $path
            break
        }
    }
    
    if (-not (Test-Path $pgRestore)) {
        Write-Host "[ERROR] pg_restore.exe not found." -ForegroundColor Red
        exit 1
    }
}

# Confirm restore
Write-Host "[WARNING] This will REPLACE the current database with the backup!" -ForegroundColor Red
Write-Host ""
Write-Host "Backup file: $BackupFile" -ForegroundColor Yellow
Write-Host "Database: $($config.DbName)" -ForegroundColor Yellow
Write-Host ""
$confirm = Read-Host "Type 'RESTORE' to confirm"

if ($confirm -ne "RESTORE") {
    Write-Host "[CANCELLED] Restore aborted." -ForegroundColor Yellow
    exit 0
}

# Check for password
if (-not $env:PGPASSWORD) {
    $secure = Read-Host "Enter PostgreSQL password" -AsSecureString
    $env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
}

# Stop IIS site to prevent connections
Write-Host ""
Write-Host "[PREPARE] Stopping ReservaAPI site..." -ForegroundColor Yellow
try {
    Stop-WebSite -Name "ReservaAPI" -ErrorAction SilentlyContinue
    Start-Sleep -Seconds 2
} catch {
    Write-Host "[WARNING] Could not stop IIS site" -ForegroundColor Yellow
}

# Restore database
Write-Host "[RESTORE] Restoring database..." -ForegroundColor Yellow

try {
    & $pgRestore `
        -h $config.DbHost `
        -p $config.DbPort `
        -U $config.DbUser `
        -d $config.DbName `
        -c `
        --if-exists `
        $BackupFile
    
    Write-Host "[SUCCESS] Database restored!" -ForegroundColor Green
    
} catch {
    Write-Host "[ERROR] Restore failed: $_" -ForegroundColor Red
}

# Start IIS site
Write-Host "[CLEANUP] Starting ReservaAPI site..." -ForegroundColor Yellow
try {
    Start-WebSite -Name "ReservaAPI" -ErrorAction SilentlyContinue
} catch {
    Write-Host "[WARNING] Could not start IIS site" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  RESTORE COMPLETE" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
