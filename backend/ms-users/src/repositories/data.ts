export interface IDataRepository {
    setCollection(collectionName: string): void;
    create(data: any): Promise<any>;
    findAll(): Promise<any[]>;
    findById(id: string): Promise<any>;
    findOne(filter: any): Promise<any>;
}

export class DataRepository implements IDataRepository {
    constructor(
        private readonly _sourceRepository: any
    ) {}

    setCollection(collectionName: string) {
        this._sourceRepository.setCollection(collectionName);
    }

    async create(data: any): Promise<any> {
        return this._sourceRepository.create(data);
    }

    async findAll(): Promise<any[]> {
        return this._sourceRepository.findAll();
    }

    async findById(id: string): Promise<any> {
        return this._sourceRepository.findById(id);
    }

    async findOne(filter: any): Promise<any> {
        return this._sourceRepository.findOne(filter);
    }
}