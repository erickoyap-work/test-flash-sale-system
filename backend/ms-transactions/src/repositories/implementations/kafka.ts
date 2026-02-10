import { Kafka, Producer, Consumer, logLevel } from 'kafkajs';
import { IMessageQueueRepository } from '../messagequeue';

export class KafkaRepository implements IMessageQueueRepository {
    private _kafka: Kafka;
    private _producer?: Producer;
    private _consumer?: Consumer;
    private _connectRetries = 0;
    private _maxConnectRetries = 20;
    private _batchSize = 25;

    constructor(config) {
        this._kafka = new Kafka({
            clientId: config.KAFKA_CLIENT_ID,
            brokers: config.KAFKA_BROKERS.split(','),
            logLevel: logLevel.ERROR,
            connectionTimeout: 60000,
            requestTimeout: 60000,
            retry: {
                initialRetryTime: 1000,
                retries: 20,
                maxRetryTime: 60000,
                multiplier: 2,
            },
        });
    }

    async createProducer(): Promise<Producer> {
        if (!this._producer) {
            this._producer = this._kafka.producer({
                allowAutoTopicCreation: false,
                transactionTimeout: 60000,
                retry: {
                    retries: 10,
                    initialRetryTime: 1000,
                }
            });
            
            await this._connectWithRetry(async () => {
                await this._producer!.connect();
            }, 'producer');
            
            console.log('✓ Kafka producer connected');
        }
        return this._producer;
    }

    async createConsumer(groupId: string): Promise<Consumer> {
        if (!this._consumer) {
            this._consumer = this._kafka.consumer({ 
                groupId,
                maxBytesPerPartition: 1048576, // 1MB per partition
                maxWaitTimeInMs: 100, // Wait max 100ms before processing batch
                sessionTimeout: 60000,
                heartbeatInterval: 3000,
                retry: {
                    retries: 10,
                    initialRetryTime: 1000,
                }
            });
            
            await this._connectWithRetry(async () => {
                await this._consumer!.connect();
            }, 'consumer');
            
            console.log('✓ Kafka consumer connected');
        }
        return this._consumer;
    }

    private async _connectWithRetry(connectFn: () => Promise<void>, type: string): Promise<void> {
        while (this._connectRetries < this._maxConnectRetries) {
            try {
                await connectFn();
                this._connectRetries = 0;
                return;
            } catch (error) {
                this._connectRetries++;
                const waitTime = Math.min(1000 * Math.pow(2, this._connectRetries), 30000);
                
                console.log(`⚠️ Kafka ${type} connection failed (attempt ${this._connectRetries}/${this._maxConnectRetries})`);
                console.log(`   Retrying in ${waitTime}ms...`);
                
                if (this._connectRetries >= this._maxConnectRetries) {
                    console.error(`❌ Failed to connect Kafka ${type} after ${this._maxConnectRetries} attempts`);
                    throw error;
                }
                
                await new Promise(resolve => setTimeout(resolve, waitTime));
            }
        }
    }

    async publish(topic: string, message: any): Promise<void> {
        try {
            const producer = await this.createProducer();
            
            const messageValue = typeof message === 'string' 
                ? message 
                : JSON.stringify(message);
            
            await producer.send({
                topic,
                messages: [
                    {
                        value: messageValue,
                    },
                ],
            });
            
            console.log('✓ Message published to', topic);
        } catch (error) {
            console.error('✗ Failed to publish message:', error);
            throw error;
        }
    }

    async subscribe(
        topic: string,
        groupId: string,
        handler: (payload: any) => Promise<void>
    ): Promise<void> {
        try {
            const consumer = await this.createConsumer(groupId);
            
            await consumer.subscribe({ topic, fromBeginning: false });
            console.log('✓ Subscribed to topic:', topic);
            
            await consumer.run({
                eachBatchAutoResolve: false,
                eachBatch: async ({ batch, resolveOffset, heartbeat }) => {
                    const promises = [];
                    
                    for (let message of batch.messages) {
                        const payload = {
                            topic: batch.topic,
                            partition: batch.partition,
                            message: message
                        };
                        
                        // Process in parallel (but don't await yet)
                        promises.push(
                            handler(payload)
                                .then(() => resolveOffset(message.offset))
                                .catch(error => {
                                    console.error('Error processing message:', error);
                                    // Don't resolve offset on error - message will be retried
                                })
                        );

                        // Heartbeat every {batchSize} messages
                        if (promises.length % this._batchSize === 0) {
                            await heartbeat();
                        }
                    }
                    
                    // Wait for all messages in batch to complete
                    await Promise.allSettled(promises);
                }
            });
        } catch (error) {
            console.error('✗ Failed to subscribe to topic:', error);
            throw error;
        }
    }

    async disconnect(): Promise<void> {
        try {
            if (this._producer) {
                await this._producer.disconnect();
                console.log('✓ Kafka producer disconnected');
            }
            if (this._consumer) {
                await this._consumer.disconnect();
                console.log('✓ Kafka consumer disconnected');
            }
        } catch (error) {
            console.error('Error disconnecting from Kafka:', error);
        }
    }
}