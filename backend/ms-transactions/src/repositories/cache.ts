import { RedisRepository } from './implementations/redis';

export interface ICacheRepository {
    get(key: string): Promise<any | null>;
    set(key: string, value: any, ttl?: number): Promise<string | {}>;
    eval(script: string, numKeys: number, ...args: (string | number)[]): Promise<any>;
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

    async eval(script: string, numKeys: number, ...args: (string | number)[]): Promise<any> {
        return await this.redisRepository.eval(script, numKeys, ...args);
    }

    getClient(){
        return this.redisRepository.getClient();
    }
}

