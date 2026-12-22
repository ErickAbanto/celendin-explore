import React, { type ComponentRef, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AdminRecoveryFlow from './AdminRecoveryFlow';
import { adminPinLockStyles as styles } from './AdminPinLock.styles';
import type { ThemeColors } from '../../types/models';

export interface AdminPinLockProps {
  email: string;
  password: string;
  showPassword: boolean;
  rememberMe: boolean;
  errorMessage: string;
  loading: boolean;
  isForbidden?: boolean;
  colors: ThemeColors;
  onChangeEmail: (value: string) => void;
  onChangePassword: (value: string) => void;
  onToggleShowPassword: () => void;
  onToggleRememberMe: () => void;
  onSubmit: () => void;
}
 
export default function AdminPinLock({
  email,
  password,
  showPassword,
  rememberMe,
  errorMessage,
  loading,
  isForbidden = false,
  colors,
  onChangeEmail,
  onChangePassword,
  onToggleShowPassword,
  onToggleRememberMe,
  onSubmit,
}: AdminPinLockProps) {
  const scrollRef = useRef<ComponentRef<typeof ScrollView> | null>(null);
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [successNotice, setSuccessNotice] = useState('');

  const scrollIntoView = () => {
    setTimeout(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    }, 120);
  };

  return (
    <ScrollView
      ref={scrollRef}
      style={styles.scroll}
      contentContainerStyle={styles.container}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {recoveryOpen ? (
        <AdminRecoveryFlow
          initialEmail={email}
          colors={colors}
          onCancel={() => setRecoveryOpen(false)}
          onRecovered={(loginEmail, message) => {
            onChangeEmail(loginEmail);
            onChangePassword('');
            setSuccessNotice(message);
            setRecoveryOpen(false);
          }}
        />
      ) : (
        <View
          style={[
            styles.card,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          <View
            style={[
              styles.lockIconCircle,
              isForbidden && { backgroundColor: '#FEE2E2' },
            ]}
          >
            <Ionicons
              name={isForbidden ? 'ban-outline' : 'lock-closed'}
              size={26}
              color={isForbidden ? '#DC2626' : '#0F5C41'}
            />
          </View>

          <Text style={[styles.title, { color: colors.text }]}>
            {isForbidden ? 'Acceso Denegado (403)' : 'Acceso de Administrador'}
          </Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            {isForbidden
              ? 'Tu cuenta no cuenta con permisos de administrador.'
              : 'Inicia sesión con tu cuenta administrativa autorizada'}
          </Text>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Correo administrativo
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
                  if (successNotice) setSuccessNotice('');
                  onChangeEmail(val);
                }}
                placeholder="admin@correo.com"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                editable={!loading}
                onFocus={scrollIntoView}
              />
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: colors.textSecondary }]}>
              Contraseña
            </Text>
            <View
              style={[
                styles.inputRow,
                { backgroundColor: colors.cardAlt, borderColor: colors.border },
              ]}
            >
              <Ionicons
                name="key-outline"
                size={18}
                color={colors.textSecondary}
              />
              <TextInput
                style={[styles.input, { color: colors.text }]}
                value={password}
                onChangeText={onChangePassword}
                placeholder="••••••••••••"
                placeholderTextColor={colors.textMuted}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
                onFocus={scrollIntoView}
                onSubmitEditing={onSubmit}
              />
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={onToggleShowPassword}
                hitSlop={10}
                disabled={loading}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={colors.textSecondary}
                />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.optionsRow}>
            <Pressable
              style={styles.rememberRow}
              onPress={onToggleRememberMe}
              disabled={loading}
              hitSlop={8}
            >
              <View
                style={[
                  styles.rememberOuter,
                  {
                    borderColor: rememberMe ? '#0F5C41' : colors.border,
                    backgroundColor: rememberMe ? '#E8F4EF' : 'transparent',
                  },
                ]}
              >
                {rememberMe && <View style={styles.rememberDot} />}
              </View>
              <Text
                style={[styles.rememberText, { color: colors.textSecondary }]}
              >
                Recordarme
              </Text>
            </Pressable>

            <Pressable
              disabled={loading}
              hitSlop={8}
              onPress={() => {
                setSuccessNotice('');
                setRecoveryOpen(true);
              }}
            >
              <Text style={[styles.forgotText, { color: colors.primaryLight }]}>
                ¿Olvidaste tu contraseña?
              </Text>
            </Pressable>
          </View>

          {!!successNotice && (
            <View style={styles.successBox}>
              <Ionicons name="checkmark-circle" size={16} color="#059669" />
              <Text style={styles.successText}>{successNotice}</Text>
            </View>
          )}

          {!!errorMessage && (
            <View style={styles.errorBox}>
              <Ionicons name="alert-circle" size={16} color="#DC2626" />
              <Text style={styles.errorText}>{errorMessage}</Text>
            </View>
          )}

          <Pressable
            style={[styles.submitBtn, loading && { opacity: 0.7 }]}
            onPress={onSubmit}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <Ionicons name="shield-checkmark" size={18} color="#FFFFFF" />
            )}
            <Text style={styles.submitText}>
              {loading ? 'Verificando...' : 'Iniciar Sesión'}
            </Text>
          </Pressable>
        </View>
      )}
    </ScrollView>
  );
}
