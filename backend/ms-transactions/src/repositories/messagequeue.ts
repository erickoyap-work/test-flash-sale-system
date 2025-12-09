export interface IMessage {
    id: string;
    topic: string;
    payload: any;
    timestamp: Date;
    headers?: Record<string, string>;
}

export interface IMessageQueueRepository {
    publish(topic: string, payload: any, headers?: Record<string, string>);
    subscribe(topic: string, groupId: string, handler: (message: IMessage) => Promise<void>);
}

export class MessageQueueRepository implements IMessageQueueRepository {
    private _mqRepository: IMessageQueueRepository;

    constructor(mqRepository: IMessageQueueRepository){
        this._mqRepository = mqRepository;
    }

    publish(topic: string, payload: any, headers?: Record<string, string>){
        // Implementation here
        this._mqRepository.publish(topic, payload, headers);
    }

    subscribe(topic: string, groupId: string, handler: (message: IMessage) => Promise<void>){
        // Implementation here
        this._mqRepository.subscribe(topic, groupId, handler);  
    }
}

