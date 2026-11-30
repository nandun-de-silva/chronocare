# CC-98: Performance and Load Testing Report

- **Project:** ChronoCare – Hospital Appointment Booking System
- **Task:** CC-98 – Performance and Load Testing Against NFR Targets
- **Branch:** `feature/CC-98-load-tests`
- **Testing date:** 30 November 2026
- **Testing tool:** Grafana k6 v2.4.0
- **Status:** Testing completed; performance improvements required

---

## 1. Introduction

This report documents the performance and load testing conducted for the ChronoCare hospital appointment booking system. The purpose was to evaluate the system against the specified non-functional requirements (NFRs), particularly response times, concurrent user activity, page-loading performance and automated test coverage.

The tests focused on four main operations:

- Doctor search
- Appointment booking and confirmation
- Appointment rescheduling
- Appointment cancellation

The frontend was also evaluated using Chrome DevTools under a Fast 4G network-throttling profile. Jest coverage results were reviewed to assess the back-end testing coverage.

## 2. Testing Tool Selection

**Selected tool: Grafana k6**

k6 was selected because it supports JavaScript-based test scripts, virtual-user simulation, response-time measurements and configurable performance thresholds.

It was suitable for this task because it allowed the four API operations to be tested separately and provided useful measurements, including average response time, the 95th percentile (p95), successful checks and failed HTTP requests.

The test scripts were implemented using JavaScript and stored in:

`server/tests/performance/load-test.js`

The test-data preparation script was stored in:

`server/tests/performance/prepare-fixtures.js`

## 3. Test Environment

### 3.1 Hardware and software

| Component | Specification |
|---|---|
| Processor | Intel Core i5-1155G7 @ 2.50 GHz |
| RAM | 7.71 GB usable (approximately 8 GB installed) |
| Operating system | Windows 11 Home Single Language, 64-bit |
| OS version | 10.0.26200 |
| Graphics | Intel Iris Xe Graphics and NVIDIA GeForce MX450 |
| Project drive | E: NTFS |
| Project drive capacity | 278.83 GB |
| Available drive space | 237.22 GB |
| Node.js | v26.12.1 |
| npm | 11.20.0 |
| Database | MySQL 8 |
| Prisma | 6.19.3 |
| Load-testing tool | Grafana k6 v2.4.0 |
| Frontend | React with Vite |
| Backend | Node.js application |

### 3.2 Test database and data volume

A separate database named `chronocare_load_test_test` was created for performance testing. This isolated the test data from the main development database.

The database size recorded during testing was **23.55 MB**.

The initial seeded dataset included:

| Data category | Records |
|---|---:|
| Clinics | 5 |
| Doctors | 50 |
| Patients | 1,000 |
| Appointments | 10,000 |
| Sessions | 5,000 |
| Time slots | 40,000 |
| Slot allocations | 2,690 |
| Appointment history records | 18,740 |
| Feedback records | 1,548 |
| Support requests | 200 |
| FAQ entries | 3 |

Additional performance-test fixtures were generated:

| Fixture category | Records |
|---|---:|
| Test patients | 300 |
| Authenticated sessions | 300 |
| Appointment slots | 400 |
| Booking fixtures | 100 |
| Rescheduling appointments | 100 |
| Cancellation appointments | 100 |

The generated fixtures provided authenticated test users and appointment data for the load-testing scripts.

## 4. Load-Testing Methodology

The four operations were tested separately using k6.

The mutation tests used one iteration per virtual user, with 100 virtual users configured. Each operation used its own prepared test fixtures to avoid reusing appointments or appointment slots that had already been modified.

The search test ran with 100 virtual users for one minute.

The following performance thresholds were configured:

| Requirement | Target |
|---|---|
| Doctor search response time | p95 below 2,000 ms |
| Booking response time | p95 below 3,000 ms |
| Rescheduling response time | p95 below 3,000 ms |
| Cancellation response time | p95 below 3,000 ms |
| Successful test checks | Above 95% |

For booking, the measured booking-flow duration included appointment creation and confirmation.

The tests were conducted locally using the development environment and the isolated MySQL test database. Therefore, the results represent the performance observed on the recorded test machine rather than a production deployment.

## 5. Load-Testing Results

### 5.1 Doctor search

**Test operation:** `GET /api/doctors?limit=20`

| Measurement | Result |
|---|---:|
| Configured virtual users | 100 |
| Test duration | 1 minute |
| Total requests | 4,574 |
| Average response time | 1.32 seconds |
| Median response time | 1.28 seconds |
| 90th percentile | 1.63 seconds |
| 95th percentile | 1.78 seconds |
| Maximum response time | 2.15 seconds |
| Successful checks | 100% |
| Failed HTTP requests | 0% |

**Result: Passed**

The p95 response time was 1.78 seconds, which is below the 2-second target. All recorded checks succeeded, and no HTTP requests failed.

Therefore, the search operation met NFR-PERF-01 in this local test environment.

### 5.2 Appointment booking and confirmation

**Test operations:**
- `POST /api/appointments`
- `POST /api/appointments/:appointmentId/confirm`

The booking test measured the complete process of creating an appointment and confirming it.

| Measurement | Result |
|---|---:|
| Configured virtual users | 100 |
| Completed booking flows | 100 |
| Appointment creation checks | 100/100 successful |
| Confirmation checks | 100/100 successful |
| Total successful checks | 200/200 |
| Average booking-flow duration | 1.29 seconds |
| Median booking-flow duration | 1.29 seconds |
| 90th percentile | 1.50 seconds |
| 95th percentile | 1.54 seconds |
| Maximum booking-flow duration | 1.56 seconds |
| HTTP request p95 | 866.82 ms |
| Failed HTTP requests | 0% |

**Result: Passed**

All 100 appointment creation requests returned HTTP 201, and all 100 confirmation requests returned HTTP 200.

The booking-flow p95 was 1.54 seconds, which is below the 3-second target.

Therefore, the booking operation met the relevant part of NFR-PERF-02 in this local test environment.

### 5.3 Appointment rescheduling

**Test operation:** `PATCH /api/appointments/:appointmentId/reschedule`

| Measurement | Result |
|---|---:|
| Configured virtual users | 100 |
| Completed iterations | 100 |
| Successful requests | 100 |
| Successful checks | 100% |
| Average response time | 657 ms |
| Median response time | 630.14 ms |
| 90th percentile | 1.01 seconds |
| 95th percentile | 1.05 seconds |
| Maximum response time | 1.07 seconds |
| Failed HTTP requests | 0% |

**Result: Passed**

All 100 rescheduling requests returned HTTP 200. The p95 response time was 1.05 seconds, which is below the 3-second target.

Therefore, rescheduling met the relevant part of NFR-PERF-02 in this local test environment.

### 5.4 Appointment cancellation

**Test operation:** `POST /api/appointments/:appointmentId/cancel`

| Measurement | Result |
|---|---:|
| Configured virtual users | 100 |
| Completed iterations | 100 |
| Successful requests | 100 |
| Successful checks | 100% |
| Average response time | 563 ms |
| Median response time | 524.16 ms |
| 90th percentile | 816 ms |
| 95th percentile | 822.7 ms |
| Maximum response time | 945.97 ms |
| Failed HTTP requests | 0% |

**Result: Passed**

All 100 cancellation requests returned HTTP 200. The p95 response time was approximately 823 ms, which is comfortably below the 3-second target.

Therefore, cancellation met the relevant part of NFR-PERF-02 in this local test environment.

### 5.5 Summary of API performance results

| Operation | p95 response time | Target | Result |
|---|---:|---:|---|
| Doctor search | 1.78 seconds | Below 2 seconds | Passed |
| Booking and confirmation | 1.54 seconds | Below 3 seconds | Passed |
| Rescheduling | 1.05 seconds | Below 3 seconds | Passed |
| Cancellation | 822.7 ms | Below 3 seconds | Passed |

The final successful API tests met their respective response-time thresholds.

**Concurrency qualification:** The mutation scenarios were configured with 100 virtual users and completed 100 iterations each. However, the final k6 summaries reported current `vus` values of 24 for rescheduling and 2 for cancellation, while `vus_max` was 100. These summaries do not independently demonstrate that all 100 users were active simultaneously throughout those tests. The results should therefore be interpreted as 100-VU-configured, 100-iteration tests rather than conclusive proof of sustained 100-user concurrency.

## 6. Page-Loading Performance Under 4G

The frontend was tested using Google Chrome DevTools with the Network panel configured to use the **Fast 4G** throttling profile. The browser cache was disabled, and the page was reloaded to observe the initial loading behaviour.

The following results were recorded:

| Measurement | Result |
|---|---:|
| Number of requests | 92 |
| Transferred data | 4.2 MB |
| DOMContentLoaded | 7.10 seconds |
| Network completion | 7.60 seconds |
| Largest Contentful Paint (LCP) | 7.29 seconds |
| Cumulative Layout Shift (CLS) | 0 |
| Interaction to Next Paint (INP) | 16 ms |

### Assessment

The measured LCP of 7.29 seconds is above the 3-second page-performance target. DOMContentLoaded and network completion were also relatively slow.

CLS was zero, indicating that no layout shifts were recorded during the measurement. INP was 16 ms, indicating a responsive interaction measurement in the tested session.

However, the initial page-loading performance requires improvement.

LCP is a measure of when the largest content element becomes visible; it is not identical to the exact moment at which a page becomes usable. Nevertheless, the recorded LCP and loading times indicate that the application did not demonstrate compliance with the 3-second target.

**Result: Not met based on the recorded page-loading measurements.**

The browser also recorded two unsuccessful `/api/auth/me` requests with HTTP 401 responses and a `favicon.ico` request with HTTP 404. These observations should be investigated to determine whether they are expected for the unauthenticated test session or indicate issues requiring correction.

## 7. Automated Test Coverage

Jest was used to execute the automated back-end test suite and generate a coverage report.

The following command was used:

`npm run test -w server -- --coverage --runInBand --collectCoverageFrom="src/**/*.js"`

### Results

| Measurement | Coverage |
|---|---:|
| Statements | 79.81% |
| Branches | 67.59% |
| Functions | 77.45% |
| Lines | 81.24% |

| Test execution | Result |
|---|---:|
| Test suites passed | 46 |
| Test suites failed | 0 |
| Tests passed | 798 |
| Tests failed | 0 |

**Result: Overall coverage target met, with a branch-coverage shortfall.**

The statement coverage of 79.81% exceeds the required 70% target. Line coverage and function coverage also exceed 70%.

However, branch coverage is 67.59%, which is below the target. This indicates that some conditional paths and alternative execution branches are not yet exercised by the automated tests.

Additional tests should be written for the uncovered branches, particularly in areas with lower individual coverage. The overall statement coverage should not be interpreted as meaning that every back-end module or conditional path has sufficient coverage.

## 8. Failed Attempts and Testing Observations

Some initial test attempts did not complete successfully.

### 8.1 Initial booking attempt

The first 100-user booking attempt experienced connection resets, and the booking creation requests failed.

The booking test was subsequently repeated using fresh fixtures. Testing was performed progressively at 1, 10, 25, 50 and finally 100 configured virtual users. The final 100-user-configured run completed all 100 booking flows successfully.

The exact cause of the initial connection resets was not established, so it should not be attributed to a confirmed application defect.

### 8.2 Initial rescheduling attempt

The first rescheduling attempt resulted in 100 failed checks. Fresh rescheduling fixtures were subsequently generated, after which the test completed with 100 successful HTTP 200 responses.

This demonstrates the importance of preparing independent test data for operations that modify appointment records.

### 8.3 Concurrency measurement limitation

Although the mutation scenarios were configured for 100 virtual users and completed 100 iterations, the final k6 `vus` summaries for rescheduling and cancellation did not show 100 as the observed active-user value.

Further testing with a sustained load profile and appropriate monitoring would provide stronger evidence of simultaneous concurrency.

## 9. Issues and Recommended Improvements

The following issues and improvement areas were identified.

| ID | Observation | Classification | Recommended action |
|---|---|---|---|
| PERF-01 | Initial page LCP was 7.29 seconds under Fast 4G | Performance issue requiring a bug record | Optimise initial rendering and reduce loading time |
| PERF-02 | Branch coverage was 67.59%, below 70% | Test coverage gap | Add tests for uncovered conditional branches |
| PERF-03 | Two `/api/auth/me` requests returned HTTP 401 during the browser test | Requires investigation | Confirm whether the responses are expected for unauthenticated users |
| PERF-04 | `favicon.ico` returned HTTP 404 | Minor issue requiring review | Add or correctly reference the application favicon |
| PERF-05 | Mutation-test summaries did not demonstrate 100 simultaneously active users | Testing limitation | Perform a sustained concurrency test and record active-user evidence |

### Performance recommendations

The following improvements are recommended for the frontend:

1. Reduce the size of the initial JavaScript bundle.
2. Lazy-load non-critical pages and components.
3. Optimise images and other static assets.
4. Reduce unnecessary API requests during initial page loading.
5. Review the initial authentication-checking process.
6. Configure appropriate browser caching for static resources.
7. Repeat the Fast 4G measurement after implementing improvements.

The production build also generated a warning that the main JavaScript bundle was approximately 515.39 kB, exceeding the 500 kB warning threshold. This should be investigated as part of the frontend optimisation work.

### Test coverage recommendations

Additional Jest tests should focus on:

- Uncovered conditional branches.
- Error-handling paths.
- Validation failures.
- Authentication and authorisation scenarios.
- Less frequently executed service operations.

The coverage report should be regenerated after these improvements.

## 10. Overall Assessment Against NFRs

| NFR | Requirement | Evidence | Assessment |
|---|---|---|---|
| NFR-PERF-01 | 95% of searches within 2 seconds | Search p95: 1.78 seconds | Met in local test |
| NFR-PERF-02 | 95% of booking, rescheduling and cancellation operations within 3 seconds | Booking p95: 1.54 seconds; rescheduling p95: 1.05 seconds; cancellation p95: 822.7 ms | Met in local tests |
| NFR-PERF-03 | Any page usable within 3 seconds on 4G | LCP: 7.29 seconds; DOMContentLoaded: 7.10 seconds | Not demonstrated; improvement required |
| NFR-MNT-02 | Automated tests cover at least 70% of back-end code | Statement coverage: 79.81%; line coverage: 81.24% | Met using statement coverage; branch coverage needs improvement |

The API performance measurements met their respective response-time targets in the local testing environment. However, the 4G page-loading measurement indicates that further frontend optimisation is necessary.

The automated test suite passed all 798 tests, and overall statement coverage exceeded the 70% target. Branch coverage remains an area for improvement.

The mutation tests also require a more sustained concurrency test before making a definitive claim about 100 simultaneously active users.

## 11. Conclusion

The performance and load testing of ChronoCare provided evidence about the response times and reliability of its main appointment-related operations.

Doctor search, appointment booking and confirmation, rescheduling and cancellation all achieved their respective response-time thresholds in the final successful local test runs.

The Jest test suite also completed successfully, with 46 test suites and 798 tests passing. Overall statement coverage reached 79.81%, exceeding the specified 70% target.

However, the initial page-loading measurement under Fast 4G did not meet the 3-second target. Frontend optimisation is therefore recommended before considering the page-performance requirement satisfied.

Further sustained concurrency testing and additional branch-coverage tests are also recommended.

Overall, the results demonstrate satisfactory API response times in the tested local environment while identifying specific areas that require further improvement.