import {
  FolderOpenIcon,
  HistoryIcon,
  KeyIcon,
  LayoutDashboardIcon,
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
  "Sign out",
] as const;

export const isSidebarItemActive = (pathname: string | null, url: string) =>
  pathname === url || pathname?.startsWith(`${url}/`) === true;
