import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import MapView, { PROVIDER_DEFAULT } from 'react-native-maps';
import { ScreenContainer } from '@/components/layout/ScreenContainer';
import { StateBanner } from '@/components/ui/StateBanner';
import {
  buildPlannedRoute,
  INDIA_DESTINATION_PRESETS,
} from '@/features/map/indiaPresets';
import { PlannedRouteLayer } from '@/features/map/PlannedRouteLayer';
import { useCreateTrip } from '@/features/trips/hooks';
import { useAppStore } from '@/stores/useAppStore';
import { RideTheme } from '@/theme/tokens';
import type { VehicleType } from '@/types/ride';

export default function CreateTripScreen() {
  const profile = useAppStore((s) => s.profile);
  const createTrip = useCreateTrip();

  const [name, setName] = useState('');
  const [startingPoint, setStartingPoint] = useState('');
  const [destination, setDestination] = useState('');
  const [destinationLat, setDestinationLat] = useState<number | undefined>();
  const [destinationLng, setDestinationLng] = useState<number | undefined>();
  const [vehicleType, setVehicleType] = useState<VehicleType>(profile.defaultVehicleType);
  const [validationError, setValidationError] = useState<string | null>(null);

  const previewRoute = useMemo(() => {
    if (destinationLat === undefined || destinationLng === undefined) {
      return null;
    }
    return buildPlannedRoute({
      destinationName: destination.trim() || 'Destination',
      destinationLat,
      destinationLng,
    });
  }, [destination, destinationLat, destinationLng]);

  const handleCreate = async () => {
    setValidationError(null);
    if (name.trim().length < 2) {
      setValidationError('Enter a trip name (at least 2 characters).');
      return;
    }
    if (destination.trim().length < 2) {
      setValidationError('Enter a destination for your ride.');
      return;
    }

    const trip = await createTrip.mutateAsync({
      name: name.trim(),
      destination: destination.trim(),
      destinationLat,
      destinationLng,
      vehicleType,
      leadUserId: profile.userId,
      leadDisplayName: profile.displayName,
    });

    router.replace({ pathname: '/trip/[id]', params: { id: trip.id } });
  };

  return (
    <ScreenContainer contentStyle={styles.container}>
      {/* Back button */}
      <Pressable
        onPress={() => router.back()}
        accessibilityRole="button"
        accessibilityLabel="Go back"
        style={styles.backButton}
      >
        <Ionicons name="arrow-back" size={20} color={RideTheme.colors.text} />
      </Pressable>

      {/* Heading */}
      <View style={styles.headingBlock}>
        <Text style={styles.title}>Create a Trip</Text>
        <Text style={styles.subtitle}>Plan a ride with your crew.</Text>
      </View>

      {/* Trip name */}
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Trip name</Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="Weekend mountain ride"
          placeholderTextColor={RideTheme.colors.textMuted}
          autoCapitalize="words"
          style={styles.input}
        />
      </View>

      {/* Starting point */}
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Starting point</Text>
        <View style={styles.iconInputWrap}>
          <Ionicons
            name="locate-outline"
            size={20}
            color={RideTheme.colors.text}
          />
          <TextInput
            value={startingPoint}
            onChangeText={setStartingPoint}
            placeholder="Bengaluru, KA"
            placeholderTextColor={RideTheme.colors.textMuted}
            style={styles.iconInput}
          />
        </View>
      </View>

      {/* Destination */}
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Destination</Text>
        <View style={styles.iconInputWrap}>
          <Ionicons
            name="location-outline"
            size={20}
            color={RideTheme.colors.primaryLight}
          />
          <TextInput
            value={destination}
            onChangeText={(text) => {
              setDestination(text);
              setDestinationLat(undefined);
              setDestinationLng(undefined);
            }}
            placeholder="Coorg Misty Hills"
            placeholderTextColor={RideTheme.colors.textMuted}
            style={styles.iconInput}
          />
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.presetRow}
        >
          {INDIA_DESTINATION_PRESETS.map((preset) => (
            <Pressable
              key={preset.id}
              onPress={() => {
                setDestination(preset.name);
                setDestinationLat(preset.latitude);
                setDestinationLng(preset.longitude);
              }}
              style={styles.presetChip}
            >
              <Text style={styles.presetText}>{preset.name}</Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Vehicle */}
      <View style={styles.fieldGroup}>
        <View style={styles.vehicleHeader}>
          <Text style={styles.label}>Vehicle</Text>
          <Pressable
            onPress={() =>
              setVehicleType((prev) =>
                prev === 'MIXED' ? profile.defaultVehicleType : 'MIXED',
              )
            }
            accessibilityRole="button"
            style={[
              styles.mixedPill,
              vehicleType === 'MIXED' && styles.mixedPillActive,
            ]}
          >
            <Text
              style={[
                styles.mixedPillText,
                vehicleType === 'MIXED' && styles.mixedPillTextActive,
              ]}
            >
              Mixed group
            </Text>
          </Pressable>
        </View>

        <View style={styles.vehicleRow}>
          <Pressable
            onPress={() => setVehicleType('MOTORCYCLE')}
            accessibilityRole="button"
            style={[
              styles.vehicleCard,
              vehicleType === 'MOTORCYCLE' && styles.vehicleCardSelected,
            ]}
          >
            <View style={styles.vehicleImgBox}>
              <Image
                source={require('@/assets/images/vehicle-motorcycle.jpg')}
                style={styles.vehicleImg}
                contentFit="cover"
              />
              {vehicleType === 'MOTORCYCLE' ? (
                <View style={styles.selectedDot} />
              ) : null}
            </View>
            <Text style={styles.vehicleTitle}>Motorcycle</Text>
          </Pressable>

          <Pressable
            onPress={() => setVehicleType('CAR')}
            accessibilityRole="button"
            style={[
              styles.vehicleCard,
              vehicleType === 'CAR' && styles.vehicleCardSelected,
            ]}
          >
            <View style={styles.vehicleImgBox}>
              <Image
                source={require('@/assets/images/vehicle-car.jpg')}
                style={styles.vehicleImg}
                contentFit="cover"
              />
              {vehicleType === 'CAR' ? (
                <View style={styles.selectedDot} />
              ) : null}
            </View>
            <Text style={styles.vehicleTitle}>Car</Text>
          </Pressable>
        </View>
      </View>

      {/* Route preview */}
      <View style={styles.fieldGroup}>
        <Text style={styles.label}>Route preview</Text>
        <View style={styles.routePreviewBox}>
          {previewRoute &&
          destinationLat !== undefined &&
          destinationLng !== undefined ? (
            <MapView
              style={styles.routeMap}
              provider={PROVIDER_DEFAULT}
              pointerEvents="none"
              region={{
                latitude: destinationLat,
                longitude: destinationLng,
                latitudeDelta: 0.14,
                longitudeDelta: 0.14,
              }}
            >
              <PlannedRouteLayer plannedRoute={previewRoute} />
            </MapView>
          ) : (
            <Image
              source={require('@/assets/images/route-preview-bg.jpg')}
              style={styles.routeMap}
              contentFit="cover"
            />
          )}
        </View>
      </View>

      {validationError ? (
        <StateBanner tone="danger" title="Check trip details" message={validationError} />
      ) : null}

      {createTrip.error ? (
        <StateBanner
          tone="danger"
          title="Failed to create trip"
          message={createTrip.error.message}
        />
      ) : null}

      <Pressable
        onPress={() => void handleCreate()}
        disabled={createTrip.isPending}
        accessibilityRole="button"
        style={({ pressed }) => [
          styles.createButton,
          pressed && styles.buttonPressed,
          createTrip.isPending && styles.buttonDisabled,
        ]}
      >
        {createTrip.isPending ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Text style={styles.createButtonText}>Create Trip</Text>
        )}
      </Pressable>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: RideTheme.spacing.md + 2,
  },
  backButton: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: RideTheme.colors.surface,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headingBlock: {
    gap: 2,
  },
  title: {
    fontSize: 28,
    fontWeight: '900',
    color: RideTheme.colors.text,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 15,
    color: RideTheme.colors.textSecondary,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 14,
    fontWeight: '700',
    color: RideTheme.colors.text,
  },
  input: {
    minHeight: 50,
    backgroundColor: RideTheme.colors.surface,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    borderRadius: 14,
    paddingHorizontal: RideTheme.spacing.lg,
    fontSize: 15,
    color: RideTheme.colors.text,
  },
  iconInputWrap: {
    minHeight: 50,
    backgroundColor: RideTheme.colors.surface,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    borderRadius: 14,
    paddingHorizontal: RideTheme.spacing.md + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: RideTheme.spacing.sm + 2,
  },
  iconInput: {
    flex: 1,
    fontSize: 15,
    color: RideTheme.colors.text,
    paddingVertical: RideTheme.spacing.md,
  },
  presetRow: {
    gap: RideTheme.spacing.sm,
    paddingTop: 4,
  },
  presetChip: {
    backgroundColor: RideTheme.colors.primarySoft,
    paddingHorizontal: RideTheme.spacing.md,
    paddingVertical: 6,
    borderRadius: RideTheme.radius.pill,
  },
  presetText: {
    fontSize: 12,
    fontWeight: '700',
    color: RideTheme.colors.primary,
  },
  vehicleHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  mixedPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: RideTheme.radius.pill,
    backgroundColor: RideTheme.colors.surfaceMuted,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
  },
  mixedPillActive: {
    backgroundColor: RideTheme.colors.primary,
    borderColor: RideTheme.colors.primary,
  },
  mixedPillText: {
    fontSize: 12,
    fontWeight: '700',
    color: RideTheme.colors.textSecondary,
  },
  mixedPillTextActive: {
    color: '#FFFFFF',
  },
  vehicleRow: {
    flexDirection: 'row',
    gap: RideTheme.spacing.md,
  },
  vehicleCard: {
    flex: 1,
    backgroundColor: RideTheme.colors.surface,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    padding: 10,
    alignItems: 'center',
    gap: 8,
  },
  vehicleCardSelected: {
    borderWidth: 2,
    borderColor: '#0E291D',
  },
  vehicleImgBox: {
    width: '100%',
    height: 92,
    borderRadius: 12,
    overflow: 'hidden',
    backgroundColor: RideTheme.colors.surfaceMuted,
    position: 'relative',
  },
  vehicleImg: {
    width: '100%',
    height: '100%',
  },
  selectedDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#84CC16',
  },
  vehicleTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: RideTheme.colors.text,
  },
  routePreviewBox: {
    height: 148,
    borderRadius: 20,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: RideTheme.colors.surfaceBorder,
    backgroundColor: '#EBF0EC',
  },
  routeMap: {
    width: '100%',
    height: '100%',
  },
  createButton: {
    minHeight: 54,
    borderRadius: 14,
    backgroundColor: '#0E291D',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  createButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '800',
  },
  buttonPressed: {
    opacity: 0.9,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
});
