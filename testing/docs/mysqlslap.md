# The mysqlslap database load test

## System requirements for the testing
- Windows 10 or newer
- Docker Desktop with Docker Compose
- PowerShell
- A local MySQL database
- Node.js and npm for database initialization and data generation

## What mysqlslap measures

mysqlslap is a load testing tool for MySQL databases. It simulates multiple concurrent database clients executing SQL queries. The tool reports the average, minimum and maximum execution time of the workload, the number of concurrent clients and the number of queries per client. This test measures the performance of retrieving screenings for a selected movie directly from the database, without involving the frontend or backend API.

## The mysqlslap usage

### Local setup

Run this test only against a local Docker database. Do not run load tests against shared or production databases.

From the repository root, start the MySQL container:
```powershell
    docker compose up -d --wait
```

Build the custom mysqlslap Docker image:
```powershell
    docker build -t cinema-mysqlslap testing/loads/mysqlslap
```

Verify that mysqlslap is installed:
```powershell
    docker run --rm cinema-mysqlslap --version
```

The custom Docker image contains the MySQL client tools and allows mysqlslap to run without installing it directly on the host operating system.

### Dataset preparation

The test uses the existing cinema project database and its data generation scripts.

For a fresh local database, initialize the database and generate a larger dataset:
```powershell
    cd backend
    npm ci
    if (!(Test-Path .env)) {
        Copy-Item .env.example .env
    }
    npm run db:migrate
    npm run db:seed
    $env:MOVIE_COUNT = "100"
    npm run movies:generate
```

Do not run db:fresh on an existing database, as it deletes existing data.

Check the total number of screenings:
```powershell
    docker exec apollo-kino-mysql mysql -uapollo -papollo apollo_kino -e "SELECT COUNT(*) AS screenings FROM screening;"
```

Find movies with the highest number of screenings:
```powershell
    docker exec apollo-kino-mysql mysql -uapollo -papollo apollo_kino -e "SELECT movie_id, COUNT(*) AS total FROM screening GROUP BY movie_id ORDER BY total DESC LIMIT 10;"
```

P.S. The selected movie ID is 46 with the most screenings total. Replace this ID in both SQL test files if a different dataset is used!

### Scenario test

The scenario simulates multiple users requesting the screening list for the same movie simultaneously. There's two testing options: with index usage & no index usage

The standard SQL query is:
```sql
    SELECT * FROM screening WHERE movie_id = 46 ORDER BY starts_at;
```

The second query disables index usage:
```sql
    SELECT * FROM screening USE INDEX () WHERE movie_id = 46 ORDER BY starts_at;
```

Both queries retrieve the same data. The purpose of the comparison is to measure how index usage affects database performance under concurrent load. No indexes are physically removed from the database.

### Configuration test

| Parameter | Value |
| --- | --- |
| Concurrent clients | 1, 10, 20, 50, 100 |
| Iterations | 5 |
| Queries per iteration | Approximately 10,000 |
| Operation | SELECT |
| Tested table | screening |
| Selected movie ID | 46 |
| Database | apollo_kino |
| Test modes | Standard and without indexes |

### Running tests

Run all commands from the repository root using PowerShell.

Run a short test to verify that the database connection and SQL query work correctly:
```powershell
    .\testing\loads\mysqlslap\run.ps1 -Concurrency 1 -Iterations 1 -Queries 10
```

Run a standard load test:
```powershell
    .\testing\loads\mysqlslap\run.ps1
```

Run a load test without indexes:
```powershell
    .\testing\loads\mysqlslap\run.ps1 -NoIndex
```

Run a custom load configuration:
```powershell
    .\testing\loads\mysqlslap\run.ps1 -Concurrency 50 -Iterations 5 -Queries 10000
```

### Saving the results

Save a standard load test:
```powershell
    .\testing\loads\mysqlslap\run.ps1 | Tee-Object -FilePath results-index.txt
```

Save a load test without indexes:
```powershell
    .\testing\loads\mysqlslap\run.ps1 -NoIndex | Tee-Object -FilePath results-no-index.txt
```

P.S. If PowerShell prevents script execution, allow script execution for the current terminal session:
```powershell
    Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
```

### Index verification

MySQL EXPLAIN is used to verify whether the query optimizer uses an index.

Standard query:
```powershell
    docker exec apollo-kino-mysql mysql -uapollo -papollo apollo_kino -e "EXPLAIN SELECT * FROM screening WHERE movie_id = 46 ORDER BY starts_at;"
```

Query without indexes:
```powershell
    docker exec apollo-kino-mysql mysql -uapollo -papollo apollo_kino -e "EXPLAIN SELECT * FROM screening USE INDEX () WHERE movie_id = 46 ORDER BY starts_at;"
```

The execution plans are compared to identify the selected index, access type, estimated number of examined rows and additional operations.

## Tests results

### Testing environment

| Component | Specification |
| --- | --- |
| CPU | AMD Ryzen 5 7500f 6-Core Processor |
| RAM | 32 GB DDR5 |
| Operating system | Windows 11 |
| MySQL version | 8.4.11 |
| mysqlslap version | 8.4.13 |
| Total screenings | 7268 |
| Screenings for selected movie (ID: 46) | 510 |
| Test date | 01-12-2026 |

### Standard test results

| Clients | Queries per client | Avg (s) | Min (s) | Max (s) | QPS |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1   | 10000 | 6.933 | 6.811 | 7.090 | 1442 |
| 10  | 1000  | 1.623 | 1.543 | 1.695 | 6161 |
| 20  | 500   | 1.591 | 1.544 | 1.627 | 6285 |
| 50  | 200   | 1.598 | 1.544 | 1.746 | 6258 |
| 100 | 100   | 1.678 | 1.616 | 1.768 | 5960 |

### Test results without indexes

| Clients | Queries per client | Avg (s) | Min (s) | Max (s) | QPS |
| ---: | ---: | ---: | ---: | ---: | ---: |
| 1   | 10000 | 20.419 | 20.150 | 20.642 | 490  |
| 10  | 1000  | 4.165  | 3.911  | 4.364  | 2401 |
| 20  | 500   | 4.142  | 3.963  | 4.393  | 2414 |
| 50  | 200   | 4.277  | 3.976  | 4.641  | 2338 |
| 100 | 100   | 4.147  | 4.023  | 4.370  | 2411 |

### Performance comparison

| Clients | Standard (s) | Without indexes (s) | Speedup | Time reduction |
| ---: | ---: | ---: | ---: | ---: |
| 1   | 6.933 | 20.419 | 2.95x | 66.05% |
| 10  | 1.623 | 4.165  | 2.57x | 61.03% |
| 20  | 1.591 | 4.142  | 2.60x | 61.59% |
| 50  | 1.598 | 4.277  | 2.68x | 62.64% |
| 100 | 1.678 | 4.147  | 2.47x | 59.54% |

### EXPLAIN results

| Parameter | With index | Without indexes |
| --- | --- | --- |
| Access type | ref | ALL |
| Selected index | screening_movie_id_index | NULL |
| Estimated rows | 510 | 7197 |
| Filtered | 100.00% | 1.92% |
| Extra | Using filesort | Using where; Using filesort |

The EXPLAIN results confirm that the standard query uses the `screening_movie_id_index` index, while the query without indexes performs a full table scan.

Using the index reduces the estimated number of examined rows from 7197 to 510, which is a reduction of approximately 93%.

Both queries require an additional sorting operation because of the `ORDER BY starts_at` clause.

A possible future optimization would be to introduce a composite index on `movie_id` and `starts_at` to improve filtering and sorting performance. This optimization was not tested in the current benchmark.

## Conclusion

The mysqlslap benchmark showed that database indexes significantly improve the performance of screening retrieval in the cinema project.

Both test modes were executed with 1, 10, 20, 50 and 100 concurrent clients, using 10,000 SQL queries per iteration and five iterations for each concurrency level.

The standard query was approximately 2.47 to 2.95 times faster than the query without indexes, reducing the total execution time by approximately 60–66%.

The highest throughput was achieved with 20 concurrent clients, reaching approximately 6,285 queries per second with an average execution time of 1.591 seconds. Without indexes, the same workload took 4.142 seconds and achieved approximately 2,414 queries per second.

Increasing the number of concurrent clients beyond 20 did not significantly improve throughput. This suggests that the tested workload may be approaching a performance limit in the local environment.

Based on these results, keeping indexes on frequently queried columns is recommended to improve screening retrieval performance and reduce database workload.

The benchmark measures database-level performance without involving frontend rendering, HTTP requests or backend processing. Therefore, these results represent local database performance rather than the performance of the entire application.

## References

- MySQL 8.4 Reference Manual - mysqlslap:
  https://dev.mysql.com/doc/refman/8.4/en/mysqlslap.html

- MySQL 8.4 Reference Manual - Index Hints:
  https://dev.mysql.com/doc/refman/8.4/en/index-hints.html