import { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Banknote, CheckCircle2, CreditCard, Plus, Smartphone, Trash2 } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { PAYMENT_METHOD_TYPES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii, TabularNums } from '@/constants/ConstantsTheme';
import { stripNonDigits } from '@/constants/ConstantsValidation';
import { useTheme } from '@/hooks/use-theme';
import {
  detectCardBrand,
  formatCardNumberInput,
  formatExpiryInput,
  isValidCardInput,
  isValidUpiId,
} from '@/modules/profile/profileHelpers';
import { useAppStore } from '@/store/app.store';

type AddMode = typeof PAYMENT_METHOD_TYPES.CARD | typeof PAYMENT_METHOD_TYPES.UPI;

/**
 * My Payments screen where users view PullOver's Cash-at-Spot settlement rule
 * and manage saved credit/debit cards and UPI IDs (add, set default, remove).
 */
export function PaymentsScreen() {
  const theme = useTheme();
  const paymentMethods = useAppStore((s) => s.paymentMethods);
  const addPaymentMethod = useAppStore((s) => s.addPaymentMethod);
  const removePaymentMethod = useAppStore((s) => s.removePaymentMethod);
  const setDefaultPaymentMethod = useAppStore((s) => s.setDefaultPaymentMethod);

  const [addMode, setAddMode] = useState<AddMode>(PAYMENT_METHOD_TYPES.CARD);
  const [cardNumber, setCardNumber] = useState('');
  const [holderName, setHolderName] = useState('');
  const [expiry, setExpiry] = useState('');
  const [upiId, setUpiId] = useState('');

  const handleSaveCard = () => {
    if (!isValidCardInput({ cardNumber, holderName, expiry })) {
      Alert.alert(MESSAGES.profile.PAYMENTS_TITLE, MESSAGES.profile.PAYMENTS_INVALID_CARD);
      return;
    }

    const digits = stripNonDigits(cardNumber);
    const last4 = digits.slice(-4);
    const brand = detectCardBrand(digits);

    addPaymentMethod({
      type: PAYMENT_METHOD_TYPES.CARD,
      label: `${brand} · ${holderName.trim()}`,
      subtitle: `•••• ${last4} · Exp ${expiry.trim()}`,
      brand,
      last4,
      expiry: expiry.trim(),
    });

    setCardNumber('');
    setHolderName('');
    setExpiry('');
  };

  const handleSaveUpi = () => {
    const trimmed = upiId.trim().toLowerCase();
    if (!isValidUpiId(trimmed)) {
      Alert.alert(MESSAGES.profile.PAYMENTS_TITLE, MESSAGES.profile.PAYMENTS_INVALID_UPI);
      return;
    }

    addPaymentMethod({
      type: PAYMENT_METHOD_TYPES.UPI,
      label: 'UPI ID',
      subtitle: trimmed,
      upiId: trimmed,
    });

    setUpiId('');
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.headerWrap}>
          <ScreenHeader
            title={MESSAGES.profile.PAYMENTS_TITLE}
            subtitle={MESSAGES.profile.PAYMENTS_SUBTITLE}
            showBack
          />
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* Cash at Spot Notice Banner */}
          <Card
            style={[
              styles.cashBanner,
              {
                backgroundColor: theme.successBg,
                borderColor: theme.successBorder,
              },
            ]}
          >
            <View style={styles.cashHeader}>
              <Banknote size={20} color={theme.successDark} />
              <Text style={[styles.cashTitle, { color: theme.successDark }]}>
                {MESSAGES.profile.PAYMENTS_CASH_BANNER_TITLE}
              </Text>
            </View>
            <Text style={[styles.cashBody, { color: theme.successMuted }]}>
              {MESSAGES.profile.PAYMENTS_CASH_BANNER_BODY}
            </Text>
          </Card>

          {/* Saved Payment Methods */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {MESSAGES.profile.PAYMENTS_SAVED_TITLE}
            </Text>

            {paymentMethods.length === 0 ? (
              <Card>
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                  {MESSAGES.profile.PAYMENTS_EMPTY}
                </Text>
              </Card>
            ) : (
              paymentMethods.map((method) => {
                const isCard = method.type === PAYMENT_METHOD_TYPES.CARD;
                return (
                  <Card key={method.id} style={styles.methodCard}>
                    <View style={styles.methodTop}>
                      <View
                        style={[
                          styles.methodIcon,
                          { backgroundColor: theme.buttonSecondary },
                        ]}
                      >
                        {isCard ? (
                          <CreditCard size={18} color={theme.text} />
                        ) : (
                          <Smartphone size={18} color={theme.text} />
                        )}
                      </View>

                      <View style={styles.methodInfo}>
                        <View style={styles.methodTitleRow}>
                          <Text style={[styles.methodLabel, { color: theme.text }]}>
                            {method.label}
                          </Text>
                          {method.isDefault ? (
                            <Pill label={MESSAGES.profile.PAYMENTS_DEFAULT_BADGE} tone="primary" />
                          ) : null}
                        </View>
                        <Text
                          style={[
                            styles.methodSub,
                            TabularNums,
                            { color: theme.textSecondary },
                          ]}
                        >
                          {method.subtitle}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.methodActions}>
                      {!method.isDefault ? (
                        <Pressable
                          onPress={() => setDefaultPaymentMethod(method.id)}
                          style={({ pressed }) => [
                            styles.actionChip,
                            { backgroundColor: theme.buttonSecondary },
                            pressed && styles.pressed,
                          ]}
                        >
                          <CheckCircle2 size={14} color={theme.text} />
                          <Text style={[styles.actionChipText, { color: theme.text }]}>
                            {MESSAGES.profile.PAYMENTS_SET_DEFAULT}
                          </Text>
                        </Pressable>
                      ) : null}

                      <Pressable
                        onPress={() => removePaymentMethod(method.id)}
                        style={({ pressed }) => [
                          styles.actionChip,
                          { backgroundColor: theme.dangerBg },
                          pressed && styles.pressed,
                        ]}
                      >
                        <Trash2 size={14} color={theme.dangerText} />
                        <Text style={[styles.actionChipText, { color: theme.dangerText }]}>
                          {MESSAGES.profile.PAYMENTS_REMOVE}
                        </Text>
                      </Pressable>
                    </View>
                  </Card>
                );
              })
            )}
          </View>

          {/* Add New Card / UPI Panel */}
          <Card style={styles.addCard}>
            <View style={styles.addHeader}>
              <Plus size={18} color={theme.text} />
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {MESSAGES.profile.PAYMENTS_ADD_NEW_TITLE}
              </Text>
            </View>

            <View style={[styles.modeToggle, { backgroundColor: theme.buttonSecondary }]}>
              <Pressable
                onPress={() => setAddMode(PAYMENT_METHOD_TYPES.CARD)}
                style={[
                  styles.modeTab,
                  addMode === PAYMENT_METHOD_TYPES.CARD && {
                    backgroundColor: theme.primary,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.modeTabText,
                    {
                      color:
                        addMode === PAYMENT_METHOD_TYPES.CARD
                          ? theme.onPrimary
                          : theme.textSecondary,
                    },
                  ]}
                >
                  {MESSAGES.profile.PAYMENTS_TAB_CARD}
                </Text>
              </Pressable>

              <Pressable
                onPress={() => setAddMode(PAYMENT_METHOD_TYPES.UPI)}
                style={[
                  styles.modeTab,
                  addMode === PAYMENT_METHOD_TYPES.UPI && {
                    backgroundColor: theme.primary,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.modeTabText,
                    {
                      color:
                        addMode === PAYMENT_METHOD_TYPES.UPI
                          ? theme.onPrimary
                          : theme.textSecondary,
                    },
                  ]}
                >
                  {MESSAGES.profile.PAYMENTS_TAB_UPI}
                </Text>
              </Pressable>
            </View>

            {addMode === PAYMENT_METHOD_TYPES.CARD ? (
              <View style={styles.formStack}>
                <View style={styles.field}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    {MESSAGES.profile.PAYMENTS_CARD_NUMBER_LABEL}
                  </Text>
                  <TextInput
                    value={cardNumber}
                    onChangeText={(text) => setCardNumber(formatCardNumberInput(text))}
                    keyboardType="number-pad"
                    placeholder="4532 1900 8821 4410"
                    placeholderTextColor={theme.textSecondary}
                    maxLength={19}
                    style={[
                      styles.input,
                      TabularNums,
                      {
                        color: theme.text,
                        backgroundColor: theme.background,
                        borderColor: theme.line,
                      },
                    ]}
                  />
                </View>

                <View style={styles.rowFields}>
                  <View style={[styles.field, styles.flexLarge]}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      {MESSAGES.profile.PAYMENTS_CARD_HOLDER_LABEL}
                    </Text>
                    <TextInput
                      value={holderName}
                      onChangeText={setHolderName}
                      placeholder="Full name"
                      placeholderTextColor={theme.textSecondary}
                      style={[
                        styles.input,
                        {
                          color: theme.text,
                          backgroundColor: theme.background,
                          borderColor: theme.line,
                        },
                      ]}
                    />
                  </View>

                  <View style={[styles.field, styles.flexSmall]}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      {MESSAGES.profile.PAYMENTS_CARD_EXPIRY_LABEL}
                    </Text>
                    <TextInput
                      value={expiry}
                      onChangeText={(text) => setExpiry(formatExpiryInput(text))}
                      keyboardType="number-pad"
                      placeholder="09/29"
                      placeholderTextColor={theme.textSecondary}
                      maxLength={5}
                      style={[
                        styles.input,
                        TabularNums,
                        {
                          color: theme.text,
                          backgroundColor: theme.background,
                          borderColor: theme.line,
                        },
                      ]}
                    />
                  </View>
                </View>

                <AppButton
                  label={MESSAGES.profile.PAYMENTS_ADD_CARD_CTA}
                  onPress={handleSaveCard}
                />
              </View>
            ) : (
              <View style={styles.formStack}>
                <View style={styles.field}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    {MESSAGES.profile.PAYMENTS_UPI_LABEL}
                  </Text>
                  <TextInput
                    value={upiId}
                    onChangeText={setUpiId}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    placeholder="yourname@okhdfcbank"
                    placeholderTextColor={theme.textSecondary}
                    style={[
                      styles.input,
                      {
                        color: theme.text,
                        backgroundColor: theme.background,
                        borderColor: theme.line,
                      },
                    ]}
                  />
                  <Text style={[styles.hintText, { color: theme.textSecondary }]}>
                    {MESSAGES.profile.PAYMENTS_UPI_HINT}
                  </Text>
                </View>

                <AppButton
                  label={MESSAGES.profile.PAYMENTS_ADD_UPI_CTA}
                  onPress={handleSaveUpi}
                />
              </View>
            )}
          </Card>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  headerWrap: {
    paddingHorizontal: 20,
    paddingTop: 4,
  },
  scrollContent: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 40,
    gap: 16,
  },
  cashBanner: {
    gap: 6,
  },
  cashHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cashTitle: {
    fontFamily: Fonts.headingMedium,
    fontSize: 15,
  },
  cashBody: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  sectionBlock: {
    gap: 10,
  },
  sectionTitle: {
    fontFamily: Fonts.headingMedium,
    fontSize: 16,
  },
  emptyText: {
    fontFamily: Fonts.body,
    fontSize: 14,
  },
  methodCard: {
    gap: 12,
  },
  methodTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  methodIcon: {
    width: 42,
    height: 42,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  methodInfo: {
    flex: 1,
    gap: 3,
  },
  methodTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  methodLabel: {
    fontFamily: Fonts.bodyBold,
    fontSize: 15,
  },
  methodSub: {
    fontFamily: Fonts.body,
    fontSize: 13,
  },
  methodActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  actionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
  },
  actionChipText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
  },
  addCard: {
    gap: 14,
  },
  addHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  modeToggle: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: Radii.sm,
    gap: 4,
  },
  modeTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  modeTabText: {
    fontFamily: Fonts.bodyBold,
    fontSize: 13,
    textAlign: 'center',
  },
  formStack: {
    gap: 12,
  },
  rowFields: {
    flexDirection: 'row',
    gap: 10,
  },
  flexLarge: {
    flex: 1.4,
  },
  flexSmall: {
    flex: 1,
  },
  field: {
    gap: 6,
  },
  label: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
  },
  input: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 14,
    minHeight: 46,
    borderRadius: Radii.sm,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  hintText: {
    fontFamily: Fonts.body,
    fontSize: 12,
  },
  pressed: {
    opacity: 0.75,
  },
});
