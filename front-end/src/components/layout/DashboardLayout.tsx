import { DashboardHeader } from "./DashboardHeader";
import { BottomNavBar } from "./BottomNavBar";

export function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col w-full bg-background">
      <DashboardHeader />
      <main className="flex-1 p-4 pb-24 md:p-6 md:pb-28">
        {children}
      </main>
      <BottomNavBar />
    </div>
  );
}
