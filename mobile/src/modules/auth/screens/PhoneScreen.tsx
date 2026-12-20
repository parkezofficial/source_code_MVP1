import { useState } from 'react';
import { useRouter } from 'expo-router';
import {
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MESSAGES } from '@/constants/ConstantsMessages';
import { useTheme } from '@/hooks/use-theme';

export function PhoneScreen() {
    const router = useRouter();
    const theme = useTheme();

    const [phone, setPhone] = useState('');

    const isValidPhone = /^[0-9]{10}$/.test(phone);

    const handleContinue = () => {
        if (!isValidPhone) return;

        router.push({
            pathname: '/onboarding/otp',
            params: { phone },
        });
    };

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
            <View style={styles.content}>
                <Text style={[styles.step, { color: theme.textSecondary }]}>STEP 1 OF 4</Text>

                <Text style={[styles.title, { color: theme.text }]}>
                    {MESSAGES.onboarding.PHONE_TITLE}
                </Text>

                <Text style={[styles.description, { color: theme.textSecondary }]}>
                    {MESSAGES.onboarding.PHONE_DESCRIPTION}
                </Text>

                <Text style={[styles.label, { color: theme.textSecondary }]}>PHONE NUMBER</Text>

                <View
                    style={[
                        styles.inputContainer,
                        {
                            borderColor: theme.backgroundElement,
                            backgroundColor: theme.buttonSecondary,
                        },
                    ]}
                >
                    <Text style={[styles.countryCode, { color: theme.text }]}>🇮🇳 +91</Text>

                    <TextInput
                        style={[styles.input, { color: theme.text }]}
                        placeholder="Enter 10-digit number"
                        placeholderTextColor={theme.textSecondary}
                        keyboardType="number-pad"
                        maxLength={10}
                        value={phone}
                        onChangeText={(value) => setPhone(value.replace(/[^0-9]/g, ''))}
                    />
                </View>

                <Pressable
                    style={[
                        styles.button,
                        { backgroundColor: theme.buttonDark },
                        !isValidPhone && styles.buttonDisabled,
                    ]}
                    disabled={!isValidPhone}
                    onPress={handleContinue}
                >
                    <Text style={[styles.buttonText, { color: theme.background }]}>Continue</Text>
                </Pressable>

                <Text style={[styles.privacy, { color: theme.textSecondary }]}>
                    Your phone number will only be used for account verification.
                </Text>
            </View>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    content: {
        flex: 1,
        paddingHorizontal: 24,
        paddingTop: 48,
    },
    step: {
        fontSize: 12,
        fontWeight: '700',
        letterSpacing: 1,
        marginBottom: 24,
    },
    title: {
        fontSize: 32,
        fontWeight: '800',
        lineHeight: 39,
    },
    description: {
        fontSize: 15,
        lineHeight: 23,
        marginTop: 14,
        marginBottom: 42,
    },
    label: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 1,
        marginBottom: 12,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        borderWidth: 1,
        borderRadius: 12,
        paddingHorizontal: 16,
        height: 60,
    },
    countryCode: {
        fontSize: 16,
        fontWeight: '600',
        marginRight: 14,
    },
    input: {
        flex: 1,
        fontSize: 16,
    },
    button: {
        height: 58,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 28,
    },
    buttonDisabled: {
        opacity: 0.4,
    },
    buttonText: {
        fontSize: 16,
        fontWeight: '700',
    },
    privacy: {
        fontSize: 12,
        textAlign: 'center',
        marginTop: 20,
        lineHeight: 18,
    },
});
