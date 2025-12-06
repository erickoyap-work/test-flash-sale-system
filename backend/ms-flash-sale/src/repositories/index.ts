import { CacheRepository } from "./cache";
import { RedisRepository } from "./redis";

const createRepositories = async (config) => {
    const redisRepository = new RedisRepository(config);
    await redisRepository.connect();
    
    const cacheRepository = new CacheRepository(redisRepository);

    return {
        cacheRepository,
    };
}

export {
    createRepositories,
    CacheRepository
}