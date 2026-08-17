import {
  FolderOpenIcon,
  HistoryIcon,
  KeyIcon,
  LayoutDashboardIcon,
  LayoutTemplateIcon,
} from "lucide-react";

export const mainNavigationItems = [
  {
    title: "Dashboard",
    icon: LayoutDashboardIcon,
    url: "/dashboard",
  },
  {
    title: "Workflows",
    icon: FolderOpenIcon,
    url: "/workflows",
  },
  {
    title: "Templates",
    icon: LayoutTemplateIcon,
    url: "/templates",
  },
  {
    title: "Credentials",
    icon: KeyIcon,
    url: "/credentials",
  },
  {
    title: "Executions",
    icon: HistoryIcon,
    url: "/executions",
  },
] as const;

export const accountNavigationOrder = [
  "Settings",
  "Billing Portal",
  "Docs",
  "Support",
  "Sign out",
] as const;

export const isSidebarItemActive = (pathname: string | null, url: string) =>
  pathname === url || pathname?.startsWith(`${url}/`) === true;
