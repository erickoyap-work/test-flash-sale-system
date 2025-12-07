import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';
import { htmlReport } from 'https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js';
import { textSummary } from 'https://jslib.k6.io/k6-summary/0.0.1/index.js';

// Custom metrics
const successRate = new Rate('successful_requests');
const responseTime = new Trend('response_time');
const loadPageAttempts = new Counter('load_page_attempts');
const loadPageSuccess = new Counter('load_page_success');

const SERVICE_NAME = 'ms-flash-sale';
const BASE_URL = 'http://localhost:3000';
const API_ENDPOINT = '/flash-sale-item';
const TEST_ENDPOINT = `${BASE_URL}${API_ENDPOINT}`;
const TEST_RESULTS_DIR = `./cicd/load-tests/results-${SERVICE_NAME}`;

// Test scenarios configuration
export const options = {
    scenarios: {
        // Sequential load test
        sequential_load: {
            executor: 'per-vu-iterations',
            vus: 1,
            iterations: 500,
            startTime: '0s',
            tags: { test_type: 'sequential' },
        },
        
        // Concurrent load test
        concurrent_load_1k: {
            executor: 'shared-iterations',
            vus: 100,
            iterations: 1000,
            startTime: '30s',
            maxDuration: '60s',
            tags: { test_type: 'concurrent_1k' },
        },
        
        // Sustained burst test
        sustained_burst: {
            executor: 'constant-arrival-rate',
            rate: 100,
            timeUnit: '1s',
            duration: '5s',
            preAllocatedVUs: 50,
            maxVUs: 200,
            startTime: '120s',
            tags: { test_type: 'sustained_burst' },
        },
        
        // Spike test
        spike_test: {
            executor: 'shared-iterations',
            vus: 500,
            iterations: 500,
            startTime: '180s',
            maxDuration: '30s',
            tags: { test_type: 'spike' },
        },
        
        // Flash sale rush (10x oversubscription)
        flash_sale_rush: {
            executor: 'shared-iterations',
            vus: 100,
            iterations: 1000,
            startTime: '240s',
            maxDuration: '30s',
            tags: { test_type: 'flash_rush' },
        },
        
        // Mixed read/write operations
        mixed_operations: {
            executor: 'ramping-vus',
            startVUs: 0,
            stages: [
                { duration: '10s', target: 50 },
                { duration: '20s', target: 50 },
                { duration: '10s', target: 0 },
            ],
            startTime: '360s',
            tags: { test_type: 'mixed_ops' },
        },
    },
    
    thresholds: {
        'http_req_duration': ['p(95)<200', 'p(99)<500'],
        'http_req_duration{test_type:sequential}': ['avg<100'],
        'successful_requests': ['rate>0.8'],
        'successful_requests{test_type:flash_rush}': ['rate>0.7'],
        'http_req_failed': ['rate<0.2'],
    },
};

export function setup() {
    console.log('Starting k6 load tests against', TEST_ENDPOINT);
    // Setup initial data if needed
    return { timestamp: Date.now() };
}

export default function () {
    const scenario = __ENV.K6_SCENARIO || 'default';
    const vuId = __VU;
    const iteration = __ITER;
    
    // Route to different test logic based on scenario
    switch (scenario) {
        case 'sequential_load':
            testSequential(vuId, iteration);
            break;
        case 'concurrent_load_1k':
            testConcurrent(vuId, iteration);
            break;
        case 'sustained_burst':
            testSustainedBurst(vuId, iteration);
            break;
        case 'spike_test':
            testSpike(vuId, iteration);
            break;
        case 'flash_sale_rush':
            testFlashRush(vuId, iteration);
            break;
        case 'mixed_operations':
            testMixedOperations(vuId, iteration);
            break;
        default:
            testDefault(vuId, iteration);
    }
}

function testSequential(vuId, iteration) {
    const itemId = 'load-item-sequential';
    const userId = `user-seq-${vuId}-${iteration}`;

    const response = http.post(TEST_ENDPOINT, JSON.stringify({
        itemId,
        userId,
    }), {
        headers: { 'Content-Type': 'application/json' },
    });
    
    const success = check(response, {
        'status is 200': (r) => r.status === 200,
        'response time < 100ms': (r) => r.timings.duration < 100,
    });
    
    successRate.add(success);
    responseTime.add(response.timings.duration);
}

function testConcurrent(vuId, iteration) {
    const itemId = 'load-item-concurrent-1k';
    const userId = `user-concurrent-${vuId}-${iteration}`;
    
    const response = http.post(TEST_ENDPOINT, JSON.stringify({
        itemId,
        userId,
    }), {
        headers: { 'Content-Type': 'application/json' },
    });
    
    const success = check(response, {
        'status is 200 or 400': (r) => r.status === 200 || r.status === 400,
    });
    
    successRate.add(success);
    loadPageAttempts.add(1);
    if (response.status === 200) {
        loadPageSuccess.add(1);
    }
}

function testSustainedBurst(vuId, iteration) {
    const itemId = 'load-item-burst';
    const userId = `user-burst-${vuId}-${iteration}`;
    
    const response = http.post(TEST_ENDPOINT, JSON.stringify({
        itemId,
        userId,
    }), {
        headers: { 'Content-Type': 'application/json' },
    });
    
    check(response, {
        'sustained burst success': (r) => r.status === 200,
    });
    
    successRate.add(response.status === 200);
}

function testSpike(vuId, iteration) {
    const itemId = 'load-item-spike';
    const userId = `user-spike-${vuId}-${iteration}`;
    
    const response = http.post(TEST_ENDPOINT, JSON.stringify({
        itemId,
        userId,
    }), {
        headers: { 'Content-Type': 'application/json' },
    });
    
    const success = check(response, {
        'spike handled': (r) => r.status === 200 || r.status === 400,
    });
    
    successRate.add(success);
}

function testFlashRush(vuId, iteration) {
    const itemId = 'flash-sale-rush';
    const userId = `user-rush-${vuId}-${iteration}`;
    
    const response = http.post(TEST_ENDPOINT, JSON.stringify({
        itemId,
        userId,
    }), {
        headers: { 'Content-Type': 'application/json' },
    });
    
    check(response, {
        'flash rush handled': (r) => r.status === 200 || r.status === 400,
    });
    
    loadPageAttempts.add(1);
    if (response.status === 200) {
        loadPageSuccess.add(1);
    }
}

function testMixedOperations(vuId, iteration) {
    const itemId = 'load-item-mixed';
    
    // 30% writes, 70% reads
    if (Math.random() < 0.3) {
        const userId = `user-mixed-${vuId}-${iteration}`;
        http.post(TEST_ENDPOINT, JSON.stringify({
            itemId,
            userId,
        }), {
            headers: { 'Content-Type': 'application/json' },
        });
    } else {
        http.get(`${BASE_URL}/health`);
    }
}

function testDefault(vuId, iteration) {
    testConcurrent(vuId, iteration);
    sleep(0.1);
}

export function teardown(data) {
    console.log('Load tests completed at', new Date().toISOString());
    console.log('Test started at timestamp:', data.timestamp);
}

export function handleSummary(data) {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    
    // Calculate custom metrics
    const totalRequests = data.metrics.http_reqs?.values?.count || 0;
    const failedRequests = data.metrics.http_req_failed?.values?.passes || 0;
    const successfulRequests = totalRequests - failedRequests;
    const successPercentage = totalRequests > 0 
        ? ((successfulRequests / totalRequests) * 100).toFixed(2) 
        : 0;
    
    const avgResponseTime = data.metrics.http_req_duration?.values?.avg || 0;
    const p95ResponseTime = data.metrics.http_req_duration?.values['p(95)'] || 0;
    const p99ResponseTime = data.metrics.http_req_duration?.values['p(99)'] || 0;
    
    const loadAttempts = data.metrics.load_page_attempts?.values?.count || 0;
    const loadSuccess = data.metrics.load_page_success?.values?.count || 0;
    const conversionRate = loadAttempts > 0 
        ? ((loadSuccess / loadAttempts) * 100).toFixed(2) 
        : 0;
    
    // Custom summary text
    const customSummary = `
================================================================================
Flash Sale Load Test Summary
================================================================================
Test Duration: ${(data.state.testRunDurationMs / 1000).toFixed(2)}s
Timestamp: ${new Date().toISOString()}

Request Statistics:
  Total Requests:      ${totalRequests}
  Successful:          ${successfulRequests} (${successPercentage}%)
  Failed:              ${failedRequests} (${(100 - successPercentage).toFixed(2)}%)
  Throughput:          ${(totalRequests / (data.state.testRunDurationMs / 1000)).toFixed(2)} req/s

Response Time:
  Average:             ${avgResponseTime.toFixed(2)}ms
  P95:                 ${p95ResponseTime.toFixed(2)}ms
  P99:                 ${p99ResponseTime.toFixed(2)}ms
  Min:                 ${data.metrics.http_req_duration?.values?.min?.toFixed(2) || 0}ms
  Max:                 ${data.metrics.http_req_duration?.values?.max?.toFixed(2) || 0}ms

Flash Sale Metrics:
  Purchase Attempts:   ${loadAttempts}
  Successful Orders:   ${loadSuccess}
  Conversion Rate:     ${conversionRate}%

Scenario Breakdown:
${Object.keys(data.root_group.groups || {}).map(scenario => {
    const group = data.root_group.groups[scenario];
    const checks = group.checks || {};
    const passedChecks = Object.values(checks).filter(c => c.passes > 0).length;
    const totalChecks = Object.keys(checks).length;
    return `  ${scenario}: ${passedChecks}/${totalChecks} checks passed`;
}).join('\n')}

Thresholds:
${Object.entries(data.metrics).map(([name, metric]) => {
    if (metric.thresholds) {
        return Object.entries(metric.thresholds).map(([threshold, result]) => {
            const status = result.ok ? '✓ PASS' : '✗ FAIL';
            return `  ${status} ${name}: ${threshold}`;
        }).join('\n');
    }
    return '';
}).filter(Boolean).join('\n')}

================================================================================
    `;

    return {
        // Console output
        'stdout': textSummary(data, { indent: ' ', enableColors: true }) + customSummary,
        
        // HTML report
        [`${TEST_RESULTS_DIR}/report-${timestamp}.html`]: htmlReport(data),

        // JSON for further analysis
        [`${TEST_RESULTS_DIR}/summary-${timestamp}.json`]: JSON.stringify(data, null, 2),

        // Custom text summary
        [`${TEST_RESULTS_DIR}/summary-${timestamp}.txt`]: customSummary,

        // CSV for spreadsheet analysis
        [`${TEST_RESULTS_DIR}/metrics-${timestamp}.csv`]: generateCSV(data),
    };
}

function generateCSV(data) {
    const metrics = data.metrics;
    let csv = 'Metric,Value,Unit\n';
    
    // HTTP metrics
    csv += `Total Requests,${metrics.http_reqs?.values?.count || 0},count\n`;
    csv += `Failed Requests,${metrics.http_req_failed?.values?.passes || 0},count\n`;
    csv += `Avg Response Time,${metrics.http_req_duration?.values?.avg?.toFixed(2) || 0},ms\n`;
    csv += `P95 Response Time,${metrics.http_req_duration?.values['p(95)']?.toFixed(2) || 0},ms\n`;
    csv += `P99 Response Time,${metrics.http_req_duration?.values['p(99)']?.toFixed(2) || 0},ms\n`;
    csv += `Min Response Time,${metrics.http_req_duration?.values?.min?.toFixed(2) || 0},ms\n`;
    csv += `Max Response Time,${metrics.http_req_duration?.values?.max?.toFixed(2) || 0},ms\n`;
    
    // Custom metrics
    csv += `Load Page Attempts,${metrics.load_page_attempts?.values?.count || 0},count\n`;
    csv += `Load Page Success,${metrics.load_page_success?.values?.count || 0},count\n`;
    csv += `Success Rate,${metrics.successful_requests?.values?.rate?.toFixed(4) || 0},ratio\n`;
    
    // VU metrics
    csv += `VUs,${metrics.vus?.values?.value || 0},count\n`;
    csv += `VUs Max,${metrics.vus_max?.values?.value || 0},count\n`;
    
    // Iteration metrics
    csv += `Iterations,${metrics.iterations?.values?.count || 0},count\n`;
    csv += `Iteration Duration,${metrics.iteration_duration?.values?.avg?.toFixed(2) || 0},ms\n`;
    
    return csv;
}