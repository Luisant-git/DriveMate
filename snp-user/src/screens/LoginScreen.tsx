import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  StyleSheet,
  ImageBackground,
  Platform,
  NativeModules,
  Alert,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { sendOTP, verifyOTP, testApiConnection } from '../api/auth';
import { useAuth } from '../context/AuthContext';
import CustomAlert from '../components/CustomAlert';

const LoginScreen = () => {
  const [step, setStep] = useState<'PHONE' | 'OTP'>('PHONE');
  const { login } = useAuth();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [alert, setAlert] = useState({ visible: false, title: '', message: '', type: 'error' as 'success' | 'error' | 'warning' | 'info' });

  const showAlert = (title: string, message: string, type: 'success' | 'error' | 'warning' | 'info' = 'error') =>
    setAlert({ visible: true, title, message, type });

  useEffect(() => {
    testApiConnection();
  }, []);

  useEffect(() => {
    if (step === 'PHONE' && Platform.OS === 'android') {
      const timer = setTimeout(() => {
        if (!phoneNumber) {
          handleRequestPhoneNumberHint();
        }
      }, 600);

      return () => clearTimeout(timer);
    }
  }, [step]);

  // ✅ FIXED FUNCTION (no duplicate, safe)
  const handleRequestPhoneNumberHint = async () => {
    try {
      const { PhoneNumberHint } = NativeModules;

      if (!PhoneNumberHint || !PhoneNumberHint.requestHint) {
        return;
      }

      const phoneString: string = await PhoneNumberHint.requestHint();

      if (!phoneString) return;

      const cleanNumber = phoneString
        .replace(/^\+?91/, '')
        .replace(/[^0-9]/g, '');

      setPhoneNumber(cleanNumber);
    } catch (error: unknown) {
      // Ignore cancel
      if (
        typeof error === 'object' &&
        error !== null &&
        'code' in error &&
        (error as any).code === 'HINT_CANCELLED'
      ) {
        return;
      }

      Alert.alert(
        'Hint Error',
        'Could not load phone number automatically.'
      );
    }
  };

  const handleSendOtp = async () => {
    const cleanPhone = phoneNumber.replace(/\D/g, '');

    if (cleanPhone.length !== 10) {
      showAlert('Invalid Number', 'Please enter a valid 10-digit mobile number.', 'warning');
      return;
    }

    setLoading(true);
    try {
      const res = await sendOTP(cleanPhone);
      if (res.success) {
        setOtp('');
        setStep('OTP');
        showAlert('Success', `OTP sent to +91 ${cleanPhone} via WhatsApp.`, 'success');
      } else {
        showAlert('Send OTP Failed', res.message || 'Unable to send OTP. Please try again.', 'error');
      }
    } catch {
      showAlert('Network Error', 'Unable to connect to the server.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtp = async () => {
    if (otp.length !== 6) {
      showAlert('Invalid OTP', 'Please enter the 6-digit OTP.', 'warning');
      return;
    }

    setLoading(true);
    try {
      const res = await verifyOTP(phoneNumber, otp);
      if (res.success && res.token) {
        await login(res.token);
      } else {
        showAlert('Verification Failed', res.message || 'Invalid OTP. Please try again.', 'error');
      }
    } catch {
      showAlert('Error', 'Unable to verify OTP.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const isPhoneValid = phoneNumber.length === 10;
  const isOtpValid = otp.length === 6;

  return (
    <ImageBackground
      source={{
        uri: 'https://images.unsplash.com/photo-1503376780353-7e6692767b70',
      }}
      style={styles.background}
      blurRadius={3}
    >
      <View style={styles.overlay}>
        <Text style={styles.logo}>SNP</Text>

        <View style={styles.card}>
          {step === 'PHONE' ? (
            <>
              <Text style={styles.title}>What's your number?</Text>
              <Text style={styles.subtitle}>
                We'll send you a code to verify your account.
              </Text>

              <View style={styles.row}>
                <Text style={styles.country}>+91</Text>

                <TextInput
                  style={styles.input}
                  placeholder="9876543210"
                  placeholderTextColor="#999"
                  keyboardType="phone-pad"
                  maxLength={10}
                  value={phoneNumber}
                  onChangeText={(text) =>
                    setPhoneNumber(text.replace(/[^0-9]/g, ''))
                  }
                  autoComplete="tel"
                  textContentType="telephoneNumber"
                  importantForAutofill="yes"
                />
              </View>

              <TouchableOpacity
                style={[styles.button, (!isPhoneValid || loading) && styles.disabledButton]}
                onPress={handleSendOtp}
                disabled={!isPhoneValid || loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.btnText}>Send Code</Text>
                )}
              </TouchableOpacity>

              <View style={styles.whatsappRow}>
                <Text style={styles.whatsappLabel}>OTP will be sent via </Text>
                <Svg width={14} height={14} viewBox="0 0 24 24" fill="#25D366">
                  <Path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.299.045-.677.063-1.092-.069-.252-.08-.575-.187-.988-.365-1.739-.751-2.874-2.502-2.961-2.617-.087-.116-.708-.94-.708-1.793s.448-1.273.607-1.446c.159-.173.346-.217.462-.217l.332.006c.106.005.249-.04.39.298.144.347.491 1.2.534 1.287.043.087.072.188.014.304-.058.116-.087.188-.173.289l-.26.304c-.087.086-.177.18-.076.354.101.174.449.741.964 1.201.662.591 1.221.774 1.394.86s.274.072.376-.043c.101-.116.433-.506.549-.68.116-.173.231-.145.39-.087s1.011.477 1.184.564.289.13.332.202c.045.072.045.419-.1.824zm-3.423-14.416c-6.627 0-12 5.373-12 12s5.373 12 12 12 12-5.373 12-12-5.373-12-12-12zm.029 18.88c-1.161 0-2.305-.292-3.318-.844l-3.677.964.984-3.595c-.607-1.052-.927-2.246-.926-3.468.001-3.825 3.113-6.937 6.937-6.937 3.825 0 6.938 3.112 6.938 6.937 0 3.825-3.113 6.938-6.938 6.938z" />
                </Svg>
                <Text style={styles.whatsappText}> WhatsApp</Text>
              </View>
            </>
          ) : (
            <>
              <TouchableOpacity
                onPress={() => setStep('PHONE')}
                style={styles.backRow}
              >
                <Text style={styles.backText}>← Edit Number</Text>
              </TouchableOpacity>

              <Text style={styles.title}>Verify account</Text>

              <Text style={styles.subtitle}>
                Enter the 6-digit code sent to +91 {phoneNumber}
              </Text>

              <View style={styles.otpContainer}>
                {[...Array(6)].map((_, index) => (
                  <View
                    key={index}
                    style={[
                      styles.otpBox,
                      otp.length === index && styles.activeBox,
                    ]}
                  >
                    <Text style={styles.otpText}>
                      {otp[index] || ''}
                    </Text>
                  </View>
                ))}

                <TextInput
                  style={styles.hiddenInput}
                  keyboardType="numeric"
                  maxLength={6}
                  value={otp}
                  onChangeText={(text) =>
                    setOtp(text.replace(/[^0-9]/g, ''))
                  }
                  autoFocus
                />
              </View>

              <TouchableOpacity
                style={[styles.button, (!isOtpValid || loading) && styles.disabledButton]}
                onPress={handleVerifyOtp}
                disabled={!isOtpValid || loading}
              >
                {loading ? (
                  <ActivityIndicator color="#fff" />
                ) : (
                  <Text style={styles.btnText}>Verify & Login</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity onPress={handleSendOtp}>
                <Text style={styles.resend}>Resend Code</Text>
              </TouchableOpacity>
            </>
          )}
        </View>
      </View>
      <CustomAlert
        visible={alert.visible}
        title={alert.title}
        message={alert.message}
        type={alert.type}
        onConfirm={() => setAlert(prev => ({ ...prev, visible: false }))}
      />
    </ImageBackground>
  );
};

export default LoginScreen;

const styles = StyleSheet.create({
  background: { flex: 1 },

  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'center',
    padding: 20,
  },

  logo: {
    color: '#fff',
    fontSize: 28,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },

  card: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 20,
  },

  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },

  subtitle: {
    color: '#666',
    marginBottom: 20,
  },

  row: {
    flexDirection: 'row',
    marginBottom: 20,
  },

  country: {
    backgroundColor: '#eee',
    padding: 12,
    borderRadius: 8,
    marginRight: 10,
  },

  input: {
    flex: 1,
    backgroundColor: '#eee',
    borderRadius: 8,
    padding: 12,
  },

  button: {
    backgroundColor: '#000',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },

  disabledButton: {
    backgroundColor: '#ccc',
  },

  btnText: {
    color: '#fff',
    fontWeight: 'bold',
  },

  resend: {
    textAlign: 'center',
    marginTop: 10,
    color: '#888',
  },

  whatsappRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 12,
  },

  whatsappLabel: {
    fontSize: 12,
    color: '#888',
  },

  whatsappText: {
    fontSize: 12,
    color: '#25D366',
    fontWeight: 'bold',
  },

  backRow: {
    marginBottom: 10,
  },

  backText: {
    color: '#888',
    fontSize: 14,
    fontWeight: 'bold',
  },

  otpContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    position: 'relative',
  },

  otpBox: {
    width: 45,
    height: 55,
    borderRadius: 10,
    backgroundColor: '#eee',
    justifyContent: 'center',
    alignItems: 'center',
  },

  activeBox: {
    borderWidth: 2,
    borderColor: '#000',
  },

  otpText: {
    fontSize: 24,
    fontWeight: 'bold',
  },

  hiddenInput: {
    position: 'absolute',
    width: '100%',
    height: '100%',
    opacity: 0,
  },
});