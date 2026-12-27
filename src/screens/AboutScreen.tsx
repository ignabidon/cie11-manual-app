import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  AppPalette,
  CONTENT_MAX_WIDTH,
  FONT_KEYS,
  FONT_MULTIPLIERS,
  RADII,
  SPACING,
  TOUCH_TARGET_MIN,
} from '../theme';

interface AboutScreenProps {
  palette: AppPalette;
  onBack?: () => void;
}

const LINKS = [
  { label: 'Política de privacidad', url: 'https://ignabidon.github.io/cie11-manual-app/privacidad.html' },
  { label: 'CIE-11 en el sitio de la OMS', url: 'https://icd.who.int/browse/2026-01/mms/es' },
  { label: 'Licencia de la CIE-11 (CC BY-ND 3.0 IGO)', url: 'https://icd.who.int/en/docs/ICD11-license.pdf' },
];

const SECTIONS = [
  {
    title: 'Contenido',
    body: 'CIE-11 para estadísticas de mortalidad y morbilidad (MMS), versión 2026-01 en español, incluida completa en la app. Funciona sin conexión.',
  },
  {
    title: 'Fuente y licencia',
    body: 'Clasificación Internacional de Enfermedades, 11.ª revisión (CIE-11), Organización Mundial de la Salud (OMS), 2026. Licencia CC BY-ND 3.0 IGO. Los códigos, títulos y descripciones se muestran sin modificar. Algunas entradas todavía no tienen traducción oficial y figuran en inglés.',
  },
  {
    title: 'Agregados de la app',
    body: 'Los nombres cortos de los capítulos, los acentos de color por capítulo, los nombres de los ejes de postcoordinación y la búsqueda por siglas, sinónimos y expresiones de uso común («miedo a volar») son propios de esta app, no de la OMS. Ayudan a encontrar un código; no sugieren un diagnóstico.',
  },
  {
    title: 'Privacidad',
    body: 'La app no tiene cuentas, publicidad ni estadísticas de uso, y no envía sus búsquedas ni sus guardados a nadie. Los códigos guardados y las últimas 20 consultas quedan solo en este dispositivo. Puede borrar el historial en «Guardados».',
  },
  {
    title: 'Autoría y créditos',
    body: 'Idea, desarrollo y curaduría de la aplicación: Psi. Ignacio Lasarte.',
  },
];

export const AboutScreen: React.FC<AboutScreenProps> = ({ palette, onBack }) => (
  <ScrollView
    style={[styles.container, { backgroundColor: palette.background }]}
    contentContainerStyle={styles.scrollContent}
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
        Acerca de y licencia
      </Text>

      {SECTIONS.map((section) => (
        <View
          key={section.title}
          style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}
        >
          <Text
            style={[styles.title, { color: palette.textPrimary }]}
            maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
          >
            {section.title}
          </Text>
          <Text
            style={[styles.body, { color: palette.textSecondary }]}
            maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
          >
            {section.body}
          </Text>
        </View>
      ))}

      {/* Aviso destacado con color reservado ámbar */}
      <View
        style={[
          styles.noticeCard,
          { backgroundColor: palette.warningBg, borderColor: palette.warningBorder },
        ]}
      >
        <View style={styles.noticeHeader}>
          <Ionicons name="shield-checkmark-outline" size={19} color={palette.warningText} />
          <Text
            style={[styles.title, { color: palette.warningText }]}
            maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
          >
            Aviso médico y de independencia
          </Text>
        </View>
        <Text
          style={[styles.body, { color: palette.warningText }]}
          maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
        >
          Esta app no es un producto médico: no diagnostica, trata, cura ni previene enfermedades. Es una herramienta de consulta y no reemplaza el criterio profesional. Ante un problema de salud, consulte a un profesional.
        </Text>
        <Text
          style={[styles.body, { color: palette.warningText }]}
          maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
        >
          Es independiente: la OMS no la avala ni la revisó. Verifique los códigos en el sitio de la OMS antes de un uso oficial.
        </Text>
      </View>

      {/* Privacidad y enlaces oficiales OMS (>= 48 dp) */}
      <View style={styles.linksGroup}>
        {LINKS.map((link) => (
          <Pressable
            key={link.url}
            onPress={() => Linking.openURL(link.url)}
            accessibilityRole="link"
            style={({ pressed }) => [
              styles.linkBtn,
              {
                backgroundColor: pressed ? palette.primarySoft : palette.surface,
                borderColor: palette.borderStrong,
              },
            ]}
          >
            <Text
              style={[styles.linkText, { color: palette.primary }]}
              maxFontSizeMultiplier={FONT_MULTIPLIERS.body}
            >
              {link.label}
            </Text>
            <Ionicons name="open-outline" size={18} color={palette.primary} />
          </Pressable>
        ))}
      </View>

      <Text
        style={[styles.credits, { color: palette.textMuted }]}
        maxFontSizeMultiplier={FONT_MULTIPLIERS.badge}
      >
        Dirección artística original «Taller de luz» · Tipografías empaquetadas sin conexión: Atkinson Hyperlegible, IBM Plex Mono y Fraunces.
      </Text>
    </View>
  </ScrollView>
);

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
    gap: SPACING.xs + 2,
  },
  noticeCard: {
    borderRadius: RADII.lg,
    borderWidth: 1,
    padding: SPACING.lg,
    gap: SPACING.xs + 2,
  },
  noticeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  title: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 15,
  },
  body: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 15,
    lineHeight: 22,
  },
  linksGroup: {
    gap: SPACING.sm,
  },
  linkBtn: {
    minHeight: TOUCH_TARGET_MIN,
    borderRadius: RADII.md,
    borderWidth: 1,
    paddingHorizontal: SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.sm,
  },
  linkText: {
    fontFamily: FONT_KEYS.sansBold,
    fontWeight: 'normal',
    fontSize: 14,
    flex: 1,
  },
  credits: {
    fontFamily: FONT_KEYS.sans,
    fontWeight: 'normal',
    fontSize: 12,
    lineHeight: 18,
    paddingHorizontal: SPACING.xs,
  },
});
