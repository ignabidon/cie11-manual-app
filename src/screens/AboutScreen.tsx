import React from 'react';
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AppPalette } from '../theme/colors';

interface AboutScreenProps {
  palette: AppPalette;
}

const LINKS = [
  { label: 'CIE-11 en el sitio de la OMS', url: 'https://icd.who.int/browse/2026-01/mms/es' },
  { label: 'Licencia de la CIE-11', url: 'https://icd.who.int/en/docs/ICD11-license.pdf' },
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
    body: 'Los nombres cortos de los capítulos, los nombres de los ejes de postcoordinación y la búsqueda por siglas son propios de esta app, no de la OMS.',
  },
  {
    title: 'Aviso',
    body: 'Esta app es independiente: la OMS no la avala ni la revisó. Es una herramienta de consulta y no reemplaza el criterio profesional. Verifique los códigos en el sitio de la OMS antes de un uso oficial.',
  },
];

export const AboutScreen: React.FC<AboutScreenProps> = ({ palette }) => (
  <ScrollView
    style={{ backgroundColor: palette.background }}
    contentContainerStyle={styles.content}
  >
    {SECTIONS.map((section) => (
      <View
        key={section.title}
        style={[styles.card, { backgroundColor: palette.surface, borderColor: palette.border }]}
      >
        <Text style={[styles.title, { color: palette.textPrimary }]}>{section.title}</Text>
        <Text style={[styles.body, { color: palette.textSecondary }]}>{section.body}</Text>
      </View>
    ))}
    {LINKS.map((link) => (
      <Pressable
        key={link.url}
        onPress={() => Linking.openURL(link.url)}
        accessibilityRole="link"
        style={styles.link}
      >
        <Text style={[styles.linkText, { color: palette.primary }]}>{link.label}</Text>
      </Pressable>
    ))}
  </ScrollView>
);

const styles = StyleSheet.create({
  content: {
    padding: 16,
    paddingBottom: 32,
    gap: 12,
  },
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 16,
    gap: 6,
  },
  title: {
    fontSize: 15,
    fontWeight: '800',
  },
  body: {
    fontSize: 14,
    lineHeight: 21,
  },
  link: {
    paddingVertical: 8,
  },
  linkText: {
    fontSize: 14,
    fontWeight: '700',
  },
});
