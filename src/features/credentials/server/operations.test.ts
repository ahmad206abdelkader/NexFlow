import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { CredentialProvider } from "@/generated/prisma";
import {
  CredentialNotFoundError,
  type CredentialRepository,
  createCredentialOperations,
  type StoredCredential,
} from "./operations";

const createHarness = () => {
  const records: StoredCredential[] = [];
  let nextId = 1;
  const repository: CredentialRepository = {
    listOwned: async ({ userId, page, pageSize, search, provider }) =>
      records
        .filter(
          (record) =>
            record.userId === userId &&
            (!provider || record.provider === provider) &&
            record.name.toLowerCase().includes(search.toLowerCase()),
        )
        .slice((page - 1) * pageSize, page * pageSize),
    countOwned: async ({ userId, search, provider }) =>
      records.filter(
        (record) =>
          record.userId === userId &&
          (!provider || record.provider === provider) &&
          record.name.toLowerCase().includes(search.toLowerCase()),
      ).length,
    findOwned: async (id, userId) =>
      records.find((record) => record.id === id && record.userId === userId) ??
      null,
    create: async (input) => {
      const timestamp = new Date(`2026-07-27T00:00:0${nextId}.000Z`);
      const record: StoredCredential = {
        id: `credential-${nextId++}`,
        ...input,
        createdAt: timestamp,
        updatedAt: timestamp,
      };
      records.push(record);
      return record;
    },
    updateOwned: async (id, userId, input) => {
      const record = records.find(
        (candidate) => candidate.id === id && candidate.userId === userId,
      );
      if (!record) return null;
      Object.assign(record, input, {
        updatedAt: new Date("2026-07-27T01:00:00.000Z"),
      });
      return record;
    },
    deleteOwned: async (id, userId) => {
      const index = records.findIndex(
        (candidate) => candidate.id === id && candidate.userId === userId,
      );
      if (index < 0) return null;
      return records.splice(index, 1)[0] ?? null;
    },
  };
  let encryptionCount = 0;
  const operations = createCredentialOperations(repository, (secret) => ({
    encryptedSecret: `encrypted-${++encryptionCount}-${secret}`,
    encryptionKeyVersion: 1,
  }));
  return { operations, records };
};

describe("credential operations", () => {
  it("creates, redacts, lists with search/pagination, updates, and deletes", async () => {
    const { operations, records } = createHarness();
    const created = await operations.create({
      name: "Production Gemini",
      provider: CredentialProvider.GEMINI,
      secret: "secret-one",
      userId: "user-1",
    });
    await operations.create({
      name: "Staging Gemini",
      provider: CredentialProvider.GEMINI,
      secret: "secret-two",
      userId: "user-1",
    });
    await operations.create({
      name: "Other User Gemini",
      provider: CredentialProvider.GEMINI,
      secret: "secret-three",
      userId: "user-2",
    });

    assert.deepEqual(Object.keys(created).sort(), [
      "createdAt",
      "hasSecret",
      "id",
      "name",
      "provider",
      "updatedAt",
    ]);
    assert.equal(JSON.stringify(created).includes("secret-one"), false);

    const searched = await operations.list({
      userId: "user-1",
      page: 1,
      pageSize: 1,
      search: "gemini",
    });
    assert.equal(searched.items.length, 1);
    assert.equal(searched.totalCount, 2);
    assert.equal(searched.totalPages, 2);
    assert.equal(searched.hasNextPage, true);

    await operations.update({
      id: created.id,
      userId: "user-1",
      name: "Renamed",
      secret: "",
    });
    assert.equal(records[0]?.encryptedSecret, "encrypted-1-secret-one");

    await operations.update({
      id: created.id,
      userId: "user-1",
      name: "Renamed",
      secret: "replacement",
    });
    assert.equal(records[0]?.encryptedSecret, "encrypted-4-replacement");

    const deleted = await operations.delete({
      id: created.id,
      userId: "user-1",
    });
    assert.equal(deleted.id, created.id);
    assert.equal(
      records.some((record) => record.id === created.id),
      false,
    );
  });

  it("uses the same not-found response for cross-user read, update, and delete", async () => {
    const { operations } = createHarness();
    const created = await operations.create({
      name: "Private Gemini",
      provider: CredentialProvider.GEMINI,
      secret: "private-secret",
      userId: "owner",
    });

    await assert.rejects(
      operations.getOne({ id: created.id, userId: "other" }),
      CredentialNotFoundError,
    );
    await assert.rejects(
      operations.update({
        id: created.id,
        userId: "other",
        name: "Changed",
        secret: "",
      }),
      CredentialNotFoundError,
    );
    await assert.rejects(
      operations.delete({ id: created.id, userId: "other" }),
      CredentialNotFoundError,
    );
  });

  it("creates and updates encrypted Telegram Bot credentials without exposing tokens", async () => {
    const { operations, records } = createHarness();
    const created = await operations.create({
      name: "Support Bot",
      provider: CredentialProvider.TELEGRAM_BOT,
      secret: "123:telegram-token",
      userId: "owner",
    });

    assert.equal(created.provider, CredentialProvider.TELEGRAM_BOT);
    assert.equal(JSON.stringify(created).includes("telegram-token"), false);
    assert.equal(records[0]?.encryptedSecret.includes("telegram-token"), true);

    await operations.update({
      id: created.id,
      userId: "owner",
      name: "Renamed Bot",
      secret: "",
    });
    assert.equal(records[0]?.encryptedSecret, "encrypted-1-123:telegram-token");

    await operations.update({
      id: created.id,
      userId: "owner",
      name: "Renamed Bot",
      secret: "456:replacement-token",
    });
    assert.equal(
      records[0]?.encryptedSecret,
      "encrypted-2-456:replacement-token",
    );

    await assert.rejects(
      operations.getOne({ id: created.id, userId: "other" }),
      CredentialNotFoundError,
    );
  });

  it("encrypts structured Discord App credentials without returning their fields", async () => {
    const { operations, records } = createHarness();
    const created = await operations.create({
      name: "Support Discord App",
      provider: CredentialProvider.DISCORD_APP,
      applicationId: "123456789012345678",
      publicKey: "a".repeat(64),
      userId: "owner",
    });

    assert.equal(created.provider, CredentialProvider.DISCORD_APP);
    assert.equal(JSON.stringify(created).includes("123456789012345678"), false);
    assert.match(
      records[0]?.encryptedSecret ?? "",
      /discord-app-v1.*123456789012345678/,
    );

    const originalCiphertext = records[0]?.encryptedSecret;
    await operations.update({
      id: created.id,
      userId: "owner",
      name: "Renamed Discord App",
      secret: "",
      applicationId: "",
      publicKey: "",
    });
    assert.equal(records[0]?.encryptedSecret, originalCiphertext);

    await operations.update({
      id: created.id,
      userId: "owner",
      name: "Renamed Discord App",
      secret: "",
      applicationId: "987654321098765432",
      publicKey: "b".repeat(64),
    });
    assert.match(
      records[0]?.encryptedSecret ?? "",
      /discord-app-v1.*987654321098765432/,
    );
  });
});
