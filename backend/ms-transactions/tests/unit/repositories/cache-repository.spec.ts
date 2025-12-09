import { CacheRepository } from '../../../src/repositories/cache';
import { RedisRepository } from '../../../src/repositories/implementations/redis';

jest.mock('../../../src/repositories/implementations/redis');

describe('CacheRepository', () => {
  let cacheRepository: CacheRepository;
  let mockRedisRepository: jest.Mocked<RedisRepository>;

  beforeEach(() => {
    mockRedisRepository = {
      get: jest.fn(),
      set: jest.fn(),
      eval: jest.fn(),
      getClient: jest.fn(),
    } as any;

    cacheRepository = new CacheRepository(mockRedisRepository);
    jest.clearAllMocks();
  });

  describe('get', () => {
    it('should get value from redis', async () => {
      const mockValue = JSON.stringify({ id: '1', name: 'Test' });
      mockRedisRepository.get.mockResolvedValue(mockValue);

      const result = await cacheRepository.get('test-key');

      expect(result).toBe(mockValue);
      expect(mockRedisRepository.get).toHaveBeenCalledWith('test-key');
    });

    it('should return null when key does not exist', async () => {
      mockRedisRepository.get.mockResolvedValue(null);

      const result = await cacheRepository.get('non-existent-key');

      expect(result).toBeNull();
      expect(mockRedisRepository.get).toHaveBeenCalledWith('non-existent-key');
    });

    it('should handle getting JSON strings', async () => {
      const jsonData = JSON.stringify({ userId: 'user-123', email: 'test@example.com' });
      mockRedisRepository.get.mockResolvedValue(jsonData);

      const result = await cacheRepository.get('user:123');

      expect(result).toBe(jsonData);
    });

    it('should handle getting plain strings', async () => {
      mockRedisRepository.get.mockResolvedValue('plain-string-value');

      const result = await cacheRepository.get('string-key');

      expect(result).toBe('plain-string-value');
    });

    it('should handle getting numbers as strings', async () => {
      mockRedisRepository.get.mockResolvedValue('12345');

      const result = await cacheRepository.get('number-key');

      expect(result).toBe('12345');
    });

    it('should handle keys with special characters', async () => {
      mockRedisRepository.get.mockResolvedValue('value');

      await cacheRepository.get('flash-sale:item-123:user-456');

      expect(mockRedisRepository.get).toHaveBeenCalledWith('flash-sale:item-123:user-456');
    });
  });

  describe('set', () => {
    it('should set value in redis without TTL', async () => {
      mockRedisRepository.set.mockResolvedValue('OK');

      const result = await cacheRepository.set('test-key', 'test-value');

      expect(result).toBe('OK');
      expect(mockRedisRepository.set).toHaveBeenCalledWith('test-key', 'test-value', undefined);
    });

    it('should set value in redis with TTL', async () => {
      mockRedisRepository.set.mockResolvedValue('OK');

      const result = await cacheRepository.set('test-key', 'test-value', 3600);

      expect(result).toBe('OK');
      expect(mockRedisRepository.set).toHaveBeenCalledWith('test-key', 'test-value', 3600);
    });

    it('should set JSON object as value', async () => {
      const jsonValue = JSON.stringify({ id: '1', status: 'active' });
      mockRedisRepository.set.mockResolvedValue('OK');

      await cacheRepository.set('object-key', jsonValue, 600);

      expect(mockRedisRepository.set).toHaveBeenCalledWith('object-key', jsonValue, 600);
    });

    it('should set value with zero TTL', async () => {
      mockRedisRepository.set.mockResolvedValue('OK');

      await cacheRepository.set('zero-ttl-key', 'value', 0);

      expect(mockRedisRepository.set).toHaveBeenCalledWith('zero-ttl-key', 'value', 0);
    });

    it('should set value with very large TTL', async () => {
      mockRedisRepository.set.mockResolvedValue('OK');

      await cacheRepository.set('long-ttl-key', 'value', 86400 * 365);

      expect(mockRedisRepository.set).toHaveBeenCalledWith('long-ttl-key', 'value', 86400 * 365);
    });

    it('should handle setting empty string', async () => {
      mockRedisRepository.set.mockResolvedValue('OK');

      await cacheRepository.set('empty-key', '');

      expect(mockRedisRepository.set).toHaveBeenCalledWith('empty-key', '', undefined);
    });

    it('should return empty object on error', async () => {
      mockRedisRepository.set.mockResolvedValue({});

      const result = await cacheRepository.set('error-key', 'value');

      expect(result).toEqual({});
    });
  });

  describe('eval', () => {
    it('should execute Lua script without arguments', async () => {
      const script = 'return redis.call("GET", KEYS[1])';
      mockRedisRepository.eval.mockResolvedValue('result');

      const result = await cacheRepository.eval(script, 1, 'key1');

      expect(result).toBe('result');
      expect(mockRedisRepository.eval).toHaveBeenCalledWith(script, 1, 'key1');
    });

    it('should execute Lua script with multiple keys', async () => {
      const script = 'return {KEYS[1], KEYS[2]}';
      mockRedisRepository.eval.mockResolvedValue(['key1', 'key2']);

      const result = await cacheRepository.eval(script, 2, 'key1', 'key2');

      expect(result).toEqual(['key1', 'key2']);
      expect(mockRedisRepository.eval).toHaveBeenCalledWith(script, 2, 'key1', 'key2');
    });

    it('should execute Lua script with keys and arguments', async () => {
      const script = 'return redis.call("INCRBY", KEYS[1], ARGV[1])';
      mockRedisRepository.eval.mockResolvedValue(10);

      const result = await cacheRepository.eval(script, 1, 'counter', 5);

      expect(result).toBe(10);
      expect(mockRedisRepository.eval).toHaveBeenCalledWith(script, 1, 'counter', 5);
    });

    it('should execute Lua script for atomic operations', async () => {
      const script = `
        local item = redis.call('GET', KEYS[1])
        if item then
          local data = cjson.decode(item)
          if data.quantity >= tonumber(ARGV[1]) then
            data.quantity = data.quantity - tonumber(ARGV[1])
            redis.call('SET', KEYS[1], cjson.encode(data))
            return data.quantity
          end
        end
        return nil
      `;
      mockRedisRepository.eval.mockResolvedValue(8);

      const result = await cacheRepository.eval(script, 1, 'item:123', 2);

      expect(result).toBe(8);
      expect(mockRedisRepository.eval).toHaveBeenCalledWith(script, 1, 'item:123', 2);
    });

    it('should handle script returning null', async () => {
      const script = 'return nil';
      mockRedisRepository.eval.mockResolvedValue(null);

      const result = await cacheRepository.eval(script, 0);

      expect(result).toBeNull();
    });

    it('should handle script returning array', async () => {
      const script = 'return {1, 2, 3}';
      mockRedisRepository.eval.mockResolvedValue([1, 2, 3]);

      const result = await cacheRepository.eval(script, 0);

      expect(result).toEqual([1, 2, 3]);
    });

    it('should handle script with no keys', async () => {
      const script = 'return "no keys"';
      mockRedisRepository.eval.mockResolvedValue('no keys');

      const result = await cacheRepository.eval(script, 0);

      expect(result).toBe('no keys');
    });

    it('should handle script with string and number arguments', async () => {
      const script = 'return ARGV[1] .. ARGV[2]';
      mockRedisRepository.eval.mockResolvedValue('value123');

      await cacheRepository.eval(script, 0, 'value', 123);

      expect(mockRedisRepository.eval).toHaveBeenCalledWith(script, 0, 'value', 123);
    });

    it('should execute complex deduction script', async () => {
      const deductScript = `
        local item = redis.call('GET', KEYS[1])
        local data = cjson.decode(item)
        data.quantity = data.quantity - tonumber(ARGV[1])
        redis.call('SET', KEYS[1], cjson.encode(data))
        return data.quantity
      `;
      mockRedisRepository.eval.mockResolvedValue(5);

      const result = await cacheRepository.eval(deductScript, 1, 'flash-sale:item-1', 3);

      expect(result).toBe(5);
    });
  });

  describe('getClient', () => {
    it('should return redis client', () => {
      const mockClient = { connected: true };
      mockRedisRepository.getClient.mockReturnValue(mockClient);

      const result = cacheRepository.getClient();

      expect(result).toBe(mockClient);
      expect(mockRedisRepository.getClient).toHaveBeenCalled();
    });

    it('should call getClient on redis repository', () => {
      mockRedisRepository.getClient.mockReturnValue(null);

      cacheRepository.getClient();

      expect(mockRedisRepository.getClient).toHaveBeenCalledTimes(1);
    });

    it('should return redis connection object', () => {
      const mockConnection = {
        status: 'ready',
        options: { host: 'localhost', port: 6379 },
      };
      mockRedisRepository.getClient.mockReturnValue(mockConnection);

      const result = cacheRepository.getClient();

      expect(result).toEqual(mockConnection);
    });
  });

  describe('Integration scenarios', () => {
    it('should perform set and get operations', async () => {
      const key = 'user:123';
      const value = JSON.stringify({ name: 'John' });

      mockRedisRepository.set.mockResolvedValue('OK');
      mockRedisRepository.get.mockResolvedValue(value);

      await cacheRepository.set(key, value, 3600);
      const result = await cacheRepository.get(key);

      expect(result).toBe(value);
      expect(mockRedisRepository.set).toHaveBeenCalledWith(key, value, 3600);
      expect(mockRedisRepository.get).toHaveBeenCalledWith(key);
    });

    it('should handle cache miss scenario', async () => {
      mockRedisRepository.get.mockResolvedValue(null);

      const result = await cacheRepository.get('missing-key');

      expect(result).toBeNull();
    });

    it('should perform atomic operation with eval', async () => {
      const script = 'return redis.call("INCR", KEYS[1])';
      mockRedisRepository.eval.mockResolvedValue(1);

      const result = await cacheRepository.eval(script, 1, 'counter');

      expect(result).toBe(1);
    });
  });

  describe('Constructor', () => {
    it('should initialize with redis repository', () => {
      const repo = new CacheRepository(mockRedisRepository);

      expect(repo).toBeInstanceOf(CacheRepository);
    });

    it('should store redis repository reference', () => {
      const repo = new CacheRepository(mockRedisRepository);

      expect((repo as any).redisRepository).toBe(mockRedisRepository);
    });
  });

  describe('Error handling', () => {
    it('should propagate errors from get', async () => {
      const error = new Error('Redis connection failed');
      mockRedisRepository.get.mockRejectedValue(error);

      await expect(cacheRepository.get('error-key')).rejects.toThrow('Redis connection failed');
    });

    it('should propagate errors from set', async () => {
      const error = new Error('Write failed');
      mockRedisRepository.set.mockRejectedValue(error);

      await expect(cacheRepository.set('key', 'value')).rejects.toThrow('Write failed');
    });

    it('should propagate errors from eval', async () => {
      const error = new Error('Script execution failed');
      mockRedisRepository.eval.mockRejectedValue(error);

      await expect(cacheRepository.eval('script', 0)).rejects.toThrow('Script execution failed');
    });
  });
});