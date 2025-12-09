import express from 'express';
import { CacheRepository, createWorkerRepositories, DataRepository, MessageQueueRepository } from '../repositories';
import createHealthCheckRoutes from '../routes/health-check';
import { FlashSaleTransactionService } from '../services';

const workerStarter = async (config) => {
    const app: express.Application = express();
    const { PORT } = config;

    app.use(express.json());
    console.log("Starting worker...");

    const repositories = await createWorkerRepositories(config);

    const flashSaleTransactionService = new FlashSaleTransactionService({ repositories, config });

    repositories.messageQueueRepository.subscribe(
        config.KAFKA_TOPIC_CREATE_TRANSACTIONS, 
        config.KAFKA_CONSUMER_GROUP_ID, 
        async (message) => {
            flashSaleTransactionService.processTransactionMessage(message);
        }
    );

    // for health check only. 
    createHealthCheckRoutes({app});

    console.log("Worker started.");
    app.listen(PORT, () => {
        console.log(`Worker running on port ${PORT}`);
    });
}

export default workerStarter;

function createServices(arg0: { repositories: { dataRepository: DataRepository; cacheRepository: CacheRepository; messageQueueRepository: MessageQueueRepository; }; config: any; }) {
    throw new Error('Function not implemented.');
}
