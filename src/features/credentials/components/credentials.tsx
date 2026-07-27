"use client";

import { formatDistanceToNow } from "date-fns";
import { KeyRoundIcon, TrashIcon } from "lucide-react";
import { useState } from "react";
import {
  EmptyView,
  EntityContainer,
  EntityHeader,
  EntityItem,
  EntityList,
  EntityPagination,
  EntitySearch,
  ErrorView,
  LoadingView,
} from "@/components/entity-components";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { UseEntitySearch } from "@/hooks/use-entity-search";
import {
  useDeleteCredential,
  useSuspenseCredentials,
} from "../hooks/use-credentials";
import { useCredentialsParams } from "../hooks/use-credentials-params";
import { credentialProviderDetails } from "../provider";
import type { CredentialPublic } from "../schema";
import { CreateCredentialDialog } from "./credential-form";

export const CredentialsSearch = () => {
  const [params, setParams] = useCredentialsParams();
  const { searchValue, onSearchChange } = UseEntitySearch({
    params,
    setParams,
  });
  return (
    <EntitySearch
      value={searchValue}
      onChange={onSearchChange}
      placeholder="Search credentials"
    />
  );
};

export const DeleteCredential = ({
  credential,
}: {
  credential: CredentialPublic;
}) => {
  const removeCredential = useDeleteCredential();
  const [open, setOpen] = useState(false);

  return (
    <AlertDialog open={open} onOpenChange={setOpen}>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={`Delete ${credential.name}`}
        onClick={(event) => {
          event.preventDefault();
          event.stopPropagation();
          setOpen(true);
        }}
      >
        <TrashIcon className="size-4" />
      </Button>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Delete this credential?</AlertDialogTitle>
          <AlertDialogDescription>
            Workflows selecting “{credential.name}” will no longer be able to
            execute with it. This action cannot be undone.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction
            variant="destructive"
            disabled={removeCredential.isPending}
            onClick={() => removeCredential.mutate({ id: credential.id })}
          >
            Delete
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export const CredentialItem = ({
  credential,
}: {
  credential: CredentialPublic;
}) => (
  <EntityItem
    href={`/credentials/${credential.id}`}
    title={credential.name}
    subtitle={
      <>
        Updated {formatDistanceToNow(credential.updatedAt, { addSuffix: true })}{" "}
        &bull; Secret configured
      </>
    }
    image={
      <div className="flex size-8 items-center justify-center">
        <KeyRoundIcon className="size-5 text-muted-foreground" />
      </div>
    }
    actions={
      <>
        <Badge variant="secondary">
          {credentialProviderDetails[credential.provider].label}
        </Badge>
        <DeleteCredential credential={credential} />
      </>
    }
  />
);

export const CredentialsList = () => {
  const credentials = useSuspenseCredentials();
  return (
    <EntityList
      items={credentials.data.items}
      getKey={(credential) => credential.id}
      renderItem={(credential) => <CredentialItem credential={credential} />}
      emptyView={
        <EmptyView message="Add a credential to securely connect workflow nodes to external providers." />
      }
    />
  );
};

export const CredentialsPagination = () => {
  const credentials = useSuspenseCredentials();
  const [params, setParams] = useCredentialsParams();
  return (
    <EntityPagination
      disabled={credentials.isFetching}
      totalPages={credentials.data.totalPages}
      page={credentials.data.page}
      onPageChange={(page) => setParams({ ...params, page })}
    />
  );
};

export const CredentialsContainer = ({
  children,
}: {
  children: React.ReactNode;
}) => {
  const [createOpen, setCreateOpen] = useState(false);
  return (
    <>
      <EntityContainer
        header={
          <EntityHeader
            title="Credentials"
            description="Securely manage credentials used by your workflows"
            newButtonLabel="Add Credential"
            onNew={() => setCreateOpen(true)}
          />
        }
        search={<CredentialsSearch />}
        pagination={<CredentialsPagination />}
      >
        {children}
      </EntityContainer>
      <CreateCredentialDialog open={createOpen} onOpenChange={setCreateOpen} />
    </>
  );
};

export const CredentialsLoading = () => (
  <LoadingView message="Loading credentials..." />
);
export const CredentialsError = () => (
  <ErrorView message="Error loading credentials" />
);
