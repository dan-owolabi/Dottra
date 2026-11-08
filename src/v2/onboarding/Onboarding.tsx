import { useState } from 'react';
import { authClient } from '../../auth/client';
import { hasSeenOnboarding, markOnboardingSeen } from './seen';
import { findTourTarget, TOUR_STEPS, type TourStep } from './steps';
import { Tour } from './Tour';
import { Welcome } from './Welcome';

type Stage = { name: 'welcome' } | { name: 'tour'; steps: readonly TourStep[] } | { name: 'done' };

/**
 * An account's first time in the editor: the welcome dialog, then the tour if they take it.
 * Shown once per account in this browser; either choice in the welcome counts as seen.
 */
export function Onboarding() {
  const userId = authClient.useSession().data?.user.id;
  const [stage, setStage] = useState<Stage>(() =>
    userId && !hasSeenOnboarding(userId) ? { name: 'welcome' } : { name: 'done' },
  );

  const finishWelcome = (tour: boolean) => {
    if (userId) markOnboardingSeen(userId);
    // Only the controls this layout shows (phones: the tab bar instead of the columns)
    const steps = tour ? TOUR_STEPS.filter((s) => findTourTarget(s.id)) : [];
    setStage(steps.length ? { name: 'tour', steps } : { name: 'done' });
  };

  return (
    <>
      <Welcome open={stage.name === 'welcome'} onTour={() => finishWelcome(true)} onSkip={() => finishWelcome(false)} />
      {stage.name === 'tour' && <Tour steps={stage.steps} onEnd={() => setStage({ name: 'done' })} />}
    </>
  );
}
