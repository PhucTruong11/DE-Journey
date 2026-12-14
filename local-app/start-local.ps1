param(
    [switch]$Rebuild,
    [switch]$AppWindow,
    [int]$Port = $(if ($env:PORT) { [int]$env:PORT } else { 4173 })
)

$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    if (-not (Test-Path -LiteralPath 'node_modules/esbuild') -or -not (Test-Path -LiteralPath 'node_modules/three')) {
        throw 'Chưa có dependencies. Chạy npm ci trong local-app trước.'
    }

    $distContent = Join-Path $PSScriptRoot 'dist/content.json'
    $needsBuild = $Rebuild -or -not (Test-Path -LiteralPath $distContent)
    if (-not $needsBuild) {
        $distTime = (Get-Item -LiteralPath $distContent).LastWriteTimeUtc
        $repoRoot = Split-Path -Parent $PSScriptRoot
        $watchFiles = @()
        $watchFiles += Get-ChildItem -LiteralPath $PSScriptRoot -File -ErrorAction SilentlyContinue |
            Where-Object { $_.Extension -in '.mjs','.css' -or $_.Name -eq 'index.html' }
        $watchFiles += Get-ChildItem -LiteralPath (Join-Path $PSScriptRoot 'src') -File -Recurse -ErrorAction SilentlyContinue
        $watchFiles += Get-ChildItem -LiteralPath $repoRoot -File -Filter '*.md' -Recurse -ErrorAction SilentlyContinue |
            Where-Object { $_.FullName -notmatch '\\(node_modules|dist|\.git|\.cleanup-backup|local-app)\\' }
        $latestSource = $watchFiles | Sort-Object LastWriteTimeUtc -Descending | Select-Object -First 1
        if ($latestSource -and $latestSource.LastWriteTimeUtc -gt $distTime) {
            $needsBuild = $true
        }
    }

    if ($needsBuild) {
        Write-Host 'Đang build lại nội dung và assets...' -ForegroundColor Cyan
        node build.mjs
        if ($LASTEXITCODE -ne 0) { throw 'Build thất bại; chưa khởi động server.' }
    } else {
        Write-Host 'Nội dung không đổi — bỏ qua build (dùng -Rebuild để ép build lại).' -ForegroundColor DarkGray
    }

    $env:PORT = "$Port"
    if ($AppWindow) {
        $url = "http://127.0.0.1:$Port/#projects"
        $browser = @(
            (Get-Command msedge -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -ErrorAction SilentlyContinue),
            "${env:ProgramFiles(x86)}\Microsoft\Edge\Application\msedge.exe",
            "$env:ProgramFiles\Microsoft\Edge\Application\msedge.exe",
            (Get-Command chrome -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -ErrorAction SilentlyContinue),
            "$env:ProgramFiles\Google\Chrome\Application\chrome.exe"
        ) | Where-Object { $_ -and (Test-Path -LiteralPath $_) } | Select-Object -First 1

        if ($browser) {
            Start-Job -ScriptBlock {
                param($exe, $targetUrl)
                Start-Sleep -Milliseconds 700
                Start-Process -FilePath $exe -ArgumentList "--app=$targetUrl"
            } -ArgumentList $browser, $url | Out-Null
            Write-Host "Mở cửa sổ ứng dụng độc lập tại $url" -ForegroundColor Green
        } else {
            Write-Host "Không tìm thấy Edge/Chrome; mở thủ công $url trong trình duyệt." -ForegroundColor Yellow
        }
    }

    node server.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Server dừng với lỗi. Kiểm tra port có đang dùng hay không.' }
}
finally { Pop-Location }
