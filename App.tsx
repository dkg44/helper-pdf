import React, { useEffect, useState } from 'react';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { Linking, StyleSheet } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { ThemeProvider, useTheme } from './src/context/ThemeContext';
import StandalonePdfReader from './src/screens/PdfViewer';

function resolveIncomingPdfUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  if (trimmed.toLowerCase().startsWith('helperpdf://')) {
    const match = trimmed.match(/[?&](?:uri|url)=([^&]+)/i);
    if (match && match[1]) {
      try {
        return decodeURIComponent(match[1]);
      } catch {
        return match[1];
      }
    }
    return null;
  }

  const lower = trimmed.toLowerCase();
  if (
    lower.startsWith('content://') ||
    lower.startsWith('file://') ||
    lower.startsWith('http://') ||
    lower.startsWith('https://') ||
    lower.endsWith('.pdf')
  ) {
    return trimmed;
  }
  return null;
}

function AppContent() {
  const { theme } = useTheme();
  const [incomingPdf, setIncomingPdf] = useState<{ uri: string; nonce: number } | null>(null);

  useEffect(() => {
    let mounted = true;
    const handleIncomingUrl = (rawUrl: string | null | undefined) => {
      const resolved = resolveIncomingPdfUrl(rawUrl);
      if (!resolved || !mounted) return;
      setIncomingPdf(prev => ({ uri: resolved, nonce: (prev?.nonce ?? 0) + 1 }));
    };

    Linking.getInitialURL()
      .then(handleIncomingUrl)
      .catch(() => {});

    const subscription = Linking.addEventListener('url', (event) => {
      handleIncomingUrl(event?.url);
    });

    return () => {
      mounted = false;
      subscription.remove();
    };
  }, []);

  return (
    <>
      <StatusBar style={theme === 'light' ? 'dark' : 'light'} />
      <StandalonePdfReader
        initialUri={incomingPdf?.uri}
        initialOpenKey={incomingPdf?.nonce}
        onClose={() => {
          // No-op: top-level app, nothing to close to
        }}
      />
    </>
  );
}

export default function App() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <ThemeProvider>
          <AppContent />
        </ThemeProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
});
