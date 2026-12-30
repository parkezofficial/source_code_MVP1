import { StyleSheet, Text, View } from 'react-native';
import { Bike, Car } from 'lucide-react-native';

import { Card } from '@/components/Card';
import { Pill, type PillTone } from '@/components/Pill';
import { RECORD_STATES, VEHICLE_TYPES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Spacing, TabularNums } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import type { ParkingRecord, RecordState } from '@/types/TypesDomain';
import { formatMoney } from '@/utils/formatters';

export interface ParkingLogRowProps {
  /** Historical or active parking record for the homeowner's driveway. */
  record: ParkingRecord;
}

const STATE_TONES: Record<RecordState, PillTone> = {
  [RECORD_STATES.COMPLETED]: 'good',
  [RECORD_STATES.PARKED]: 'blue',
  [RECORD_STATES.CANCELLED]: 'danger',
};

/** Renders a single parking log entry with vehicle metadata, state pill, and cash total. */
export function ParkingLogRow({ record }: ParkingLogRowProps) {
  const theme = useTheme();
  const isCar = record.type === VEHICLE_TYPES.CAR;
  const totalAmount = record.amount + (record.overstay ?? 0);

  return (
    <Card style={styles.card}>
      <View style={styles.topRow}>
        <View style={[styles.iconBox, { backgroundColor: theme.buttonSecondary }]}>
          {isCar ? (
            <Car size={18} color={theme.text} />
          ) : (
            <Bike size={18} color={theme.text} />
          )}
        </View>

        <View style={styles.infoBlock}>
          <Text numberOfLines={1} style={[styles.person, { color: theme.text }]}>
            {record.person}
          </Text>
          <Text numberOfLines={1} style={[styles.vehicle, { color: theme.textSecondary }]}>
            {record.vehicle} · {record.plate}
          </Text>
        </View>

        <View style={styles.amountBlock}>
          <Text style={[styles.amount, TabularNums, { color: theme.text }]}>
            {formatMoney(totalAmount)}
          </Text>
          {record.overstay && record.overstay > 0 ? (
            <Text style={[styles.overstayText, { color: theme.warningText }]}>
              {MESSAGES.homeowner.LOG_OVERSTAY_TAG(formatMoney(record.overstay))}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={styles.footerRow}>
        <Text style={[styles.timeText, { color: theme.textSecondary }]}>{record.time}</Text>
        <Pill
          label={record.state.charAt(0).toUpperCase() + record.state.slice(1)}
          tone={STATE_TONES[record.state]}
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.two,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  infoBlock: {
    flex: 1,
    gap: 2,
  },
  person: {
    fontFamily: Fonts.heading,
    fontSize: 15,
  },
  vehicle: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  amountBlock: {
    alignItems: 'flex-end',
    gap: 2,
  },
  amount: {
    fontFamily: Fonts.heading,
    fontSize: 16,
  },
  overstayText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  timeText: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
});
