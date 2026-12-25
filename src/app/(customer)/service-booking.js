import Ionicons from '@expo/vector-icons/Ionicons';
import { Stack } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import {
  Badge,
  Button,
  Card,
  Input,
  ScreenContainer,
  SectionHeader,
} from '../../components/common';
import { OsmMapPicker } from '../../components/map/OsmMapPicker';
import { SERVICE_TYPES } from '../../constants/app';
import { useAuth } from '../../hooks/useAuth';
import { useTheme } from '../../hooks/useTheme';
import { dispatchOrderAlerts } from '../../services/externalNotifications';
import {
  createServiceRequest,
  getServiceStatusTone,
  subscribeToUserServiceRequests,
} from '../../services/serviceBookingService';
import { formatStatusLabel } from '../../services/orderService';
import { formatDate } from '../../utils/formatters';
import { validateRequired } from '../../utils/validators';

function formatIsoOffset(days) {
  const dt = new Date();
  dt.setDate(dt.getDate() + days);
  return dt.toISOString().slice(0, 10);
}

export default function ServiceBookingScreen() {
  const { theme } = useTheme();
  const { user, profile } = useAuth();

  const [serviceType, setServiceType] = useState(SERVICE_TYPES[1]);
  const [productName, setProductName] = useState('');
  const [preferredDate, setPreferredDate] = useState(formatIsoOffset(1));
  const [address, setAddress] = useState({
    line1: '',
    city: 'Chennai',
    state: 'Tamil Nadu',
    pincode: '',
    latitude: null,
    longitude: null,
  });
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});
  const [feedback, setFeedback] = useState({ type: '', text: '' });
  const [submitting, setSubmitting] = useState(false);
  const [mapOpen, setMapOpen] = useState(false);
  const [bookings, setBookings] = useState([]);

  useEffect(() => {
    if (!user?.uid) return undefined;
    const unsub = subscribeToUserServiceRequests(user.uid, {
      onNext: setBookings,
      onError: () => setBookings([]),
    });
    return () => unsub();
  }, [user?.uid]);

  const quickDates = useMemo(
    () => [
      { label: 'Tomorrow', value: formatIsoOffset(1) },
      { label: '+2 Days', value: formatIsoOffset(2) },
      { label: '+3 Days', value: formatIsoOffset(3) },
      { label: '+1 Week', value: formatIsoOffset(7) },
    ],
    []
  );

  const handleSubmit = async () => {
    const nextErrors = {};
    if (validateRequired(productName, 'Purifier / product name')) {
      nextErrors.productName = 'Enter the product or model name.';
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(preferredDate.trim())) {
      nextErrors.preferredDate = 'Use YYYY-MM-DD format.';
    }
    if (validateRequired(address.line1, 'Address')) {
      nextErrors.line1 = 'Enter your service address or pick on the map.';
    }
    if (!/^\d{6}$/.test(address.pincode.trim())) {
      nextErrors.pincode = 'Enter a valid 6-digit pincode.';
    }

    setErrors(nextErrors);
    setFeedback({ type: '', text: '' });
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      const created = await createServiceRequest({
        user,
        profile,
        productName,
        issueType: serviceType,
        preferredDate,
        address,
        notes,
      });
      await dispatchOrderAlerts({
        email: profile?.email || user?.email || '',
        name: profile?.name || 'Customer',
        phone: profile?.phone || '',
        orderId: created.bookingId,
        total: 'Service Request',
        paymentStatus: 'open',
        title: 'Service Request Submitted',
        message: `Booking ${created.bookingId} (${serviceType}) scheduled for ${preferredDate}.`,
      });
      setProductName('');
      setNotes('');
      setFeedback({
        type: 'success',
        text: `Booked! Reference ID: ${created.bookingId}`,
      });
    } catch (err) {
      setFeedback({ type: 'error', text: err?.message || 'Booking failed.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Stack.Screen options={{ title: 'Book Service' }} />
      <ScreenContainer scroll keyboardAvoiding edges={['left', 'right', 'bottom']}>
        <Text style={[theme.typography.h1, { color: theme.colors.textPrimary }]}>
          Purifier Service &amp; AMC
        </Text>
        <Text
          style={[
            theme.typography.bodySmall,
            { color: theme.colors.textSecondary, marginTop: 4, marginBottom: 18 },
          ]}
        >
          Requests sync live into the PureWave Admin Service Desk.
        </Text>

        <Card variant="elevated" style={styles.card}>
          <Text
            style={[
              theme.typography.bodySmallMedium,
              { color: theme.colors.textPrimary, marginBottom: 8 },
            ]}
          >
            Service Type
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.chipsRow}
          >
            {SERVICE_TYPES.map((type) => {
              const active = serviceType === type;
              return (
                <Pressable
                  key={type}
                  onPress={() => setServiceType(type)}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active
                        ? theme.colors.primary
                        : theme.colors.surfaceAlt,
                      borderColor: active
                        ? theme.colors.primary
                        : theme.colors.border,
                    },
                  ]}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: '600',
                      color: active ? theme.colors.onPrimary : theme.colors.textPrimary,
                    }}
                  >
                    {type}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.fields}>
            <Input
              label="Product / Model Name"
              value={productName}
              onChangeText={setProductName}
              placeholder="e.g. PureWave AquaPure Pro 8L"
              leftIcon="water-outline"
              error={errors.productName}
            />

            <View>
              <Input
                label="Preferred Date (YYYY-MM-DD)"
                value={preferredDate}
                onChangeText={setPreferredDate}
                leftIcon="calendar-outline"
                error={errors.preferredDate}
              />
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.quickDateRow}
              >
                {quickDates.map((d) => (
                  <Pressable
                    key={d.value}
                    onPress={() => setPreferredDate(d.value)}
                    style={[
                      styles.dateChip,
                      {
                        backgroundColor:
                          preferredDate === d.value
                            ? theme.colors.primarySoft
                            : theme.colors.surfaceAlt,
                        borderColor:
                          preferredDate === d.value
                            ? theme.colors.primary
                            : theme.colors.border,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontWeight: '700',
                        color:
                          preferredDate === d.value
                            ? theme.colors.primary
                            : theme.colors.textSecondary,
                      }}
                    >
                      {d.label}
                    </Text>
                  </Pressable>
                ))}
              </ScrollView>
            </View>

            <Button
              title={
                address.latitude
                  ? `Map Pin Saved (${address.latitude.toFixed(4)}, ${address.longitude.toFixed(4)})`
                  : 'Pick Address on OpenStreetMap'
              }
              variant="secondary"
              leftIcon="map-outline"
              onPress={() => setMapOpen(true)}
              fullWidth
            />

            <Input
              label="Service Address"
              value={address.line1}
              onChangeText={(t) => setAddress((p) => ({ ...p, line1: t }))}
              placeholder="Door no, street, area"
              leftIcon="location-outline"
              multiline
              error={errors.line1}
            />

            <View style={styles.rowFields}>
              <View style={styles.half}>
                <Input
                  label="City"
                  value={address.city}
                  onChangeText={(t) => setAddress((p) => ({ ...p, city: t }))}
                />
              </View>
              <View style={styles.half}>
                <Input
                  label="Pincode"
                  value={address.pincode}
                  onChangeText={(t) => setAddress((p) => ({ ...p, pincode: t }))}
                  keyboardType="number-pad"
                  maxLength={6}
                  error={errors.pincode}
                />
              </View>
            </View>

            <Input
              label="Issue Details / Notes (Optional)"
              value={notes}
              onChangeText={setNotes}
              placeholder="Low water flow, TDS taste check, leakage..."
              multiline
              numberOfLines={2}
            />

            {feedback.text ? (
              <Text
                style={[
                  theme.typography.caption,
                  {
                    color:
                      feedback.type === 'success'
                        ? theme.colors.success
                        : theme.colors.danger,
                    textAlign: 'center',
                  },
                ]}
              >
                {feedback.text}
              </Text>
            ) : null}

            <Button
              title="Submit Service Request"
              onPress={handleSubmit}
              loading={submitting}
              leftIcon="construct-outline"
              fullWidth
            />
          </View>
        </Card>

        <SectionHeader
          title="My Service Bookings"
          subtitle={`${bookings.length} request(s)`}
          style={styles.sectionTop}
        />

        {bookings.length === 0 ? (
          <Card variant="outlined">
            <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
              No service bookings yet.
            </Text>
          </Card>
        ) : (
          <View style={styles.bookingList}>
            {bookings.map((item) => (
              <Card key={item.bookingId} variant="elevated" style={styles.bookingCard}>
                <View style={styles.bookingTop}>
                  <Text
                    style={[
                      theme.typography.bodySmallMedium,
                      { color: theme.colors.primary },
                    ]}
                  >
                    {item.bookingId}
                  </Text>
                  <Badge
                    label={formatStatusLabel(item.status)}
                    tone={getServiceStatusTone(item.status)}
                  />
                </View>
                <Text
                  style={[
                    theme.typography.bodyMedium,
                    { color: theme.colors.textPrimary, marginTop: 4 },
                  ]}
                >
                  {item.issueType}
                </Text>
                <Text
                  style={[
                    theme.typography.caption,
                    { color: theme.colors.textSecondary, marginTop: 2 },
                  ]}
                >
                  {item.productName} · Preferred: {item.preferredDate} · Created:{' '}
                  {formatDate(item.createdAt)}
                </Text>
                {item.adminNote ? (
                  <View
                    style={[
                      styles.adminNoteBox,
                      { backgroundColor: theme.colors.surfaceAlt },
                    ]}
                  >
                    <Ionicons
                      name="chatbubble-ellipses-outline"
                      size={14}
                      color={theme.colors.primary}
                    />
                    <Text
                      style={[
                        theme.typography.caption,
                        { color: theme.colors.textPrimary, flex: 1 },
                      ]}
                    >
                      Admin note: {item.adminNote}
                    </Text>
                  </View>
                ) : null}
              </Card>
            ))}
          </View>
        )}
      </ScreenContainer>

      <OsmMapPicker
        visible={mapOpen}
        initialCoords={
          address.latitude
            ? { latitude: address.latitude, longitude: address.longitude }
            : null
        }
        onClose={() => setMapOpen(false)}
        onConfirm={(picked) => {
          setAddress((prev) => ({
            ...prev,
            line1: picked.line1 || prev.line1,
            city: picked.city || prev.city,
            state: picked.state || prev.state,
            pincode: picked.pincode || prev.pincode,
            latitude: picked.latitude,
            longitude: picked.longitude,
          }));
          setErrors((prev) => ({ ...prev, line1: '', pincode: '' }));
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: 8 },
  chipsRow: { gap: 8, paddingBottom: 14 },
  chip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  fields: { gap: 12 },
  quickDateRow: { gap: 8, paddingTop: 8 },
  dateChip: {
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  rowFields: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  sectionTop: { marginTop: 22 },
  bookingList: { gap: 10 },
  bookingCard: { padding: 14 },
  bookingTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  adminNoteBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    padding: 8,
    borderRadius: 8,
    marginTop: 8,
  },
});
