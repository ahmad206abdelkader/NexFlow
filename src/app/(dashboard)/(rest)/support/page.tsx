import { Support } from "@/features/support/components/support";
import { requireAuth } from "@/lib/auth-utils";

const Page = async () => {
  const session = await requireAuth();

  return (
    <Support
      user={{
        name: session.user.name,
        email: session.user.email,
      }}
    />
  );
};

export default Page;
