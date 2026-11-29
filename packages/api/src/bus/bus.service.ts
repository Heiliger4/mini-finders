import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Kafka, Producer, Consumer, logLevel } from "kafkajs";
import Redis from "ioredis";

export const SCRAPE_TOPIC = "finders.scrape.details";

export type DetailTask = {
  runId: string;
  siteId: string;
  siteName: string;
  source: string;
  title: string;
  url: string;
};

@Injectable()
export class BusService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(BusService.name);
  private redis: Redis | null = null;
  private producer: Producer | null = null;
  private consumer: Consumer | null = null;

  constructor(private readonly config: ConfigService) {}

  async onModuleInit() {
    const redisUrl = this.config.get<string>("REDIS_URL");
    const brokers = (this.config.get<string>("KAFKA_BROKERS") ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    if (redisUrl) {
      const client = new Redis(redisUrl, { maxRetriesPerRequest: 2, connectTimeout: 4000, lazyConnect: true });
      client.on("error", (err) => this.logger.warn(`Redis: ${err.message}`));
      try {
        await client.connect();
        this.redis = client;
        this.logger.log("Redis connected");
      } catch (err) {
        client.disconnect();
        this.logger.warn(`Redis is not available: ${err instanceof Error ? err.message : "unreachable"}`);
      }
    }
    if (brokers.length === 0) return;
    try {
      const kafka = new Kafka({ clientId: "finders-scraper", brokers, logLevel: logLevel.NOTHING, connectionTimeout: 5000 });
      const admin = kafka.admin();
      await admin.connect();
      await admin.createTopics({ topics: [{ topic: SCRAPE_TOPIC, numPartitions: 1, replicationFactor: 1 }], waitForLeaders: true });
      await admin.disconnect();
      const producer = kafka.producer();
      await producer.connect();
      this.producer = producer;
      this.logger.log("Kafka producer connected");
    } catch (err) {
      this.logger.warn(`Kafka is not available: ${err instanceof Error ? err.message : "unreachable"}`);
    }
  }

  async onModuleDestroy() {
    await this.consumer?.disconnect().catch(() => undefined);
    await this.producer?.disconnect().catch(() => undefined);
    this.redis?.disconnect();
  }

  ready() {
    return Boolean(this.redis && this.producer);
  }

  async saveJob(id: string, job: unknown) {
    if (!this.redis) return;
    await this.redis.set(`scrape:job:${id}`, JSON.stringify(job), "EX", 60 * 60 * 48).catch((err) => {
      this.logger.warn(`Redis save failed: ${err instanceof Error ? err.message : "unreachable"}`);
    });
  }

  async readJob<T>(id: string): Promise<T | null> {
    if (!this.redis) return null;
    const raw = await this.redis.get(`scrape:job:${id}`).catch(() => null);
    if (!raw) return null;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return null;
    }
  }

  async queueDetails(runId: string, tasks: DetailTask[]) {
    if (!this.redis || !this.producer || tasks.length === 0) return false;
    await this.redis.set(`scrape:run:${tasks[0].siteId}`, runId, "EX", 60 * 60 * 48);
    await this.redis.set(`scrape:pending:${runId}`, String(tasks.length), "EX", 60 * 60 * 48);
    await this.producer.send({
      topic: SCRAPE_TOPIC,
      messages: tasks.map((task) => ({ key: task.siteId, value: JSON.stringify(task) })),
    });
    return true;
  }

  async finishOne(runId: string) {
    if (!this.redis) return 0;
    const left = await this.redis.decr(`scrape:pending:${runId}`).catch(() => 0);
    return left;
  }

  async currentRun(siteId: string) {
    if (!this.redis) return null;
    return this.redis.get(`scrape:run:${siteId}`).catch(() => null);
  }

  async listen(handler: (task: DetailTask) => Promise<void>) {
    const brokers = (this.config.get<string>("KAFKA_BROKERS") ?? "")
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    if (!this.producer || brokers.length === 0) return;
    const kafka = new Kafka({ clientId: "finders-scraper-fill", brokers, logLevel: logLevel.NOTHING, connectionTimeout: 5000 });
    const consumer = kafka.consumer({ groupId: "finders-scraper-fill", sessionTimeout: 120000, heartbeatInterval: 3000 });
    await consumer.connect();
    await consumer.subscribe({ topic: SCRAPE_TOPIC, fromBeginning: false });
    this.consumer = consumer;
    await consumer.run({
      autoCommit: true,
      partitionsConsumedConcurrently: 1,
      eachMessage: async ({ message }) => {
        if (!message.value) return;
        let task: DetailTask;
        try {
          task = JSON.parse(message.value.toString()) as DetailTask;
        } catch {
          return;
        }
        if (!task?.url || !task.runId) return;
        await handler(task);
      },
    });
    this.logger.log("Kafka consumer is reading detail pages");
  }
}
