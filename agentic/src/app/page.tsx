import Dashboard from "@/components/dashboard";
import { listHistory, listScheduledItems } from "@/lib/queue";

export const revalidate = 0;

export default async function Home() {
  let queue: Awaited<ReturnType<typeof listScheduledItems>> = [];
  let history: Awaited<ReturnType<typeof listHistory>> = [];
  let envError: string | null = null;

  try {
    queue = await listScheduledItems();
    history = await listHistory();
  } catch (error) {
    envError = (error as Error).message;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 px-4 py-8 text-white sm:px-8">
      <Dashboard
        initialQueue={queue}
        initialHistory={history}
        envError={envError}
      />
    </div>
  );
}
