"use client";

import {
  BookOpenIcon,
  CreditCardIcon,
  LifeBuoyIcon,
  LogOutIcon,
  SettingsIcon,
  StarIcon,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ThemeLogo } from "@/components/theme-logo";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { useHasActiveSubscription } from "@/features/subscriptions/hooks/use-subscriptions";
import { authClient } from "@/lib/auth-client";
import {
  accountNavigationOrder,
  isSidebarItemActive,
  mainNavigationItems,
} from "./app-sidebar-navigation";

const [
  settingsLabel,
  billingPortalLabel,
  docsLabel,
  supportLabel,
  signOutLabel,
] = accountNavigationOrder;

const menuItems = [
  {
    title: "Main",
    items: mainNavigationItems,
  },
];

export const AppSidebar = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { hasActiveSubscription, isLoading } = useHasActiveSubscription();
  return (
    <Sidebar collapsible="icon">
      <SidebarHeader>
        <SidebarMenuItem>
          <SidebarMenuButton asChild className=" gap-4 h-10 px-4">
            <Link href="/" prefetch>
              <ThemeLogo alt="Nexflow" width={30} height={30} />
              <span className=" font-semibold text-sm">NexFlow</span>
            </Link>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarHeader>
      <SidebarContent>
        {menuItems.map((group) => (
          <SidebarGroup key={group.title}>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton
                      tooltip={item.title}
                      isActive={isSidebarItemActive(pathname, item.url)}
                      asChild
                      className=" gap-x-4 h-10 px-4"
                    >
                      <Link href={item.url} prefetch>
                        <item.icon className="size-4" />
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          {!hasActiveSubscription && !isLoading && (
            <SidebarMenuItem>
              <SidebarMenuButton
                tooltip="Upgrade to Pro"
                className="gap-4 h-10 px-4"
                onClick={() => authClient.checkout({ slug: "newNexFlow" })}
              >
                <StarIcon className="h-4 w-4" />
                <span>Upgrade to Pro</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )}

          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip={settingsLabel}
              isActive={isSidebarItemActive(pathname, "/settings")}
              asChild
              className="gap-4 h-10 px-4"
            >
              <Link href="/settings" prefetch>
                <SettingsIcon className="h-4 w-4" />
                <span>{settingsLabel}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip={billingPortalLabel}
              className="gap-4 h-10 px-4"
              onClick={() => authClient.customer.portal()}
            >
              <CreditCardIcon className="h-4 w-4" />
              <span>{billingPortalLabel}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip={docsLabel}
              isActive={isSidebarItemActive(pathname, "/docs")}
              asChild
              className="gap-4 h-10 px-4"
            >
              <Link href="/docs" prefetch>
                <BookOpenIcon className="h-4 w-4" />
                <span>{docsLabel}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip={supportLabel}
              isActive={isSidebarItemActive(pathname, "/support")}
              asChild
              className="gap-4 h-10 px-4"
            >
              <Link href="/support" prefetch>
                <LifeBuoyIcon className="h-4 w-4" />
                <span>{supportLabel}</span>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton
              tooltip={signOutLabel}
              className="gap-4 h-10 px-4"
              onClick={() =>
                authClient.signOut({
                  fetchOptions: {
                    onSuccess: () => {
                      router.push("/login");
                    },
                  },
                })
              }
            >
              <LogOutIcon className="h-4 w-4" />
              <span>{signOutLabel}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
};
