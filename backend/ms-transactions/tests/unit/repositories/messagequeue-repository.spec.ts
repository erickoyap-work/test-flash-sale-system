import { MessageQueueRepository, IMessage } from '../../../src/repositories/messagequeue';

describe('MessageQueueRepository', () => {
  let messageQueueRepository: MessageQueueRepository;
  let mockMqRepository: any;

  beforeEach(() => {
    mockMqRepository = {
      publish: jest.fn(),
      subscribe: jest.fn(),
    };

    messageQueueRepository = new MessageQueueRepository(mockMqRepository);
    jest.clearAllMocks();
  });

  describe('publish', () => {
    it('should publish message to topic without headers', () => {
      const topic = 'create-transactions';
      const payload = { transactionId: 'txn-123', userId: 'user-456' };

      messageQueueRepository.publish(topic, payload);

      expect(mockMqRepository.publish).toHaveBeenCalledWith(topic, payload, undefined);
    });

    it('should publish message to topic with headers', () => {
      const topic = 'create-transactions';
      const payload = { transactionId: 'txn-456', itemId: 'item-789' };
      const headers = { 'content-type': 'application/json', 'correlation-id': 'abc-123' };

      messageQueueRepository.publish(topic, payload, headers);

      expect(mockMqRepository.publish).toHaveBeenCalledWith(topic, payload, headers);
    });

    it('should publish transaction creation message', () => {
      const topic = 'create-transactions';
      const payload = {
        transactionId: 'txn-001',
        userId: 'user-001',
        itemId: 'item-001',
        qty: 2,
      };

      messageQueueRepository.publish(topic, payload);

      expect(mockMqRepository.publish).toHaveBeenCalledWith(topic, payload, undefined);
    });

    it('should publish with custom headers', () => {
      const headers = {
        'trace-id': 'trace-123',
        'user-agent': 'microservice',
        'x-request-id': 'req-456',
      };

      messageQueueRepository.publish('test-topic', { data: 'test' }, headers);

      expect(mockMqRepository.publish).toHaveBeenCalledWith('test-topic', { data: 'test' }, headers);
    });

    it('should publish complex payload', () => {
      const complexPayload = {
        transaction: {
          id: 'txn-789',
          user: { id: 'user-123', email: 'test@example.com' },
          items: [
            { itemId: 'item-1', qty: 2, price: 100 },
            { itemId: 'item-2', qty: 1, price: 50 },
          ],
        },
        metadata: {
          timestamp: new Date().toISOString(),
          source: 'api',
        },
      };

      messageQueueRepository.publish('transactions', complexPayload);

      expect(mockMqRepository.publish).toHaveBeenCalledWith('transactions', complexPayload, undefined);
    });

    it('should publish to different topics', () => {
      messageQueueRepository.publish('topic1', { id: '1' });
      messageQueueRepository.publish('topic2', { id: '2' });
      messageQueueRepository.publish('topic3', { id: '3' });

      expect(mockMqRepository.publish).toHaveBeenCalledTimes(3);
      expect(mockMqRepository.publish).toHaveBeenNthCalledWith(1, 'topic1', { id: '1' }, undefined);
      expect(mockMqRepository.publish).toHaveBeenNthCalledWith(2, 'topic2', { id: '2' }, undefined);
      expect(mockMqRepository.publish).toHaveBeenNthCalledWith(3, 'topic3', { id: '3' }, undefined);
    });

    it('should publish empty payload', () => {
      messageQueueRepository.publish('empty-topic', {});

      expect(mockMqRepository.publish).toHaveBeenCalledWith('empty-topic', {}, undefined);
    });

    it('should publish null payload', () => {
      messageQueueRepository.publish('null-topic', null);

      expect(mockMqRepository.publish).toHaveBeenCalledWith('null-topic', null, undefined);
    });

    it('should publish string payload', () => {
      messageQueueRepository.publish('string-topic', 'simple string message');

      expect(mockMqRepository.publish).toHaveBeenCalledWith('string-topic', 'simple string message', undefined);
    });

    it('should publish number payload', () => {
      messageQueueRepository.publish('number-topic', 12345);

      expect(mockMqRepository.publish).toHaveBeenCalledWith('number-topic', 12345, undefined);
    });

    it('should publish array payload', () => {
      const arrayPayload = [
        { id: '1', name: 'Item1' },
        { id: '2', name: 'Item2' },
      ];

      messageQueueRepository.publish('array-topic', arrayPayload);

      expect(mockMqRepository.publish).toHaveBeenCalledWith('array-topic', arrayPayload, undefined);
    });

    it('should handle topic with special characters', () => {
      const topic = 'flash-sale.transactions.create';
      const payload = { id: 'txn-1' };

      messageQueueRepository.publish(topic, payload);

      expect(mockMqRepository.publish).toHaveBeenCalledWith(topic, payload, undefined);
    });

    it('should publish with empty headers object', () => {
      messageQueueRepository.publish('topic', { id: '1' }, {});

      expect(mockMqRepository.publish).toHaveBeenCalledWith('topic', { id: '1' }, {});
    });
  });

  describe('subscribe', () => {
    it('should subscribe to topic with handler', () => {
      const topic = 'create-transactions';
      const groupId = 'transaction-processor-group';
      const handler = jest.fn();

      messageQueueRepository.subscribe(topic, groupId, handler);

      expect(mockMqRepository.subscribe).toHaveBeenCalledWith(topic, groupId, handler);
    });

    it('should subscribe with async handler', () => {
      const topic = 'test-topic';
      const groupId = 'test-group';
      const handler = async (message: IMessage) => {
        console.log('Processing message:', message.id);
      };

      messageQueueRepository.subscribe(topic, groupId, handler);

      expect(mockMqRepository.subscribe).toHaveBeenCalledWith(topic, groupId, handler);
    });

    it('should subscribe to multiple topics', () => {
      const handler1 = jest.fn();
      const handler2 = jest.fn();
      const handler3 = jest.fn();

      messageQueueRepository.subscribe('topic1', 'group1', handler1);
      messageQueueRepository.subscribe('topic2', 'group2', handler2);
      messageQueueRepository.subscribe('topic3', 'group3', handler3);

      expect(mockMqRepository.subscribe).toHaveBeenCalledTimes(3);
    });

    it('should subscribe with same topic but different groups', () => {
      const handler = jest.fn();
      const topic = 'shared-topic';

      messageQueueRepository.subscribe(topic, 'group-1', handler);
      messageQueueRepository.subscribe(topic, 'group-2', handler);

      expect(mockMqRepository.subscribe).toHaveBeenCalledTimes(2);
      expect(mockMqRepository.subscribe).toHaveBeenNthCalledWith(1, topic, 'group-1', handler);
      expect(mockMqRepository.subscribe).toHaveBeenNthCalledWith(2, topic, 'group-2', handler);
    });

    it('should subscribe with handler that processes message', () => {
      const handler = async (message: IMessage) => {
        expect(message).toHaveProperty('id');
        expect(message).toHaveProperty('topic');
        expect(message).toHaveProperty('payload');
        expect(message).toHaveProperty('timestamp');
      };

      messageQueueRepository.subscribe('process-topic', 'processor-group', handler);

      expect(mockMqRepository.subscribe).toHaveBeenCalledWith('process-topic', 'processor-group', handler);
    });

    it('should subscribe with handler that returns Promise', () => {
      const handler = async (message: IMessage) => {
        return Promise.resolve();
      };

      messageQueueRepository.subscribe('promise-topic', 'promise-group', handler);

      expect(mockMqRepository.subscribe).toHaveBeenCalled();
    });

    it('should handle topic with special characters', () => {
      const topic = 'flash-sale.transactions.created';
      const groupId = 'transaction-consumer-group';
      const handler = jest.fn();

      messageQueueRepository.subscribe(topic, groupId, handler);

      expect(mockMqRepository.subscribe).toHaveBeenCalledWith(topic, groupId, handler);
    });

    it('should handle groupId with special characters', () => {
      const handler = jest.fn();

      messageQueueRepository.subscribe('topic', 'group-id-with-dashes_and_underscores', handler);

      expect(mockMqRepository.subscribe).toHaveBeenCalledWith('topic', 'group-id-with-dashes_and_underscores', handler);
    });
  });

  describe('Integration scenarios', () => {
    it('should publish and subscribe to same topic', () => {
      const topic = 'integration-topic';
      const payload = { id: 'int-1', data: 'test' };
      const handler = jest.fn();

      messageQueueRepository.publish(topic, payload);
      messageQueueRepository.subscribe(topic, 'int-group', handler);

      expect(mockMqRepository.publish).toHaveBeenCalledWith(topic, payload, undefined);
      expect(mockMqRepository.subscribe).toHaveBeenCalledWith(topic, 'int-group', handler);
    });

    it('should handle publish-subscribe workflow', () => {
      const createTopic = 'create-transactions';
      const processTopic = 'process-transactions';
      
      const createPayload = { transactionId: 'txn-123' };
      const processHandler = async (message: IMessage) => {
        console.log('Processing:', message.payload.transactionId);
      };

      messageQueueRepository.publish(createTopic, createPayload);
      messageQueueRepository.subscribe(processTopic, 'processor', processHandler);

      expect(mockMqRepository.publish).toHaveBeenCalledWith(createTopic, createPayload, undefined);
      expect(mockMqRepository.subscribe).toHaveBeenCalledWith(processTopic, 'processor', processHandler);
    });

    it('should handle multiple consumers for same topic', () => {
      const topic = 'broadcast-topic';
      const handler1 = async (msg: IMessage) => console.log('Consumer 1:', msg.id);
      const handler2 = async (msg: IMessage) => console.log('Consumer 2:', msg.id);

      messageQueueRepository.subscribe(topic, 'consumer-1', handler1);
      messageQueueRepository.subscribe(topic, 'consumer-2', handler2);

      expect(mockMqRepository.subscribe).toHaveBeenCalledTimes(2);
    });
  });

  describe('Constructor', () => {
    it('should initialize with message queue repository', () => {
      const repo = new MessageQueueRepository(mockMqRepository);

      expect(repo).toBeInstanceOf(MessageQueueRepository);
    });

    it('should store message queue repository reference', () => {
      const repo = new MessageQueueRepository(mockMqRepository);

      expect((repo as any)._mqRepository).toBe(mockMqRepository);
    });
  });

  describe('Message structure', () => {
    it('should handle IMessage interface correctly', () => {
      const message: IMessage = {
        id: 'msg-123',
        topic: 'test-topic',
        payload: { data: 'test' },
        timestamp: new Date(),
        headers: { 'content-type': 'application/json' },
      };

      expect(message).toHaveProperty('id');
      expect(message).toHaveProperty('topic');
      expect(message).toHaveProperty('payload');
      expect(message).toHaveProperty('timestamp');
      expect(message).toHaveProperty('headers');
    });

    it('should handle message without headers', () => {
      const message: IMessage = {
        id: 'msg-456',
        topic: 'no-headers-topic',
        payload: { data: 'test' },
        timestamp: new Date(),
      };

      expect(message.headers).toBeUndefined();
    });
  });

  describe('Error handling', () => {
    it('should propagate publish errors', () => {
      const error = new Error('Publish failed');
      mockMqRepository.publish.mockImplementation(() => {
        throw error;
      });

      expect(() => {
        messageQueueRepository.publish('error-topic', {});
      }).toThrow('Publish failed');
    });

    it('should propagate subscribe errors', () => {
      const error = new Error('Subscribe failed');
      mockMqRepository.subscribe.mockImplementation(() => {
        throw error;
      });

      expect(() => {
        messageQueueRepository.subscribe('error-topic', 'error-group', jest.fn());
      }).toThrow('Subscribe failed');
    });
  });

  describe('Multiple operations', () => {
    it('should handle rapid successive publishes', () => {
      const topic = 'high-frequency-topic';
      
      for (let i = 0; i < 100; i++) {
        messageQueueRepository.publish(topic, { index: i });
      }

      expect(mockMqRepository.publish).toHaveBeenCalledTimes(100);
    });

    it('should handle multiple subscriptions and publishes', () => {
      const handler1 = jest.fn();
      const handler2 = jest.fn();

      messageQueueRepository.subscribe('topic1', 'group1', handler1);
      messageQueueRepository.publish('topic1', { id: '1' });
      messageQueueRepository.subscribe('topic2', 'group2', handler2);
      messageQueueRepository.publish('topic2', { id: '2' });

      expect(mockMqRepository.subscribe).toHaveBeenCalledTimes(2);
      expect(mockMqRepository.publish).toHaveBeenCalledTimes(2);
    });
  });
});