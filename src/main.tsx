import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import { AuthGate } from './v2/components/auth/AuthGate.tsx'
import { SignInPage } from './v2/components/auth/SignInPage.tsx'
import { SharePreview } from './v2/share/SharePreview.tsx'
import { SHARE_PATH } from './v2/share/paths.ts'
import { ProjectsPage } from './v2/projects/ProjectsPage.tsx'
import { ProjectEditor } from './v2/projects/ProjectEditor.tsx'
import { NewProject } from './v2/projects/NewProject.tsx'
import { LandingPage } from './v2/landing/LandingPage.tsx'
import { decodeSharePayload } from './core/share.ts'
import { useStore } from './store'
import { applySharePayload } from './store/shareApply.ts'

// ── Routes ─────────────────────────────────────────────────────────────────────
//   /          landing page           (public; signed in or out)
//   /projects  dashboard              (sign-in)
//   /p/<id>    a project in the editor (sign-in, owner only)
//   /new       creates a project, then opens it (?s=<share id> or a legacy ?share= to start from one)
//   /s/<id>    public, read-only preview of a shared design
//   /reset-password?token=…  choose a new password from an emailed link (signed in or out)
// Anything else goes to /projects. Local dev also keeps v1 at "/v1" and the design-system page;
// import.meta.env.DEV keeps both out of production.
const DEV = import.meta.env.DEV;
const path = window.location.pathname;
const params = new URLSearchParams(window.location.search);

const shareMatch = SHARE_PATH.exec(path);
const projectMatch = /^\/p\/([0-9a-f-]{36})\/?$/.exec(path);
// An old "/?share=" link isn't the landing page: it's handled with unknown paths below
const isLanding = path === '/' && !params.has('share');
const isProjects = path === '/projects';
const isNew = path === '/new';
const isReset = path === '/reset-password';
const isDesignSystem = DEV && path === '/v2/design-system';
const isV1 = DEV && path === '/v1';
const known = shareMatch || projectMatch || isLanding || isProjects || isNew || isReset || isDesignSystem || isV1;

if (!known) {
  // An old ?share= link (the whole design in the URL) becomes a new project from it
  const legacy = params.get('share');
  window.location.replace(legacy ? `/new?share=${encodeURIComponent(legacy)}` : '/projects');
}

const App = DEV ? lazy(() => import('./App.tsx')) : null;
const DesignSystemPage = DEV ? lazy(() => import('./v2/design-system/DesignSystemPage.tsx')) : null;

// v1 (dev only) still opens ?share= links itself
if (isV1 && params.has('share')) {
  const payload = decodeSharePayload(params.get('share')!);
  if (payload) applySharePayload(payload);
  window.history.replaceState({}, '', window.location.pathname);
}

// Motion is what Dottra is for: the share preview opens playing (projects set it on load)
if (shareMatch) useStore.setState({ isPlaying: true });

// ── Render ─────────────────────────────────────────────────────────────────────
const page =
  isLanding ? <LandingPage />
  : shareMatch ? <SharePreview id={shareMatch[1]!} />
  : projectMatch ? <AuthGate><ProjectEditor id={projectMatch[1]!} /></AuthGate>
  : isProjects ? <AuthGate><ProjectsPage /></AuthGate>
  : isNew ? <AuthGate><NewProject /></AuthGate>
  : isReset ? <SignInPage initialMode="reset" />
  : isDesignSystem && DesignSystemPage ? <Suspense><DesignSystemPage /></Suspense>
  : isV1 && App ? <Suspense><App /></Suspense>
  : null;

createRoot(document.getElementById('root')!).render(<StrictMode>{page}</StrictMode>)
