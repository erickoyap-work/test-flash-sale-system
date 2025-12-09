import config from './config';
import { msStarter, workerStarter } from './starter';

const startService = async () => {
    if (config.SERVICE_MODE === 'ms') {
        await msStarter(config);
    } else {
        await workerStarter(config);
    }
}

startService();
