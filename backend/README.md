How to Run any microservices (ms) individually:
1. Install NodeJS latest version
2. Navigate to "backend" directory
3. Run `npm i`
4. Run `npm run build`
5. Run `npm start`

How to build and deploy all microservices + all dependencies:
1. Install Docker 
2. In "Docker Desktop" settings, enable "Enable Kubernetes".
3. Install "Kompose" `brew install kompose`
4. On "backend" root directory, run `bash deploy.sh`
5. On "backend" root directory, run `bash proxy-k8s-local.sh`
6. On "backend" root directory, run `bash migrate-db.sh`

How to run tests:
1. Unit test: 
    a. On `backend/ms-<ms-name>` root directory, run `npm run test:unit`
2. Integration test: 
    a. Make sure redis is ready on "localhost:6379"
    b. On `backend/ms-<ms-name>` root directory, run `npm run test:integration`
3. Load test:
    a. Install Grafana k6: `brew install k6`
    b. On `backend` root directory, run `bash load-test.sh`
    c. Open the results in any format you want (recommended HTML)
    d. Should you pick the HTML one:
        1. Copy path from picked file.
        2. Paste the path on Chrome / any browser
        3. Click "Allow" if Chrome asked to access local data.
        4. View the results.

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
 * 3. Design DB schema for ms-transactions
 * 4. Create ms-transactions service
 * 5. Integrate other BE to FE (without GQL / API Gateway?)
 * 6. Clean up & adjust
 * - ms-flash-sale: Change /flash-sale-item to header with token + get fixed key for item
 * - ms-flash-sale: Add middleware to validate JWT from header
 * - ms-users: Change /token/refresh saved token which saved on mongo to redis
 * 7. Start performance testing (all) + tuning
 * 8. Document all testing output
 */