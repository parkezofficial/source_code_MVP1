import { WorkspaceTabPlaceholder } from '@/components/WorkspaceTabPlaceholder';
import { ROLE_TABS } from '@/constants/ConstantsAppConfig';
import { ROLES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';

/** Thin Expo Router tab wrapper for the Commercial Lot Parking Log & offline cash ledger. */
export default function LotLogRoute() {
  return (
    <WorkspaceTabPlaceholder
      title={ROLE_TABS[ROLES.COMMERCIAL][2].label}
      subtitle={MESSAGES.navigation.COMMERCIAL_LOG_SUBTITLE}
    />
  );
}
