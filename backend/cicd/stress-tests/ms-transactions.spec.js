import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');
const createTransactionDuration = new Trend('create_transaction_duration');
const getStatusDuration = new Trend('get_status_duration');
const successfulPurchases = new Counter('successful_purchases');
const failedPurchases = new Counter('failed_purchases');
const pendingPurchases = new Counter('pending_purchases');

// Test configuration
export const options = {
  stages: [
    // PHASE 1: Warm up
    // { duration: '30s', target: 100 },
    
    // // PHASE 2: Normal load
    // { duration: '1m', target: 500 },
    
    // // PHASE 3: Flash sale spike! 🔥
    { duration: '10s', target: 2000 },  // Sudden spike
    { duration: '110s', target: 2000 },   // Sustain peak
    
    // // PHASE 4: Cool down
    // { duration: '30s', target: 0 },
    // { duration: '2m', target: 2000 },   // Ramp up to 2000 users
  ],
  thresholds: {
    http_req_duration: ['p(95)<800'],           // 95% of requests should be below 800ms
    http_req_failed: ['rate<0.1'],              // Error rate should be below 10% (stock depletion expected)
    errors: ['rate<0.1'],
    create_transaction_duration: ['p(95)<1000'], // Transaction creation
    get_status_duration: ['p(95)<300'],         // Status check should be fast
  },
  http: {
    keepAlive: true
  }
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3002';
const USERS_URL = __ENV.USERS_URL || 'http://localhost:3001';
const TEST_ITEM_ID = __ENV.TEST_ITEM_ID || 'flash-item-001';

// Generate unique user email
function generateUserEmail() {
  const timestamp = Date.now();
  const randomId = Math.floor(Math.random() * 1000000);
  return `loadtest${timestamp}_${randomId}@example.com`;
}

// Login and get JWT token
function loginUser(email) {
  const payload = JSON.stringify({ email });
  const params = { headers: { 'Content-Type': 'application/json' } };

  const res = http.post(`${USERS_URL}/login`, payload, params);
  
  if (res.status === 200) {
    try {
      const body = JSON.parse(res.body);
      return body.accessToken;
    } catch {
      return null;
    }
  }
  
  return null;
}

// Test scenario 1: Create Transaction
export function testCreateTransaction(token, itemId = TEST_ITEM_ID, qty = 1) {
  const payload = JSON.stringify({
    itemId: itemId,
    qty: qty,
  });

  const params = {
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    tags: { name: 'CreateTransaction' },
  };

  const startTime = Date.now();
  const res = http.post(`${BASE_URL}/transaction/create`, payload, params);
  createTransactionDuration.add(Date.now() - startTime);

  const success = check(res, {
    'create: status is 201': (r) => r.status === 201,
    'create: has transactionId': (r) => {
      try {
        return JSON.parse(r.body).transactionId !== undefined;
      } catch {
        return false;
      }
    },
    'create: has status': (r) => {
      try {
        const body = JSON.parse(r.body);
        return body.status !== undefined;
      } catch {
        return false;
      }
    },
  });

  errorRate.add(!success);

  if (success) {
    try {
      const body = JSON.parse(res.body);
      if (body.status === 'PENDING') {
        pendingPurchases.add(1);
      }
      return body;
    } catch {
      return null;
    }
  } else if (res.status === 409) {
    // User already purchased or stock depleted (expected in load test)
    failedPurchases.add(1);
    return { status: 'FAILED', reason: res.body };
  }
  
  errorRate.add(1);
  return null;
}

// Test scenario 2: Get Transaction Status
export function testGetTransactionStatus(token, itemId = TEST_ITEM_ID) {
  const params = {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
    tags: { name: 'GetStatus' },
  };

  const startTime = Date.now();
  const res = http.get(`${BASE_URL}/transaction/status/${itemId}`, params);
  getStatusDuration.add(Date.now() - startTime);

  const success = check(res, {
    'status: status is 200': (r) => r.status === 200,
    'status: has status field': (r) => {
      try {
        return JSON.parse(r.body).status !== undefined;
      } catch {
        return false;
      }
    },
  });

  errorRate.add(!success);

  if (success) {
    try {
      const body = JSON.parse(res.body);
      
      // Track final status
      if (body.status === 'SUCCESS') {
        successfulPurchases.add(1);
      } else if (body.status === 'FAILED') {
        failedPurchases.add(1);
      }
      
      return body;
    } catch {
      return null;
    }
  }
  
  return null;
}

// Main test execution
export default function () {
  // Create a unique user for this VU (Virtual User)
  const email = generateUserEmail();
  const token = loginUser(email);

  if (!token) {
    console.error('Failed to login user:', email);
    errorRate.add(1);
    sleep(1);
    return;
  }

  // Scenario distribution:
  // 70% Create transaction + poll status
  // 30% Just check status (simulate users checking existing purchases)

  const scenario = Math.random();

  if (scenario < 0.7) {
    // SCENARIO 1: Create transaction and poll for result
    const createResult = testCreateTransaction(token);
    
    if (createResult && createResult.transactionId) {
      sleep(0.5); // Wait a bit for processing
      
      // Poll status up to 5 times (simulate real user behavior)
      let finalStatus = null;
      let pollAttempts = 0;
      const maxPolls = 5;
      
      while (pollAttempts < maxPolls) {
        const statusResult = testGetTransactionStatus(token);
        
        if (statusResult) {
          finalStatus = statusResult.status;
          
          // If final status reached, stop polling
          if (finalStatus === 'SUCCESS' || finalStatus === 'FAILED') {
            break;
          }
        }
        
        pollAttempts++;
        sleep(0.3); // Random sleep between 0.3-0.6s before next poll
      }
      
      if (finalStatus === 'SUCCESS') {
        console.log(`✅ User ${email} purchased successfully`);
      } else if (finalStatus === 'FAILED') {
        console.log(`❌ User ${email} purchase failed (stock depleted or duplicate)`);
      } else {
        console.log(`⏳ User ${email} still pending after ${maxPolls} polls`);
      }
    }
    
  } else {
    // SCENARIO 2: Just check status (user checking their purchase)
    testGetTransactionStatus(token);
  }

  sleep(Math.random() * 2 + 1); // Random sleep between 1-3 seconds
}

// Setup function - runs once before test
export function setup() {
  console.log('=== MS-TRANSACTIONS STRESS TEST STARTING ===');
  console.log(`Target: ${BASE_URL}`);
  console.log(`Users Service: ${USERS_URL}`);
  console.log(`Test Item ID: ${TEST_ITEM_ID}`);
  console.log('\n⚠️  Note: This test will deplete stock - ensure flash sale item has sufficient quantity');
  console.log('⚠️  Expected behavior: Many transactions will fail once stock runs out\n');
  
  // Test connectivity
  const healthCheck = http.get(`${BASE_URL}/health`);
  if (healthCheck.status === 200 || healthCheck.status === 404) {
    console.log('✅ ms-transactions is reachable\n');
  } else {
    console.log('⚠️  ms-transactions health check returned:', healthCheck.status);
  }
  
  return { 
    baseUrl: BASE_URL,
    usersUrl: USERS_URL,
    testItemId: TEST_ITEM_ID
  };
}

// Teardown function - runs once after test
export function teardown(data) {
  console.log('\n=== MS-TRANSACTIONS STRESS TEST COMPLETE ===');
  console.log(`Base URL: ${data.baseUrl}`);
  console.log(`Test Item ID: ${data.testItemId}`);
  console.log('\n📊 Check metrics above for:');
  console.log('  - successful_purchases: Users who successfully bought');
  console.log('  - failed_purchases: Users blocked by stock depletion or duplicate purchase');
  console.log('  - pending_purchases: Transactions still in queue');
  console.log('\nℹ️  High failure rate is EXPECTED when stock runs out - this tests concurrency control!');
}