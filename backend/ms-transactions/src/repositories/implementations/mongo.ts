import { Collection, Db, MongoClient, OptionalId, Document, Filter, UpdateFilter } from 'mongodb';

export interface IMongoRepository<T extends Document> {
    findById(id: string): Promise<T | null>;
    findOne(filter: Filter<T>): Promise<T | null>;
    findAll(filter?: Filter<T>): Promise<T[]>;
    create(data: OptionalId<T>): Promise<T>;
    update(id: string, data: UpdateFilter<T>): Promise<T | null>;
    delete(id: string): Promise<boolean>;
    setCollection(collectionName: string): void;
    connect(): Promise<void>;
    startTransaction(): Promise<void>;
    commitTransaction(): Promise<void>;
}

export class MongoDbRepository<T extends Document> implements IMongoRepository<T> {
    protected _collection: Collection<T>;
    private _client: MongoClient;
    private _db: Db;
    private _session: any;

    constructor(config) {
        // Initialization logic if needed
        this._client = new MongoClient(config.MONGODB_URI);
    }

    setCollection(collectionName: string) {
        this._collection = this._db.collection<T>(collectionName);
    }

    async connect() {
        await this._client.connect();
        this._db = this._client.db();
    }

    async findById(id: string): Promise<T | null> {
        return await this._collection.findOne({ _id: id } as Filter<T>) as T | null;
    }

    async findOne(filter: Filter<T>): Promise<T | null> {
        return await this._collection.findOne(filter) as T | null;
    }

    async findAll(filter: Filter<T> = {}): Promise<T[]> {
        return await this._collection.find(filter).toArray() as T[];
    }

    async create(data: OptionalId<T>): Promise<T> {
        const result = await this._collection.insertOne(data as any);
        return { ...data, _id: result.insertedId } as T;
    }

    async update(id: string, data: UpdateFilter<T>): Promise<T | null> {
        const result = await this._collection.findOneAndUpdate(
            { _id: id } as Filter<T>,
            data,
            { returnDocument: 'after' }
        );
        return (result as T) || null;
    }

    async delete(id: string): Promise<boolean> {
        const result = await this._collection.deleteOne({ _id: id } as Filter<T>);
        return result.deletedCount > 0;
    }

    async startTransaction(): Promise<void> {
        this._session = this._client.startSession();
        this._session.startTransaction();
    }
    
    async commitTransaction(): Promise<void> {
        await this._session.commitTransaction();
        this._session.endSession();
    }

    async abortTransaction(): Promise<void> {
        await this._session.abortTransaction();
        this._session.endSession();
    }
}