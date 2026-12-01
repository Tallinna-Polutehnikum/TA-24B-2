param(
    [switch]$NoIndex,
    [string]$Concurrency = "1,10,20,50,100",
    [int]$Iterations = 5,
    [int]$Queries = 10000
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
    --concurrency="$Concurrency" `
    --iterations=$Iterations `
    --number-of-queries=$Queries `
    --delimiter=";" `
    --query="$query"

if ($LASTEXITCODE -ne 0) {
    throw "mysqlslap failed with exit code $LASTEXITCODE"
}