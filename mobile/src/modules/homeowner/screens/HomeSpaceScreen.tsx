import { useEffect, useState } from 'react';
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
import { Controller, useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { ImagePlus, Plus, Trash2 } from 'lucide-react-native';

import { AppButton } from '@/components/AppButton';
import { Card } from '@/components/Card';
import { ScreenHeader } from '@/components/ScreenHeader';
import { SectionTitle } from '@/components/SectionTitle';
import { AMENITY_CHOICES } from '@/constants/ConstantsAppConfig';
import {
  HOST_SPACE_MAX_PHOTOS,
  NOTICE_TONES,
  UPLOAD_PURPOSES,
  VEHICLE_TYPES,
} from '@/constants/ConstantsDomain';
import { MESSAGES } from '@/constants/ConstantsMessages';
import { Fonts, Radii, Spacing } from '@/constants/ConstantsTheme';
import {
  VALIDATION_RULES,
  homeSpaceFormSchema,
  type HomeSpaceFormValues,
} from '@/constants/ConstantsValidation';
import { useTheme } from '@/hooks/use-theme';
import {
  buildHostSpaceFormDefaults,
  toSaveHostSpaceInput,
  useHostDashboardQuery,
  useSaveHostSpaceMutation,
} from '@/modules/homeowner/hooks/useHomeowner';
import { uploadsService } from '@/services/uploads.service';
import { useUiStore } from '@/store/ui.store';
import type { VehicleType } from '@/types/TypesDomain';

/**
 * Private Space Owner My Space & Pricing Screen (`C2`):
 * Configures driveway identity, supported vehicles, bay dimensions & height clearance,
 * amenities, pre-signed photo uploads, cash-only rates, and house rules.
 */
export function HomeSpaceScreen() {
  const theme = useTheme();
  const dashboardQuery = useHostDashboardQuery();
  const saveSpace = useSaveHostSpaceMutation();
  const space = dashboardQuery.data?.space;

  const [newRuleText, setNewRuleText] = useState('');
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<HomeSpaceFormValues>({
    resolver: zodResolver(homeSpaceFormSchema),
    defaultValues: buildHostSpaceFormDefaults(space),
  });

  useEffect(() => {
    if (space) {
      reset(buildHostSpaceFormDefaults(space));
    }
  }, [space, reset]);

  const supportedVehicles = watch('supportedVehicleTypes');
  const selectedAmenities = watch('amenities');
  const rules = watch('rules');
  const photoUrls = watch('photoUrls');

  const toggleVehicleType = (vehicleType: VehicleType) => {
    const exists = supportedVehicles.includes(vehicleType);
    const next = exists
      ? supportedVehicles.filter((item) => item !== vehicleType)
      : [...supportedVehicles, vehicleType];
    setValue('supportedVehicleTypes', next, { shouldValidate: true });
  };

  const toggleAmenity = (amenity: string) => {
    const exists = selectedAmenities.includes(amenity);
    const next = exists
      ? selectedAmenities.filter((item) => item !== amenity)
      : [...selectedAmenities, amenity];
    setValue('amenities', next);
  };

  const handleAddRule = () => {
    const trimmed = newRuleText.trim();
    if (!trimmed) {
      return;
    }
    setValue('rules', [...rules, trimmed]);
    setNewRuleText('');
  };

  const handleRemoveRule = (index: number) => {
    setValue(
      'rules',
      rules.filter((_, idx) => idx !== index),
    );
  };

  const handlePickAndUploadPhoto = async () => {
    if (photoUrls.length >= HOST_SPACE_MAX_PHOTOS) {
      useUiStore
        .getState()
        .showNotice(MESSAGES.homeowner.SPACE_PHOTO_LIMIT_NOTICE, NOTICE_TONES.WARNING);
      return;
    }

    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        MESSAGES.homeowner.SPACE_PHOTO_PERMISSION_TITLE,
        MESSAGES.homeowner.SPACE_PHOTO_PERMISSION_BODY,
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [16, 10],
      quality: 0.75,
    });

    if (result.canceled || !result.assets?.[0]?.uri) {
      return;
    }

    setUploadingPhoto(true);
    try {
      const uploadedUrl = await uploadsService.uploadPhotoWithPresign(
        result.assets[0].uri,
        UPLOAD_PURPOSES.HOST_SPACE_PHOTO,
      );
      setValue('photoUrls', [...photoUrls, uploadedUrl]);
      useUiStore
        .getState()
        .showNotice(MESSAGES.homeowner.SPACE_PHOTO_UPLOADED_NOTICE, NOTICE_TONES.SUCCESS);
    } catch {
      useUiStore
        .getState()
        .showNotice(MESSAGES.network.GENERIC_ERROR, NOTICE_TONES.ERROR);
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleRemovePhoto = (index: number) => {
    setValue(
      'photoUrls',
      photoUrls.filter((_, idx) => idx !== index),
    );
  };

  const onSubmit = (values: HomeSpaceFormValues) => {
    saveSpace.mutate(toSaveHostSpaceInput(values, space));
  };

  const inputStyle = [
    styles.input,
    {
      backgroundColor: theme.backgroundElement,
      borderColor: theme.line,
      color: theme.text,
    },
  ];

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.safeArea, { backgroundColor: theme.background }]}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          <ScreenHeader
            title={MESSAGES.homeowner.SPACE_TITLE}
            subtitle={MESSAGES.homeowner.SPACE_SUBTITLE}
          />

          {dashboardQuery.isLoading ? (
            <Card style={styles.loadingCard}>
              <ActivityIndicator color={theme.text} />
            </Card>
          ) : (
            <>
              {/* Identity */}
              <SectionTitle title={MESSAGES.homeowner.SPACE_IDENTITY_SECTION} />
              <Card style={styles.sectionCard}>
                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    {MESSAGES.homeowner.SPACE_NAME_LABEL}
                  </Text>
                  <Controller
                    control={control}
                    name="name"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <TextInput
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        placeholder={MESSAGES.homeowner.SPACE_NAME_PLACEHOLDER}
                        placeholderTextColor={theme.textSecondary}
                        accessibilityLabel={MESSAGES.homeowner.SPACE_NAME_LABEL}
                        style={inputStyle}
                      />
                    )}
                  />
                  {errors.name ? (
                    <Text style={[styles.errorText, { color: theme.dangerText }]}>
                      {errors.name.message}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    {MESSAGES.homeowner.SPACE_AREA_LABEL}
                  </Text>
                  <Controller
                    control={control}
                    name="area"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <TextInput
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        placeholder={MESSAGES.homeowner.SPACE_AREA_PLACEHOLDER}
                        placeholderTextColor={theme.textSecondary}
                        accessibilityLabel={MESSAGES.homeowner.SPACE_AREA_LABEL}
                        style={inputStyle}
                      />
                    )}
                  />
                  {errors.area ? (
                    <Text style={[styles.errorText, { color: theme.dangerText }]}>
                      {errors.area.message}
                    </Text>
                  ) : null}
                </View>

                <View style={styles.fieldGroup}>
                  <Text style={[styles.label, { color: theme.textSecondary }]}>
                    {MESSAGES.homeowner.SPACE_ADDRESS_LABEL}
                  </Text>
                  <Controller
                    control={control}
                    name="address"
                    render={({ field: { onChange, onBlur, value } }) => (
                      <TextInput
                        value={value}
                        onChangeText={onChange}
                        onBlur={onBlur}
                        placeholder={MESSAGES.homeowner.SPACE_ADDRESS_PLACEHOLDER}
                        placeholderTextColor={theme.textSecondary}
                        accessibilityLabel={MESSAGES.homeowner.SPACE_ADDRESS_LABEL}
                        style={inputStyle}
                      />
                    )}
                  />
                  {errors.address ? (
                    <Text style={[styles.errorText, { color: theme.dangerText }]}>
                      {errors.address.message}
                    </Text>
                  ) : null}
                </View>
              </Card>

              {/* Supported Vehicles */}
              <SectionTitle
                title={MESSAGES.homeowner.SPACE_VEHICLES_SECTION}
                subtitle={MESSAGES.homeowner.SPACE_VEHICLES_HELPER}
              />
              <Card style={styles.sectionCard}>
                <View style={styles.chipRow}>
                  {(
                    [
                      { key: VEHICLE_TYPES.CAR, label: MESSAGES.homeowner.SPACE_CAR_CHIP },
                      { key: VEHICLE_TYPES.BIKE, label: MESSAGES.homeowner.SPACE_BIKE_CHIP },
                    ] as const
                  ).map(({ key, label }) => {
                    const active = supportedVehicles.includes(key);
                    return (
                      <Pressable
                        key={key}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: active }}
                        onPress={() => toggleVehicleType(key)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: active
                              ? theme.chipActiveBg
                              : theme.buttonSecondary,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            { color: active ? theme.chipActiveText : theme.text },
                          ]}
                        >
                          {label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
                {errors.supportedVehicleTypes ? (
                  <Text style={[styles.errorText, { color: theme.dangerText }]}>
                    {errors.supportedVehicleTypes.message}
                  </Text>
                ) : null}
              </Card>

              {/* Dimensions */}
              <SectionTitle
                title={MESSAGES.homeowner.SPACE_DIMS_SECTION}
                subtitle={MESSAGES.homeowner.SPACE_DIMS_HELPER}
              />
              <Card style={styles.sectionCard}>
                <View style={styles.gridRow}>
                  {(
                    [
                      { name: 'maxLengthM', label: MESSAGES.homeowner.SPACE_LENGTH_LABEL },
                      { name: 'maxWidthM', label: MESSAGES.homeowner.SPACE_WIDTH_LABEL },
                      { name: 'maxHeightM', label: MESSAGES.homeowner.SPACE_HEIGHT_LABEL },
                    ] as const
                  ).map(({ name, label }) => (
                    <View key={name} style={styles.gridCol}>
                      <Text style={[styles.label, { color: theme.textSecondary }]}>
                        {label}
                      </Text>
                      <Controller
                        control={control}
                        name={name}
                        render={({ field: { onChange, onBlur, value } }) => (
                          <TextInput
                            value={value}
                            onChangeText={onChange}
                            onBlur={onBlur}
                            keyboardType="decimal-pad"
                            accessibilityLabel={label}
                            style={inputStyle}
                          />
                        )}
                      />
                      {errors[name] ? (
                        <Text style={[styles.errorText, { color: theme.dangerText }]}>
                          {errors[name]?.message}
                        </Text>
                      ) : null}
                    </View>
                  ))}
                </View>
              </Card>

              {/* Amenities */}
              <SectionTitle title={MESSAGES.homeowner.SPACE_AMENITIES_SECTION} />
              <Card style={styles.sectionCard}>
                <View style={styles.chipRow}>
                  {AMENITY_CHOICES.map((amenity) => {
                    const active = selectedAmenities.includes(amenity);
                    return (
                      <Pressable
                        key={amenity}
                        accessibilityRole="checkbox"
                        accessibilityState={{ checked: active }}
                        onPress={() => toggleAmenity(amenity)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: active
                              ? theme.chipActiveBg
                              : theme.buttonSecondary,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.chipText,
                            { color: active ? theme.chipActiveText : theme.text },
                          ]}
                        >
                          {amenity}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </Card>

              {/* Photos (expo-image-picker + pre-signed upload) */}
              <SectionTitle
                title={MESSAGES.homeowner.SPACE_PHOTOS_SECTION}
                subtitle={MESSAGES.homeowner.SPACE_PHOTOS_HELPER(
                  photoUrls.length,
                  HOST_SPACE_MAX_PHOTOS,
                )}
              />
              <Card style={styles.sectionCard}>
                <View style={styles.photoGrid}>
                  {photoUrls.map((uri, index) => (
                    <View key={`${uri}-${index}`} style={styles.photoThumbWrap}>
                      <Image source={{ uri }} style={styles.photoThumb} contentFit="cover" />
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Remove photo ${index + 1}`}
                        onPress={() => handleRemovePhoto(index)}
                        style={[
                          styles.photoRemoveBtn,
                          { backgroundColor: theme.dangerButton },
                        ]}
                      >
                        <Trash2 size={14} color={theme.onDark} />
                      </Pressable>
                    </View>
                  ))}

                  {photoUrls.length < HOST_SPACE_MAX_PHOTOS ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={MESSAGES.homeowner.SPACE_ADD_PHOTO_CTA}
                      disabled={uploadingPhoto}
                      onPress={() => void handlePickAndUploadPhoto()}
                      style={[
                        styles.addPhotoBox,
                        {
                          backgroundColor: theme.backgroundElement,
                          borderColor: theme.line,
                        },
                      ]}
                    >
                      {uploadingPhoto ? (
                        <ActivityIndicator color={theme.text} />
                      ) : (
                        <ImagePlus size={22} color={theme.textSecondary} />
                      )}
                      <Text style={[styles.addPhotoText, { color: theme.textSecondary }]}>
                        {uploadingPhoto
                          ? MESSAGES.homeowner.SPACE_UPLOADING_PHOTO
                          : MESSAGES.homeowner.SPACE_ADD_PHOTO_CTA}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              </Card>

              {/* Cash-only Rates */}
              <SectionTitle
                title={MESSAGES.homeowner.SPACE_RATES_SECTION}
                subtitle={MESSAGES.homeowner.SPACE_RATES_HELPER}
              />
              <Card style={styles.sectionCard}>
                <View style={styles.gridRow}>
                  <View style={styles.gridCol}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      {MESSAGES.homeowner.SPACE_CAR_HOURLY_LABEL}
                    </Text>
                    <Controller
                      control={control}
                      name="carHourlyRate"
                      render={({ field: { onChange, onBlur, value } }) => (
                        <TextInput
                          value={value}
                          onChangeText={onChange}
                          onBlur={onBlur}
                          keyboardType="number-pad"
                          accessibilityLabel={MESSAGES.homeowner.SPACE_CAR_HOURLY_LABEL}
                          style={inputStyle}
                        />
                      )}
                    />
                    {errors.carHourlyRate ? (
                      <Text style={[styles.errorText, { color: theme.dangerText }]}>
                        {errors.carHourlyRate.message}
                      </Text>
                    ) : null}
                  </View>

                  <View style={styles.gridCol}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      {MESSAGES.homeowner.SPACE_BIKE_HOURLY_LABEL}
                    </Text>
                    <Controller
                      control={control}
                      name="bikeHourlyRate"
                      render={({ field: { onChange, onBlur, value } }) => (
                        <TextInput
                          value={value}
                          onChangeText={onChange}
                          onBlur={onBlur}
                          keyboardType="number-pad"
                          accessibilityLabel={MESSAGES.homeowner.SPACE_BIKE_HOURLY_LABEL}
                          style={inputStyle}
                        />
                      )}
                    />
                    {errors.bikeHourlyRate ? (
                      <Text style={[styles.errorText, { color: theme.dangerText }]}>
                        {errors.bikeHourlyRate.message}
                      </Text>
                    ) : null}
                  </View>
                </View>

                <View style={styles.gridRow}>
                  <View style={styles.gridCol}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      {MESSAGES.homeowner.SPACE_CAR_DAILY_LABEL}
                    </Text>
                    <Controller
                      control={control}
                      name="carDailyRate"
                      render={({ field: { onChange, onBlur, value } }) => (
                        <TextInput
                          value={value}
                          onChangeText={onChange}
                          onBlur={onBlur}
                          keyboardType="number-pad"
                          accessibilityLabel={MESSAGES.homeowner.SPACE_CAR_DAILY_LABEL}
                          style={inputStyle}
                        />
                      )}
                    />
                  </View>

                  <View style={styles.gridCol}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      {MESSAGES.homeowner.SPACE_BIKE_DAILY_LABEL}
                    </Text>
                    <Controller
                      control={control}
                      name="bikeDailyRate"
                      render={({ field: { onChange, onBlur, value } }) => (
                        <TextInput
                          value={value}
                          onChangeText={onChange}
                          onBlur={onBlur}
                          keyboardType="number-pad"
                          accessibilityLabel={MESSAGES.homeowner.SPACE_BIKE_DAILY_LABEL}
                          style={inputStyle}
                        />
                      )}
                    />
                  </View>
                </View>

                <View style={styles.gridRow}>
                  <View style={styles.gridCol}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      {MESSAGES.homeowner.SPACE_CAR_MONTHLY_LABEL}
                    </Text>
                    <Controller
                      control={control}
                      name="carMonthlyRate"
                      render={({ field: { onChange, onBlur, value } }) => (
                        <TextInput
                          value={value}
                          onChangeText={onChange}
                          onBlur={onBlur}
                          keyboardType="number-pad"
                          accessibilityLabel={MESSAGES.homeowner.SPACE_CAR_MONTHLY_LABEL}
                          style={inputStyle}
                        />
                      )}
                    />
                  </View>

                  <View style={styles.gridCol}>
                    <Text style={[styles.label, { color: theme.textSecondary }]}>
                      {MESSAGES.homeowner.SPACE_BIKE_MONTHLY_LABEL}
                    </Text>
                    <Controller
                      control={control}
                      name="bikeMonthlyRate"
                      render={({ field: { onChange, onBlur, value } }) => (
                        <TextInput
                          value={value}
                          onChangeText={onChange}
                          onBlur={onBlur}
                          keyboardType="number-pad"
                          accessibilityLabel={MESSAGES.homeowner.SPACE_BIKE_MONTHLY_LABEL}
                          style={inputStyle}
                        />
                      )}
                    />
                  </View>
                </View>
              </Card>

              {/* House Rules */}
              <SectionTitle title={MESSAGES.homeowner.SPACE_RULES_SECTION} />
              <Card style={styles.sectionCard}>
                <View style={styles.ruleInputRow}>
                  <TextInput
                    value={newRuleText}
                    onChangeText={setNewRuleText}
                    maxLength={VALIDATION_RULES.MAX_RULE_LENGTH}
                    placeholder={MESSAGES.homeowner.SPACE_RULE_PLACEHOLDER}
                    placeholderTextColor={theme.textSecondary}
                    accessibilityLabel={MESSAGES.homeowner.SPACE_RULES_SECTION}
                    style={[inputStyle, styles.flex]}
                  />
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={MESSAGES.homeowner.SPACE_ADD_RULE_CTA}
                    onPress={handleAddRule}
                    style={[styles.addRuleBtn, { backgroundColor: theme.primary }]}
                  >
                    <Plus size={18} color={theme.onPrimary} />
                  </Pressable>
                </View>

                {rules.map((rule, index) => (
                  <View
                    key={`${rule}-${index}`}
                    style={[styles.ruleRow, { borderColor: theme.line }]}
                  >
                    <Text style={[styles.ruleText, { color: theme.text }]}>• {rule}</Text>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel={`Remove rule ${index + 1}`}
                      hitSlop={8}
                      onPress={() => handleRemoveRule(index)}
                    >
                      <Trash2 size={16} color={theme.dangerText} />
                    </Pressable>
                  </View>
                ))}
              </Card>

              <AppButton
                label={MESSAGES.homeowner.SPACE_SAVE_CTA}
                tone="primary"
                loading={saveSpace.isPending}
                onPress={() => void handleSubmit(onSubmit)()}
              />
            </>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.three,
    paddingBottom: 120,
    gap: Spacing.three,
  },
  loadingCard: {
    alignItems: 'center',
    paddingVertical: Spacing.five,
  },
  sectionCard: {
    gap: Spacing.three,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontFamily: Fonts.bodyBold,
    fontSize: 11,
    letterSpacing: 0.4,
  },
  input: {
    minHeight: 46,
    borderRadius: Radii.sm,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontFamily: Fonts.bodyMedium,
    fontSize: 14,
  },
  errorText: {
    fontFamily: Fonts.bodyMedium,
    fontSize: 12,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.two,
  },
  chip: {
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 13,
  },
  gridRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  gridCol: {
    flex: 1,
    gap: 6,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  photoThumbWrap: {
    width: 96,
    height: 76,
    borderRadius: Radii.sm,
    overflow: 'hidden',
    position: 'relative',
  },
  photoThumb: {
    width: '100%',
    height: '100%',
  },
  photoRemoveBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 26,
    height: 26,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPhotoBox: {
    width: 96,
    height: 76,
    borderRadius: Radii.sm,
    borderWidth: 1,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
  },
  addPhotoText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 11,
  },
  ruleInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  addRuleBtn: {
    width: 46,
    height: 46,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ruleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    borderTopWidth: 1,
    paddingTop: 10,
  },
  ruleText: {
    flex: 1,
    fontFamily: Fonts.body,
    fontSize: 14,
    lineHeight: 20,
  },
});
