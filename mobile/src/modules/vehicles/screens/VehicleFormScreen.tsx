import { useEffect } from 'react';
import { useLocalSearchParams, useRouter, type Href } from 'expo-router';
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  ActivityIndicator,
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

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { ScreenHeader } from '@/components/ScreenHeader';
import { VEHICLE_TYPES } from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts } from '@/constants/ConstantsTheme';
import { useTheme } from '@/hooks/use-theme';
import {
  buildVehicleFormDefaults,
  toVehiclePayload,
  useCreateVehicleMutation,
  useDeleteVehicleMutation,
  useUpdateVehicleMutation,
  useVehiclesQuery,
  vehicleFormSchema,
  type VehicleFormValues,
} from '@/modules/vehicles/hooks/useVehicles';
import type { VehicleType } from '@/types/TypesDomain';

const VEHICLE_TYPE_OPTIONS: readonly VehicleType[] = [VEHICLE_TYPES.CAR, VEHICLE_TYPES.BIKE];

/**
 * Add / Edit / Delete vehicle form validated with `react-hook-form` + `zod`.
 * Reads optional `id` search param to switch between Create and Edit modes.
 */
export function VehicleFormScreen() {
  const router = useRouter();
  const theme = useTheme();
  const { id, returnTo } = useLocalSearchParams<{ id?: string; returnTo?: string }>();

  const { data: vehicles = [], isLoading } = useVehiclesQuery();
  const existingVehicle = id ? vehicles.find((v) => v.id === id) : undefined;
  const isEditing = Boolean(id);

  const createMutation = useCreateVehicleMutation();
  const updateMutation = useUpdateVehicleMutation();
  const deleteMutation = useDeleteVehicleMutation();
  const isBusy =
    createMutation.isPending || updateMutation.isPending || deleteMutation.isPending;

  const {
    control,
    handleSubmit,
    reset,
    setValue,
    formState: { errors, dirtyFields },
  } = useForm<VehicleFormValues>({
    resolver: zodResolver(vehicleFormSchema),
    defaultValues: buildVehicleFormDefaults(existingVehicle),
  });

  useEffect(() => {
    if (existingVehicle) {
      reset(buildVehicleFormDefaults(existingVehicle));
    }
  }, [existingVehicle, reset]);

  const handleTypeSelect = (nextType: VehicleType) => {
    setValue('type', nextType, { shouldValidate: true });
    if (!isEditing) {
      const preset = buildVehicleFormDefaults(undefined, nextType);
      if (!dirtyFields.category) setValue('category', preset.category);
      if (!dirtyFields.lengthM) setValue('lengthM', preset.lengthM);
      if (!dirtyFields.widthM) setValue('widthM', preset.widthM);
      if (!dirtyFields.heightM) setValue('heightM', preset.heightM);
    }
  };

  const onSubmit = async (values: VehicleFormValues) => {
    try {
      const payload = toVehiclePayload(values, existingVehicle?.primary ?? true);
      if (isEditing && id) {
        await updateMutation.mutateAsync({ vehicleId: id, input: payload });
      } else {
        await createMutation.mutateAsync(payload);
        if (typeof returnTo === 'string' && returnTo.startsWith('/')) {
          router.replace(returnTo as Href);
          return;
        }
      }
      router.back();
    } catch {
      // Mutation `onError` already surfaces feedback via NoticeBanner; keep user on form.
    }
  };

  const handleDelete = () => {
    if (!id) return;
    Alert.alert(
      MESSAGES.vehicles.DELETE_CONFIRM_TITLE,
      MESSAGES.vehicles.DELETE_CONFIRM_BODY,
      [
        { text: MESSAGES.vehicles.DELETE_CANCEL, style: 'cancel' },
        {
          text: MESSAGES.vehicles.DELETE_VEHICLE_CTA,
          style: 'destructive',
          onPress: () => {
            void (async () => {
              try {
                await deleteMutation.mutateAsync(id);
                router.back();
              } catch {
                // Mutation `onError` already surfaces feedback via NoticeBanner.
              }
            })();
          },
        },
      ],
    );
  };

  if (isEditing && isLoading && !existingVehicle) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={styles.container}>
          <ScreenHeader title={MESSAGES.vehicles.FORM_EDIT_TITLE} showBack />
          <View style={styles.loadingWrap}>
            <ActivityIndicator size="large" color={theme.primary} />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  if (isEditing && !isLoading && !existingVehicle) {
    return (
      <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
        <View style={styles.container}>
          <ScreenHeader title={MESSAGES.vehicles.FORM_EDIT_TITLE} showBack />
          <Card style={styles.card}>
            <Text style={[styles.errorText, { color: theme.dangerText }]}>
              {MESSAGES.notExist.VEHICLE_NOT_EXIST}
            </Text>
          </Card>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.safeArea, { backgroundColor: theme.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.container}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <ScreenHeader
            title={isEditing ? MESSAGES.vehicles.FORM_EDIT_TITLE : MESSAGES.vehicles.FORM_TITLE}
            subtitle={MESSAGES.vehicles.FORM_SUBTITLE}
            showBack
          />

          <Card style={styles.card}>
            <Text style={[styles.label, { color: theme.textSecondary }]}>
              {MESSAGES.vehicles.FIELD_TYPE}
            </Text>
            <Controller
              control={control}
              name="type"
              render={({ field: { value: currentType } }) => (
                <View style={styles.typeRow}>
                  {VEHICLE_TYPE_OPTIONS.map((item) => {
                    const active = currentType === item;
                    return (
                      <Pressable
                        key={item}
                        accessibilityRole="radio"
                        accessibilityState={{ selected: active }}
                        onPress={() => handleTypeSelect(item)}
                        style={[
                          styles.typeBtn,
                          {
                            backgroundColor: active ? theme.primary : theme.buttonSecondary,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.typeText,
                            { color: active ? theme.onPrimary : theme.text },
                          ]}
                        >
                          {item === VEHICLE_TYPES.CAR
                            ? MESSAGES.vehicles.TYPE_CAR_LABEL
                            : MESSAGES.vehicles.TYPE_BIKE_OPTION}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              )}
            />

            <Text style={[styles.label, { color: theme.textSecondary }]}>
              {MESSAGES.vehicles.FIELD_NAME}
            </Text>
            <Controller
              control={control}
              name="name"
              render={({ field: { value, onChange, onBlur } }) => (
                <TextInput
                  accessibilityLabel={MESSAGES.vehicles.FIELD_NAME}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder={MESSAGES.vehicles.PLACEHOLDER_NAME}
                  placeholderTextColor={theme.textSecondary}
                  style={[
                    styles.input,
                    { color: theme.text, backgroundColor: theme.buttonSecondary },
                  ]}
                />
              )}
            />
            {errors.name ? (
              <Text style={[styles.errorText, { color: theme.dangerText }]}>
                {errors.name.message}
              </Text>
            ) : null}

            <Text style={[styles.label, { color: theme.textSecondary }]}>
              {MESSAGES.vehicles.FIELD_PLATE}
            </Text>
            <Controller
              control={control}
              name="plate"
              render={({ field: { value, onChange, onBlur } }) => (
                <TextInput
                  accessibilityLabel={MESSAGES.vehicles.FIELD_PLATE}
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  placeholder={MESSAGES.vehicles.PLACEHOLDER_PLATE}
                  placeholderTextColor={theme.textSecondary}
                  autoCapitalize="characters"
                  style={[
                    styles.input,
                    { color: theme.text, backgroundColor: theme.buttonSecondary },
                  ]}
                />
              )}
            />
            {errors.plate ? (
              <Text style={[styles.errorText, { color: theme.dangerText }]}>
                {errors.plate.message}
              </Text>
            ) : null}

            <View style={styles.twoCol}>
              <View style={styles.col}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  {MESSAGES.vehicles.FIELD_CATEGORY}
                </Text>
                <Controller
                  control={control}
                  name="category"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <TextInput
                      accessibilityLabel={MESSAGES.vehicles.FIELD_CATEGORY}
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      placeholder={MESSAGES.vehicles.PLACEHOLDER_CATEGORY}
                      placeholderTextColor={theme.textSecondary}
                      style={[
                        styles.input,
                        { color: theme.text, backgroundColor: theme.buttonSecondary },
                      ]}
                    />
                  )}
                />
              </View>
              <View style={styles.col}>
                <Text style={[styles.label, { color: theme.textSecondary }]}>
                  {MESSAGES.vehicles.FIELD_COLOR}
                </Text>
                <Controller
                  control={control}
                  name="color"
                  render={({ field: { value, onChange, onBlur } }) => (
                    <TextInput
                      accessibilityLabel={MESSAGES.vehicles.FIELD_COLOR}
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      placeholder={MESSAGES.vehicles.PLACEHOLDER_COLOR}
                      placeholderTextColor={theme.textSecondary}
                      style={[
                        styles.input,
                        { color: theme.text, backgroundColor: theme.buttonSecondary },
                      ]}
                    />
                  )}
                />
              </View>
            </View>

            <Text style={[styles.label, { color: theme.textSecondary }]}>
              {MESSAGES.vehicles.FIELD_DIMENSIONS}
            </Text>
            <View style={styles.threeCol}>
              {(
                [
                  ['lengthM', MESSAGES.vehicles.PLACEHOLDER_LENGTH],
                  ['widthM', MESSAGES.vehicles.PLACEHOLDER_WIDTH],
                  ['heightM', MESSAGES.vehicles.PLACEHOLDER_HEIGHT],
                ] as const
              ).map(([fieldName, placeholder]) => (
                <Controller
                  key={fieldName}
                  control={control}
                  name={fieldName}
                  render={({ field: { value, onChange, onBlur } }) => (
                    <TextInput
                      accessibilityLabel={`${MESSAGES.vehicles.FIELD_DIMENSIONS} ${placeholder}`}
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      keyboardType="decimal-pad"
                      placeholder={placeholder}
                      placeholderTextColor={theme.textSecondary}
                      style={[
                        styles.input,
                        styles.dimInput,
                        { color: theme.text, backgroundColor: theme.buttonSecondary },
                      ]}
                    />
                  )}
                />
              ))}
            </View>
            {errors.lengthM || errors.widthM || errors.heightM ? (
              <Text style={[styles.errorText, { color: theme.dangerText }]}>
                {errors.lengthM?.message ??
                  errors.widthM?.message ??
                  errors.heightM?.message}
              </Text>
            ) : null}
          </Card>

          <AppButton
            label={
              isEditing
                ? MESSAGES.vehicles.UPDATE_VEHICLE_CTA
                : MESSAGES.vehicles.SAVE_VEHICLE_CTA
            }
            tone="primary"
            loading={createMutation.isPending || updateMutation.isPending}
            disabled={isBusy}
            onPress={() => {
              void handleSubmit(onSubmit)();
            }}
            style={styles.saveBtn}
          />

          {isEditing ? (
            <AppButton
              label={MESSAGES.vehicles.DELETE_VEHICLE_CTA}
              tone="danger"
              loading={deleteMutation.isPending}
              disabled={isBusy}
              onPress={handleDelete}
              style={styles.deleteBtn}
            />
          ) : null}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  safeArea: { flex: 1 },
  container: { paddingHorizontal: 18, paddingTop: 8, paddingBottom: 32 },
  loadingWrap: { paddingVertical: 48, alignItems: 'center' },
  card: { marginTop: 12, gap: 10 },
  label: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 0.8,
    marginTop: 4,
  },
  typeRow: { flexDirection: 'row', gap: 8 },
  typeBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    alignItems: 'center',
  },
  typeText: { fontFamily: Fonts.bodySemiBold, fontSize: 14 },
  input: {
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: Fonts.bodyMedium,
    fontSize: 14,
  },
  twoCol: { flexDirection: 'row', gap: 10 },
  col: { flex: 1, gap: 6 },
  threeCol: { flexDirection: 'row', gap: 8 },
  dimInput: { flex: 1, textAlign: 'center' },
  errorText: { fontFamily: Fonts.bodyMedium, fontSize: 12 },
  saveBtn: { marginTop: 18 },
  deleteBtn: { marginTop: 10 },
});
