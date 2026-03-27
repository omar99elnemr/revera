<#
.SYNOPSIS
    Reserva Database Backup Script

.DESCRIPTION
    Creates a backup of the PostgreSQL reserva database.
    Automatically removes backups older than the retention period.

.PARAMETER RetentionDays
    Number of days to keep backups (default: 7)

.EXAMPLE
    .\backup-db.ps1
    # Create backup with 7-day retention

.EXAMPLE
    .\backup-db.ps1 -RetentionDays 30
    # Keep backups for 30 days
#>

param(
    [int]$RetentionDays = 7
)

$ErrorActionPreference = "Stop"

# Configuration
$config = @{
    BackupPath = "C:\Backups\reserva\db"
    PgBinPath = "C:\PostgreSQL\16\bin"  # Adjust if different version
    DbHost = "localhost"
    DbPort = "5432"
    DbName = "reserva"
    DbUser = "postgres"
    # Password should be set via environment variable or .pgpass file
}

# Ensure backup directory exists
New-Item -ItemType Directory -Force -Path $config.BackupPath | Out-Null

$timestamp = Get-Date -Format "yyyyMMdd-HHmmss"
$backupFile = Join-Path $config.BackupPath "reserva_$timestamp.backup"

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  RESERVA DATABASE BACKUP" -ForegroundColor Cyan
Write-Host "  Timestamp: $timestamp" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# Check if pg_dump exists
$pgDump = Join-Path $config.PgBinPath "pg_dump.exe"
if (-not (Test-Path $pgDump)) {
    # Try common alternative paths
    $altPaths = @(
        "C:\PostgreSQL\18\bin\pg_dump.exe",
        "C:\PostgreSQL\17\bin\pg_dump.exe",
        "C:\PostgreSQL\15\bin\pg_dump.exe",
        "C:\Program Files\PostgreSQL\16\bin\pg_dump.exe",
        "C:\Program Files\PostgreSQL\18\bin\pg_dump.exe"
    )
    
    foreach ($path in $altPaths) {
        if (Test-Path $path) {
            $pgDump = $path
            break
        }
    }
    
    if (-not (Test-Path $pgDump)) {
        Write-Host "[ERROR] pg_dump.exe not found. Please update PgBinPath in script." -ForegroundColor Red
        exit 1
    }
}

Write-Host "[INFO] Using pg_dump: $pgDump" -ForegroundColor Gray

# Check for password
if (-not $env:PGPASSWORD) {
    Write-Host "[WARNING] PGPASSWORD environment variable not set." -ForegroundColor Yellow
    Write-Host "          Set it or use a .pgpass file for automated backups." -ForegroundColor Yellow
    Write-Host ""
    $secure = Read-Host "Enter PostgreSQL password" -AsSecureString
    $env:PGPASSWORD = [Runtime.InteropServices.Marshal]::PtrToStringAuto([Runtime.InteropServices.Marshal]::SecureStringToBSTR($secure))
}

# Create backup
Write-Host "[BACKUP] Creating database backup..." -ForegroundColor Yellow
Write-Host "         Database: $($config.DbName)" -ForegroundColor Gray
Write-Host "         Output: $backupFile" -ForegroundColor Gray

try {
    & $pgDump `
        -h $config.DbHost `
        -p $config.DbPort `
        -U $config.DbUser `
        -d $config.DbName `
        -F c `
        -f $backupFile
    
    if ($LASTEXITCODE -ne 0) {
        throw "pg_dump exited with code $LASTEXITCODE"
    }
    
    $fileSize = (Get-Item $backupFile).Length / 1MB
    Write-Host "[SUCCESS] Backup created: $([math]::Round($fileSize, 2)) MB" -ForegroundColor Green
    
} catch {
    Write-Host "[ERROR] Backup failed: $_" -ForegroundColor Red
    exit 1
}

# Cleanup old backups
Write-Host ""
Write-Host "[CLEANUP] Removing backups older than $RetentionDays days..." -ForegroundColor Yellow

$cutoffDate = (Get-Date).AddDays(-$RetentionDays)
$oldBackups = Get-ChildItem -Path $config.BackupPath -Filter "reserva_*.backup" | 
    Where-Object { $_.LastWriteTime -lt $cutoffDate }

if ($oldBackups.Count -gt 0) {
    foreach ($backup in $oldBackups) {
        Remove-Item $backup.FullName -Force
        Write-Host "         Removed: $($backup.Name)" -ForegroundColor Gray
    }
    Write-Host "[CLEANUP] Removed $($oldBackups.Count) old backup(s)" -ForegroundColor Green
} else {
    Write-Host "[CLEANUP] No old backups to remove" -ForegroundColor Gray
}

# List current backups
Write-Host ""
Write-Host "[INFO] Current backups:" -ForegroundColor Cyan
Get-ChildItem -Path $config.BackupPath -Filter "reserva_*.backup" | 
    Sort-Object LastWriteTime -Descending |
    Select-Object Name, @{N='Size (MB)';E={[math]::Round($_.Length/1MB, 2)}}, LastWriteTime |
    Format-Table -AutoSize

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  BACKUP COMPLETE" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
