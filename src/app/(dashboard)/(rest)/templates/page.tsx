import { TemplatesPage } from "@/features/templates/components/templates-page";
import { requireAuth } from "@/lib/auth-utils";

const Page = async () => {
  await requireAuth();

  return <TemplatesPage />;
};

export default Page;
