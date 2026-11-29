import { Database } from 'lucide-react';
import { cloudConfigured, useSession } from './lib/cloud';
import { usePlace } from './lib/router';
import { AuthPage } from './pages/Auth';
import { HomePage } from './pages/Home';
import { CreateEventPage, EventShell, useDefaultBrand } from './pages/EventShell';

export default function App() {
  const place = usePlace();
  const session = useSession();

  if (!cloudConfigured) return <NotConfigured />;
  if (session === undefined) return null; // restoring the session
  if (!session) return <Branded><AuthPage slug={place.kind === 'event' ? place.slug : undefined} /></Branded>;

  if (place.kind === 'home') return <Branded><HomePage email={session.user.email} /></Branded>;
  if (place.kind === 'new') return <CreateEventPage />;
  return <EventShell key={place.slug} slug={place.slug} route={place.route} />;
}

function Branded({ children }: { children: React.ReactNode }) {
  useDefaultBrand();
  return <>{children}</>;
}

function NotConfigured() {
  useDefaultBrand();
  return (
    <div className="grid min-h-screen place-items-center px-4">
      <div className="card max-w-lg p-7">
        <Database size={28} aria-hidden />
        <h1 className="mt-4 text-2xl font-extrabold">Connect Supabase</h1>
        <p className="mt-2 text-sm text-muted">
          Set <code className="font-mono text-ink">VITE_SUPABASE_URL</code> and <code className="font-mono text-ink">VITE_SUPABASE_ANON_KEY</code> (copy <code className="font-mono">.env.example</code> to <code className="font-mono">.env.local</code>, or add them in Vercel → Settings → Environment Variables), then reload. The README has the full setup.
        </p>
      </div>
    </div>
  );
}
