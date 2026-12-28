import { WorkspaceTabPlaceholder } from '@/components/WorkspaceTabPlaceholder';
import { ROLE_TABS } from '@/constants/ConstantsAppConfig';
import { ROLES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';

/** Thin Expo Router tab wrapper for the Commercial Lot Dashboard (live quotas, gate QR, instant feed). */
export default function LotDashboardRoute() {
  return (
    <WorkspaceTabPlaceholder
      title={ROLE_TABS[ROLES.COMMERCIAL][0].label}
      subtitle={MESSAGES.navigation.COMMERCIAL_DASHBOARD_SUBTITLE}
    />
  );
}
