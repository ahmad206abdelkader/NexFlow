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
  const [provider, setProvider] = useState<CredentialProvider>(
    CredentialProvider.GEMINI,
  );
  const providerDetails = credentialProviderDetails[provider];

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setSecret("");
      setProvider(CredentialProvider.GEMINI);
      createCredential.reset();
    }
    onOpenChange(nextOpen);
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    createCredential.mutate(
      { name, provider, secret },
      {
        onSuccess: () => {
          setSecret("");
          setName("");
          handleOpenChange(false);
          createCredential.reset();
        },
      },
    );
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
  const providerDetails = credentialProviderDetails[credential.provider];

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    updateCredential.mutate(
      { id: credential.id, name, secret },
      {
        onSuccess: () => {
          setSecret("");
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
