import type { GameCommand, GameEventMap } from './types';

type EventName = keyof GameEventMap;
type EventHandler<K extends EventName> = (payload: GameEventMap[K]) => void;
type CommandHandler = (command: GameCommand) => void;

export class GameBridge {
  private eventHandlers = new Map<EventName, Set<(payload: unknown) => void>>();
  private commandHandlers = new Set<CommandHandler>();

  emit<K extends EventName>(name: K, payload: GameEventMap[K]): void {
    this.eventHandlers.get(name)?.forEach((handler) => handler(payload));
  }

  on<K extends EventName>(name: K, handler: EventHandler<K>): () => void {
    const handlers = this.eventHandlers.get(name) ?? new Set();
    handlers.add(handler as (payload: unknown) => void);
    this.eventHandlers.set(name, handlers);
    return () => handlers.delete(handler as (payload: unknown) => void);
  }

  command(command: GameCommand): void {
    this.commandHandlers.forEach((handler) => handler(command));
  }

  onCommand(handler: CommandHandler): () => void {
    this.commandHandlers.add(handler);
    return () => this.commandHandlers.delete(handler);
  }
}
