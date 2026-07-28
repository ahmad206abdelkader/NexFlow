import { RegisterForm } from "@/features/auth/components/register-form";
import { getOAuthCallbackErrorMessage } from "@/features/auth/lib/auth-errors";
import { getSocialProviderAvailability } from "@/features/auth/server/provider-config";
import { requireUnauth } from "@/lib/auth-utils";

type SignUpPageProps = {
  searchParams: Promise<{
    error?: string | string[];
    provider?: string | string[];
  }>;
};

const SignUpPage = async ({ searchParams }: SignUpPageProps) => {
  await requireUnauth();

  const params = await searchParams;

  return (
    <RegisterForm
      initialOAuthError={getOAuthCallbackErrorMessage(params)}
      providers={getSocialProviderAvailability(process.env)}
    />
  );
};

export default SignUpPage;
