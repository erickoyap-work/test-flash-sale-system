import http from 'k6/http';
import { check, sleep } from 'k6';
import { Rate, Trend, Counter } from 'k6/metrics';

// Custom metrics
const errorRate = new Rate('errors');
const getItemDuration = new Trend('get_item_duration');
const registerItemDuration = new Trend('register_item_duration');
const authenticatedRequests = new Counter('authenticated_requests');
const unauthenticatedRequests = new Counter('unauthenticated_requests');

// Test configuration
export const options = {
  stages: [
    { duration: '30s', target: 100 },  // Ramp up to 100 users
    { duration: '1m', target: 200 },   // Ramp up to 200 users
    { duration: '2m', target: 200 },   // Stay at 200 users
    { duration: '1m', target: 500 },   // Spike to 500 users
    { duration: '30s', target: 0 },    // Ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<400'],     // 95% of requests should be below 400ms
    http_req_failed: ['rate<0.05'],       // Error rate should be below 5%
    errors: ['rate<0.05'],
    get_item_duration: ['p(95)<350'],     // Get item should be very fast (Redis read)
    register_item_duration: ['p(95)<500'], // Register item (Redis write)
  },
};

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const USERS_URL = __ENV.USERS_URL || 'http://localhost:3001';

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

// Generate flash sale item data
function generateFlashSaleItem() {
  const now = new Date();
  const startTime = new Date(now.getTime() + 5 * 60 * 1000); // Start in 5 minutes
  const endTime = new Date(now.getTime() + 65 * 60 * 1000);  // End in 65 minutes

  return {
    id: `load-test-item-${Date.now()}-${Math.floor(Math.random() * 10000)}`,
    image: '/headphone.webp',
    name: `Load Test Headphones ${Math.floor(Math.random() * 1000)}`,
    description: 'High-quality wireless headphones for load testing',
    salePrice: 99.99,
    price: 599.99,
    quantity: 100,
    status: 'UPCOMING',
    timeStart: startTime.toISOString(),
    timeEnd: endTime.toISOString(),
  };
}

// Test scenario 1: Get Flash Sale Item (authenticated)
export function testGetFlashSaleItem(token) {
  const params = {
    headers: {
      'Authorization': `Bearer ${token}`,
    },
    tags: { name: 'GetItem' },
  };

  const startTime = Date.now();
  const res = http.get(`${BASE_URL}/flash-sale-item`, params);
  getItemDuration.add(Date.now() - startTime);

  const success = check(res, {
    'get item: status is 200': (r) => r.status === 200,
    'get item: has item field': (r) => {
      try {
        return JSON.parse(r.body).item !== undefined;
      } catch {
        return false;
      }
    },
    'get item: has purchaseStatus field': (r) => {
      try {
        return JSON.parse(r.body).purchaseStatus !== undefined;
      } catch {
        return false;
      }
    },
  });

  errorRate.add(!success);
  authenticatedRequests.add(1);

  if (success) {
    try {
      return JSON.parse(res.body);
    } catch {
      return null;
    }
  }
  
  return null;
}

// Test scenario 2: Register Flash Sale Item (unauthenticated)
export function testRegisterFlashSaleItem() {
  const item = generateFlashSaleItem();
  const payload = JSON.stringify(item);

  const params = {
    headers: { 'Content-Type': 'application/json' },
    tags: { name: 'RegisterItem' },
  };

  const startTime = Date.now();
  const res = http.post(`${BASE_URL}/flash-sale-item/register`, payload, params);
  registerItemDuration.add(Date.now() - startTime);

  const success = check(res, {
    'register: status is 200': (r) => r.status === 200,
    'register: response contains item id': (r) => r.body.includes(item.id),
  });

  errorRate.add(!success);
  unauthenticatedRequests.add(1);

  if (success) {
    return item;
  }
  
  return null;
}

// Test scenario 3: Get item without authentication (should fail)
export function testUnauthenticatedAccess() {
  const res = http.get(`${BASE_URL}/flash-sale-item`);

  const success = check(res, {
    'unauth: status is 401': (r) => r.status === 401,
  });

  errorRate.add(!success);
  unauthenticatedRequests.add(1);

  return success;
}

// Main test execution
export default function () {
  // Scenario distribution:
  // 80% Authenticated get item (simulates users browsing)
  // 15% Register new items (simulates admin actions)
  // 5% Unauthenticated access attempts

  const scenario = Math.random();

  if (scenario < 0.80) {
    // SCENARIO 1: Authenticated user getting flash sale item
    const email = generateUserEmail();
    const token = loginUser(email);

    if (token) {
      const itemResult = testGetFlashSaleItem(token);
      
      if (itemResult) {
        // Simulate user viewing the item for a bit
        sleep(0.2);
        
        // Fetch again (simulate user refreshing or checking stock)
        testGetFlashSaleItem(token);
      }
    } else {
      console.error('Failed to login user');
      errorRate.add(1);
    }
    
  } else if (scenario < 0.95) {
    // SCENARIO 2: Register new flash sale item
    const registeredItem = testRegisterFlashSaleItem();
    
    if (registeredItem) {
      sleep(0.1);
      
      // Login and verify the item can be retrieved
      const email = generateUserEmail();
      const token = loginUser(email);
      
      if (token) {
        testGetFlashSaleItem(token);
      }
    }
    
  } else {
    // SCENARIO 3: Unauthenticated access attempt
    testUnauthenticatedAccess();
  }

  sleep(Math.random() * 1.5 + 0.5); // Random sleep between 0.5-2 seconds
}

// Setup function - runs once before test
export function setup() {
  console.log('=== MS-FLASH-SALE LOAD TEST STARTING ===');
  console.log(`Target: ${BASE_URL}`);
  console.log(`Users Service: ${USERS_URL}`);
  console.log('\n📝 Registering initial flash sale item...');
  
  // Register an initial active flash sale item for testing
  const now = new Date();
  const initialItem = {
    id: 'load-test-active-item',
    image: '/headphone.webp',
    name: 'Active Load Test Headphones',
    description: 'Currently active flash sale item for load testing',
    salePrice: 99.99,
    price: 599.99,
    quantity: 1000,
    status: 'ACTIVE',
    timeStart: new Date(now.getTime() - 10 * 60 * 1000).toISOString(), // Started 10 min ago
    timeEnd: new Date(now.getTime() + 50 * 60 * 1000).toISOString(),   // Ends in 50 min
  };

  const payload = JSON.stringify(initialItem);
  const params = { headers: { 'Content-Type': 'application/json' } };
  
  const res = http.post(`${BASE_URL}/flash-sale-item/register`, payload, params);
  
  if (res.status === 200) {
    console.log('✅ Initial flash sale item registered successfully');
  } else {
    console.log('⚠️  Failed to register initial item:', res.status);
  }

  // Test connectivity
  const healthCheck = http.get(`${BASE_URL}/health`);
  if (healthCheck.status === 200 || healthCheck.status === 404) {
    console.log('✅ ms-flash-sale is reachable\n');
  } else {
    console.log('⚠️  ms-flash-sale health check returned:', healthCheck.status);
  }
  
  return { 
    baseUrl: BASE_URL,
    usersUrl: USERS_URL,
    activeItemId: initialItem.id
  };
}

// Teardown function - runs once after test
export function teardown(data) {
  console.log('\n=== MS-FLASH-SALE LOAD TEST COMPLETE ===');
  console.log(`Base URL: ${data.baseUrl}`);
  console.log(`Active Item ID: ${data.activeItemId}`);
  console.log('\n📊 Check metrics above for:');
  console.log('  - authenticated_requests: Requests with valid JWT');
  console.log('  - unauthenticated_requests: Public endpoints + unauthorized attempts');
  console.log('  - get_item_duration: Read performance (should be very fast - Redis)');
  console.log('  - register_item_duration: Write performance');
}