import { ChevronRight } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuButton,
  SidebarMenuSubItem,
  SidebarHeader,
} from "@/components/ui/sidebar";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Link } from "@tanstack/react-router";
const Logo = "/assets/logo.png";

export function AppSidebar({ navMain }) {
  return (
    <Sidebar>
      <SidebarHeader className="bg-[var(--sidebar)] text-[var(--sidebar-foreground)]">
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <a href="/">
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg text-[var(--sidebar-primary-foreground)] bg-[var(--sidebar-primary)]">
                  <img
                    src={Logo}
                    alt="Nasa E-Commerse logo"
                    height={32}
                    width={32}
                  />
                </div>
                <div className="flex flex-col gap-0.5 leading-none">
                  <span className="font-semibold">Nasa E-Commerse</span>
                </div>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent className="bg-[var(--sidebar)] text-[var(--sidebar-foreground)]">
        <SidebarGroup>
          <SidebarGroupLabel className="text-[var(--sidebar-primary)]">
            Nasa E-Commerse Admin
          </SidebarGroupLabel>
          <SidebarMenu>
            {navMain.map((item) => (
              <Collapsible
                key={item.title}
                asChild
                defaultOpen={item.isActive}
                className="group/collapsible"
              >
                <SidebarMenuItem>
                  {item.items && item.items.length > 0 ? (
                    // Collapsible Menu Item
                    <>
                      <CollapsibleTrigger asChild>
                        <SidebarMenuButton
                          tooltip={item.title}
                          className="flex items-center w-full text-[var(--sidebar-foreground)]"
                        >
                          {item.icon && (
                            <item.icon className="mr-2 size-4 text-[var(--sidebar-primary)]" />
                          )}
                          <span>{item.title}</span>
                          <ChevronRight className="ml-auto transition-transform duration-200 group-data-[state=open]/collapsible:rotate-90 text-[var(--sidebar-primary)]" />
                        </SidebarMenuButton>
                      </CollapsibleTrigger>
                      <CollapsibleContent>
                        <SidebarMenuSub>
                          {item.items.map((subItem) => (
                            <SidebarMenuSubItem key={subItem.title}>
                              <SidebarMenuSubButton asChild>
                                <Link
                                  to={subItem.url}
                                  className="text-[var(--sidebar-foreground)]"
                                >
                                  <span>{subItem.title}</span>
                                </Link>
                              </SidebarMenuSubButton>
                            </SidebarMenuSubItem>
                          ))}
                        </SidebarMenuSub>
                      </CollapsibleContent>
                    </>
                  ) : (
                    // Single-Level Menu Item
                    <SidebarMenuButton
                      tooltip={item.title}
                      className="flex items-center w-full text-[var(--sidebar-foreground)]"
                      asChild
                    >
                      <Link to={item.url}>
                        {item.icon && (
                          <item.icon className="mr-2 size-4 text-[var(--sidebar-primary)]" />
                        )}
                        <span>{item.title}</span>
                      </Link>
                    </SidebarMenuButton>
                  )}
                </SidebarMenuItem>
              </Collapsible>
            ))}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
