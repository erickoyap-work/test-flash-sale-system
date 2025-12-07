import { RedisRepository } from './redis';

export interface ICacheRepository {
    get(key: string): Promise<any | null>;
    set(key: string, value: any, ttl?: number): Promise<string | {}>;
    getClient(): any;
}

export class CacheRepository implements ICacheRepository {
    constructor(private readonly redisRepository: RedisRepository) {}

    async get(key: string): Promise<any | null> {
        return this.redisRepository.get(key);
    }

    async set(key: string, value: any, ttl?: number): Promise<string | {}> {
        return this.redisRepository.set(key, value, ttl);
    }

    getClient(){
        return this.redisRepository.getClient();
    }
}

