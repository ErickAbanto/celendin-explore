import React, { useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ApiError, authApi } from '../../services/api';
import type { ThemeColors } from '../../types/models';

type RecoveryStep = 'request' | 'verify' | 'reset';

export interface AdminRecoveryFlowProps {
  initialEmail: string;
  colors: ThemeColors;
  onCancel: () => void;
  onRecovered: (loginEmail: string, successMessage: string) => void;
}

export default function AdminRecoveryFlow({
  initialEmail,
  colors,
  onCancel,
  onRecovered,
}: AdminRecoveryFlowProps) {
  const [step, setStep] = useState<RecoveryStep>('request');
  const [email, setEmail] = useState(initialEmail.trim());
  const [code, setCode] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');

  const handleRequestCode = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setErrorMsg('Ingresa el correo autorizado de recuperación.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await authApi.forgotPassword({ email: cleanEmail });
      setEmail(cleanEmail);
      setCode('');
      setInfoMsg(res.message);
      setStep('verify');
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.message
          : 'No se pudo conectar con el servidor.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    const cleanCode = code.replace(/\D/g, '').trim();
    if (cleanCode.length !== 6) {
      setErrorMsg('Ingresa el código numérico de 6 dígitos.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await authApi.verifyResetCode({
        email: email.trim().toLowerCase(),
        code: cleanCode,
      });
      setResetToken(res.resetToken);
      setInfoMsg(res.message);
      setStep('reset');
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.message
          : 'No se pudo verificar el código.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (newPassword.length < 12) {
      setErrorMsg('La nueva contraseña debe tener al menos 12 caracteres.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Las contraseñas no coinciden.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await authApi.resetPassword({
        email: email.trim().toLowerCase(),
        resetToken,
        newPassword,
      });
      onRecovered(res.loginEmail, res.message);
    } catch (err) {
      setErrorMsg(
        err instanceof ApiError
          ? err.message
          : 'No se pudo actualizar la contraseña.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={styles.iconCircle}>
        <Ionicons
          name={
            step === 'request'
              ? 'mail-unread-outline'
              : step === 'verify'
              ? 'keypad-outline'
              : 'key-outline'
          }
          size={26}
          color="#0F5C41"
        />
      </View>

      <Text style={[styles.title, { color: colors.text }]}>
        {step === 'request'
          ? 'Recuperar Contraseña'
          : step === 'verify'
          ? 'Ingresa tu Código'
          : 'Nueva Contraseña'}
      </Text>

      <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
        {step === 'request'
          ? 'Ingresa únicamente el correo autorizado del propietario para recibir un código de 6 dígitos.'
          : step === 'verify'
          ? infoMsg || `Introduce el código enviado a ${email}.`
          : 'Crea una contraseña segura (mín. 12 caracteres con mayúscula, minúscula, número y símbolo).'}
      </Text>

      {step === 'request' && (
        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Correo electrónico autorizado
          </Text>
          <View
            style={[
              styles.inputRow,
              { backgroundColor: colors.cardAlt, borderColor: colors.border },
            ]}
          >
            <Ionicons
              name="mail-outline"
              size={18}
              color={colors.textSecondary}
            />
            <TextInput
              style={[styles.input, { color: colors.text }]}
              value={email}
              onChangeText={(val) => {
                setErrorMsg('');
                setEmail(val);
              }}
              placeholder="tu-correo@gmail.com"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              editable={!loading}
              onSubmitEditing={() => {
                void handleRequestCode();
              }}
            />
          </View>
        </View>
      )}

      {step === 'verify' && (
        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Código de verificación (6 dígitos)
          </Text>
          <View
            style={[
              styles.inputRow,
              { backgroundColor: colors.cardAlt, borderColor: colors.border },
            ]}
          >
            <Ionicons
              name="shield-half-outline"
              size={18}
              color={colors.textSecondary}
            />
            <TextInput
              style={[styles.codeInput, { color: colors.text }]}
              value={code}
              onChangeText={(val) => {
                setErrorMsg('');
                setCode(val.replace(/\D/g, '').slice(0, 6));
              }}
              placeholder="000000"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              maxLength={6}
              editable={!loading}
              onSubmitEditing={() => {
                void handleVerifyCode();
              }}
            />
          </View>

          <View style={styles.inlineLinksRow}>
            <Pressable
              disabled={loading}
              onPress={() => {
                setErrorMsg('');
                setStep('request');
              }}
            >
              <Text style={[styles.linkText, { color: colors.textSecondary }]}>
                Cambiar correo
              </Text>
            </Pressable>
            <Pressable
              disabled={loading}
              onPress={() => {
                void handleRequestCode();
              }}
            >
              <Text style={[styles.linkText, { color: colors.primaryLight }]}>
                Reenviar código
              </Text>
            </Pressable>
          </View>
        </View>
      )}

      {step === 'reset' && (
        <>
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Nueva contraseña administrativa
            </Text>
            <View
              style={[
                styles.inputRow,
                { backgroundColor: colors.cardAlt, borderColor: colors.border },
              ]}
            >
              <Ionicons
                name="lock-closed-outline"
                size={18}
                color={colors.textSecondary}
              />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                value={newPassword}
                onChangeText={(val) => {
                  setErrorMsg('');
                  setNewPassword(val);
                }}
                placeholder="Mín. 12 caracteres, A-z, 0-9, #!"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showNewPassword}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
              />
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => setShowNewPassword((p) => !p)}
                hitSlop={10}
                disabled={loading}
              >
                <Ionicons
                  name={showNewPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Confirmar nueva contraseña
            </Text>
            <View
              style={[
                styles.inputRow,
                { backgroundColor: colors.cardAlt, borderColor: colors.border },
              ]}
            >
              <Ionicons
                name="checkmark-done-outline"
                size={18}
                color={colors.textSecondary}
              />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                value={confirmPassword}
                onChangeText={(val) => {
                  setErrorMsg('');
                  setConfirmPassword(val);
                }}
                placeholder="Repite la nueva contraseña"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showNewPassword}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
                onSubmitEditing={() => {
                  void handleResetPassword();
                }}
              />
            </View>
          </View>
        </>
      )}

      {!!errorMsg && (
        <View style={styles.errorBox}>
          <Ionicons name="alert-circle" size={16} color="#DC2626" />
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      )}

      <Pressable
        style={[styles.submitBtn, loading && { opacity: 0.7 }]}
        disabled={loading}
        onPress={() => {
          if (step === 'request') void handleRequestCode();
          else if (step === 'verify') void handleVerifyCode();
          else void handleResetPassword();
        }}
      >
        {loading ? (
          <ActivityIndicator size="small" color="#FFFFFF" />
        ) : (
          <Ionicons
            name={
              step === 'request'
                ? 'paper-plane-outline'
                : step === 'verify'
                ? 'checkmark-circle-outline'
                : 'save-outline'
            }
            size={18}
            color="#FFFFFF"
          />
        )}
        <Text style={styles.submitText}>
          {loading
            ? 'Procesando...'
            : step === 'request'
            ? 'Enviar Código'
            : step === 'verify'
            ? 'Verificar Código'
            : 'Cambiar Contraseña'}
        </Text>
      </Pressable>

      <Pressable
        style={styles.backLoginBtn}
        disabled={loading}
        onPress={onCancel}
      >
        <Ionicons name="arrow-back" size={15} color={colors.textSecondary} />
        <Text style={[styles.backLoginText, { color: colors.textSecondary }]}>
          Volver a Iniciar Sesión
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '100%',
    maxWidth: 400,
    borderRadius: 24,
    borderWidth: 1,
    padding: 22,
    alignItems: 'center',
  },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#E8F4EF',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: { fontSize: 18, fontWeight: '900' },
  subtitle: {
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 4,
    marginBottom: 18,
    textAlign: 'center',
    lineHeight: 18,
  },
  fieldGroup: { width: '100%', marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 48,
  },
  input: { flex: 1, fontSize: 14, fontWeight: '600' },
  codeInput: {
    flex: 1,
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: 6,
  },
  inlineLinksRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  linkText: { fontSize: 12, fontWeight: '800' },
  errorBox: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FEF2F2',
    borderColor: '#FECACA',
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 9,
    marginTop: 4,
    marginBottom: 8,
  },
  errorText: { flex: 1, color: '#B91C1C', fontSize: 12.5, fontWeight: '700' },
  submitBtn: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#0F5C41',
    borderRadius: 14,
    paddingVertical: 14,
    marginTop: 8,
  },
  submitText: { color: '#FFFFFF', fontSize: 14.5, fontWeight: '800' },
  backLoginBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
    paddingVertical: 4,
  },
  backLoginText: { fontSize: 12.5, fontWeight: '700' },
});
