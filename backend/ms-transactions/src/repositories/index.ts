import { AuthRepository } from "./auth";
import { DataRepository } from "./data";
import { CacheRepository } from "./cache";
import { MessageQueueRepository } from "./messagequeue";    
import {
    MongoDbRepository,
    RedisRepository,
    KafkaRepository
} from "./implementations";
import { COLLECTION_TRANSACTIONS } from "../const/transactions";

const createMsRepositories = async (config) => {
    const mongoDbRepository = new MongoDbRepository(config);
    await mongoDbRepository.connect();

    const kafkaRepository = new KafkaRepository(config);
    await kafkaRepository.createProducer();

    const redisRepository = new RedisRepository(config);
    await redisRepository.connect();

    const messageQueueRepository = new MessageQueueRepository(kafkaRepository);
    const cacheRepository = new CacheRepository(redisRepository);
    const authRepository = new AuthRepository({config});
    const dataRepository = new DataRepository(mongoDbRepository);
    dataRepository.setCollection(COLLECTION_TRANSACTIONS);

    return {
        messageQueueRepository,
        authRepository,
        cacheRepository,
        dataRepository
    };
}

const createWorkerRepositories = async (config) => {
    const mongoDbRepository = new MongoDbRepository(config);
    await mongoDbRepository.connect();

    const redisRepository = new RedisRepository(config);
    await redisRepository.connect();

    const kafkaRepository = new KafkaRepository(config);
    await kafkaRepository.createConsumer(config.KAFKA_CONSUMER_GROUP_ID);
    
    const dataRepository = new DataRepository(mongoDbRepository);
    dataRepository.setCollection(COLLECTION_TRANSACTIONS);

    const cacheRepository = new CacheRepository(redisRepository);
    const messageQueueRepository = new MessageQueueRepository(kafkaRepository);

    return {
        dataRepository,
        cacheRepository,
        messageQueueRepository
    };
}

export {
    createMsRepositories,
    createWorkerRepositories,
    AuthRepository,
    DataRepository,
    CacheRepository,
    MessageQueueRepository
}