import { useMemo, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ChevronDown,
  ChevronUp,
  Mail,
  Phone,
  Search,
  ShieldAlert,
} from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { Pill } from '@/components/Pill';
import { ScreenHeader } from '@/components/ScreenHeader';
import { HELP_FAQ_ITEMS } from '@/constants/ConstantsAppConfig';
import { PROFILE_DEFAULTS } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii } from '@/constants/ConstantsTheme';
import { VALIDATION_RULES } from '@/constants/ConstantsValidation';
import { useTheme } from '@/hooks/use-theme';

/**
 * Help & Support screen with direct call/email support triggers, 24-hour dispute
 * guidance, and a searchable FAQ accordion.
 */
export function HelpScreen() {
  const theme = useTheme();
  const [query, setQuery] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(HELP_FAQ_ITEMS[0]?.id ?? null);

  const filteredFaqs = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return HELP_FAQ_ITEMS;
    return HELP_FAQ_ITEMS.filter(
      (item) =>
        item.question.toLowerCase().includes(normalized) ||
        item.answer.toLowerCase().includes(normalized) ||
        item.category.toLowerCase().includes(normalized),
    );
  }, [query]);

  const handleCallSupport = () => {
    Linking.openURL(
      `tel:${PROFILE_DEFAULTS.SUPPORT_PHONE.replace(VALIDATION_RULES.WHITESPACE_REGEX, '')}`,
    );
  };

  const handleEmailSupport = () => {
    Linking.openURL(`mailto:${PROFILE_DEFAULTS.SUPPORT_EMAIL}?subject=PullOver%20Support`);
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <View style={styles.headerWrap}>
        <ScreenHeader
          title={MESSAGES.profile.HELP_TITLE}
          subtitle={MESSAGES.profile.HELP_SUBTITLE}
          showBack
        />
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* Quick Contact Card */}
        <Card style={styles.contactCard}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            {MESSAGES.profile.HELP_CONTACT_TITLE}
          </Text>
          <View style={styles.contactButtons}>
            <AppButton
              label={MESSAGES.profile.HELP_CALL_CTA}
              tone="primary"
              icon={<Phone size={16} color={theme.onPrimary} />}
              onPress={handleCallSupport}
              style={styles.contactBtn}
            />
            <AppButton
              label={MESSAGES.profile.HELP_EMAIL_CTA}
              tone="secondary"
              icon={<Mail size={16} color={theme.text} />}
              onPress={handleEmailSupport}
              style={styles.contactBtn}
            />
          </View>
        </Card>

        {/* 24h Dispute Window Card */}
        <Card
          style={[
            styles.disputeCard,
            { backgroundColor: theme.warningBg, borderColor: theme.warningBg },
          ]}
        >
          <View style={styles.disputeHeader}>
            <ShieldAlert size={18} color={theme.warningText} />
            <Text style={[styles.disputeTitle, { color: theme.warningText }]}>
              {MESSAGES.profile.HELP_DISPUTE_TITLE}
            </Text>
          </View>
          <Text style={[styles.disputeBody, { color: theme.warningText }]}>
            {MESSAGES.profile.HELP_DISPUTE_BODY}
          </Text>
        </Card>

        {/* FAQ Search & Accordion */}
        <View style={styles.faqSection}>
          <Text style={[styles.sectionTitle, { color: theme.text }]}>
            {MESSAGES.profile.HELP_FAQ_TITLE}
          </Text>

          <View
            style={[
              styles.searchWrap,
              { backgroundColor: theme.surface, borderColor: theme.line },
            ]}
          >
            <Search size={17} color={theme.textSecondary} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={MESSAGES.profile.HELP_SEARCH_PLACEHOLDER}
              placeholderTextColor={theme.textSecondary}
              style={[styles.searchInput, { color: theme.text }]}
            />
          </View>

          {filteredFaqs.length === 0 ? (
            <Card>
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                {MESSAGES.profile.HELP_NO_RESULTS}
              </Text>
            </Card>
          ) : (
            <Card padded={false}>
              {filteredFaqs.map((item, idx) => {
                const isOpen = expandedId === item.id;
                return (
                  <View
                    key={item.id}
                    style={[
                      idx < filteredFaqs.length - 1 && {
                        borderBottomWidth: StyleSheet.hairlineWidth,
                        borderBottomColor: theme.line,
                      },
                    ]}
                  >
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ expanded: isOpen }}
                      onPress={() => setExpandedId(isOpen ? null : item.id)}
                      style={styles.faqHeader}
                    >
                      <View style={styles.faqTitleWrap}>
                        <Pill label={item.category} tone="soft" />
                        <Text style={[styles.faqQuestion, { color: theme.text }]}>
                          {item.question}
                        </Text>
                      </View>
                      {isOpen ? (
                        <ChevronUp size={18} color={theme.textSecondary} />
                      ) : (
                        <ChevronDown size={18} color={theme.textSecondary} />
                      )}
                    </Pressable>
                    {isOpen ? (
                      <Text style={[styles.faqAnswer, { color: theme.textSecondary }]}>
                        {item.answer}
                      </Text>
                    ) : null}
                  </View>
                );
              })}
            </Card>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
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
  contactCard: {
    gap: 12,
  },
  sectionTitle: {
    fontFamily: Fonts.headingMedium,
    fontSize: 16,
  },
  contactButtons: {
    flexDirection: 'row',
    gap: 10,
  },
  contactBtn: {
    flex: 1,
  },
  disputeCard: {
    gap: 6,
  },
  disputeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  disputeTitle: {
    fontFamily: Fonts.headingMedium,
    fontSize: 14,
  },
  disputeBody: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 19,
  },
  faqSection: {
    gap: 10,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: Radii.sm,
    paddingHorizontal: 14,
    minHeight: 46,
  },
  searchInput: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 14,
    paddingVertical: 10,
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    gap: 12,
  },
  faqTitleWrap: {
    flex: 1,
    gap: 6,
  },
  faqQuestion: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 14,
    lineHeight: 20,
  },
  faqAnswer: {
    fontFamily: Fonts.body,
    fontSize: 13,
    lineHeight: 20,
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  emptyText: {
    fontFamily: Fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
});
