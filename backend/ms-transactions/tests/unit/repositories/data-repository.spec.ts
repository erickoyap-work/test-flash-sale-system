import { DataRepository } from '../../../src/repositories/data';

describe('DataRepository', () => {
  let dataRepository: DataRepository;
  let mockSourceRepository: any;

  beforeEach(() => {
    mockSourceRepository = {
      setCollection: jest.fn(),
      create: jest.fn(),
      findAll: jest.fn(),
      findById: jest.fn(),
      findOne: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      abortTransaction: jest.fn(),
    };

    dataRepository = new DataRepository(mockSourceRepository);
    jest.clearAllMocks();
  });

  describe('setCollection', () => {
    it('should set collection name', () => {
      dataRepository.setCollection('users');

      expect(mockSourceRepository.setCollection).toHaveBeenCalledWith('users');
    });

    it('should set collection to transactions', () => {
      dataRepository.setCollection('transactions');

      expect(mockSourceRepository.setCollection).toHaveBeenCalledWith('transactions');
    });

    it('should set collection to flash-sale-items', () => {
      dataRepository.setCollection('flash-sale-items');

      expect(mockSourceRepository.setCollection).toHaveBeenCalledWith('flash-sale-items');
    });

    it('should handle collection name with special characters', () => {
      dataRepository.setCollection('flash_sale_transactions');

      expect(mockSourceRepository.setCollection).toHaveBeenCalledWith('flash_sale_transactions');
    });

    it('should call setCollection only once per call', () => {
      dataRepository.setCollection('test-collection');

      expect(mockSourceRepository.setCollection).toHaveBeenCalledTimes(1);
    });
  });

  describe('create', () => {
    it('should create a document', async () => {
      const mockData = { name: 'Test', status: 'active' };
      const mockResult = { _id: '123', ...mockData };

      mockSourceRepository.create.mockResolvedValue(mockResult);

      const result = await dataRepository.create(mockData);

      expect(result).toEqual(mockResult);
      expect(mockSourceRepository.create).toHaveBeenCalledWith(mockData);
    });

    it('should create a transaction document', async () => {
      const transactionData = {
        transactionId: 'txn-123',
        userId: 'user-456',
        itemId: 'item-789',
        qty: 2,
        status: 'PENDING',
      };

      mockSourceRepository.create.mockResolvedValue(transactionData);

      const result = await dataRepository.create(transactionData);

      expect(result).toEqual(transactionData);
      expect(mockSourceRepository.create).toHaveBeenCalledWith(transactionData);
    });

    it('should create with nested objects', async () => {
      const complexData = {
        user: { id: '1', email: 'test@example.com' },
        items: [{ id: 'item-1', qty: 2 }],
      };

      mockSourceRepository.create.mockResolvedValue(complexData);

      await dataRepository.create(complexData);

      expect(mockSourceRepository.create).toHaveBeenCalledWith(complexData);
    });

    it('should create with timestamps', async () => {
      const dataWithTimestamp = {
        name: 'Test',
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockSourceRepository.create.mockResolvedValue(dataWithTimestamp);

      await dataRepository.create(dataWithTimestamp);

      expect(mockSourceRepository.create).toHaveBeenCalledWith(dataWithTimestamp);
    });

    it('should handle creation errors', async () => {
      const error = new Error('Creation failed');
      mockSourceRepository.create.mockRejectedValue(error);

      await expect(dataRepository.create({})).rejects.toThrow('Creation failed');
    });
  });

  describe('findAll', () => {
    it('should find all documents', async () => {
      const mockDocs = [
        { _id: '1', name: 'Doc1' },
        { _id: '2', name: 'Doc2' },
      ];

      mockSourceRepository.findAll.mockResolvedValue(mockDocs);

      const result = await dataRepository.findAll();

      expect(result).toEqual(mockDocs);
      expect(mockSourceRepository.findAll).toHaveBeenCalled();
    });

    it('should return empty array when no documents exist', async () => {
      mockSourceRepository.findAll.mockResolvedValue([]);

      const result = await dataRepository.findAll();

      expect(result).toEqual([]);
      expect(mockSourceRepository.findAll).toHaveBeenCalled();
    });

    it('should find all transactions', async () => {
      const transactions = [
        { transactionId: 'txn-1', status: 'SUCCESS' },
        { transactionId: 'txn-2', status: 'PENDING' },
        { transactionId: 'txn-3', status: 'FAILED' },
      ];

      mockSourceRepository.findAll.mockResolvedValue(transactions);

      const result = await dataRepository.findAll();

      expect(result).toEqual(transactions);
      expect(result.length).toBe(3);
    });

    it('should handle large datasets', async () => {
      const largeDocs = Array.from({ length: 1000 }, (_, i) => ({ _id: i, name: `Doc${i}` }));

      mockSourceRepository.findAll.mockResolvedValue(largeDocs);

      const result = await dataRepository.findAll();

      expect(result.length).toBe(1000);
    });

    it('should handle findAll errors', async () => {
      const error = new Error('Query failed');
      mockSourceRepository.findAll.mockRejectedValue(error);

      await expect(dataRepository.findAll()).rejects.toThrow('Query failed');
    });
  });

  describe('findById', () => {
    it('should find document by id', async () => {
      const mockDoc = { _id: '123', name: 'Test' };

      mockSourceRepository.findById.mockResolvedValue(mockDoc);

      const result = await dataRepository.findById('123');

      expect(result).toEqual(mockDoc);
      expect(mockSourceRepository.findById).toHaveBeenCalledWith('123');
    });

    it('should return null when document not found', async () => {
      mockSourceRepository.findById.mockResolvedValue(null);

      const result = await dataRepository.findById('non-existent');

      expect(result).toBeNull();
    });

    it('should find transaction by id', async () => {
      const transaction = {
        _id: 'txn-123',
        transactionId: 'txn-123',
        userId: 'user-456',
        status: 'SUCCESS',
      };

      mockSourceRepository.findById.mockResolvedValue(transaction);

      const result = await dataRepository.findById('txn-123');

      expect(result).toEqual(transaction);
    });

    it('should handle MongoDB ObjectId format', async () => {
      const objectId = '507f1f77bcf86cd799439011';

      mockSourceRepository.findById.mockResolvedValue({ _id: objectId });

      await dataRepository.findById(objectId);

      expect(mockSourceRepository.findById).toHaveBeenCalledWith(objectId);
    });

    it('should handle findById errors', async () => {
      const error = new Error('Database error');
      mockSourceRepository.findById.mockRejectedValue(error);

      await expect(dataRepository.findById('123')).rejects.toThrow('Database error');
    });
  });

  describe('findOne', () => {
    it('should find one document by filter', async () => {
      const filter = { email: 'test@example.com' };
      const mockDoc = { _id: '1', email: 'test@example.com', name: 'Test' };

      mockSourceRepository.findOne.mockResolvedValue(mockDoc);

      const result = await dataRepository.findOne(filter);

      expect(result).toEqual(mockDoc);
      expect(mockSourceRepository.findOne).toHaveBeenCalledWith(filter);
    });

    it('should return null when no match found', async () => {
      mockSourceRepository.findOne.mockResolvedValue(null);

      const result = await dataRepository.findOne({ userId: 'non-existent' });

      expect(result).toBeNull();
    });

    it('should find transaction by transactionId', async () => {
      const filter = { transactionId: 'txn-123' };
      const transaction = {
        transactionId: 'txn-123',
        userId: 'user-456',
        status: 'SUCCESS',
      };

      mockSourceRepository.findOne.mockResolvedValue(transaction);

      const result = await dataRepository.findOne(filter);

      expect(result).toEqual(transaction);
    });

    it('should find by userId and itemId', async () => {
      const filter = { userId: 'user-123', itemId: 'item-456' };

      mockSourceRepository.findOne.mockResolvedValue({ userId: 'user-123', itemId: 'item-456' });

      await dataRepository.findOne(filter);

      expect(mockSourceRepository.findOne).toHaveBeenCalledWith(filter);
    });

    it('should handle complex filters', async () => {
      const filter = {
        userId: 'user-123',
        status: { $in: ['SUCCESS', 'PENDING'] },
        createdAt: { $gte: new Date('2023-01-01') },
      };

      mockSourceRepository.findOne.mockResolvedValue({});

      await dataRepository.findOne(filter);

      expect(mockSourceRepository.findOne).toHaveBeenCalledWith(filter);
    });

    it('should handle empty filter object', async () => {
      mockSourceRepository.findOne.mockResolvedValue({ _id: '1' });

      await dataRepository.findOne({});

      expect(mockSourceRepository.findOne).toHaveBeenCalledWith({});
    });

    it('should handle findOne errors', async () => {
      const error = new Error('Query error');
      mockSourceRepository.findOne.mockRejectedValue(error);

      await expect(dataRepository.findOne({})).rejects.toThrow('Query error');
    });
  });

  describe('startTransaction', () => {
    it('should start a transaction', async () => {
      mockSourceRepository.startTransaction.mockResolvedValue(undefined);

      await dataRepository.startTransaction();

      expect(mockSourceRepository.startTransaction).toHaveBeenCalled();
    });

    it('should call startTransaction on source repository', async () => {
      mockSourceRepository.startTransaction.mockResolvedValue(undefined);

      await dataRepository.startTransaction();

      expect(mockSourceRepository.startTransaction).toHaveBeenCalledTimes(1);
    });

    it('should handle transaction start errors', async () => {
      const error = new Error('Transaction start failed');
      mockSourceRepository.startTransaction.mockRejectedValue(error);

      await expect(dataRepository.startTransaction()).rejects.toThrow('Transaction start failed');
    });
  });

  describe('commitTransaction', () => {
    it('should commit a transaction', async () => {
      mockSourceRepository.commitTransaction.mockResolvedValue(undefined);

      await dataRepository.commitTransaction();

      expect(mockSourceRepository.commitTransaction).toHaveBeenCalled();
    });

    it('should call commitTransaction on source repository', async () => {
      mockSourceRepository.commitTransaction.mockResolvedValue(undefined);

      await dataRepository.commitTransaction();

      expect(mockSourceRepository.commitTransaction).toHaveBeenCalledTimes(1);
    });

    it('should handle commit errors', async () => {
      const error = new Error('Commit failed');
      mockSourceRepository.commitTransaction.mockRejectedValue(error);

      await expect(dataRepository.commitTransaction()).rejects.toThrow('Commit failed');
    });
  });

  describe('abortTransaction', () => {
    it('should abort a transaction', async () => {
      mockSourceRepository.abortTransaction.mockResolvedValue(undefined);

      await dataRepository.abortTransaction();

      expect(mockSourceRepository.abortTransaction).toHaveBeenCalled();
    });

    it('should call abortTransaction on source repository', async () => {
      mockSourceRepository.abortTransaction.mockResolvedValue(undefined);

      await dataRepository.abortTransaction();

      expect(mockSourceRepository.abortTransaction).toHaveBeenCalledTimes(1);
    });

    it('should handle abort errors', async () => {
      const error = new Error('Abort failed');
      mockSourceRepository.abortTransaction.mockRejectedValue(error);

      await expect(dataRepository.abortTransaction()).rejects.toThrow('Abort failed');
    });
  });

  describe('Transaction flow', () => {
    it('should handle complete transaction flow', async () => {
      mockSourceRepository.startTransaction.mockResolvedValue(undefined);
      mockSourceRepository.create.mockResolvedValue({ _id: '123' });
      mockSourceRepository.commitTransaction.mockResolvedValue(undefined);

      await dataRepository.startTransaction();
      await dataRepository.create({ name: 'Test' });
      await dataRepository.commitTransaction();

      expect(mockSourceRepository.startTransaction).toHaveBeenCalled();
      expect(mockSourceRepository.create).toHaveBeenCalled();
      expect(mockSourceRepository.commitTransaction).toHaveBeenCalled();
    });

    it('should handle transaction rollback', async () => {
      mockSourceRepository.startTransaction.mockResolvedValue(undefined);
      mockSourceRepository.create.mockRejectedValue(new Error('Create failed'));
      mockSourceRepository.abortTransaction.mockResolvedValue(undefined);

      await dataRepository.startTransaction();
      
      try {
        await dataRepository.create({ name: 'Test' });
      } catch (error) {
        await dataRepository.abortTransaction();
      }

      expect(mockSourceRepository.abortTransaction).toHaveBeenCalled();
    });
  });

  describe('Constructor', () => {
    it('should initialize with source repository', () => {
      const repo = new DataRepository(mockSourceRepository);

      expect(repo).toBeInstanceOf(DataRepository);
    });

    it('should store source repository reference', () => {
      const repo = new DataRepository(mockSourceRepository);

      expect((repo as any)._sourceRepository).toBe(mockSourceRepository);
    });
  });

  describe('Multiple operations', () => {
    it('should handle multiple create operations', async () => {
      mockSourceRepository.create
        .mockResolvedValueOnce({ _id: '1' })
        .mockResolvedValueOnce({ _id: '2' });

      await dataRepository.create({ name: 'Doc1' });
      await dataRepository.create({ name: 'Doc2' });

      expect(mockSourceRepository.create).toHaveBeenCalledTimes(2);
    });

    it('should handle multiple findOne operations', async () => {
      mockSourceRepository.findOne
        .mockResolvedValueOnce({ _id: '1' })
        .mockResolvedValueOnce({ _id: '2' });

      await dataRepository.findOne({ id: '1' });
      await dataRepository.findOne({ id: '2' });

      expect(mockSourceRepository.findOne).toHaveBeenCalledTimes(2);
    });

    it('should switch between collections', () => {
      dataRepository.setCollection('users');
      dataRepository.setCollection('transactions');
      dataRepository.setCollection('flash-sale-items');

      expect(mockSourceRepository.setCollection).toHaveBeenCalledTimes(3);
      expect(mockSourceRepository.setCollection).toHaveBeenNthCalledWith(1, 'users');
      expect(mockSourceRepository.setCollection).toHaveBeenNthCalledWith(2, 'transactions');
      expect(mockSourceRepository.setCollection).toHaveBeenNthCalledWith(3, 'flash-sale-items');
    });
  });
});