# Test results

## Estimate Library Edit checkpoint - 26 November 2026

- Chromium restored all 15 inputs, recalculated the estimate from PKR 408,190 to PKR 418,090 and confirmed that saving retained the original reference without a duplicate. The changes persisted after refresh. Reopen produced a separate reference.
- Two clicks during a delayed save sent one PUT. A simulated failure preserved the draft and saved record, retry succeeded, and cancelling the refresh warning preserved unsaved changes.
- A second user presenting their own CSRF token received HTTP 404 for the update attempt. Direct Edit navigation displayed the record-not-found message.
- The checkpoint recorded 249 offline backend passes with seven PostgreSQL-only skips, plus 13 frontend passes. ESLint, TypeScript and the production Next.js build passed. The full browser walkthrough used Next.js with its local Flask fallback. Direct Flask/Jinja Edit also restored the revised title and invoice value. [Detailed results](estimate-edit-verification/REPORT.md)

## Commands and results

| Check | Command | Result |
| --- | --- | --- |
| Frontend tests | `npm.cmd test` from `web` | 13 passed |
| ESLint | `npm.cmd run lint` from `web` | Passed |
| TypeScript | `.
ode_modules.bin	sc.cmd --noEmit` from `web` | Passed |
| Production build | `npm.cmd run build` from `web` | Passed |
| Offline backend and integration | `.venv/Scripts/python.exe -m pytest -o addopts= -q -rs -p no:cacheprovider --basetemp <unique-D:-directory>` | 248 passed, 7 PostgreSQL-only skips |
| PostgreSQL backend and integration | `.venv/Scripts/python.exe -m pytest --postgres -o addopts= -q -rs -p no:cacheprovider --basetemp <unique-D:-directory>` with a disposable localhost database ending in `_test` | 255 passed, no skips |
| npm advisories | `npm.cmd audit --json` from `web` | Zero known advisories returned |
| Python runtime advisories | `uvx --python 3.12 pip-audit --requirement requirements.txt --no-deps --disable-pip --format json` | Twelve pinned runtime packages checked, zero known advisories returned |
| Protected authentication | `node web/scripts/check-login-visual.mjs --visual` with isolated local Chromium and the QA origin | Protected hashes, isolation and approved captures passed. The capture waited for registration artwork to decode. |
| Local browser workflows | PowerShell-launched headless Chrome and Edge using CDP and synthetic fixtures | See [visual QA](VISUAL-QA-REPORT.md) and [performance](PERFORMANCE-REPORT.md) |

The first npm advisory call failed in the restricted network environment. An authorized rerun returned the registry result. The initial Python advisory wrapper failed while upgrading pip in an isolated environment. Auditing pinned requirements directly succeeded.

The same Python audit command with requirements.lock checked 18 runtime and development packages and returned zero known advisories.

## Offline skips

| Test | PostgreSQL-specific assertion |
| --- | --- |
| `test_live_postgres_import_integrity_and_sequences` | Imported identity sequence integrity |
| `test_live_postgres_migration_checksum_guard` | Applied migration checksum enforcement |
| `test_init_db_is_safe_to_run_again` | Migration replay |
| `test_real_copy_preserves_everything` | Import from SQLite into PostgreSQL |
| `test_refuses_a_target_that_already_has_data` | Populated-target import rejection |
| `test_postgres_concurrent_posting` | Owner locking under concurrent posting |
| `test_postgres_private_table_privileges` | Private-table grants |

All seven passed during the full PostgreSQL suite.
