import { RedisRepository } from './redis';

export interface ICacheRepository {
    get(key: string): Promise<any | null>;
    set(key: string, value: any, ttl?: number): Promise<string | {}>;
    delete(key: string): Promise<number>;
    expire(key: string, ttl: number): Promise<number>;
}

export class CacheRepository implements ICacheRepository {
    constructor(private readonly redisRepository: RedisRepository) {}

    async get(key: string): Promise<any | null> {
        return this.redisRepository.get(key);
    }

    async set(key: string, value: any, ttl?: number): Promise<string | {}> {
        return this.redisRepository.set(key, value, ttl);
    }

    async delete(key: string): Promise<number> {
        return this.redisRepository.delete(key);
    }

    async expire(key: string, ttl: number): Promise<number> {
        return this.redisRepository.expire(key, ttl);
    }
}

