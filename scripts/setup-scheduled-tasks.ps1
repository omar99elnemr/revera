<#
.SYNOPSIS
    Sets up scheduled tasks for Reserva maintenance

.DESCRIPTION
    Creates scheduled tasks for:
    - Daily database backup at 2 AM
    - Let's Encrypt certificate renewal (handled by win-acme)

.EXAMPLE
    .\setup-scheduled-tasks.ps1
#>

$ErrorActionPreference = "Stop"

Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  RESERVA SCHEDULED TASKS SETUP" -ForegroundColor Cyan
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""

# Database Backup Task
Write-Host "[TASK] Creating daily database backup task..." -ForegroundColor Yellow

$taskName = "Reserva DB Backup"
$existingTask = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue

if ($existingTask) {
    Write-Host "       Task already exists. Updating..." -ForegroundColor Gray
    Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
}

$action = New-ScheduledTaskAction `
    -Execute "powershell.exe" `
    -Argument "-ExecutionPolicy Bypass -File C:\Scripts\backup-db.ps1" `
    -WorkingDirectory "C:\Scripts"

$trigger = New-ScheduledTaskTrigger -Daily -At 2am

$settings = New-ScheduledTaskSettingsSet `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries `
    -StartWhenAvailable `
    -ExecutionTimeLimit (New-TimeSpan -Hours 1)

$principal = New-ScheduledTaskPrincipal `
    -UserId "SYSTEM" `
    -LogonType ServiceAccount `
    -RunLevel Highest

Register-ScheduledTask `
    -TaskName $taskName `
    -Action $action `
    -Trigger $trigger `
    -Settings $settings `
    -Principal $principal `
    -Description "Daily backup of Reserva PostgreSQL database" | Out-Null

Write-Host "[SUCCESS] Database backup task created (runs daily at 2 AM)" -ForegroundColor Green

# Weekly Database Maintenance Task
Write-Host ""
Write-Host "[TASK] Creating weekly database maintenance task..." -ForegroundColor Yellow

$taskName = "Reserva DB Maintenance"
$existingTask = Get-ScheduledTask -TaskName $taskName -ErrorAction SilentlyContinue

if ($existingTask) {
    Write-Host "       Task already exists. Updating..." -ForegroundColor Gray
    Unregister-ScheduledTask -TaskName $taskName -Confirm:$false
}

# Create maintenance script inline
$maintenanceScript = @'
$env:PGPASSWORD = "YOUR_DB_PASSWORD"
& "C:\PostgreSQL\16\bin\psql.exe" -h localhost -U postgres -d reserva -c "VACUUM ANALYZE;"
'@

$maintenanceScriptPath = "C:\Scripts\maintenance-db.ps1"
Set-Content -Path $maintenanceScriptPath -Value $maintenanceScript -Force

$action = New-ScheduledTaskAction `
    -Execute "powershell.exe" `
    -Argument "-ExecutionPolicy Bypass -File $maintenanceScriptPath" `
    -WorkingDirectory "C:\Scripts"

$trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Sunday -At 3am

Register-ScheduledTask `
    -TaskName $taskName `
    -Action $action `
    -Trigger $trigger `
    -Settings $settings `
    -Principal $principal `
    -Description "Weekly VACUUM ANALYZE on Reserva database" | Out-Null

Write-Host "[SUCCESS] Database maintenance task created (runs Sundays at 3 AM)" -ForegroundColor Green

# Summary
Write-Host ""
Write-Host "============================================" -ForegroundColor Cyan
Write-Host "  SCHEDULED TASKS CREATED" -ForegroundColor Green
Write-Host "============================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "Tasks created:" -ForegroundColor White
Write-Host "  1. Reserva DB Backup - Daily at 2:00 AM" -ForegroundColor Gray
Write-Host "  2. Reserva DB Maintenance - Sunday at 3:00 AM" -ForegroundColor Gray
Write-Host ""
Write-Host "NOTE: Let's Encrypt renewal is handled by win-acme's own task." -ForegroundColor Yellow
Write-Host "      Run win-acme to set up SSL certificate renewal." -ForegroundColor Yellow
Write-Host ""
Write-Host "IMPORTANT: Update the database password in:" -ForegroundColor Red
Write-Host "  - C:\Scripts\backup-db.ps1 (set PGPASSWORD env var)" -ForegroundColor Gray
Write-Host "  - C:\Scripts\maintenance-db.ps1" -ForegroundColor Gray
Write-Host ""
Write-Host "View tasks: Get-ScheduledTask -TaskName 'Reserva*'" -ForegroundColor Gray
Write-Host ""
