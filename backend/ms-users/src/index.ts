import config from './config';
import express from 'express';
import cors from 'cors';
import createRoutes from './routes';
import { createRepositories } from './repositories';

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