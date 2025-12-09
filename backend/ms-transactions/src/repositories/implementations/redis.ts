import { createClient, RedisClientType } from 'redis';

export class RedisRepository {
    private client: RedisClientType;
    private isConnected: boolean = false;

    constructor(config) {
        const { REDIS_HOST, REDIS_PORT } = config;
        const url = `redis://${REDIS_HOST}:${REDIS_PORT}`;

        this.client = createClient({
            url,
        });

        this.client.on('error', (err) => {
            console.error('Redis Client Error:', err);
        });

        this.client.on('connect', () => {
            console.log('Redis Client Connected');
            this.isConnected = true;
        });
    }

    async connect(): Promise<void> {
        if (!this.isConnected) {
            await this.client.connect();
        }
    }

    async disconnect(): Promise<void> {
        if (this.isConnected) {
            await this.client.disconnect();
            this.isConnected = false;
        }
    }

    async get(key: string): Promise<any | null> {
        return await this.client.get(key);
    }

    async set(key: string, value: string, expiryInSeconds?: number): Promise<string | {}> {
        if (expiryInSeconds) {
            return await this.client.setEx(key, expiryInSeconds, value);
        } else {
            return await this.client.set(key, value);
        }
    }

    async eval(script: string, numKeys: number, ...args: (string | number)[]): Promise<any> {
        // ✅ Convert all args to strings
        const stringArgs = args.map(arg => String(arg));
        
        // ✅ Use EVAL with proper parameters
        return await this.client.eval(script, {
            keys: stringArgs.slice(0, numKeys),
            arguments: stringArgs.slice(numKeys)
        });
    }

    getClient(): RedisClientType {
        return this.client;
    }
}