"use client";

import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useSuspenseCredential } from "../hooks/use-credentials";
import { credentialProviderDetails } from "../provider";
import { CredentialEditForm } from "./credential-form";

export const CredentialDetail = ({ id }: { id: string }) => {
  const { data: credential } = useSuspenseCredential(id);
  return (
    <div className="p-4 md:px-10 md:py-6">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <Button variant="ghost" className="self-start" asChild>
          <Link href="/credentials">
            <ArrowLeftIcon className="size-4" />
            Credentials
          </Link>
        </Button>
        <div>
          <h1 className="text-xl font-semibold">Edit credential</h1>
          <p className="text-sm text-muted-foreground">
            Update its name or replace the configured{" "}
            {credentialProviderDetails[credential.provider].secretLabel}.
          </p>
        </div>
        <CredentialEditForm credential={credential} />
      </div>
    </div>
  );
};
