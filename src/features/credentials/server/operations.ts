import {
  discordAppCredentialFieldsSchema,
  serializeDiscordAppCredential,
} from "@/features/discord/schema";
import { CredentialProvider } from "@/generated/prisma";
import type { CredentialPublic } from "../schema";
import {
  type EncryptedCredentialSecret,
  encryptCredentialSecret,
} from "./encryption";

export type StoredCredential = {
  id: string;
  name: string;
  provider: CredentialProvider;
  encryptedSecret: string;
  encryptionKeyVersion: number;
  userId: string;
  createdAt: Date;
  updatedAt: Date;
};

export type CredentialRepository = {
  listOwned: (input: {
    userId: string;
    page: number;
    pageSize: number;
    search: string;
    provider?: CredentialProvider;
  }) => Promise<StoredCredential[]>;
  countOwned: (input: {
    userId: string;
    search: string;
    provider?: CredentialProvider;
  }) => Promise<number>;
  findOwned: (id: string, userId: string) => Promise<StoredCredential | null>;
  create: (input: {
    name: string;
    provider: CredentialProvider;
    userId: string;
    encryptedSecret: string;
    encryptionKeyVersion: number;
  }) => Promise<StoredCredential>;
  updateOwned: (
    id: string,
    userId: string,
    input: {
      name: string;
      encryptedSecret?: string;
      encryptionKeyVersion?: number;
    },
  ) => Promise<StoredCredential | null>;
  deleteOwned: (id: string, userId: string) => Promise<StoredCredential | null>;
};

export class CredentialNotFoundError extends Error {
  constructor() {
    super("Credential not found.");
    this.name = "CredentialNotFoundError";
  }
}

export const toCredentialPublic = (
  credential: StoredCredential,
): CredentialPublic => ({
  id: credential.id,
  name: credential.name,
  provider: credential.provider,
  createdAt: credential.createdAt,
  updatedAt: credential.updatedAt,
  hasSecret: true,
});

export const createCredentialOperations = (
  repository: CredentialRepository,
  encrypt: (
    secret: string,
  ) => EncryptedCredentialSecret = encryptCredentialSecret,
) => ({
  async list(input: {
    userId: string;
    page: number;
    pageSize: number;
    search: string;
    provider?: CredentialProvider;
  }) {
    const [items, totalCount] = await Promise.all([
      repository.listOwned(input),
      repository.countOwned(input),
    ]);
    const totalPages = Math.ceil(totalCount / input.pageSize);

    return {
      items: items.map(toCredentialPublic),
      page: input.page,
      pageSize: input.pageSize,
      totalCount,
      totalPages,
      hasNextPage: input.page < totalPages,
      hasPreviousPage: input.page > 1,
    };
  },

  async getOne(input: { id: string; userId: string }) {
    const credential = await repository.findOwned(input.id, input.userId);
    if (!credential) {
      throw new CredentialNotFoundError();
    }
    return toCredentialPublic(credential);
  },

  async create(input: {
    name: string;
    provider: CredentialProvider;
    secret?: string;
    applicationId?: string;
    publicKey?: string;
    userId: string;
  }) {
    const plaintext =
      input.provider === CredentialProvider.DISCORD_APP
        ? serializeDiscordAppCredential(
            discordAppCredentialFieldsSchema.parse({
              applicationId: input.applicationId,
              publicKey: input.publicKey,
            }),
          )
        : input.secret?.trim();
    if (!plaintext) {
      throw new Error("Credential secret is required.");
    }
    const encrypted = encrypt(plaintext);
    const credential = await repository.create({
      name: input.name,
      provider: input.provider,
      userId: input.userId,
      ...encrypted,
    });
    return toCredentialPublic(credential);
  },

  async update(input: {
    id: string;
    name: string;
    secret: string;
    applicationId?: string;
    publicKey?: string;
    userId: string;
  }) {
    const existing = await repository.findOwned(input.id, input.userId);
    if (!existing) {
      throw new CredentialNotFoundError();
    }

    let replacement: Partial<EncryptedCredentialSecret> = {};
    if (existing.provider === CredentialProvider.DISCORD_APP) {
      if (input.applicationId?.trim() || input.publicKey?.trim()) {
        const credential = discordAppCredentialFieldsSchema.parse({
          applicationId: input.applicationId,
          publicKey: input.publicKey,
        });
        replacement = encrypt(serializeDiscordAppCredential(credential));
      }
    } else if (input.secret.trim()) {
      replacement = encrypt(input.secret.trim());
    }
    const credential = await repository.updateOwned(input.id, input.userId, {
      name: input.name,
      ...replacement,
    });
    if (!credential) {
      throw new CredentialNotFoundError();
    }
    return toCredentialPublic(credential);
  },

  async delete(input: { id: string; userId: string }) {
    const credential = await repository.deleteOwned(input.id, input.userId);
    if (!credential) {
      throw new CredentialNotFoundError();
    }
    return toCredentialPublic(credential);
  },
});
