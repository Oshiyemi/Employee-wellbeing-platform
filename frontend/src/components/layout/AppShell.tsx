import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  ClipboardPlus,
  History,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  X
} from "lucide-react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { useMemo, useState } from "react";
import { PageTransition } from "./PageTransition";
import { ThemeToggle } from "./ThemeToggle";
import { useAuth } from "../../features/auth/auth-context";
import { Button } from "../ui/Button";
import { cn } from "../../lib/utils";

type NavItem = {
  label: string;
  to: string;
  icon: typeof LayoutDashboard;
};

export const AppShell = () => {
  const { session, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();

  const navItems = useMemo<NavItem[]>(() => {
    if (session?.user.role === "admin") {
      return [
        {
          label: "Analytics",
          to: "/app/admin",
          icon: BarChart3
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
        icon: ClipboardPlus
      },
      {
        label: "History",
        to: "/app/employee/history",
        icon: History
      }
    ];
  }, [session?.user.role]);

  const pageTitle =
    [...navItems]
      .sort((left, right) => right.to.length - left.to.length)
      .find((item) => location.pathname.startsWith(item.to))?.label ??
    (session?.user.role === "admin" ? "Admin" : "Workspace");

  const sidebar = (
    <aside className="panel-soft flex h-full flex-col gap-6 p-5">
      <div className="flex items-center justify-between">
        <Link to="/" className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand text-white">
            {session?.user.role === "admin" ? (
              <ShieldCheck className="h-6 w-6" />
            ) : (
              <Activity className="h-6 w-6" />
            )}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.28em] text-brand">
              Wellbeing OS
            </p>
            <p className="text-sm text-muted">Mental health tracker</p>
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

      <div className="rounded-3xl bg-brand/10 p-4">
        <p className="text-sm font-semibold text-text">{session?.user.fullName}</p>
        <p className="mt-1 text-sm text-muted">{session?.user.email}</p>
        <p className="mt-3 inline-flex rounded-full bg-brand/15 px-3 py-1 text-xs font-semibold capitalize text-brand">
          {session?.user.role}
        </p>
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
                  "flex items-center gap-3 rounded-2xl px-4 py-3 text-sm font-medium transition",
                  isActive
                    ? "bg-brand text-white shadow-lg shadow-brand/25"
                    : "text-muted hover:bg-panel hover:text-text"
                )
              }
            >
              <Icon className="h-4 w-4" />
              {item.label}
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
    <div className="min-h-screen px-4 py-4 md:px-6">
      <div className="mx-auto grid min-h-[calc(100vh-2rem)] max-w-7xl gap-4 lg:grid-cols-[280px,1fr]">
        <div className="hidden lg:block">{sidebar}</div>

        <AnimatePresence>
          {mobileOpen ? (
            <motion.div
              className="fixed inset-0 z-40 bg-slate-950/45 lg:hidden"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <motion.div
                className="absolute left-4 top-4 h-[calc(100%-2rem)] w-[min(88vw,320px)]"
                initial={{ x: -28, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: -28, opacity: 0 }}
              >
                {sidebar}
              </motion.div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <main className="panel min-h-[calc(100vh-2rem)] overflow-hidden p-0">
          <header className="flex items-center justify-between border-b border-border/70 px-5 py-4 md:px-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.28em] text-brand">
                Intelligent Wellbeing
              </p>
              <h1 className="mt-1 text-2xl">{pageTitle}</h1>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="ghost"
                className="rounded-full px-3 lg:hidden"
                onClick={() => setMobileOpen(true)}
              >
                <Menu className="h-4 w-4" />
              </Button>
            </div>
          </header>

          <div className="p-5 md:p-8">
            <PageTransition>
              <Outlet />
            </PageTransition>
          </div>
        </main>
      </div>
    </div>
  );
};
