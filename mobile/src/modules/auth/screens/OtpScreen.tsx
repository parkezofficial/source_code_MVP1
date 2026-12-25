import { useEffect, useState } from 'react';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import {
    Alert,
    Pressable,
    StyleSheet,
    Text,
    TextInput,
    View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PROFILE_DEFAULTS } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { useTheme } from '@/hooks/use-theme';
import { useAuthStore } from '@/store/auth.store';
import { useRoleStore } from '@/store/role.store';

const DEMO_OTP_CODE = '123456';
const DEMO_USER_ID = 'demo-user-1';
const DEMO_USER_NAME = 'PullOver Member';
const DEMO_ACCESS_TOKEN = 'dev-access-token';
const DEMO_REFRESH_TOKEN = 'dev-refresh-token';

export function OtpScreen() {
    const router = useRouter();
    const theme = useTheme();
    const { phone } = useLocalSearchParams<{ phone: string }>();

    const [otp, setOtp] = useState('');
    const [countdown, setCountdown] = useState(30);

    useEffect(() => {
        if (countdown === 0) return;

        const timer = setInterval(() => {
            setCountdown((previous) => Math.max(previous - 1, 0));
        }, 1000);

        return () => clearInterval(timer);
    }, [countdown]);

    const handleVerify = async () => {
        if (otp.length !== 6) return;

        if (otp !== DEMO_OTP_CODE) {
            Alert.alert(MESSAGES.onboarding.INVALID_OTP_TITLE, MESSAGES.onboarding.INVALID_OTP_BODY);
            return;
        }

        const activeRole = useRoleStore.getState().activeRole;
        const termsAccepted = useAuthStore.getState().termsAccepted;
        const formattedPhone = phone ? `+91 ${phone}` : PROFILE_DEFAULTS.SUPPORT_PHONE;

        await useAuthStore.getState().signIn({
            user: {
                id: DEMO_USER_ID,
                name: DEMO_USER_NAME,
                phone: formattedPhone,
                verified: true,
                role: activeRole,
            },
            accessToken: DEMO_ACCESS_TOKEN,
            refreshToken: DEMO_REFRESH_TOKEN,
            termsAccepted,
        });

        router.push('/onboarding/terms' as Href);
    };

    const handleResend = () => {
        setOtp('');
        setCountdown(30);
        Alert.alert(MESSAGES.onboarding.OTP_RESENT_TITLE, MESSAGES.onboarding.OTP_RESENT_DEMO_BODY);
    };

    const digits = Array.from({ length: 6 }, (_, index) => otp[index] || '');

    return (
        <SafeAreaView style={[styles.container, { backgroundColor: theme.background }]}>
            <View style={styles.content}>
                <Pressable onPress={() => router.back()} style={styles.backButton}>
                    <Text style={[styles.backText, { color: theme.text }]}>← Back</Text>
                </Pressable>

                <Text style={[styles.step, { color: theme.textSecondary }]}>STEP 2 OF 4</Text>

                <Text style={[styles.title, { color: theme.text }]}>Verify your number</Text>

                <Text style={[styles.description, { color: theme.textSecondary }]}>
                    Enter the 6-digit verification code sent to
                </Text>

                <Text style={[styles.phone, { color: theme.text }]}>+91 {phone}</Text>

                <Text style={[styles.label, { color: theme.textSecondary }]}>VERIFICATION CODE</Text>

                <View style={styles.otpContainer}>
                    {digits.map((digit, index) => (
                        <View
                            key={index}
                            style={[
                                styles.otpBox,
                                {
                                    borderColor: theme.backgroundElement,
                                    backgroundColor: theme.buttonSecondary,
                                },
                                otp.length === index && {
                                    borderColor: theme.text,
                                    borderWidth: 2,
                                },
                            ]}
                        >
                            <Text style={[styles.otpDigit, { color: theme.text }]}>{digit}</Text>
                        </View>
                    ))}

                    <TextInput
                        style={styles.hiddenInput}
                        value={otp}
                        onChangeText={(value) =>
                            setOtp(value.replace(/[^0-9]/g, '').slice(0, 6))
                        }
                        keyboardType="number-pad"
                        maxLength={6}
                        autoFocus
                        caretHidden
                    />
                </View>

                <View style={styles.resendContainer}>
                    {countdown > 0 ? (
                        <Text style={[styles.resendText, { color: theme.textSecondary }]}>
                            Resend code in 00:{String(countdown).padStart(2, '0')}
                        </Text>
                    ) : (
                        <Pressable onPress={handleResend}>
                            <Text style={[styles.resendLink, { color: theme.text }]}>Resend OTP</Text>
                        </Pressable>
                    )}
                </View>

                <Pressable
                    style={[
                        styles.button,
                        { backgroundColor: theme.buttonDark },
                        otp.length !== 6 && styles.buttonDisabled,
                    ]}
                    disabled={otp.length !== 6}
                    onPress={handleVerify}
                >
                    <Text style={[styles.buttonText, { color: theme.background }]}>Verify & Continue</Text>
                </Pressable>

                <Text style={[styles.privacy, { color: theme.textSecondary }]}>
                    Your number helps us keep the PullOver community secure.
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
        paddingTop: 20,
    },
    backButton: {
        marginBottom: 36,
    },
    backText: {
        fontSize: 15,
        fontWeight: '600',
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
    },
    description: {
        fontSize: 15,
        lineHeight: 23,
        marginTop: 14,
    },
    phone: {
        fontSize: 17,
        fontWeight: '700',
        marginTop: 8,
        marginBottom: 42,
    },
    label: {
        fontSize: 11,
        fontWeight: '700',
        letterSpacing: 1,
        marginBottom: 14,
    },
    otpContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        position: 'relative',
    },
    otpBox: {
        width: 43,
        height: 54,
        borderWidth: 1,
        borderRadius: 10,
        alignItems: 'center',
        justifyContent: 'center',
    },
    otpDigit: {
        fontSize: 23,
        fontWeight: '700',
    },
    hiddenInput: {
        position: 'absolute',
        width: '100%',
        height: '100%',
        opacity: 0,
    },
    resendContainer: {
        alignItems: 'center',
        marginTop: 28,
        minHeight: 24,
    },
    resendText: {
        fontSize: 13,
    },
    resendLink: {
        fontSize: 14,
        fontWeight: '700',
    },
    button: {
        height: 58,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 30,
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
