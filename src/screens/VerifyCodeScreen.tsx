import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Colors, Radius } from '../constants/theme';
import { resendLoginCode, verifyLoginCode } from '../lib/loginCode';
import { CODE_LENGTH, resendSignupCode, sanitizeCode, verifySignupCode } from '../lib/signupCode';
import { supabase } from '../lib/supabase';
import { AuthStackParamList } from '../navigation/types';

type Props = NativeStackScreenProps<AuthStackParamList, 'VerifyCode'>;

// Supabase allows roughly one email per minute per user.
const RESEND_WAIT_SECONDS = 60;

export default function VerifyCodeScreen({ route, navigation }: Props) {
  const { email, sendOnOpen, mode } = route.params;
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [wait, setWait] = useState(RESEND_WAIT_SECONDS);

  useEffect(() => {
    if (wait === 0) return;
    const timer = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(timer);
  }, [wait]);

  // Coming from Log In with an unconfirmed account, no fresh code exists yet.
  useEffect(() => {
    if (sendOnOpen) void sendCode();
  }, []);

  async function sendCode() {
    setError(null);
    setInfo(null);
    setWait(RESEND_WAIT_SECONDS);
    const err = await (mode === 'login' ? resendLoginCode : resendSignupCode)(supabase.auth, email);
    if (err) setError(err);
    else setInfo('Enviámos-te um novo código.');
  }

  async function confirm(value: string) {
    if (loading) return;
    setError(null);
    setInfo(null);
    setLoading(true);
    const err = await (mode === 'login' ? verifyLoginCode : verifySignupCode)(supabase.auth, email, value);
    // On success AuthContext gets the session and the navigator replaces this screen.
    if (err) {
      setError(err);
      setLoading(false);
    }
  }

  function handleChange(text: string) {
    const next = sanitizeCode(text);
    setCode(next);
    if (next.length === CODE_LENGTH && next !== code) void confirm(next);
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <StatusBar barStyle="dark-content" />
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <Pressable onPress={() => navigation.goBack()} hitSlop={12} style={styles.back}>
          <Text style={styles.backTxt}>←</Text>
        </Pressable>

        <Text style={styles.title}>Introduz o código</Text>
        <Text style={styles.subtitle}>
          Enviámos um código de {CODE_LENGTH} dígitos para <Text style={styles.email}>{email}</Text>. É válido durante 10 minutos.
        </Text>

        {error ? (
          <View style={styles.errorBanner}>
            <Text style={styles.errorTxt}>{error}</Text>
          </View>
        ) : null}
        {info ? (
          <View style={styles.infoBanner}>
            <Text style={styles.infoTxt}>{info}</Text>
          </View>
        ) : null}

        <TextInput
          style={styles.input}
          value={code}
          onChangeText={handleChange}
          placeholder="000000"
          placeholderTextColor={Colors.t3}
          keyboardType="number-pad"
          textContentType="oneTimeCode"
          autoComplete="one-time-code"
          autoFocus
        />

        <Pressable
          style={({ pressed }) => [styles.primaryBtn, pressed && { opacity: 0.85 }, loading && { opacity: 0.7 }]}
          onPress={() => confirm(code)}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={Colors.white} />
          ) : (
            <Text style={styles.primaryBtnTxt}>Confirmar</Text>
          )}
        </Pressable>

        <Pressable onPress={sendCode} disabled={wait > 0} hitSlop={8} style={styles.resend}>
          <Text style={[styles.resendTxt, wait > 0 && styles.resendTxtDisabled]}>
            {wait > 0 ? `Reenviar código daqui a ${wait} s` : 'Reenviar código'}
          </Text>
        </Pressable>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Colors.white },
  container: { flex: 1, paddingHorizontal: 24 },

  back: { marginTop: 8, marginBottom: 32 },
  backTxt: { fontSize: 22, color: Colors.t1 },

  title: { fontSize: 28, fontWeight: '700', color: Colors.t1, marginBottom: 10 },
  subtitle: { fontSize: 15, color: Colors.t2, lineHeight: 22, marginBottom: 28 },
  email: { fontWeight: '600', color: Colors.t1 },

  errorBanner: {
    backgroundColor: '#FEE2E2', borderRadius: Radius.sm,
    padding: 12, marginBottom: 16,
  },
  errorTxt: { fontSize: 13, color: '#DC2626' },
  infoBanner: {
    backgroundColor: '#DCFCE7', borderRadius: Radius.sm,
    padding: 12, marginBottom: 16,
  },
  infoTxt: { fontSize: 13, color: '#16A34A' },

  input: {
    backgroundColor: '#F8F8F8', borderRadius: Radius.md,
    borderWidth: 1.5, borderColor: '#EBEBEB',
    paddingVertical: 14, marginBottom: 24,
    fontSize: 28, fontWeight: '700', letterSpacing: 8,
    textAlign: 'center', color: Colors.t1,
  },

  primaryBtn: {
    backgroundColor: Colors.accent, borderRadius: Radius.lg,
    paddingVertical: 16, alignItems: 'center',
  },
  primaryBtnTxt: { fontSize: 16, fontWeight: '600', color: Colors.white },

  resend: { alignSelf: 'center', marginTop: 20 },
  resendTxt: { fontSize: 13, fontWeight: '500', color: Colors.accent },
  resendTxtDisabled: { color: Colors.t3 },
});
