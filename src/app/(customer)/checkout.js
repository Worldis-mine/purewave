import Ionicons from '@expo/vector-icons/Ionicons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';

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
import { useCart } from '../../hooks/useCart';
import { useProducts } from '../../hooks/useProducts';
import { useTheme } from '../../hooks/useTheme';
import { dispatchOrderAlerts } from '../../services/externalNotifications';
import {
  createCustomerOrder,
  fetchCustomerAddresses,
} from '../../services/orderService';
import {
  checkRazorpayOrderStatus,
  createRazorpayOrder,
  isRazorpayConfigured,
  verifyRazorpayPayment,
} from '../../services/paymentService';
import { formatCurrency } from '../../utils/formatters';
import { isValidPhone, validateRequired } from '../../utils/validators';

export default function CheckoutScreen() {
  const { theme } = useTheme();
  const { user, profile } = useAuth();
  const { items, subtotal, deliveryFee, total, clearCart } = useCart();
  const { products, source: catalogSource } = useProducts();

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [address, setAddress] = useState({
    fullName: profile?.name || '',
    phone: profile?.phone || '',
    line1: '',
    landmark: '',
    city: 'Chennai',
    state: 'Tamil Nadu',
    pincode: '',
    latitude: null,
    longitude: null,
  });
  const [notes, setNotes] = useState('');
  const [saveAddress, setSaveAddress] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState(
    isRazorpayConfigured ? 'razorpay_test' : 'cod_pending'
  );
  const [mapOpen, setMapOpen] = useState(false);
  const [razorpaySession, setRazorpaySession] = useState(null);
  const [errors, setErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadAddresses() {
      if (!user?.uid) return;
      const list = await fetchCustomerAddresses(user.uid);
      if (active) setSavedAddresses(list);
    }
    loadAddresses();
    return () => {
      active = false;
    };
  }, [user?.uid]);

  if (items.length === 0 && !razorpaySession) {
    return (
      <ScreenContainer edges={['left', 'right', 'bottom']}>
        <EmptyState
          icon="cart-outline"
          title="No items to checkout"
          description="Add products to your cart before proceeding to checkout."
          actionTitle="Browse Catalog"
          onAction={() => router.replace('/(customer)/(tabs)/catalog')}
        />
      </ScreenContainer>
    );
  }

  const updateField = (key, value) => {
    setAddress((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const applySavedAddress = (saved) => {
    setAddress({
      fullName: saved.fullName || profile?.name || '',
      phone: saved.phone || profile?.phone || '',
      line1: saved.line1 || '',
      landmark: saved.landmark || '',
      city: saved.city || '',
      state: saved.state || '',
      pincode: saved.pincode || '',
      latitude: saved.latitude ?? null,
      longitude: saved.longitude ?? null,
    });
    setErrors({});
  };

  const finishOrderAndNotify = async (orderId, paid = false) => {
    await dispatchOrderAlerts({
      email: profile?.email || user?.email || '',
      name: address.fullName,
      phone: address.phone,
      orderId,
      total,
      paymentStatus: paid ? 'paid' : 'pending',
      title: paid ? 'Order & Payment Confirmed' : 'Order Placed Successfully',
      message: `PureWave order ${orderId} (${formatCurrency(total)}) has been ${
        paid ? 'paid and confirmed' : 'placed (payment pending)'
      }.`,
    });
    clearCart();
    setRazorpaySession(null);
    router.replace({
      pathname: '/(customer)/order-confirmation',
      params: { orderId },
    });
  };

  const validateBeforeOrder = () => {
    const nextErrors = {};
    for (const [key, label] of [
      ['fullName', 'Full name'],
      ['line1', 'Street address'],
      ['city', 'City'],
      ['state', 'State'],
    ]) {
      const err = validateRequired(address[key], label);
      if (err) nextErrors[key] = err;
    }
    if (!isValidPhone(address.phone)) {
      nextErrors.phone = 'Enter a valid 10-digit mobile number.';
    }
    if (!/^\d{6}$/.test(address.pincode.trim())) {
      nextErrors.pincode = 'Enter a valid 6-digit pincode.';
    }
    setErrors(nextErrors);
    setSubmitError('');
    return Object.keys(nextErrors).length === 0;
  };

  const handlePlaceOrder = async () => {
    if (submitting || !validateBeforeOrder()) return;

    setSubmitting(true);
    try {
      if (catalogSource === 'firestore' && products.length > 0) {
        for (const item of items) {
          const live = products.find((p) => p.productId === item.productId);
          if (!live || live.isActive === false) {
            throw new Error(`"${item.name}" is no longer available. Remove it from your cart.`);
          }
          if (Number(live.stock || 0) < Number(item.quantity || 0)) {
            throw new Error(
              `Only ${live.stock || 0} unit(s) of "${item.name}" remain in stock.`
            );
          }
        }
      }

      const created = await createCustomerOrder({
        user,
        profile,
        items,
        subtotal,
        deliveryFee,
        total,
        address,
        notes,
        paymentMethod,
        saveAddress,
      });

      if (paymentMethod === 'razorpay_test' && isRazorpayConfigured) {
        const rzp = await createRazorpayOrder({
          orderId: created.orderId,
          amount: total,
          customerEmail: profile?.email || user?.email || '',
        });
        setRazorpaySession({
          ...rzp,
          orderId: created.orderId,
        });
        return;
      }

      await finishOrderAndNotify(created.orderId, false);
    } catch (error) {
      setSubmitError(error?.message || 'Could not place order. Please try again.');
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
        `Order ${orderId} created, but payment verification failed: ${msg}`
      );
      Alert.alert(
        'Payment Verification Error',
        `Order ${orderId} was saved, but server verification returned:\n\n${msg}`
      );
      clearCart();
      router.replace({
        pathname: '/(customer)/order-confirmation',
        params: { orderId },
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <ScreenContainer scroll keyboardAvoiding edges={['left', 'right', 'bottom']}>
        {savedAddresses.length > 0 ? (
          <>
            <SectionHeader title="Saved Addresses" subtitle="Tap one to autofill" />
            <View style={styles.savedWrap}>
              {savedAddresses.slice(0, 3).map((saved, idx) => (
                <Card
                  key={saved.id || idx}
                  variant="outlined"
                  style={styles.savedCard}
                  onPress={() => applySavedAddress(saved)}
                >
                  <Ionicons name="location-outline" size={18} color={theme.colors.primary} />
                  <View style={styles.savedCopy}>
                    <Text
                      style={[
                        theme.typography.bodySmallMedium,
                        { color: theme.colors.textPrimary },
                      ]}
                      numberOfLines={1}
                    >
                      {saved.fullName} · {saved.pincode}
                    </Text>
                    <Text
                      style={[
                        theme.typography.caption,
                        { color: theme.colors.textSecondary },
                      ]}
                      numberOfLines={1}
                    >
                      {saved.line1}, {saved.city}
                    </Text>
                  </View>
                </Card>
              ))}
            </View>
          </>
        ) : null}

        <SectionHeader
          title="Delivery Address"
          subtitle="Pin your exact drop point on OpenStreetMap"
        />
        <Card variant="elevated" style={styles.card}>
          <View style={styles.fields}>
            <Button
              title={
                address.latitude
                  ? `Pinned: ${address.latitude.toFixed(4)}, ${address.longitude.toFixed(4)}`
                  : 'Pick Location on OpenStreetMap'
              }
              variant="secondary"
              leftIcon="map-outline"
              onPress={() => setMapOpen(true)}
              fullWidth
            />
            <Input
              label="Recipient Name"
              value={address.fullName}
              onChangeText={(t) => updateField('fullName', t)}
              placeholder="Full name"
              leftIcon="person-outline"
              error={errors.fullName}
            />
            <Input
              label="Mobile Number"
              value={address.phone}
              onChangeText={(t) => updateField('phone', t)}
              placeholder="10-digit mobile number"
              leftIcon="call-outline"
              keyboardType="phone-pad"
              maxLength={14}
              error={errors.phone}
            />
            <Input
              label="House / Flat / Street Address"
              value={address.line1}
              onChangeText={(t) => updateField('line1', t)}
              placeholder="Door no, street, area"
              leftIcon="home-outline"
              multiline
              numberOfLines={2}
              error={errors.line1}
            />
            <Input
              label="Landmark (Optional)"
              value={address.landmark}
              onChangeText={(t) => updateField('landmark', t)}
              placeholder="Near park, school, etc."
              leftIcon="flag-outline"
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

            <Pressable
              onPress={() => setSaveAddress((prev) => !prev)}
              style={styles.checkboxRow}
            >
              <Ionicons
                name={saveAddress ? 'checkbox' : 'square-outline'}
                size={22}
                color={saveAddress ? theme.colors.primary : theme.colors.textMuted}
              />
              <Text
                style={[
                  theme.typography.bodySmall,
                  { color: theme.colors.textPrimary, flex: 1 },
                ]}
              >
                Save this delivery address to my profile
              </Text>
            </Pressable>
          </View>
        </Card>

        <SectionHeader title="Payment Method" style={styles.sectionTop} />
        <Card variant="elevated" style={styles.card}>
          <Pressable
            disabled={!isRazorpayConfigured}
            onPress={() => setPaymentMethod('razorpay_test')}
            style={[
              styles.payOption,
              {
                backgroundColor:
                  paymentMethod === 'razorpay_test'
                    ? theme.colors.primarySoft
                    : theme.colors.surfaceAlt,
                borderColor:
                  paymentMethod === 'razorpay_test'
                    ? theme.colors.primary
                    : theme.colors.border,
                borderRadius: theme.radii.md,
                opacity: isRazorpayConfigured ? 1 : 0.72,
              },
            ]}
          >
            <Ionicons
              name={
                paymentMethod === 'razorpay_test'
                  ? 'radio-button-on'
                  : 'radio-button-off'
              }
              size={20}
              color={
                paymentMethod === 'razorpay_test'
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
                  ? 'Opens Test Checkout with server HMAC-SHA256 verification.'
                  : 'Add EXPO_PUBLIC_API_BASE_URL & EXPO_PUBLIC_RAZORPAY_KEY_ID in .env.'}
              </Text>
            </View>
          </Pressable>

          <Pressable
            onPress={() => setPaymentMethod('cod_pending')}
            style={[
              styles.payOption,
              {
                backgroundColor:
                  paymentMethod === 'cod_pending'
                    ? theme.colors.primarySoft
                    : theme.colors.surfaceAlt,
                borderColor:
                  paymentMethod === 'cod_pending'
                    ? theme.colors.primary
                    : theme.colors.border,
                borderRadius: theme.radii.md,
                marginTop: 10,
              },
            ]}
          >
            <Ionicons
              name={
                paymentMethod === 'cod_pending'
                  ? 'radio-button-on'
                  : 'radio-button-off'
              }
              size={20}
              color={
                paymentMethod === 'cod_pending'
                  ? theme.colors.primary
                  : theme.colors.textMuted
              }
            />
            <View style={styles.payCopy}>
              <Text
                style={[
                  theme.typography.bodySmallMedium,
                  { color: theme.colors.textPrimary },
                ]}
              >
                Pay on Delivery / Payment Pending
              </Text>
              <Text
                style={[theme.typography.caption, { color: theme.colors.textSecondary }]}
              >
                Places real Firestore order immediately with status Pending.
              </Text>
            </View>
          </Pressable>
        </Card>

        <SectionHeader title="Order Notes (Optional)" style={styles.sectionTop} />
        <Card variant="elevated" style={styles.card}>
          <Input
            value={notes}
            onChangeText={setNotes}
            placeholder="Preferred delivery window or installation notes..."
            multiline
            numberOfLines={2}
          />
        </Card>

        <SectionHeader title="Order Summary" style={styles.sectionTop} />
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
              Subtotal
            </Text>
            <Text style={[theme.typography.bodySmallMedium, { color: theme.colors.textPrimary }]}>
              {formatCurrency(subtotal)}
            </Text>
          </View>
          <View style={styles.itemLine}>
            <Text style={[theme.typography.bodySmall, { color: theme.colors.textSecondary }]}>
              Delivery
            </Text>
            <Text
              style={[
                theme.typography.bodySmallMedium,
                {
                  color:
                    deliveryFee === 0 ? theme.colors.success : theme.colors.textPrimary,
                },
              ]}
            >
              {deliveryFee === 0 ? 'FREE' : formatCurrency(deliveryFee)}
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
            title={
              paymentMethod === 'razorpay_test'
                ? `Pay ${formatCurrency(total)} (Test Mode)`
                : `Place Order · ${formatCurrency(total)}`
            }
            onPress={handlePlaceOrder}
            loading={submitting}
            leftIcon={
              paymentMethod === 'razorpay_test'
                ? 'card-outline'
                : 'checkmark-circle-outline'
            }
            fullWidth
            style={styles.submitBtn}
          />
        </Card>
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
            `Checkout closed. Order ${orderId} stays saved as Payment Pending.`
          );
        }}
      />
    </>
  );
}

const styles = StyleSheet.create({
  savedWrap: { gap: 8, marginBottom: 18 },
  savedCard: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12 },
  savedCopy: { flex: 1 },
  card: { marginBottom: 8 },
  fields: { gap: 12 },
  rowFields: { flexDirection: 'row', gap: 10 },
  half: { flex: 1 },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 4 },
  sectionTop: { marginTop: 18 },
  payOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.5,
    padding: 12,
  },
  payCopy: { flex: 1 },
  payTitleLine: { flexDirection: 'row', alignItems: 'center', gap: 8, flexWrap: 'wrap' },
  itemLine: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    marginBottom: 6,
  },
  divider: { height: 1, marginVertical: 8 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 10,
    marginTop: 12,
  },
  submitBtn: { marginTop: 14 },
});
