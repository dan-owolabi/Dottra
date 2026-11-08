import { useStore } from '../../store';
import { GridBackdrop } from '../components/auth/GridBackdrop';
import { LogoMark } from '../components/brand/Logo';
import { Dialog } from '../components/ui/complex/Dialog';
import { Button } from '../components/ui/primitives/Button';

interface WelcomeProps {
  open: boolean;
  onTour: () => void;
  /** Skip, Escape or a click outside */
  onSkip: () => void;
}

/** First visit to the editor: the app's marks moving behind the logo, then the tour or skip */
export function Welcome({ open, onTour, onSkip }: WelcomeProps) {
  const uiTheme = useStore((s) => s.uiTheme);

  return (
    <Dialog open={open} onClose={onSkip} aria-labelledby="welcome-title" className="w-[400px] overflow-hidden">
      {/* The sign-in page's backdrop, fading out toward the edges */}
      <div className="relative h-[168px] flex items-center justify-center border-b border-ds-hairline">
        <div className="absolute inset-0 [mask-image:radial-gradient(ellipse_at_center,black_30%,transparent_80%)]">
          <GridBackdrop theme={uiTheme} />
        </div>
        <div className="relative flex items-center justify-center w-[48px] h-[48px] rounded-ds-control bg-ds-accent shadow-ds-raised">
          <LogoMark className="w-[28px] h-[28px] text-ds-on-accent" />
        </div>
      </div>

      <div className="flex flex-col items-center gap-[20px] px-[24px] pt-[20px] pb-[24px]">
        <h2 id="welcome-title" className="text-ds-heading font-medium text-ds-fg-strong">Welcome to Dottra</h2>
        <div className="flex flex-col gap-[6px] w-full">
          <Button variant="accent" size="lg" autoFocus onClick={onTour}>Take the tour</Button>
          <Button variant="ghost" size="lg" onClick={onSkip}>Skip</Button>
        </div>
      </div>
    </Dialog>
  );
}
