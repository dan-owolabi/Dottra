import { useState } from 'react';
import { authClient } from '../../../auth/client';
import { MenuItem } from '../ui/complex/MenuItem';
import { PopoverPanel } from '../ui/complex/Popover';
import { usePopover } from '../ui/hooks/usePopover';
import { Avatar } from '../ui/primitives/Avatar';
import { Divider } from '../ui/primitives/Divider';
import { IconSignOut, IconUser } from '../icons';
import { ProfileDialog } from './ProfileDialog';

const ICON = "w-[14px] h-[14px]";

interface AccountMenuProps {
  /** Where the menu sits, relative to the nearest positioned ancestor */
  menuClassName: string;
  origin: 'top-right' | 'bottom-left';
}

/**
 * The signed-in account (bottom of the left column). Opens a menu: who's signed in,
 * View profile, then Sign out.
 */
export function AccountMenu({ menuClassName, origin }: AccountMenuProps) {
  const { data: session } = authClient.useSession();
  const { ref, open, toggle, close, stateClass } = usePopover();
  const [profileOpen, setProfileOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!session) return null;
  const { user } = session;

  const signOut = async () => {
    setBusy(true);
    await authClient.signOut();
    setBusy(false);
  };

  return (
    <div ref={ref} className="contents">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-label={`Account: ${user.name || user.email}`}
        data-tooltip="Account"
        onClick={toggle}
        className="shrink-0 self-center flex rounded-full cursor-pointer"
      >
        <Avatar seed={user.id} />
      </button>

      <PopoverPanel
        aria-label="Account"
        open={open}
        stateClass={stateClass}
        origin={origin}
        className={menuClassName}
        bodyClassName="w-[260px] p-0 gap-0"
      >
        <div className="flex items-center gap-[12px] p-[12px] min-w-0">
          <Avatar size="lg" seed={user.id} />
          <div className="flex flex-col gap-[2px] min-w-0">
            {user.name && <p className="text-ds-label text-ds-popover-fg truncate">{user.name}</p>}
            <p className="text-ds-value text-ds-popover-fg-muted truncate">{user.email}</p>
          </div>
        </div>

        <Divider className="my-0 bg-ds-popover-active" />

        <div className="p-[4px]">
          <MenuItem icon={<IconUser className={ICON} />} onClick={() => { close(); setProfileOpen(true); }}>
            View profile
          </MenuItem>
        </div>

        <Divider className="my-0 bg-ds-popover-active" />

        <div className="p-[4px]">
          <MenuItem tone="danger" disabled={busy} icon={<IconSignOut className={ICON} />} onClick={signOut}>
            Sign out
          </MenuItem>
        </div>
      </PopoverPanel>

      <ProfileDialog user={user} open={profileOpen} onClose={() => setProfileOpen(false)} />
    </div>
  );
}
