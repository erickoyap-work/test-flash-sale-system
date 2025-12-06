import config from './config';
import express from 'express';
import cors from 'cors';
import createRoutes from './routes';
import { createRepositories } from './repository';

const app: express.Application = express();
const { PORT } = config;

app.use(express.json());
app.use(cors());

const start = async () => {
    console.log("Starting server...");
    const repositories = await createRepositories(config);

    createRoutes({
        app,
        config,
        repositories
    });

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

start();

// TODO:
/**
 * [DONE] 1. Run redis on Docker
 * [DONE] 2. Test get flash sale items route
 * 3. Setup and load env for ms-flash-sale
 * 4. Setup Docker build for ms-flash-sale
 * 5. Write unit tests for ms-flash-sale
 * 6. Write integration tests for ms-flash-sale
 * 
 * 4. Design DB schema for ms-users and ms-transactions
 * 5. Create ms-users service
 * 6. Create ms-transactions service
 * 7. Integrate FE to BE (without GQL)
 */