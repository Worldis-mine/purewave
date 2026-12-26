import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, StyleSheet, Text, View } from 'react-native';

import {
  Badge,
  Button,
  Card,
  EmptyState,
  Input,
  ScreenContainer,
  SectionHeader,
} from '../../components/common';
import { OsmMapPicker } from '../../components/map/OsmMapPicker';
import { RazorpayCheckoutModal } from '../../components/payment/RazorpayCheckoutModal';
import { useAuth } from '../../hooks/useAuth';
import { useDealerCart } from '../../hooks/useDealerCart';
import { useProducts } from '../../hooks/useProducts';
import { useTheme } from '../../hooks/useTheme';
import { dispatchOrderAlerts } from '../../services/externalNotifications';
import { createDealerBulkOrder } from '../../services/orderService';
import {
  checkRazorpayOrderStatus,
  createRazorpayOrder,
  isRazorpayConfigured,
  verifyRazorpayPayment,
} from '../../services/paymentService';
import { formatCurrency } from '../../utils/formatters';
import { isValidPhone, validateRequired } from '../../utils/validators';

export default function DealerBulkCheckoutScreen() {
  const { theme } = useTheme();
  const { user, profile, dealerProfile, isApprovedDealer } = useAuth();
  const { products, source: catalogSource } = useProducts();
  const {
    items,
    totalUnits,
    subtotal,
    retailEquivalent,
    totalSavings,
    freightFee,
    total,
    clearBulkCart,
  } = useDealerCart();

  const [address, setAddress] = useState({
    fullName: profile?.name || '',
    phone: profile?.phone || '',
    line1: dealerProfile?.businessAddress || '',
    landmark: '',
    city: dealerProfile?.city || 'Chennai',
    state: dealerProfile?.state || 'Tamil Nadu',
    pincode: '',
    latitude: null,
    longitude: null,
  });
  const [mapOpen, setMapOpen] = useState(false);
  const paymentMethod = 'razorpay_test';
  const [razorpaySession, setRazorpaySession] = useState(null);
  const [poNumber, setPoNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isApprovedDealer) {
    return (
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <EmptyState
          icon="shield-outline"
          title="Dealer approval required"
          description="Only approved dealers can place wholesale bulk orders."
          actionTitle="Go Back"
          onAction={() => router.back()}
        />
      </ScreenContainer>
    );
  }

  if (items.length === 0 && !razorpaySession) {
    return (
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <EmptyState
          icon="cube-outline"
          title="Bulk cart is empty"
          description="Add wholesale products before proceeding to checkout."
          actionTitle="Browse Wholesale Catalog"
          onAction={() => router.replace('/(dealer)/(tabs)/catalog')}
        />
      </ScreenContainer>
    );
  }

  const updateField = (key, value) => {
    setAddress((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const finishOrderAndNotify = async (orderId, paid = false) => {
    await dispatchOrderAlerts({
      email: profile?.email || user?.email || '',
      name: address.fullName,
      phone: address.phone,
      orderId,
      total,
      paymentStatus: paid ? 'paid' : 'pending',
      title: paid ? 'Bulk Order & Payment Confirmed' : 'Bulk Order Submitted',
      message: `Wholesale order ${orderId} (${formatCurrency(total)}) has been ${
        paid ? 'paid and confirmed' : 'submitted for dispatch (payment pending)'
      }.`,
    });
    clearBulkCart();
    setRazorpaySession(null);
    router.replace({
      pathname: '/(dealer)/order-confirmation',
      params: { orderId },
    });
  };

  const handlePlaceOrder = async () => {
    if (submitting) return;

    const nextErrors = {};
    for (const [key, label] of [
      ['fullName', 'Contact name'],
      ['line1', 'Delivery / warehouse address'],
      ['city', 'City'],
      ['state', 'State'],
    ]) {
      const err = validateRequired(address[key], label);
      if (err) nextErrors[key] = err;
    }
    if (!isValidPhone(address.phone)) {
      nextErrors.phone = 'Enter a valid 10-digit phone number.';
    }
    if (!/^\d{6}$/.test(address.pincode.trim())) {
      nextErrors.pincode = 'Enter a valid 6-digit pincode.';
    }

    setErrors(nextErrors);
    setSubmitError('');
    if (Object.keys(nextErrors).length > 0) return;

    setSubmitting(true);
    try {
      if (catalogSource === 'firestore' && products.length > 0) {
        for (const item of items) {
          const live = products.find((p) => p.productId === item.productId);
          if (!live || live.isActive === false) {
            throw new Error(`"${item.name}" is no longer available. Remove it from your bulk cart.`);
          }
          if (Number(live.stock || 0) < Number(item.quantity || 0)) {
            throw new Error(
              `Only ${live.stock || 0} unit(s) of "${item.name}" remain in stock. Update your bulk cart.`
            );
          }
        }
      }

      const created = await createDealerBulkOrder({
        user,
        profile,
        dealerProfile,
        items,
        subtotal,
        retailEquivalent,
        totalSavings,
        freightFee,
        total,
        address,
        poNumber,
        notes,
        paymentMethod,
      });

      if (!isRazorpayConfigured) {
        throw new Error(
          'Razorpay Test Mode requires EXPO_PUBLIC_API_BASE_URL and EXPO_PUBLIC_RAZORPAY_KEY_ID in .env.'
        );
      }

      const rzp = await createRazorpayOrder({
        orderId: created.orderId,
        amount: total,
        customerEmail: profile?.email || user?.email || '',
      });
      setRazorpaySession({
        ...rzp,
        orderId: created.orderId,
      });
    } catch (error) {
      setSubmitError(error?.message || 'Could not place bulk order.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRazorpaySuccess = async (rzpPayload) => {
    const orderId = razorpaySession?.orderId;
    setRazorpaySession(null);
    setSubmitting(true);
    try {
      await verifyRazorpayPayment({
        orderId,
        amount: total,
        ...rzpPayload,
      });
      await finishOrderAndNotify(orderId, true);
    } catch (err) {
      const msg =
        err?.message || 'Retry from Orders or check Vercel server logs.';
      setSubmitError(
        `Bulk order ${orderId} created, but payment verification failed: ${msg}`
      );
      Alert.alert(
        'Payment Verification Error',
        `Bulk order ${orderId} was saved, but server verification returned:\n\n${msg}`
      );
      clearBulkCart();
      router.replace({
        pathname: '/(dealer)/order-confirmation',
        params: { orderId },
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenContainer scroll keyboardAvoiding edges={['left', 'right', 'bottom']}>
      <Card variant="tinted" style={styles.partnerCard}>
        <View style={styles.partnerRow}>
          <Ionicons name="business" size={20} color={theme.colors.accent} />
          <View style={styles.partnerCopy}>
            <Text
              style={[
                theme.typography.bodySmallMedium,
                { color: theme.colors.textPrimary },
              ]}
            >
              {dealerProfile?.businessName || profile?.businessName || 'Dealer Partner'}
            </Text>
            <Text
              style={[theme.typography.caption, { color: theme.colors.textSecondary }]}
            >
              {dealerProfile?.gstNumber
                ? `GST: ${dealerProfile.gstNumber}`
                : 'GST not provided'}
            </Text>
          </View>
          <Badge label="Wholesale" tone="success" />
        </View>
      </Card>

      <SectionHeader
        title="Dispatch & Delivery Details"
        subtitle="Pin your warehouse on OpenStreetMap"
      />
      <Card variant="elevated" style={styles.card}>
        <View style={styles.fields}>
          <Button
            title={
              address.latitude
                ? `Pinned: ${address.latitude.toFixed(4)}, ${address.longitude.toFixed(4)}`
                : 'Pick Warehouse on OpenStreetMap'
            }
            variant="secondary"
            leftIcon="map-outline"
            onPress={() => setMapOpen(true)}
            fullWidth
          />
          <Input
            label="Receiving Contact"
            value={address.fullName}
            onChangeText={(t) => updateField('fullName', t)}
            leftIcon="person-outline"
            error={errors.fullName}
          />
          <Input
            label="Phone"
            value={address.phone}
            onChangeText={(t) => updateField('phone', t)}
            leftIcon="call-outline"
            keyboardType="phone-pad"
            maxLength={14}
            error={errors.phone}
          />
          <Input
            label="Warehouse / Shop Address"
            value={address.line1}
            onChangeText={(t) => updateField('line1', t)}
            leftIcon="location-outline"
            multiline
            numberOfLines={2}
            error={errors.line1}
          />
          <View style={styles.rowFields}>
            <View style={styles.half}>
              <Input
                label="City"
                value={address.city}
                onChangeText={(t) => updateField('city', t)}
                error={errors.city}
              />
            </View>
            <View style={styles.half}>
              <Input
                label="Pincode"
                value={address.pincode}
                onChangeText={(t) => updateField('pincode', t)}
                keyboardType="number-pad"
                maxLength={6}
                placeholder="600015"
                error={errors.pincode}
              />
            </View>
          </View>
          <Input
            label="State"
            value={address.state}
            onChangeText={(t) => updateField('state', t)}
            error={errors.state}
          />
          <Input
            label="PO Reference Number (Optional)"
            value={poNumber}
            onChangeText={setPoNumber}
            placeholder="e.g. PO-2026-014"
            leftIcon="document-text-outline"
            autoCapitalize="characters"
          />
          <Input
            label="Dispatch Notes (Optional)"
            value={notes}
            onChangeText={setNotes}
            placeholder="Transport preference or unloading notes..."
            multiline
            numberOfLines={2}
          />
        </View>
      </Card>

      <SectionHeader title="Payment Method" style={styles.sectionTop} />
      <Card variant="elevated" style={styles.card}>
        <View
          style={[
            styles.payOption,
            {
              backgroundColor: theme.colors.primarySoft,
              borderColor: isRazorpayConfigured
                ? theme.colors.primary
                : theme.colors.border,
              borderRadius: theme.radii.md,
              opacity: isRazorpayConfigured ? 1 : 0.72,
            },
          ]}
        >
          <Ionicons
            name="card-outline"
            size={20}
            color={
              isRazorpayConfigured
                ? theme.colors.primary
                : theme.colors.textMuted
            }
          />
          <View style={styles.payCopy}>
            <View style={styles.payTitleLine}>
              <Text
                style={[
                  theme.typography.bodySmallMedium,
                  { color: theme.colors.textPrimary },
                ]}
              >
                Razorpay Test Mode (Online)
              </Text>
              <Badge
                label={isRazorpayConfigured ? 'Ready' : 'Setup Needed'}
                tone={isRazorpayConfigured ? 'success' : 'warning'}
              />
            </View>
            <Text
              style={[theme.typography.caption, { color: theme.colors.textSecondary }]}
            >
              {isRazorpayConfigured
                ? 'Server-verified HMAC-SHA256 payment. (Razorpay Test Mode caps high-value orders.)'
                : 'Add EXPO_PUBLIC_API_BASE_URL & EXPO_PUBLIC_RAZORPAY_KEY_ID in .env.'}
            </Text>
          </View>
        </View>
      </Card>

      <SectionHeader
        title={`Bulk Summary (${totalUnits} units)`}
        style={styles.sectionTop}
      />
      <Card variant="elevated" style={styles.card}>
        {items.map((item) => (
          <View key={item.productId} style={styles.itemLine}>
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.textSecondary, flex: 1 },
              ]}
              numberOfLines={1}
            >
              {item.quantity} × {item.name}
            </Text>
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.textPrimary, fontWeight: '700' },
              ]}
            >
              {formatCurrency(item.unitPrice * item.quantity)}
            </Text>
          </View>
        ))}

        <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
        <View style={styles.itemLine}>
          <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
            Dealer Savings vs Retail
          </Text>
          <Text style={[theme.typography.bodySmallMedium, { color: theme.colors.success }]}>
            -{formatCurrency(totalSavings)}
          </Text>
        </View>
        <View style={styles.itemLine}>
          <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
            Bulk Freight
          </Text>
          <Text
            style={[
              theme.typography.bodySmallMedium,
              { color: freightFee === 0 ? theme.colors.success : theme.colors.textPrimary },
            ]}
          >
            {freightFee === 0 ? 'FREE' : formatCurrency(freightFee)}
          </Text>
        </View>
        <View style={[styles.divider, { backgroundColor: theme.colors.border }]} />
        <View style={styles.totalRow}>
          <Text style={[theme.typography.h3, { color: theme.colors.textPrimary }]}>
            Total Payable
          </Text>
          <Text style={[theme.typography.h2, { color: theme.colors.primary }]}>
            {formatCurrency(total)}
          </Text>
        </View>

        {submitError ? (
          <View
            style={[
              styles.errorBox,
              {
                backgroundColor: theme.colors.dangerSoft,
                borderRadius: theme.radii.md,
              },
            ]}
          >
            <Ionicons name="alert-circle" size={18} color={theme.colors.danger} />
            <Text
              style={[
                theme.typography.caption,
                { color: theme.colors.danger, flex: 1 },
              ]}
            >
              {submitError}
            </Text>
          </View>
        ) : null}

        <Button
          title={`Pay ${formatCurrency(total)} (Test Mode)`}
          onPress={handlePlaceOrder}
          loading={submitting}
          disabled={!isRazorpayConfigured}
          leftIcon="card-outline"
          fullWidth
          style={styles.submitBtn}
        />
      </Card>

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
          setErrors((prev) => ({ ...prev, line1: '', city: '', state: '', pincode: '' }));
        }}
      />

      <RazorpayCheckoutModal
        visible={Boolean(razorpaySession)}
        session={razorpaySession}
        customer={{
          name: address.fullName,
          email: profile?.email || user?.email || '',
          phone: address.phone,
        }}
        onSuccess={handleRazorpaySuccess}
        onFailure={(msg) => {
          const orderId = razorpaySession?.orderId;
          setRazorpaySession(null);
          setSubmitError(`Payment failed for ${orderId}: ${msg}`);
        }}
        onDismiss={async () => {
          const orderId = razorpaySession?.orderId;
          const razorpayOrderId = razorpaySession?.razorpayOrderId;
          setRazorpaySession(null);
          if (!orderId) return;

          if (razorpayOrderId) {
            setSubmitting(true);
            try {
              const status = await checkRazorpayOrderStatus({
                orderId,
                razorpayOrderId,
              });
              if (status?.paid) {
                await finishOrderAndNotify(orderId, true);
                return;
              }
            } finally {
              setSubmitting(false);
            }
          }

          setSubmitError(
            `Checkout closed. Bulk order ${orderId} stays saved as Payment Pending.`
          );
        }}
      />
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  partnerCard: {
    padding: 14,
    marginBottom: 16,
  },
  partnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  partnerCopy: {
    flex: 1,
  },
  card: {
    marginBottom: 8,
  },
  fields: {
    gap: 12,
  },
  rowFields: {
    flexDirection: 'row',
    gap: 10,
  },
  half: {
    flex: 1,
  },
  sectionTop: {
    marginTop: 18,
  },
  payOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    padding: 12,
  },
  payCopy: {
    flex: 1,
  },
  payTitleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
  },
  itemLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  divider: {
    height: 1,
    marginVertical: 8,
  },
  totalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    marginTop: 12,
  },
  submitBtn: {
    marginTop: 14,
  },
});
