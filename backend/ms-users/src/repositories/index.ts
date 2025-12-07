import { AuthRepository } from "./auth";
import { DataRepository } from "./data";
import { MongoDbRepository } from "./mongo";

const createRepositories = async (config) => {
    const mongoDbRepository = new MongoDbRepository({ config });
    await mongoDbRepository.connect();

    const dataRepository = new DataRepository(mongoDbRepository);
    const authRepository = new AuthRepository({ config, dataRepository });

    return {
        authRepository,
        dataRepository
    };
}

export {
    createRepositories,
    AuthRepository,
    DataRepository
}