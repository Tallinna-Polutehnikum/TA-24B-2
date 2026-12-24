@echo off
setlocal
cd /d "%~dp0.."

powershell.exe -NoProfile -ExecutionPolicy Bypass -STA -Command ^
"Add-Type -AssemblyName System.Windows.Forms; ^
Add-Type -AssemblyName System.Drawing; ^
$form = New-Object System.Windows.Forms.Form; ^
$form.Text = 'Bradar Cinema Administration Launcher'; ^
$form.ClientSize = New-Object System.Drawing.Size(540,280); ^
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
    $mutedColor = [System.Drawing.Color]::FromArgb(161,183,210); ^
} else { ^
    $form.BackColor = [System.Drawing.Color]::FromArgb(242,247,253); ^
    $form.ForeColor = [System.Drawing.Color]::FromArgb(32,49,70); ^
    $mutedColor = [System.Drawing.Color]::FromArgb(88,111,142); ^
}; ^
$brand = New-Object System.Windows.Forms.Label; ^
$brand.Text = 'BRADAR CINEMA'; ^
$brand.Location = New-Object System.Drawing.Point(34,24); ^
$brand.Size = New-Object System.Drawing.Size(470,22); ^
$brand.ForeColor = [System.Drawing.Color]::FromArgb(73,139,211); ^
$brand.Font = New-Object System.Drawing.Font('Segoe UI Semibold',9); ^
$form.Controls.Add($brand); ^
$heading = New-Object System.Windows.Forms.Label; ^
$heading.Text = 'Administration'; ^
$heading.Location = New-Object System.Drawing.Point(32,55); ^
$heading.Size = New-Object System.Drawing.Size(470,38); ^
$heading.Font = New-Object System.Drawing.Font('Segoe UI Semibold',20); ^
$form.Controls.Add($heading); ^
$subtitle = New-Object System.Windows.Forms.Label; ^
$subtitle.Text = 'Open the employee ticket administration panel.'; ^
$subtitle.Location = New-Object System.Drawing.Point(35,100); ^
$subtitle.Size = New-Object System.Drawing.Size(470,25); ^
$subtitle.ForeColor = $mutedColor; ^
$form.Controls.Add($subtitle); ^
$openButton = New-Object System.Windows.Forms.Button; ^
$openButton.Text = 'OPEN ADMINISTRATION PANEL'; ^
$openButton.Location = New-Object System.Drawing.Point(34,148); ^
$openButton.Size = New-Object System.Drawing.Size(472,62); ^
$openButton.TextAlign = [System.Drawing.ContentAlignment]::MiddleCenter; ^
$openButton.Font = New-Object System.Drawing.Font('Segoe UI Semibold',12); ^
$openButton.BackColor = [System.Drawing.Color]::FromArgb(63,120,189); ^
$openButton.ForeColor = [System.Drawing.Color]::White; ^
$openButton.FlatStyle = [System.Windows.Forms.FlatStyle]::Flat; ^
$openButton.FlatAppearance.BorderSize = 0; ^
$openButton.FlatAppearance.MouseOverBackColor = [System.Drawing.Color]::FromArgb(52,106,174); ^
$openButton.DialogResult = [System.Windows.Forms.DialogResult]::Yes; ^
$form.Controls.Add($openButton); ^
$footer = New-Object System.Windows.Forms.Label; ^
$footer.Text = 'Developer Mode or Build Mode must already be running.'; ^
$footer.Location = New-Object System.Drawing.Point(35,238); ^
$footer.Size = New-Object System.Drawing.Size(470,24); ^
$footer.ForeColor = $mutedColor; ^
$footer.Font = New-Object System.Drawing.Font('Segoe UI',9); ^
$form.Controls.Add($footer); ^
$form.AcceptButton = $openButton; ^
$dwmCode = 'using System; using System.Runtime.InteropServices; public class DwmApi { [DllImport(@dwmapi.dll@)] public static extern int DwmSetWindowAttribute(IntPtr hwnd, int attribute, ref int value, int size); }'.Replace('@',[char]34); ^
Add-Type -TypeDefinition $dwmCode; ^
if ($isDark) { $darkMode = 1; $handle = $form.Handle; $status = [DwmApi]::DwmSetWindowAttribute($handle,20,[ref]$darkMode,4); if ($status -ne 0) { $status = [DwmApi]::DwmSetWindowAttribute($handle,19,[ref]$darkMode,4) } }; ^
$result = $form.ShowDialog(); ^
$form.Dispose(); ^
if ($result -eq [System.Windows.Forms.DialogResult]::Yes) { exit 10 }; ^
exit 0"

if errorlevel 10 goto open_admin
goto end

:open_admin
powershell -NoProfile -ExecutionPolicy Bypass -Command ^
"Add-Type -AssemblyName System.Windows.Forms; $backendReady=$false; foreach ($apiPort in @('3000','3100')) { try { $response=Invoke-WebRequest -UseBasicParsing -Uri ('http://localhost:' + $apiPort + '/movies') -TimeoutSec 3; if ($response.StatusCode -eq 200) { $backendReady=$true; break } } catch {} }; if (-not $backendReady) { [void][System.Windows.Forms.MessageBox]::Show('Start Developer Mode or Build Mode with start.bat first.','Bradar Cinema Administration','OK','Warning'); exit 1 }; $frontPort=$null; foreach ($candidate in @('5173','4300','4173')) { try { $response=Invoke-WebRequest -UseBasicParsing -Uri ('http://localhost:' + $candidate + '/') -TimeoutSec 3; if ($response.StatusCode -eq 200) { $frontPort=$candidate; break } } catch {} }; if (-not $frontPort) { [void][System.Windows.Forms.MessageBox]::Show('Frontend is not ready. Start Developer Mode or Build Mode with start.bat first.','Bradar Cinema Administration','OK','Warning'); exit 1 }; Start-Process ('http://localhost:' + $frontPort + '/admin/login')"
if errorlevel 1 exit /b 1

:end
endlocal
exit /b 0