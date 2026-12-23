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
import { AppPalette } from '../theme/colors';
import { DataSourceMode, WHOApiCredentials } from '../types/icd11';

interface ApiSettingsScreenProps {
  palette: AppPalette;
  config: WHOApiCredentials;
  onSaveConfig: (next: WHOApiCredentials) => void;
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
}) => {
  const [draft, setDraft] = useState<WHOApiCredentials>(config);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [testing, setTesting] = useState(false);

  const configured = isWhoApiConfigured(draft);

  const handleSave = () => {
    onSaveConfig(draft);
    setStatusMessage('Configuración guardada correctamente en el dispositivo.');
  };

  const handleTestConnection = async () => {
    onSaveConfig(draft);
    if (!isWhoApiConfigured(draft)) {
      setStatusMessage(
        'Ingrese un Client ID + Client Secret de icd.who.int/icdapi o una URL de proxy para probar la API en vivo.'
      );
      return;
    }
    setTesting(true);
    setStatusMessage('Verificando conexión con OMS ICD-11 REST API v2...');
    try {
      const sample = await searchWhoIcd11Mms('diabetes', draft);
      setStatusMessage(
        `Conexión exitosa con OMS CIE-11 (${sample.length} entidades recibidas en prueba de búsqueda).`
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo conectar';
      setStatusMessage(`No se pudo completar la prueba en vivo: ${msg}`);
    } finally {
      setTesting(false);
    }
  };

  return (
    <ScrollView
      style={[styles.container, { backgroundColor: palette.background }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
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
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardTitle, { color: palette.textPrimary }]}>
              {configured
                ? 'Modo híbrido con API OMS configurada'
                : 'Catálogo offline activo (API OMS opcional)'}
            </Text>
            <Text style={[styles.cardDesc, { color: palette.textSecondary }]}>
              Los 28 capítulos oficiales, diagnósticos base y postcoordinación funcionan sin internet. Al añadir sus credenciales gratuitas de la OMS se habilita la consulta de las +17.000 categorías diagnósticas completas.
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
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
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
            >
              <View style={styles.modeHeader}>
                <Text
                  style={{
                    color: active ? palette.primary : palette.textPrimary,
                    fontSize: 14,
                    fontWeight: '700',
                  }}
                >
                  {m.title}
                </Text>
                <Ionicons
                  name={active ? 'radio-button-on' : 'radio-button-off'}
                  size={18}
                  color={active ? palette.primary : palette.textMuted}
                />
              </View>
              <Text style={[styles.modeDesc, { color: palette.textSecondary }]}>{m.desc}</Text>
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
        <Text style={[styles.sectionTitle, { color: palette.textPrimary }]}>
          Credenciales oficiales OMS (ICD-11 REST API v2)
        </Text>
        <Text style={[styles.cardDesc, { color: palette.textMuted }]}>
          Obtenga gratuitamente un Client ID y Client Secret registrándose en https://icd.who.int/icdapi o conecte un contenedor local oficial ICD-API Docker / Proxy HTTPS.
        </Text>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: palette.textSecondary }]}>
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
                borderColor: palette.border,
                color: palette.textPrimary,
              },
            ]}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: palette.textSecondary }]}>
            URL de Proxy / Contenedor ICD-API (opcional, recomendado para Web)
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
                borderColor: palette.border,
                color: palette.textPrimary,
              },
            ]}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: palette.textSecondary }]}>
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
                borderColor: palette.border,
                color: palette.textPrimary,
              },
            ]}
          />
        </View>

        <View style={styles.fieldGroup}>
          <Text style={[styles.label, { color: palette.textSecondary }]}>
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
                borderColor: palette.border,
                color: palette.textPrimary,
              },
            ]}
          />
        </View>

        <View style={styles.buttonRow}>
          <Pressable
            onPress={handleSave}
            style={[styles.primaryBtn, { backgroundColor: palette.primary }]}
          >
            <Text style={[styles.primaryBtnText, { color: palette.primaryOn }]}>
              Guardar ajustes
            </Text>
          </Pressable>

          <Pressable
            onPress={handleTestConnection}
            disabled={testing}
            style={[
              styles.secondaryBtn,
              { backgroundColor: palette.surfaceMuted, borderColor: palette.border },
            ]}
          >
            <Text style={[styles.secondaryBtnText, { color: palette.textPrimary }]}>
              {testing ? 'Probando...' : 'Probar API OMS'}
            </Text>
          </Pressable>
        </View>

        {statusMessage && (
          <View style={[styles.feedbackBox, { backgroundColor: palette.surfaceMuted }]}>
            <Text style={[styles.feedbackText, { color: palette.textPrimary }]}>
              {statusMessage}
            </Text>
          </View>
        )}
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
    paddingBottom: 36,
    gap: 14,
  },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '800',
    marginBottom: 4,
  },
  cardDesc: {
    fontSize: 13,
    lineHeight: 19,
  },
  sectionTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  modeOption: {
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    gap: 4,
  },
  modeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modeDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  fieldGroup: {
    gap: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 14,
  },
  buttonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginTop: 4,
  },
  primaryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 10,
  },
  primaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  secondaryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 11,
    borderRadius: 10,
    borderWidth: 1,
  },
  secondaryBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  feedbackBox: {
    padding: 12,
    borderRadius: 10,
  },
  feedbackText: {
    fontSize: 13,
    lineHeight: 18,
  },
});
