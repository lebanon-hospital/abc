import { Link, useLocation, useNavigate } from 'react-router-dom'
import { CalendarCheck, Contact, Menu, ChevronDown, CircleHelp, Building2, FileText, Handshake, House, Images, Inbox, Info, LogOut, ScrollText, Settings2, Stethoscope, LayoutDashboard, Newspaper, Tags, UserRound, Users } from 'lucide-react'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar'
import { ScrollArea } from '@/components/ui/scroll-area'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Avatar, AvatarFallback } from '@/components/ui/avatar'
import { useAuth, type UserRole } from '@/lib/auth'
import { useI18n, type TranslationKey } from '@/lib/i18n'
type NavItem = {
  to: string
  labelKey: TranslationKey
  icon: React.ComponentType<{ className?: string }>
  roles?: UserRole[]
}

type NavGroup = { labelKey: TranslationKey; items: NavItem[] }

const CONTENT_ROLES: UserRole[] = ['admin', 'marketer']

const navGroups: NavGroup[] = [
  { labelKey: 'navGroup.overview', items: [
    { to: '/', labelKey: 'nav.dashboard', icon: LayoutDashboard },
  ] },
  { labelKey: 'navGroup.inbox', items: [
    { to: '/bookings', labelKey: 'nav.bookings', icon: CalendarCheck },
    { to: '/contact-submissions', labelKey: 'nav.contactSubmissions', icon: Inbox },
  ] },
  { labelKey: 'navGroup.website', items: [
    { to: '/website/navigation', labelKey: 'nav.siteNav', icon: Menu, roles: CONTENT_ROLES },
    { to: '/website/home', labelKey: 'nav.siteHome', icon: House, roles: CONTENT_ROLES },
    { to: '/hero-slides', labelKey: 'nav.heroSlides', icon: Images, roles: ['admin'] },
    { to: '/website/about', labelKey: 'nav.siteAbout', icon: Info, roles: CONTENT_ROLES },
    { to: '/website/contact', labelKey: 'nav.siteContact', icon: Contact, roles: CONTENT_ROLES },
    { to: '/pages', labelKey: 'nav.pages', icon: FileText },
    { to: '/settings', labelKey: 'nav.siteGeneral', icon: Settings2, roles: CONTENT_ROLES },
  ] },
  { labelKey: 'navGroup.content', items: [
    { to: '/content', labelKey: 'nav.content', icon: Newspaper, roles: CONTENT_ROLES },
    { to: '/content/categories', labelKey: 'nav.postCategories', icon: Tags, roles: CONTENT_ROLES },
    { to: '/faqs', labelKey: 'nav.faqs', icon: CircleHelp },
  ] },
  { labelKey: 'navGroup.medical', items: [
    { to: '/departments', labelKey: 'nav.departments', icon: Building2 },
    { to: '/doctors', labelKey: 'nav.doctorsPage', icon: Stethoscope },
    { to: '/partners', labelKey: 'nav.partners', icon: Handshake },
  ] },
  { labelKey: 'navGroup.admin', items: [
    { to: '/users', labelKey: 'nav.users', icon: Users, roles: ['admin'] },
    { to: '/audit-logs', labelKey: 'nav.auditLogs', icon: ScrollText, roles: ['admin'] },
  ] },
]

/** The nav item owning the current path: exact match, else the longest prefix (so /doctors/123 → Doctors). */
function activeTarget(pathname: string, items: NavItem[]): string | undefined {
  if (items.some((i) => i.to === pathname)) return pathname
  return items
    .filter((i) => i.to !== '/' && pathname.startsWith(`${i.to}/`))
    .sort((a, b) => b.to.length - a.to.length)[0]?.to
}

export function AppSidebar() {
  const { user, logout } = useAuth()
  const { t, tLabel, dir } = useI18n()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const canSee = (item: NavItem) => !item.roles || (user && item.roles.includes(user.role))
  const groups = navGroups
    .map((g) => ({ ...g, items: g.items.filter(canSee) }))
    .filter((g) => g.items.length > 0)
  const active = activeTarget(pathname, groups.flatMap((g) => g.items))

  return (
    <Sidebar side={dir === 'rtl' ? 'right' : 'left'}>
      <SidebarHeader>
        <Link to="/" className="flex items-center justify-center px-2 py-2">
          <img src="/abc-logo.webp" alt="ABC" className="h-11 w-11 rounded-md object-contain" />
        </Link>
      </SidebarHeader>
      <SidebarContent className="min-h-0">
        <ScrollArea className="h-full">
          {groups.map((group) => (
            <SidebarGroup key={group.labelKey}>
              <SidebarGroupLabel>{t(group.labelKey)}</SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu>
                  {group.items.map((item) => (
                    <SidebarMenuItem key={item.to}>
                      <SidebarMenuButton isActive={active === item.to} render={<Link to={item.to} />}>
                        <item.icon className="h-4 w-4" />
                        <span>{t(item.labelKey)}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </ScrollArea>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <DropdownMenu>
              <DropdownMenuTrigger render={<SidebarMenuButton />}>
                  <Avatar className="h-6 w-6">
                    <AvatarFallback className="bg-primary/15 text-[0.65rem] font-bold text-primary">
                      {user?.name?.slice(0, 2).toUpperCase() ?? '—'}
                    </AvatarFallback>
                  </Avatar>
                  <span className="truncate">{user?.name}</span>
                  <ChevronDown className="ms-auto h-4 w-4 opacity-50 rtl:rotate-180" />
              </DropdownMenuTrigger>
              <DropdownMenuContent side="top" align="start" className="w-(--radix-dropdown-menu-trigger-width)">
                <DropdownMenuGroup>
                  <DropdownMenuLabel className="flex flex-col gap-0.5">
                    <span>{user?.name}</span>
                    <span className="text-xs font-normal text-muted-foreground">
                      {user?.username} · {user ? tLabel(`roles.${user.role}`) : ''}
                    </span>
                  </DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate('/profile')}>
                  <UserRound className="h-4 w-4" />
                  {t('action.profile')}
                </DropdownMenuItem>
                <DropdownMenuItem
                  variant="destructive"
                  onClick={() => {
                    logout()
                    navigate('/login')
                  }}
                >
                  <LogOut className="h-4 w-4" />
                  {t('action.logout')}
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  )
}
