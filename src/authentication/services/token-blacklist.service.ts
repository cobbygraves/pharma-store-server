import { Injectable } from '@nestjs/common';

@Injectable()
export class TokenBlacklistService {
  private blacklist: Set<string> = new Set();

  addToBlacklist(token: string): void {
    this.blacklist.add(token);
  }

  isBlacklisted(token: string): boolean {
    return this.blacklist.has(token);
  }

  removeFromBlacklist(token: string): void {
    this.blacklist.delete(token);
  }

  clearBlacklist(): void {
    this.blacklist.clear();
  }
}
