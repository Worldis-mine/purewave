import Ionicons from '@expo/vector-icons/Ionicons';
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';

import { useTheme } from '../../hooks/useTheme';

function buildCheckoutHtml({
  keyId,
  razorpayOrderId,
  amountPaise,
  name,
  email,
  phone,
  orderId,
}) {
  const optionsJson = JSON.stringify({
    key: keyId,
    amount: amountPaise,
    currency: 'INR',
    name: 'PureWave',
    description: `Water Purifier Order ${orderId}`,
    order_id: razorpayOrderId,
    prefill: { name, email, contact: phone },
    theme: { color: '#0284C7' },
  });

  return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <style>
    body { margin: 0; font-family: system-ui, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh; background: #F4F8FB; color: #0B1F33; }
    .box { text-align: center; padding: 24px; }
  </style>
</head>
<body>
  <div class="box">
    <h3>Opening Razorpay Test Checkout...</h3>
    <p>Please complete or cancel the test payment.</p>
  </div>
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <script>
    try {
      var handled = false;
      var opts = ${optionsJson};
      opts.handler = function (response) {
        if (handled) return;
        handled = true;
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'success',
          payload: response
        }));
      };
      opts.modal = {
        ondismiss: function () {
          if (handled) return;
          setTimeout(function () {
            if (!handled) {
              window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'dismiss' }));
            }
          }, 400);
        }
      };
      var rzp = new Razorpay(opts);
      rzp.on('payment.failed', function (res) {
        if (handled) return;
        window.ReactNativeWebView.postMessage(JSON.stringify({
          type: 'failed',
          error: res && res.error ? res.error.description : 'Payment failed'
        }));
      });
      rzp.open();
    } catch (e) {
      window.ReactNativeWebView.postMessage(JSON.stringify({
        type: 'failed',
        error: e && e.message ? e.message : 'Unable to launch Razorpay Checkout'
      }));
    }
  </script>
</body>
</html>`;
}

export function RazorpayCheckoutModal({
  visible,
  session,
  customer,
  onSuccess,
  onFailure,
  onDismiss,
}) {
  const { theme } = useTheme();

  if (!visible || !session) {
    return null;
  }

  const html = buildCheckoutHtml({
    keyId: session.keyId,
    razorpayOrderId: session.razorpayOrderId,
    amountPaise: session.amount,
    name: customer?.name || '',
    email: customer?.email || '',
    phone: customer?.phone || '',
    orderId: session.orderId,
  });

  const handleMessage = (event) => {
    try {
      const msg = JSON.parse(event.nativeEvent.data);
      if (msg.type === 'success') {
        onSuccess(msg.payload);
      } else if (msg.type === 'failed') {
        onFailure(msg.error || 'Payment failed.');
      } else if (msg.type === 'dismiss') {
        onDismiss();
      }
    } catch {
    }
  };

  const handleShouldStartLoad = (request) => {
    const url = request?.url || '';
    if (
      url.startsWith('http://') ||
      url.startsWith('https://') ||
      url.startsWith('about:blank') ||
      url.startsWith('data:') ||
      url.startsWith('blob:')
    ) {
      return true;
    }
    return false;
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onDismiss}>
      <SafeAreaView
        style={[styles.container, { backgroundColor: theme.colors.surface }]}
        edges={['top', 'bottom', 'left', 'right']}
      >
        <View
          style={[
            styles.header,
            {
              backgroundColor: theme.colors.surface,
              borderBottomColor: theme.colors.border,
            },
          ]}
        >
          <Text style={[theme.typography.h3, { color: theme.colors.textPrimary }]}>
            Razorpay Test Checkout
          </Text>
          <Pressable onPress={onDismiss} hitSlop={10}>
            <Ionicons name="close" size={24} color={theme.colors.textPrimary} />
          </Pressable>
        </View>
        <WebView
          originWhitelist={['http://*', 'https://*', 'about:blank', 'data:*', 'blob:*']}
          source={{ html }}
          onMessage={handleMessage}
          onShouldStartLoadWithRequest={handleShouldStartLoad}
          javaScriptEnabled
          domStorageEnabled
          thirdPartyCookiesEnabled
          javaScriptCanOpenWindowsAutomatically
          setSupportMultipleWindows={false}
          mixedContentMode="always"
        />
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
});
