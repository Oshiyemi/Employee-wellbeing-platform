import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AnimatePresence, motion } from "framer-motion";
import {
  Bell,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  Sparkles,
  UsersRound,
  X
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { api } from "../../lib/api";
import { cn, formatDate, formatRelativeDays, notificationTone } from "../../lib/utils";
import { useAuth } from "../../features/auth/auth-context";
import { PageTransition } from "./PageTransition";
import { ThemeToggle } from "./ThemeToggle";
import { Button } from "../ui/Button";

type NavItem = {
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
};

export const AppShell = () => {
  const { session, logout } = useAuth();
  const queryClient = useQueryClient();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const notificationsRef = useRef<HTMLDivElement | null>(null);
  const notificationsQuery = useQuery({
    queryKey: ["notifications"],
    queryFn: api.notifications,
    enabled: Boolean(session?.token)
  });

  const markReadMutation = useMutation({
    mutationFn: api.markNotificationRead,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["notifications"] });
      await queryClient.invalidateQueries({ queryKey: ["admin-overview"] });
    }
  });

  const navItems = useMemo<NavItem[]>(() => {
    if (session?.user.role === "admin") {
      return [
        {
          label: "Overview",
          to: "/app/admin",
          icon: LayoutDashboard
        },
        {
          label: "Employee Management",
          to: "/app/admin/employees",
          icon: UsersRound
        },
        {
          label: "Audit Trail",
          to: "/app/admin/audit",
          icon: ClipboardList
        }
      ];
    }

    return [
      {
        label: "Overview",
        to: "/app/employee",
        icon: LayoutDashboard
      },
      {
        label: "Check-In",
        to: "/app/employee/check-in",
        icon: Sparkles
      },
      {
        label: "History",
        to: "/app/employee/history",
        icon: ClipboardList
      }
    ];
  }, [session?.user.role]);

  const pageTitle =
    [...navItems]
      .sort((left, right) => right.to.length - left.to.length)
      .find((item) => location.pathname.startsWith(item.to))?.label ??
    "Workspace";
  const unreadCount = notificationsQuery.data?.filter((item) => !item.readStatus).length ?? 0;

  useEffect(() => {
    document.title = `Thrive HQ | ${pageTitle}`;
  }, [pageTitle]);

  useEffect(() => {
    setMobileOpen(false);
    setNotificationsOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    if (!notificationsOpen) {
      return;
    }

    const handlePointerDown = (event: MouseEvent) => {
      if (!notificationsRef.current?.contains(event.target as Node)) {
        setNotificationsOpen(false);
      }
    };

    document.addEventListener("mousedown", handlePointerDown);

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
    };
  }, [notificationsOpen]);

  if (!session) {
    return null;
  }

  const sidebar = (
    <aside className="panel-soft flex h-full min-w-0 flex-col gap-6 p-5">
      <div className="flex items-center justify-between gap-3">
        <Link to="/" className="flex min-w-0 items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white">
            {session.user.role === "admin" ? (
              <ShieldCheck className="h-6 w-6" />
            ) : (
              <Sparkles className="h-6 w-6" />
            )}
          </div>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-brand">
              Thrive HQ
            </p>
            <p className="truncate text-sm text-muted">Wellbeing Intelligence Platform</p>
          </div>
        </Link>

        <button
          type="button"
          className="rounded-full p-2 text-muted lg:hidden"
          onClick={() => setMobileOpen(false)}
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <div className="min-w-0 rounded-3xl bg-brand/10 p-4">
        <p className="break-words text-sm font-semibold text-text">{session.user.company.name}</p>
        <p className="mt-1 break-words text-sm text-muted">{session.user.fullName}</p>
        <p className="mt-1 break-all text-sm text-muted">{session.user.email}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <span className="inline-flex rounded-full bg-brand/15 px-3 py-1 text-xs font-semibold capitalize text-brand">
            {session.user.role}
          </span>
          {session.user.department ? (
            <span className="inline-flex rounded-full bg-panel px-3 py-1 text-xs font-semibold text-text">
              {session.user.department}
            </span>
          ) : null}
          {session.user.isDemo ? (
            <span className="inline-flex rounded-full bg-warning/15 px-3 py-1 text-xs font-semibold text-warning">
              Demo until {formatDate(session.user.demoExpiresAt)}
            </span>
          ) : null}
        </div>
      </div>

      <nav className="space-y-2">
        {navItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              end
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  "flex min-w-0 items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition",
                  isActive
                    ? "bg-brand text-white shadow-lg shadow-brand/25"
                    : "text-muted hover:bg-panel hover:text-text"
                )
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="min-w-0 break-words">{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="mt-auto flex items-center gap-3">
        <ThemeToggle />
        <Button variant="ghost" className="flex-1 justify-start" onClick={logout}>
          <LogOut className="h-4 w-4" />
          Logout
        </Button>
      </div>
    </aside>
  );

  return (
    <div className="min-h-screen overflow-x-hidden px-4 py-4 md:px-6">
      <div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-7xl gap-4 lg:grid-cols-[292px,1fr]">
        <div className="hidden lg:block">{sidebar}</div>

        <AnimatePresence>
          {mobileOpen ? (
            <motion.div
              className="fixed inset-0 z-40 bg-slate-950/45 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileOpen(false)}
            >
              <motion.div
                className="absolute left-4 top-4 h-[calc(100%-2rem)] w-[min(88vw,320px)]"
                initial={{ x: -28, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -28, opacity: 0 }}
                onClick={(event) => event.stopPropagation()}
              >
                {sidebar}
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <main className="panel min-h-[calc(100vh-2rem)] min-w-0 overflow-hidden p-0">
          <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border/70 px-5 py-4 md:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <Button variant="ghost" className="px-3 lg:hidden" onClick={() => setMobileOpen(true)}>
                <Menu className="h-4 w-4" />
              </Button>
              <div className="min-w-0">
                <p className="text-sm font-semibold uppercase tracking-[0.28em] text-brand">
                  Thrive HQ
                </p>
                <h1 className="mt-2 break-words text-3xl">{pageTitle}</h1>
              </div>
            </div>

            <div className="flex min-w-0 items-center gap-3">
              <div className="hidden min-w-0 rounded-2xl bg-panelAlt px-4 py-3 text-right md:block">
                <p className="break-words text-sm font-semibold text-text">{session.user.company.name}</p>
                <p className="break-words text-xs text-muted">
                  {session.user.isDemo
                    ? `Demo expires ${formatRelativeDays(session.user.demoExpiresAt)}`
                    : "Private company workspace"}
                </p>
              </div>

              <div ref={notificationsRef} className="relative">
                <Button
                  variant="secondary"
                  className="relative px-3"
                  onClick={() => setNotificationsOpen((current) => !current)}
                >
                  <Bell className="h-4 w-4" />
                  <span className="hidden sm:inline">Alerts</span>
                  {unreadCount ? (
                    <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-[10px] font-semibold text-white">
                      {unreadCount}
                    </span>
                  ) : null}
                </Button>

                <AnimatePresence>
                  {notificationsOpen ? (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute right-0 top-[calc(100%+0.75rem)] z-30 w-[min(92vw,360px)] overflow-hidden rounded-3xl border border-border/70 bg-panel p-4 shadow-panel"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold uppercase tracking-[0.24em] text-brand">
                            Notifications
                          </p>
                          <p className="mt-1 text-sm text-muted">
                            {unreadCount ? `${unreadCount} unread alert${unreadCount === 1 ? "" : "s"}` : "Everything is up to date"}
                          </p>
                        </div>
                        <Bell className="h-4 w-4 text-brand" />
                      </div>

                      <div className="mt-4 max-h-[min(54vh,26rem)] space-y-3 overflow-y-auto pr-1">
                        {notificationsQuery.isLoading ? (
                          <div className="rounded-2xl bg-panelAlt px-4 py-5 text-sm text-muted">
                            Loading alerts...
                          </div>
                        ) : notificationsQuery.data?.length ? (
                          notificationsQuery.data.map((notification) => (
                            <div
                              key={notification.id}
                              className="rounded-2xl border border-border/70 bg-panelAlt/70 p-4"
                            >
                              <div className="flex items-start justify-between gap-3">
                                <div className="min-w-0">
                                  <span
                                    className={cn(
                                      "inline-flex rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.14em]",
                                      notificationTone(notification.type)
                                    )}
                                  >
                                    {notification.type.replace(/_/g, " ")}
                                  </span>
                                  <p className="mt-3 break-words text-sm leading-6 text-text">
                                    {notification.message}
                                  </p>
                                  <p className="mt-2 text-xs text-muted">
                                    {formatRelativeDays(notification.createdAt)}
                                  </p>
                                </div>
                                {!notification.readStatus ? (
                                  <button
                                    type="button"
                                    className="text-xs font-semibold text-brand"
                                    disabled={markReadMutation.isPending}
                                    onClick={() => markReadMutation.mutate(notification.id)}
                                  >
                                    Mark read
                                  </button>
                                ) : null}
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="rounded-2xl bg-panelAlt px-4 py-5 text-sm text-muted">
                            No notifications yet.
                          </div>
                        )}
                      </div>
                    </motion.div>
                  ) : null}
                </AnimatePresence>
              </div>
            </div>
          </header>

          <PageTransition>
            <div className="px-5 py-5 md:px-8 md:py-8">
              <Outlet />
            </div>
          </PageTransition>
        </main>
      </div>
    </div>
  );
};
