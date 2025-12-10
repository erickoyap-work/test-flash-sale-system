Assumptions:
1. Cached flash sale data will be set from another system (it's set manually via Postman for this case). Status UPCOMING & ACTIVE will be set by other system.
2. No central API Gateway yet, FE will connect to multiple services each

How to build and deploy all microservices + all dependencies: (Require ~8GiB of memory to run Docker Desktop + Kubernetes locally)
1. Install Docker Desktop
2. In "Docker Desktop" settings, enable "Enable Kubernetes".
3. Install "Kompose" `brew install kompose`
4. On "backend" root directory, run `bash deploy.sh`
5. On "backend" root directory, run `bash proxy-k8s-local.sh`
6. On "backend" root directory, run `bash migrate.sh`
7. Run `{{ms-flash-sale-url}}/flash-sale-item/register` from Postman Collection to register Flash Sale Item (open the SUCCESS case to trigger easier). `ms-flash-sale-url should be localhost:3000` if the proxy worked.
8. On "frontend" root directory, run `npm run dev` to start FE app.

How to run tests:
1. Unit tests: 
    a. On `backend/ms-<ms-name>` root directory, run `npm run test:unit:coverage`
2. Integration test: 
    a. Make sure Kubernetes Cluster and the dependencies are deployed:
        1. Run `kubectl get pods` and ensure READY 1/1 and STATUS RUNNING
        2. Activate the proxy: `bash proxy-k8s-local.sh`
    b. On `backend/ms-<ms-name>` root directory, run `npm run test:integration`
3. Load test:
    a. Install Grafana k6: `brew install k6`
    b. Install `watch` using brew: `brew install watch` 
    c. Open `load-test.sh` and uncomment the test you want to run.
    d. On `backend` root directory, run `bash load-test.sh`
    e. On different Terminal, run `watch kubectl get hpa` to see autoscaling live!
    f. Open Grafana local web dashboard on `http://localhost:5665`
        1. Or, access them through this directory: `backend/cicd/load-tests/results-<ms-name>/load-test-results-<xxxx>.html`
    g. Note: Restart the proxy if you did some redeploying.

[OPTIONAL] How to Run any microservices (ms) individually:
1. Install NodeJS latest version
2. Navigate to "backend" directory
3. Run `npm i`
4. Run `npm run build`
5. Run `npm start`

Postman Collection: `backend/Flash Sale Test.postman_collection.json`

URL to access after deployment and turned on proxy:
1. ms-flash-sale    -> http://localhost:3000
2. ms-users         -> http://localhost:3001
3. ms-transactions  -> http://localhost:3002
4. Kafka Broker     -> http://localhost:9092
5. MongoDB          -> http://localhost:27017
6. Redis            -> http://localhost:6379
7. FE               -> http://localhost:5173

// TODO:
/**
 * [DONE] 1. Run redis on Docker
 * [DONE] 2. Test get flash sale items route
 * [DONE] 3. Setup and load env for ms-flash-sale
 * [DONE] 4. Setup Docker build for ms-flash-sale + k8s local cluster + test
 * [DONE] 5. Write unit tests for ms-flash-sale
 * [DONE] 6. Initial integration to FE as sample
 * [DONE] 7. Write integration tests for ms-flash-sale
 * [DONE] 8. Write initial performance testing for ms-flash-sale with k6
 * 
 Next:
 * [DONE] 1. Design DB schema for ms-users
 * [DONE] 2. Create ms-users service
 * [DONE] 2a. Spin up mongodb in docker-compose
 * [DONE] 2b. migrate new DB "users" + "transactions" if it does not exist.
 * [DONE] 3. Design DB schema for ms-transactions
 * [DONE] 4. Create ms-transactions service (including worker-transactions)
 * [DONE] 4a. Create worker-transactions
 * [DONE] 4b. Spin up Kafka in docker-compose
 * [DONE] 4c. Add deployment ms-transactions & worker-transactions on docker-compose.yml
 * [DONE] 5. Integrate other BE to FE (without GQL / API Gateway?)
 * [DONE] 5a. Check: ms-transactions: Check if any userId purchased same itemId (from BE only)
 * [DONE] 5b. Check: ms-flash-sale: what happens if timeEnded?
 * [DONE] 5c. Change: ms-flash-sale: Load currently active flash sale item id, without sending any itemId from FE
 * [DONE] 6. Generate new Flash Sale Item (via Postman)
 * [DONE] 6a. ms-transactions: Refactor error codes
 * [DONE] 6b. Add: ms-flash-sale: Register new flash sale item (need different image?)
 * [DONE] 6c. ms-flash-sale: Add middleware to validate JWT from header
 * [DONE] 7a. Create unit testing 
 * [DONE] - ms-users
 * [DONE]- ms-transactions
 * [DONE]- ms-flash-sale
 * [DONE] 7b. Create integration testing
 * [DONE] - ms-users
 * [DONE] - ms-transactions
 * [DONE] - ms-flash-sale
 * [DONE] 8. Start performance testing (all)
 * [DONE] 8b. Setup & check load test payload consistency
 * [DONE] 9. Document all testing output
 * 10. Document all endpoints via Postman
 * 11. Retest deployment steps from scratch.
 */