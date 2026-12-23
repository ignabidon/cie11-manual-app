import React, { useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { isWhoApiConfigured, searchWhoIcd11Mms } from '../services/whoIcd11Api';
import {
  AppPalette,
  CONTENT_MAX_WIDTH,
  FONT_KEYS,
  FONT_MULTIPLIERS,
  RADII,
  SPACING,
  TOUCH_TARGET_MIN,
} from '../theme';
import { DataSourceMode, WHOApiCredentials } from '../types/icd11';

interface ApiSettingsScreenProps {
  palette: AppPalette;
  config: WHOApiCredentials;
  onSaveConfig: (next: WHOApiCredentials) => void;
  onBack?: () => void;
}

const MODES: Array<{ value: DataSourceMode; title: string; desc: string }> = [
  {
    value: 'hybrid',
    title: 'Híbrido (Recomendado)',
    desc: 'Combina al instante el catálogo local en español con la API oficial de la OMS cuando está configurada.',
  },
  {
    value: 'offline',
    title: '100 % Offline',
    desc: 'Usa únicamente la base clínica local y la caché guardada en el dispositivo, sin tráfico de red.',
  },
  {
    value: 'who-api',
    title: 'OMS API en vivo',
    desc: 'Consulta directamente el árbol completo MMS de la Organización Mundial de la Salud.',
  },
];

export const ApiSettingsScreen: React.FC<ApiSettingsScreenProps> = ({
  palette,
  config,
  onSaveConfig,
  onBack,
}) => {
  const [draft, setDraft] = useState<WHOApiCredentials>(config);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [statusKind, setStatusKind] = useState<'info' | 'success' | 'error'>('info');
  const [testing, setTesting] = useState(false);

  const configured = isWhoApiConfigured(draft);

  const handleSave = () => {
    onSaveConfig(draft);
    setStatusKind('success');
    setStatusMessage('Configuración guardada correctamente en el dispositivo.');
  };

  const handleTestConnection = async () => {
    onSaveConfig(draft);
    if (!isWhoApiConfigured(draft)) {
      setStatusKind('info');
      setStatusMessage(
        'Ingrese un Client ID + Client Secret de icd.who.int/icdapi o una URL de proxy para probar la API en vivo.'
      );
      return;
    }
    setTesting(true);
    setStatusKind('info');
    setStatusMessage('Verificando conexión con OMS ICD-11 REST API v2...');
    try {
      const sample = await searchWhoIcd11Mms('diabetes', draft);
      setStatusKind('success');
      setStatusMessage(
        `Conexión exitosa con OMS CIE-11 (${sample.length} entidades recibidas en prueba de búsqueda).`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo conectar';
      setStatusKind('error');
      setStatusMessage(`No se pudo completar la prueba en vivo: ${msg}`);
    } finally {
      setTesting(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.background }]}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.inner}>
        {onBack && (
          <Pressable
            onPress={onBack}
            style={({ pressed }) => [
              styles.backBtn,
              { backgroundColor: pressed ? palette.surfaceMuted : 'transparent' },
            ]}
            accessibilityRole="button"
            accessibilityLabel="Volver a la pantalla anterior"
          >
            <Ionicons name="arrow-back" size={20} color={palette.primary} />
            <Text
              style={[styles.backBtnText, { color: palette.primary }]}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
            >
              Volver
            </Text>
          </Pressable>
        )}

        <Text
          style={[styles.pageTitle, { color: palette.textPrimary }]}
          maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
        >
          Ajustes y Acerca de
        </Text>

        {/* Estado actual */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.statusRow}>
            <Ionicons
              name={configured ? 'cloud-done-outline' : 'phone-portrait-outline'}
              size={22}
              color={configured ? palette.accentTeal : palette.primary}
            />
            <View style={{ flex: 1, gap: 4 }}>
              <Text
                style={[styles.cardTitle, { color: palette.textPrimary }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
              >
                {configured
                  ? 'Modo híbrido con API OMS configurada'
                  : 'Catálogo offline activo (API OMS opcional)'}
              </Text>
              <Text
                style={[styles.cardDesc, { color: palette.textSecondary }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
              >
                Los 28 capítulos oficiales, diagnósticos base y postcoordinación funcionan sin internet. Al añadir credenciales gratuitas de la OMS se habilita la consulta del árbol completo.
              </Text>
            </View>
          </View>
        </View>

        {/* Selector de modo */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text
            style={[styles.sectionTitle, { color: palette.textPrimary }]}
            maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
          >
            Modo de fuente de datos
          </Text>
          {MODES.map((m) => {
            const active = draft.mode === m.value;
            return (
              <Pressable
                key={m.value}
                onPress={() => setDraft((prev) => ({ ...prev, mode: m.value }))}
                style={[
                  styles.modeOption,
                  {
                    backgroundColor: active ? palette.primarySoft : palette.surfaceMuted,
                    borderColor: active ? palette.primary : palette.border,
                  },
                ]}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
              >
                <View style={styles.modeHeader}>
                  <Text
                    style={[
                      styles.modeTitle,
                      { color: active ? palette.primary : palette.textPrimary },
                    ]}
                    maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                  >
                    {m.title}
                  </Text>
                  <Ionicons
                    name={active ? 'radio-button-on' : 'radio-button-off'}
                    size={20}
                    color={active ? palette.primary : palette.textMuted}
                  />
                </View>
                <Text
                  style={[styles.modeDesc, { color: palette.textSecondary }]}
                  maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
                >
                  {m.desc}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {/* Credenciales OMS ICD-11 API v2 */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <Text
            style={[styles.sectionTitle, { color: palette.textPrimary }]}
            maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
          >
            Credenciales OMS (ICD-11 REST API v2)
          </Text>
          <Text
            style={[styles.cardDesc, { color: palette.textMuted }]}
            maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
          >
            Obtenga gratuitamente un Client ID y Client Secret en https://icd.who.int/icdapi o conecte un proxy HTTPS propio / contenedor ICD-API Docker.
          </Text>

          <View style={styles.fieldGroup}>
            <Text
              style={[styles.label, { color: palette.textSecondary }]}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
            >
              Versión MMS Release ID
            </Text>
            <TextInput
              value={draft.releaseId}
              onChangeText={(v) => setDraft((p) => ({ ...p, releaseId: v }))}
              placeholder="2025-01"
              placeholderTextColor={palette.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: palette.surfaceMuted,
                  borderColor: palette.borderStrong,
                  color: palette.textPrimary,
                },
              ]}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text
              style={[styles.label, { color: palette.textSecondary }]}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
            >
              URL de Proxy / Contenedor ICD-API (opcional)
            </Text>
            <TextInput
              value={draft.proxyBaseUrl}
              onChangeText={(v) => setDraft((p) => ({ ...p, proxyBaseUrl: v }))}
              placeholder="https://mi-proxy-cie11.ejemplo.org"
              placeholderTextColor={palette.textMuted}
              autoCapitalize="none"
              style={[
                styles.input,
                {
                  backgroundColor: palette.surfaceMuted,
                  borderColor: palette.borderStrong,
                  color: palette.textPrimary,
                },
              ]}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text
              style={[styles.label, { color: palette.textSecondary }]}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
            >
              WHO Client ID (Android / iOS nativo)
            </Text>
            <TextInput
              value={draft.clientId}
              onChangeText={(v) => setDraft((p) => ({ ...p, clientId: v }))}
              placeholder="Pegue su Client ID de icd.who.int"
              placeholderTextColor={palette.textMuted}
              autoCapitalize="none"
              style={[
                styles.input,
                {
                  backgroundColor: palette.surfaceMuted,
                  borderColor: palette.borderStrong,
                  color: palette.textPrimary,
                },
              ]}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text
              style={[styles.label, { color: palette.textSecondary }]}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
            >
              WHO Client Secret
            </Text>
            <TextInput
              value={draft.clientSecret}
              onChangeText={(v) => setDraft((p) => ({ ...p, clientSecret: v }))}
              placeholder="Pegue su Client Secret"
              placeholderTextColor={palette.textMuted}
              secureTextEntry
              autoCapitalize="none"
              style={[
                styles.input,
                {
                  backgroundColor: palette.surfaceMuted,
                  borderColor: palette.borderStrong,
                  color: palette.textPrimary,
                },
              ]}
            />
          </View>

          <View style={styles.buttonRow}>
            <Pressable
              onPress={handleSave}
              style={[styles.primaryBtn, { backgroundColor: palette.primary }]}
              accessibilityRole="button"
              accessibilityLabel="Guardar ajustes de la API de la OMS"
            >
              <Text
                style={[styles.primaryBtnText, { color: palette.primaryOn }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
              >
                Guardar ajustes
              </Text>
            </Pressable>

            <Pressable
              onPress={handleTestConnection}
              disabled={testing}
              style={[
                styles.secondaryBtn,
                { backgroundColor: palette.surfaceMuted, borderColor: palette.borderStrong },
              ]}
              accessibilityRole="button"
              accessibilityLabel="Probar conexión con API OMS"
            >
              <Text
                style={[styles.secondaryBtnText, { color: palette.textPrimary }]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
              >
                {testing ? 'Probando...' : 'Probar API OMS'}
              </Text>
            </Pressable>
          </View>

          {statusMessage && (
            <View
              style={[
                styles.feedbackBox,
                {
                  backgroundColor:
                    statusKind === 'error'
                      ? palette.dangerBg
                      : statusKind === 'success'
                        ? palette.successBg
                        : palette.surfaceMuted,
                  borderColor:
                    statusKind === 'error'
                      ? palette.dangerBorder
                      : statusKind === 'success'
                        ? palette.successBorder
                        : palette.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.feedbackText,
                  {
                    color:
                      statusKind === 'error'
                        ? palette.dangerText
                        : statusKind === 'success'
                          ? palette.successText
                          : palette.textPrimary,
                  },
                ]}
                maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
              >
                {statusMessage}
              </Text>
            </View>
          )}
        </View>

        {/* Acerca de, atribución y avisos legales (sin logo OMS) */}
        <View
          style={[
            styles.card,
            { backgroundColor: palette.surface, borderColor: palette.border },
          ]}
        >
          <View style={styles.statusRow}>
            <Ionicons name="shield-checkmark-outline" size={20} color={palette.textPrimary} />
            <Text
              style={[styles.sectionTitle, { color: palette.textPrimary }]}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
            >
              Acerca de, atribución y avisos legales
            </Text>
          </View>

          <Text
            style={[styles.cardDesc, { color: palette.textSecondary }]}
            maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
          >
            La Clasificación Internacional de Enfermedades, 11.ª revisión (CIE-11), es propiedad intelectual de la Organización Mundial de la Salud (© OMS) y se publica bajo licencia Creative Commons Attribution-NoDerivs 3.0 IGO (CC BY-ND 3.0 IGO).
          </Text>

          <View
            style={[
              styles.noticeBox,
              { backgroundColor: palette.warningBg, borderColor: palette.warningBorder },
            ]}
          >
            <Text
              style={[styles.noticeTitle, { color: palette.warningText }]}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
            >
              Aviso de independencia y uso clínico
            </Text>
            <Text
              style={[styles.noticeBody, { color: palette.warningText }]}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
            >
              Esta aplicación es un proyecto independiente y no está afiliada, respaldada ni patrocinada por la Organización Mundial de la Salud. El catálogo local sin conexión es una muestra representativa para consulta rápida; valide siempre los códigos, definiciones y exclusiones contra la publicación oficial vigente de la CIE-11 antes de cualquier uso clínico o estadístico.
            </Text>
          </View>

          <Text
            style={[styles.metaLine, { color: palette.textMuted }]}
            maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
          >
            Colección visual original «Taller de luz» · Tipografías offline: Atkinson Hyperlegible, IBM Plex Mono y Fraunces.
          </Text>
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    padding: SPACING.lg,
    paddingBottom: SPACING.xxxl + 8,
    alignItems: 'center',
  },
  inner: {
    width: '100%',
    maxWidth: CONTENT_MAX_WIDTH,
    gap: SPACING.md,
  },
  backBtn: {
    minHeight: TOUCH_TARGET_MIN,
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.sm,
    marginLeft: -SPACING.sm,
    borderRadius: RADII.md,
    gap: SPACING.xs,
  },
  backBtnText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 14,
  },
  pageTitle: {
    fontFamily: FONT_KEYS.display,
    fontWeight: 'normal',
    fontSize: 28,
    lineHeight: 34,
  },
  card: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  cardTitle: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 16,
  },
  cardDesc: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 14,
    lineHeight: 20,
  },
  sectionTitle: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 15,
    flex: 1,
  },
  modeOption: {
    minHeight: 62,
    borderRadius: RADII.md,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.xs,
    justifyContent: 'center',
  },
  modeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  modeTitle: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 14,
  },
  modeDesc: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 13,
    lineHeight: 18,
  },
  fieldGroup: {
    gap: SPACING.xs,
  },
  label: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 12,
  },
  input: {
    minHeight: TOUCH_TARGET_MIN,
    borderWidth: 1,
    borderRadius: RADII.md,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm,
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 14,
  },
  buttonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  primaryBtn: {
    minHeight: TOUCH_TARGET_MIN,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADII.md,
    justifyContent: 'center',
    alignItems: 'center',
  },
  primaryBtnText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 14,
  },
  secondaryBtn: {
    minHeight: TOUCH_TARGET_MIN,
    paddingHorizontal: SPACING.lg,
    borderRadius: RADII.md,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  secondaryBtnText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 14,
  },
  feedbackBox: {
    padding: SPACING.md,
    borderRadius: RADII.md,
    borderWidth: 1,
  },
  feedbackText: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 13,
    lineHeight: 19,
  },
  noticeBox: {
    borderRadius: RADII.md,
    borderWidth: 1,
    padding: SPACING.md,
    gap: SPACING.xs,
  },
  noticeTitle: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 13,
  },
  noticeBody: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 13,
    lineHeight: 19,
  },
  metaLine: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 12,
    lineHeight: 17,
  },
});
