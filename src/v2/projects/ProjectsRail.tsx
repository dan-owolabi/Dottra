import { useState, type ReactNode } from 'react';
import { authClient } from '../../auth/client';
import { cn } from '../design-system/cn';
import { ProfileDialog } from '../components/auth/ProfileDialog';
import { Avatar } from '../components/ui/primitives/Avatar';
import { IconAddSquare, IconFolder, IconSignOut, IconUser } from '../components/icons';
import { LogoMark, Wordmark } from '../components/brand/Logo';
import { NEW_PROJECT_URL, PROJECTS_URL } from './api';

// The closed rail is 60px (the page's content panel starts there); open, it's the editor's left
// column width (--ds-left-w). Open while the pointer is over it or a keyboard focus is inside it. The panel slides out and
// its contents slide back by the same amount, so icons stay put while the panel's edge wipes
// the labels into view. Only transforms and opacity animate (CLAUDE.md); no slide under
// reduced motion.
const SLIDE = "transition-[translate,opacity] duration-[250ms] ease-(--dropdown-ease) motion-reduce:transition-none";
const PANEL_CLOSED = "-translate-x-[calc(var(--ds-left-w)_-_60px)]";
const CONTENT_CLOSED = "translate-x-[calc(var(--ds-left-w)_-_60px)]";
const WHEN_OPEN_X = "group-hover/rail:translate-x-0 group-has-[:focus-visible]/rail:translate-x-0";
const WHEN_OPEN_SHOW = "group-hover/rail:opacity-100 group-has-[:focus-visible]/rail:opacity-100";

const ICON = "w-[18px] h-[18px]";

/** Icon in the rail's fixed 36px column, label beside it (revealed when open) */
function RowBody({ icon, label }: { icon: ReactNode; label: ReactNode }) {
  return (
    <>
      <span className="flex items-center justify-center w-[36px] h-[36px] shrink-0">{icon}</span>
      <span className={cn("min-w-0 truncate opacity-0 transition-[translate,opacity] duration-150 group-hover/row:translate-x-[4px]", WHEN_OPEN_SHOW)}>
        {label}
      </span>
    </>
  );
}

const ROW = "group/row flex items-center gap-[4px] h-[36px] w-full rounded-ds-control pr-[8px] text-left text-ds-field outline-none cursor-pointer transition-colors focus-visible:ring-1 focus-visible:ring-ds-accent disabled:cursor-default disabled:opacity-50";
const ROW_IDLE = "text-ds-fg-muted hover:text-ds-fg";
const ROW_CURRENT = "text-ds-fg-strong";

/**
 * The projects page's left rail: icons only, opening over the content on hover or keyboard focus
 * to show labels, the Dottra wordmark and who's signed in. All patterns, New pattern, Profile and
 * Sign out; the avatar sits at the bottom. (What you make is a "pattern" in the UI; the code and
 * URLs still say project.)
 */
export function ProjectsRail() {
  const { data: session } = authClient.useSession();
  const [profileOpen, setProfileOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const user = session?.user;

  const signOut = async () => {
    setSigningOut(true);
    await authClient.signOut();
    setSigningOut(false);
  };

  return (
    <>
    {/* Phones get the page header's logo and account menu instead (ProjectsPage) */}
    <nav aria-label="Main" className="group/rail fixed inset-y-0 left-0 z-40 w-(--ds-left-w) pointer-events-none max-sm:hidden">
      {/* Edge of the open panel: fades in with it so the closed rail stays flat */}
      <div aria-hidden="true" className={cn("absolute inset-0 shadow-ds-raised opacity-0", PANEL_CLOSED, WHEN_OPEN_X, WHEN_OPEN_SHOW, SLIDE)} />

      <div className={cn("relative h-full overflow-hidden bg-ds-canvas pointer-events-auto", PANEL_CLOSED, WHEN_OPEN_X, SLIDE)}>
        <div className={cn("flex flex-col h-full w-full px-[12px] pt-[14px] pb-[16px]", CONTENT_CLOSED, WHEN_OPEN_X, SLIDE)}>
          <div className="flex items-center gap-[4px] h-[36px]">
            <span className="flex items-center justify-center w-[36px] h-[36px] shrink-0"><LogoMark className="h-[20px] w-[20px]" /></span>
            <Wordmark className={cn("h-[15px] w-auto opacity-0 transition-opacity", WHEN_OPEN_SHOW)} />
          </div>

          <ul className="flex flex-col gap-[4px] mt-[24px]">
            <li>
              <a href={PROJECTS_URL} aria-current="page" className={cn(ROW, ROW_CURRENT)}>
                <RowBody icon={<IconFolder className={ICON} />} label="All patterns" />
              </a>
            </li>
            <li>
              <a href={NEW_PROJECT_URL} className={cn(ROW, ROW_IDLE)}>
                <RowBody icon={<IconAddSquare className={ICON} />} label="New pattern" />
              </a>
            </li>
            <li>
              <button type="button" disabled={!user} onClick={() => setProfileOpen(true)} className={cn(ROW, ROW_IDLE)}>
                <RowBody icon={<IconUser className={ICON} />} label="Profile" />
              </button>
            </li>
            <li>
              <button type="button" disabled={!user || signingOut} onClick={signOut} className={cn(ROW, ROW_IDLE)}>
                <RowBody icon={<IconSignOut className={ICON} />} label="Sign out" />
              </button>
            </li>
          </ul>

          {user && (
            <div className="mt-auto flex items-center gap-[4px] h-[36px] min-w-0">
              <span className="flex items-center justify-center w-[36px] h-[36px] shrink-0"><Avatar seed={user.id} /></span>
              <span className={cn("flex flex-col min-w-0 opacity-0 transition-opacity", WHEN_OPEN_SHOW)}>
                {user.name && <span className="text-ds-field text-ds-fg-strong truncate">{user.name}</span>}
                <span className="text-ds-caption text-ds-fg-subtle truncate">{user.email}</span>
              </span>
            </div>
          )}
        </div>
      </div>
    </nav>

    {/* Outside the nav, which ignores the pointer outside its panel */}
    {user && <ProfileDialog user={user} open={profileOpen} onClose={() => setProfileOpen(false)} />}
    </>
  );
}
