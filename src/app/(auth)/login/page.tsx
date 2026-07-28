import { LoginForm } from "@/features/auth/components/login-form";
import { getOAuthCallbackErrorMessage } from "@/features/auth/lib/auth-errors";
import { getSocialProviderAvailability } from "@/features/auth/server/provider-config";
import { requireUnauth } from "@/lib/auth-utils";

type LoginPageProps = {
  searchParams: Promise<{
    error?: string | string[];
    provider?: string | string[];
  }>;
};

const LoginPage = async ({ searchParams }: LoginPageProps) => {
  await requireUnauth();
  const params = await searchParams;

  return (
    <LoginForm
      initialOAuthError={getOAuthCallbackErrorMessage(params)}
      providers={getSocialProviderAvailability(process.env)}
    />
  );
};

export default LoginPage;
