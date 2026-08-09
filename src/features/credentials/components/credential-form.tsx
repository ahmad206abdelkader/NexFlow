"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CredentialProvider } from "@/generated/prisma";
import {
  useCreateCredential,
  useUpdateCredential,
} from "../hooks/use-credentials";
import { credentialProviderDetails } from "../provider";
import type { CredentialPublic } from "../schema";

const ProviderField = ({ provider }: { provider: CredentialProvider }) => (
  <div className="flex flex-col gap-2">
    <Label htmlFor="credential-provider">Provider</Label>
    <Input
      id="credential-provider"
      value={credentialProviderDetails[provider].label}
      readOnly
      disabled
    />
  </div>
);

export const CreateCredentialDialog = ({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) => {
  const createCredential = useCreateCredential();
  const [name, setName] = useState("");
  const [secret, setSecret] = useState("");
  const [applicationId, setApplicationId] = useState("");
  const [publicKey, setPublicKey] = useState("");
  const [provider, setProvider] = useState<CredentialProvider>(
    CredentialProvider.GEMINI,
  );
  const providerDetails = credentialProviderDetails[provider];

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setSecret("");
      setApplicationId("");
      setPublicKey("");
      setProvider(CredentialProvider.GEMINI);
      createCredential.reset();
    }
    onOpenChange(nextOpen);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    const input =
      provider === CredentialProvider.DISCORD_APP
        ? { name, provider, applicationId, publicKey }
        : { name, provider, secret };
    createCredential.mutate(input, {
      onSuccess: () => {
        setSecret("");
        setApplicationId("");
        setPublicKey("");
        setName("");
        handleOpenChange(false);
        createCredential.reset();
      },
    });
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <form onSubmit={submit} className="flex flex-col gap-5">
          <DialogHeader>
            <DialogTitle>Add Credential</DialogTitle>
            <DialogDescription>
              The API key is encrypted before it is stored and is never shown
              again.
            </DialogDescription>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            <Label htmlFor="new-credential-name">Name</Label>
            <Input
              id="new-credential-name"
              value={name}
              maxLength={100}
              autoComplete="off"
              onChange={(event) => setName(event.target.value)}
              placeholder={providerDetails.namePlaceholder}
              required
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="new-credential-provider">Provider</Label>
            <Select
              value={provider}
              onValueChange={(value) =>
                setProvider(value as CredentialProvider)
              }
            >
              <SelectTrigger id="new-credential-provider" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.values(CredentialProvider).map((value) => (
                  <SelectItem key={value} value={value}>
                    {credentialProviderDetails[value].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          {provider === CredentialProvider.DISCORD_APP ? (
            <>
              <div className="flex flex-col gap-2">
                <Label htmlFor="new-discord-application-id">
                  Application ID
                </Label>
                <Input
                  id="new-discord-application-id"
                  value={applicationId}
                  inputMode="numeric"
                  maxLength={20}
                  autoComplete="off"
                  onChange={(event) => setApplicationId(event.target.value)}
                  required
                />
              </div>
              <div className="flex flex-col gap-2">
                <Label htmlFor="new-discord-public-key">Public Key</Label>
                <Input
                  id="new-discord-public-key"
                  type="password"
                  value={publicKey}
                  maxLength={64}
                  autoComplete="new-password"
                  onChange={(event) => setPublicKey(event.target.value)}
                  required
                />
                <p className="text-xs text-muted-foreground">
                  Use the Application ID and Public Key from Discord Developer
                  Portal. A bot token is not needed.
                </p>
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-2">
              <Label htmlFor="new-credential-secret">
                {providerDetails.secretLabel}
              </Label>
              <Input
                id="new-credential-secret"
                type="password"
                value={secret}
                autoComplete="new-password"
                onChange={(event) => setSecret(event.target.value)}
                required
              />
            </div>
          )}
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={createCredential.isPending}>
              {createCredential.isPending ? "Saving..." : "Save credential"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export const CredentialEditForm = ({
  credential,
}: {
  credential: CredentialPublic;
}) => {
  const updateCredential = useUpdateCredential();
  const [name, setName] = useState(credential.name);
  const [secret, setSecret] = useState("");
  const [applicationId, setApplicationId] = useState("");
  const [publicKey, setPublicKey] = useState("");
  const providerDetails = credentialProviderDetails[credential.provider];

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    updateCredential.mutate(
      credential.provider === CredentialProvider.DISCORD_APP
        ? {
            id: credential.id,
            name,
            secret: "",
            applicationId,
            publicKey,
          }
        : { id: credential.id, name, secret },
      {
        onSuccess: () => {
          setSecret("");
          setApplicationId("");
          setPublicKey("");
          updateCredential.reset();
        },
      },
    );
  };

  return (
    <form
      onSubmit={submit}
      className="flex max-w-xl flex-col gap-6 rounded-lg border bg-background p-6"
    >
      <div className="flex flex-col gap-2">
        <Label htmlFor="credential-name">Name</Label>
        <Input
          id="credential-name"
          value={name}
          maxLength={100}
          onChange={(event) => setName(event.target.value)}
          required
        />
      </div>
      <ProviderField provider={credential.provider} />
      {credential.provider === CredentialProvider.DISCORD_APP ? (
        <>
          <div className="flex flex-col gap-2">
            <Label htmlFor="credential-discord-application-id">
              Replace Application ID
            </Label>
            <Input
              id="credential-discord-application-id"
              value={applicationId}
              inputMode="numeric"
              maxLength={20}
              autoComplete="off"
              onChange={(event) => setApplicationId(event.target.value)}
              placeholder="Leave both fields blank to keep the existing values"
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="credential-discord-public-key">
              Replace Public Key
            </Label>
            <Input
              id="credential-discord-public-key"
              type="password"
              value={publicKey}
              maxLength={64}
              autoComplete="new-password"
              onChange={(event) => setPublicKey(event.target.value)}
              placeholder="Leave both fields blank to keep the existing values"
            />
            <p className="text-xs text-muted-foreground">
              Discord application credentials are encrypted and cannot be
              displayed after saving.
            </p>
          </div>
        </>
      ) : (
        <div className="flex flex-col gap-2">
          <Label htmlFor="credential-secret">
            Replace {providerDetails.secretLabel}
          </Label>
          <Input
            id="credential-secret"
            type="password"
            value={secret}
            autoComplete="new-password"
            onChange={(event) => setSecret(event.target.value)}
            placeholder="Leave blank to keep the existing key"
          />
          <p className="text-xs text-muted-foreground">
            Secret configured. The existing value cannot be displayed.
          </p>
        </div>
      )}
      <Button
        type="submit"
        className="self-start"
        disabled={updateCredential.isPending}
      >
        {updateCredential.isPending ? "Saving..." : "Save changes"}
      </Button>
    </form>
  );
};
