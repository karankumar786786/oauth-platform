import { payloadSchemas, type Envelope, type PayloadFor, type Topic } from "./schemas";

export type Handler<T extends Topic> = (message: Envelope<T>) => Promise<void> | void;

// What services depend on. Phase 1 uses MemoryEventBus; Phase 2 adds a Kafka implementation
// behind the same interface, so publishing code never changes.
export interface EventBus {
    publish<T extends Topic>(topic: T, payload: PayloadFor<T>): Promise<void>;
    subscribe<T extends Topic>(topic: T, handler: Handler<T>): void;
}

export function envelope<T extends Topic>(topic: T, source: string, payload: PayloadFor<T>): Envelope<T> {
    // validate on the way out: a producer bug should fail here, not in some consumer later
    const parsed = payloadSchemas[topic].parse(payload) as PayloadFor<T>;
    return {
        event_id: crypto.randomUUID(),
        topic,
        source,
        occurred_at: new Date().toISOString(),
        payload: parsed,
    };
}

// In-process bus for tests and for running without Kafka.
// Handlers run after publish() returns (like a real broker), and a failing handler
// is logged instead of breaking the request that published the event.
export class MemoryEventBus implements EventBus {
    private readonly handlers = new Map<Topic, Array<Handler<any>>>();
    // Everything published, in order — tests assert on this
    readonly published: Array<Envelope<Topic>> = [];

    constructor(private readonly source: string) {}

    async publish<T extends Topic>(topic: T, payload: PayloadFor<T>): Promise<void> {
        const message = envelope(topic, this.source, payload);
        this.published.push(message);
        for (const handler of this.handlers.get(topic) ?? []) {
            queueMicrotask(() => {
                Promise.resolve(handler(message)).catch((error) => {
                    console.error(`[event-bus] handler for ${topic} failed`, error);
                });
            });
        }
    }

    subscribe<T extends Topic>(topic: T, handler: Handler<T>): void {
        const list = this.handlers.get(topic) ?? [];
        list.push(handler);
        this.handlers.set(topic, list);
    }

    // Test helpers
    messages<T extends Topic>(topic: T): Array<Envelope<T>> {
        return this.published.filter((m): m is Envelope<T> => m.topic === topic);
    }

    clear() {
        this.published.length = 0;
    }
}
