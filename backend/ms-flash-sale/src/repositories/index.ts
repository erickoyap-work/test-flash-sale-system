import { CacheRepository } from "./cache";
import { RedisRepository } from "./redis";
import { AuthRepository } from "./auth";

const createRepositories = async (config) => {
    const redisRepository = new RedisRepository(config);
    await redisRepository.connect();
    
    const cacheRepository = new CacheRepository(redisRepository);
    const authRepository = new AuthRepository({ config });

    return {
        cacheRepository,
        authRepository
    };
}

export {
    createRepositories,
    CacheRepository,
    AuthRepository
}