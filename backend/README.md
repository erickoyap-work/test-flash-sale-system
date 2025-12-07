How to Run any microservices (ms) individually:
1. Install NodeJS latest version
2. Navigate to "backend" directory
3. Run `npm i`
4. Run `npm run build`
5. Run `npm start`

How to build and deploy all microservices:
1. Install Docker 
2. In "Docker Desktop" settings, enable "Enable Kubernetes".
3. Install "Kompose" `brew install kompose`
4. On "backend" root directory, run `bash deploy.sh`
5. On "backend" root directory, run `proxy-k8s-local.sh`

How to run tests:
1. Unit test: On `backend` root directory, run `npm run test:unit`
2. Integration test: 
    a. Make sure redis is ready on "localhost:6379"
    b. On `backend` root directory, run `npm run test:integration`


// TODO:
/**
 * [DONE] 1. Run redis on Docker
 * [DONE] 2. Test get flash sale items route
 * [DONE] 3. Setup and load env for ms-flash-sale
 * [DONE] 4. Setup Docker build for ms-flash-sale + k8s local cluster + test
 * [DONE] 5. Write unit tests for ms-flash-sale
 * [DONE] 6. Initial integration to FE as sample
 * [DONE] 7. Write integration tests for ms-flash-sale
 * 
 Next:
 * 1. Design DB schema for ms-users and ms-transactions
 * 2. Create ms-users service
 * 3. Create ms-transactions service
 * 4. Integrate other BE to FE (without GQL)
 * 5. Start performance testing
 */