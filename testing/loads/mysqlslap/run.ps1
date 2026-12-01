param(
    [switch]$NoIndex
)

if ($NoIndex) {
    $file = "screenings-no-index.sql"
    Write-Host "Running test without indexes..." -ForegroundColor Yellow
} else {
    $file = "screenings.sql"
    Write-Host "Running standard test..." -ForegroundColor Green
}

$query = (Get-Content "$PSScriptRoot/$file" -Raw) -replace '\r?\n', ' '

docker run --rm --network container:apollo-kino-mysql cinema-mysqlslap `
    --host=127.0.0.1 `
    --user=apollo `
    --password=apollo `
    --create-schema=apollo_kino `
    --no-drop `
    --concurrency=1,10,20,50,100 `
    --iterations=5 `
    --number-of-queries=10000 `
    --delimiter=";" `
    --query="$query"