# Performance report

## Environment and method

Windows QA workstation, Intel Core i5-8400H, eight logical processors available to Node, 16 GiB RAM, Node 24.16.0, Chrome 157.0.8103.80 and a Next.js production build. Browser measurements used a loopback Flask fixture with the repository’s SQLite test adapter and synthetic data. Some automated checks ran concurrently. These observations are diagnostic, and are unsuitable as production latency objectives. PostgreSQL 18.6 query-plan measurements used a separate disposable database and did not include application serialization or HTTP transfer.

Ledger and statement navigation timings include the browser harness’s readiness checks. API timing is the median of three complete local fetch-and-parse samples. Chart timing ends when the chart meter appears. Search, filter and page timings end after the displayed result changes. Memory is V8 used heap at the measured checkpoint, without forced garbage collection. PDF time ends when Chromium returns a print stream.

| Entries | Chart ready | Ledger ready | API median | Statement payload | Search / filter / next page | Statement ready | PDF preparation |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 100 | 341 ms | 500 ms | 26 ms | 39,354 B | 16 / 35 / 32 ms | 248 ms | 257 ms |
| 1,000 | 234 ms | 437 ms | 88 ms | 390,704 B | 22 / 37 / 33 ms | 429 ms | 1,401 ms |
| 5,000 | 413 ms | 883 ms | 275 ms | 1,959,891 B | 15 / 43 / 23 ms | 1,124 ms | 7,598 ms |
| 10,000 | 502 ms | 1,452 ms | 828 ms | 3,926,962 B | 31 / 59 / 49 ms | 2,795 ms | 30,679 ms |

| Entries | Ledger V8 heap | Statement V8 heap | PostgreSQL ledger read |
| ---: | ---: | ---: | ---: |
| 100 | 4.53 MiB | 5.57 MiB | 0.513 ms |
| 1,000 | 7.37 MiB | 6.68 MiB | 1.692 ms |
| 5,000 | 7.94 MiB | 14.07 MiB | 2.741 ms |
| 10,000 | 18.65 MiB | 34.35 MiB | 9.053 ms |

The benchmark verified the server balance, last running balance, starting balance on page two, reference-filtered balance, and exclusion of voided entries in the statement. PostgreSQL used the existing register index at 100, 1,000 and 5,000 rows. The 10,000-row fixture used a sequential scan, hash join and sort under its particular data distribution. Real plan choices depend on production cardinality and distribution.

## Route assets

Chrome Resource Timing encoded body sizes were observed in isolated navigations. The figures sum resources with reported sizes and exclude cache hits and cross-origin fonts whose transfer size was unavailable.

| View | JavaScript | CSS |
| --- | ---: | ---: |
| User Login | 144,647 B | 40,608 B |
| Calculator | 174,760 B | 40,259 B |
| Ledger | 158,661 B | 42,042 B |
| Statement | 147,692 B | 27,707 B |
| Admin dashboard | 11,175 B | 46,498 B |
| Invoice preview | 39,018 B | 35,602 B |

The 22 SVGs directly under the static artwork folder totaled 29,337 bytes, and the largest was 3,863 bytes. The screenshot runner waited for fonts and available visual assets before capture. Google Fonts transfer sizes were unavailable in the browser measurement. Component-level render profiling and remote-load budgets remain outside this run.

The application currently fetches the complete ledger snapshot for search and pagination and renders every posted row in the statement. The 10,000-entry results point to response size, document layout, and browser pagination as the main observable bottlenecks. Preserve the existing money rules and order in any future server-side filtering, streaming export or large-document change. No protected runtime code was modified.
