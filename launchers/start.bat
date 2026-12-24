
@echo off
setlocal
cd /d "%~dp0.." || exit /b 1
if /i "%~1"=="build" goto build
if /i "%~1"=="dev" goto developer

powershell.exe -NoProfile -ExecutionPolicy Bypass -STA -Command ^
"Add-Type -AssemblyName System.Windows.Forms; ^
$form = New-Object System.Windows.Forms.Form; ^
$form.Text = 'Bradar Cinema Software Launcher'; ^
$form.ClientSize = New-Object System.Drawing.Size(540,370); ^
$form.StartPosition = 'CenterScreen'; ^
$form.FormBorderStyle = 'FixedDialog'; ^
$form.Font = New-Object System.Drawing.Font('Segoe UI',10); ^
$form.MaximizeBox = $false; ^
$form.MinimizeBox = $false; ^
$theme = (Get-ItemProperty -Path 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize' -Name AppsUseLightTheme -ErrorAction SilentlyContinue).AppsUseLightTheme; ^
$isDark = $theme -eq 0; ^
if ($isDark) { ^
    $form.BackColor = [System.Drawing.Color]::FromArgb(22,29,43); ^
    $form.ForeColor = [System.Drawing.Color]::FromArgb(232,240,250); ^
    $cardColor = [System.Drawing.Color]::FromArgb(36,49,68); ^
    $mutedColor = [System.Drawing.Color]::FromArgb(161,183,210); ^
    $cardHover = [System.Drawing.Color]::FromArgb(48,65,88); ^
} else { ^
    $form.BackColor = [System.Drawing.Color]::FromArgb(242,247,253); ^
    $form.ForeColor = [System.Drawing.Color]::FromArgb(32,49,70); ^
    $cardColor = [System.Drawing.Color]::FromArgb(227,237,250); ^
    $mutedColor = [System.Drawing.Color]::FromArgb(88,111,142); ^
    $cardHover = [System.Drawing.Color]::FromArgb(212,228,247); ^
}; ^
$brand = New-Object System.Windows.Forms.Label; ^
$brand.Text = 'BRADAR CINEMA'; ^
$brand.Location = New-Object System.Drawing.Point(34,24); ^
$brand.Size = New-Object System.Drawing.Size(470,22); ^
$brand.ForeColor = [System.Drawing.Color]::FromArgb(73,139,211); ^
$brand.Font = New-Object System.Drawing.Font('Segoe UI Semibold',9); ^
$form.Controls.Add($brand); ^
$heading = New-Object System.Windows.Forms.Label; ^
$heading.Text = 'Choose how to launch'; ^
$heading.Location = New-Object System.Drawing.Point(32,55); ^
$heading.Size = New-Object System.Drawing.Size(470,38); ^
$heading.Font = New-Object System.Drawing.Font('Segoe UI Semibold',20); ^
$form.Controls.Add($heading); ^
$subtitle = New-Object System.Windows.Forms.Label; ^
$subtitle.Text = 'Select a mode to start the site.'; ^
$subtitle.Location = New-Object System.Drawing.Point(35,100); ^
$subtitle.Size = New-Object System.Drawing.Size(470,25); ^
$subtitle.ForeColor = $mutedColor; ^
$form.Controls.Add($subtitle); ^
$build = New-Object System.Windows.Forms.Button; ^
$build.Text = 'BUILD MODE' + [Environment]::NewLine + 'User-mode preview. Promo release for show' + [Environment]::NewLine + [Environment]::NewLine + 'Start Build Mode'; ^
$build.Location = New-Object System.Drawing.Point(34,148); ^
$build.Size = New-Object System.Drawing.Size(228,142); ^
$build.TextAlign = [System.Drawing.ContentAlignment]::MiddleLeft; ^
$build.Padding = New-Object System.Windows.Forms.Padding(18,12,12,12); ^
$build.Font = New-Object System.Drawing.Font('Segoe UI Semibold',11); ^
$build.BackColor = [System.Drawing.Color]::FromArgb(63,120,189); ^
$build.ForeColor = [System.Drawing.Color]::White; ^
$build.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat; ^
$build.FlatAppearance.BorderSize = 0; ^
$build.FlatAppearance.MouseOverBackColor = [System.Drawing.Color]::FromArgb(52,106,174); ^
$build.DialogResult = [System.Windows.Forms.DialogResult]::Yes; ^
$form.Controls.Add($build); ^
$dev = New-Object System.Windows.Forms.Button; ^
$dev.Text = 'DEVELOPER MODE' + [Environment]::NewLine + 'For editing and development' + [Environment]::NewLine + [Environment]::NewLine + 'Start Developer Mode'; ^
$dev.Location = New-Object System.Drawing.Point(278,148); ^
$dev.Size = New-Object System.Drawing.Size(228,142); ^
$dev.TextAlign = [System.Drawing.ContentAlignment]::MiddleLeft; ^
$dev.Padding = New-Object System.Windows.Forms.Padding(18,12,12,12); ^
$dev.Font = New-Object System.Drawing.Font('Segoe UI Semibold',11); ^
$dev.BackColor = $cardColor; ^
$dev.ForeColor = $form.ForeColor; ^
$dev.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat; ^
$dev.FlatAppearance.BorderSize = 0; ^
$dev.FlatAppearance.MouseOverBackColor = $cardHover; ^
$dev.DialogResult = [System.Windows.Forms.DialogResult]::No; ^
$form.Controls.Add($dev); ^
$footer = New-Object System.Windows.Forms.Label; ^
$footer.Text = 'Build Mode disables editing. Developer Mode enables editing.'; ^
$footer.Location = New-Object System.Drawing.Point(35,318); ^
$footer.Size = New-Object System.Drawing.Size(470,24); ^
$footer.ForeColor = $mutedColor; ^
$footer.Font = New-Object System.Drawing.Font('Segoe UI',9); ^
$form.Controls.Add($footer); ^
$form.AcceptButton = $build; ^
$dwmCode = 'using System; using System.Runtime.InteropServices; public class DwmApi { [DllImport(@dwmapi.dll@)] public static extern int DwmSetWindowAttribute(IntPtr hwnd, int attribute, ref int value, int size); }'.Replace('@',[char]34); ^
Add-Type -TypeDefinition $dwmCode; ^
if ($isDark) { $darkMode = 1; $handle = $form.Handle; $status = [DwmApi]::DwmSetWindowAttribute($handle,20,[ref]$darkMode,4); if ($status -ne 0) { $status = [DwmApi]::DwmSetWindowAttribute($handle,19,[ref]$darkMode,4) } }; ^
$form.Add_FormClosing({ ^
    param($sender,$eventArgs) ^
    if ($sender.DialogResult -ne [System.Windows.Forms.DialogResult]::Yes -and $sender.DialogResult -ne [System.Windows.Forms.DialogResult]::No) { ^
        $closeMessage = [System.Windows.Forms.MessageBox]::Show($sender,'Goodbye!','Exit Launcher',[System.Windows.Forms.MessageBoxButtons]::OK,[System.Windows.Forms.MessageBoxIcon]::Information) ^
    } ^
}); ^
$result = $form.ShowDialog(); ^
$form.Dispose(); ^
if ($result -eq [System.Windows.Forms.DialogResult]::Yes) { exit 10 }; ^
if ($result -eq [System.Windows.Forms.DialogResult]::No) { exit 20 }; ^
exit 0"

if errorlevel 20 goto developer
if errorlevel 10 goto build
goto end

:build
set "MODE=build"
set "PORT=4173"
set "FALLBACK_PORT="
goto launch_services

:developer
set "MODE=dev"
set "PORT=5173"
set "FALLBACK_PORT=4300"
goto launch_services

:launch_services
echo Starting Bradar Cinema in %MODE% mode...
docker compose up -d --wait --wait-timeout 120
if errorlevel 1 exit /b 1

echo [Backend] Starting...
start "" /b node scripts/service.js backend %MODE%
call :wait_for_backend
if errorlevel 1 exit /b 1

echo [Frontend] Starting...
start "" /b node scripts/service.js frontend %MODE%
call :wait_for_frontend %PORT% %FALLBACK_PORT%
if errorlevel 1 exit /b 1
set /p PORT=<.bc-runtime\frontend-port

echo.
echo Site: http://localhost:%PORT%/
set /p API_PORT=<.bc-runtime\api-port
echo API:  http://localhost:%API_PORT%/
echo To stop both servers and Docker, run "bc stop" in another terminal.
start "" "http://localhost:%PORT%/"

rem Keep this terminal attached until both services exit.
powershell -NoProfile -Command "$services = foreach ($role in 'backend','frontend') { $owner = Get-Content -LiteralPath (Join-Path '.bc-runtime' ($role + '/owner')) -ErrorAction SilentlyContinue; if ($owner) { Get-Process -Id ([int]$owner) -ErrorAction SilentlyContinue } }; if ($services) { $services | Wait-Process -ErrorAction SilentlyContinue }"
goto end

:end
endlocal
exit /b 0

:wait_for_backend
echo Waiting for the backend to finish initializing...
powershell -NoProfile -Command "$deadline = (Get-Date).AddMinutes(5); do { $port = Get-Content -Raw '.bc-runtime/api-port' -ErrorAction SilentlyContinue; if ($port) { $port = $port.Trim(); try { $response = Invoke-WebRequest -UseBasicParsing -Uri ('http://localhost:' + $port + '/movies') -TimeoutSec 10; if ($response.StatusCode -eq 200) { Write-Host 'Backend is ready.'; exit 0 } } catch { } }; Start-Sleep -Seconds 2 } while ((Get-Date) -lt $deadline); Write-Error 'Backend did not become ready within 5 minutes. Frontend was not started.'; exit 1"
exit /b %errorlevel%

:wait_for_frontend
echo Waiting for Vite to start...
powershell -NoProfile -Command "$ports = @('%~1','%~2') | Where-Object { $_ }; $deadline = (Get-Date).AddMinutes(5); do { foreach ($port in $ports) { try { $response = Invoke-WebRequest -UseBasicParsing -Uri ('http://localhost:' + $port + '/') -TimeoutSec 10; if ($response.StatusCode -eq 200) { [System.IO.File]::WriteAllText((Join-Path '.bc-runtime' 'frontend-port'),$port); Write-Host ('Frontend is ready on port ' + $port); exit 0 } } catch { } }; Start-Sleep -Milliseconds 500 } while ((Get-Date) -lt $deadline); Write-Error 'Frontend did not start.'; exit 1"
exit /b %errorlevel%