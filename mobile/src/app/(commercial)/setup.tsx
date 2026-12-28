import { WorkspaceTabPlaceholder } from '@/components/WorkspaceTabPlaceholder';
import { ROLE_TABS } from '@/constants/ConstantsAppConfig';
import { ROLES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';

/** Thin Expo Router tab wrapper for Commercial Lot Setup & Quota configuration. */
export default function LotSetupRoute() {
  return (
    <WorkspaceTabPlaceholder
      title={ROLE_TABS[ROLES.COMMERCIAL][1].label}
      subtitle={MESSAGES.navigation.COMMERCIAL_SETUP_SUBTITLE}
    />
  );
}
