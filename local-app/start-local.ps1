$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    if (-not (Test-Path -LiteralPath 'node_modules/esbuild')) {
        throw 'Chưa có dependencies. Chạy npm ci trong local-app trước.'
    }
    node build.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Build thất bại; chưa khởi động server.' }
    node server.mjs
    if ($LASTEXITCODE -ne 0) { throw 'Server dừng với lỗi. Kiểm tra port có đang dùng hay không.' }
}
finally { Pop-Location }
