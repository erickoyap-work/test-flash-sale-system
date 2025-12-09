import express from 'express';
import cors from 'cors';
import createRoutes from '../routes';
import { createMsRepositories } from '../repositories';

const msStarter = async (config) => {
    const app: express.Application = express();
    const { PORT } = config;

    app.use(express.json());
    app.use(cors());

    console.log("Starting server...");
    const repositories = await createMsRepositories(config);

    createRoutes({
        app,
        config,
        repositories
    });

    app.listen(PORT, () => {
        console.log(`Server running on port ${PORT}`);
    });
}

export default msStarter;