import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  SafeAreaView,
} from 'react-native';
import Pdf from 'react-native-pdf';
import ReactNativeBlobUtil from 'react-native-blob-util';
import { useRoute, useNavigation } from '@react-navigation/native';
import type { RouteProp } from '@react-navigation/native';
import { useTheme } from '@contexts/ThemeContext';
import { useToast } from '@contexts/ToastContext';
import { Icons } from '@components/Icons';
import type { StackParamList } from '@navigation/types';

type PdfViewerRouteProp = RouteProp<StackParamList, 'PdfViewer'>;

const sanitizeFileName = (name: string) => {
  const cleaned = (name || 'document').replace(/[^a-zA-Z0-9._-]/g, '_');
  return cleaned.toLowerCase().endsWith('.pdf') ? cleaned : `${cleaned}.pdf`;
};

export async function downloadPdfToDevice(
  url: string,
  fileName: string,
  addToast: (message: string, type?: 'success' | 'error' | 'info') => void
) {
  const safeName = sanitizeFileName(fileName);
  const { dirs } = ReactNativeBlobUtil.fs;
  const targetPath =
    Platform.OS === 'android'
      ? `${dirs.DownloadDir}/${safeName}`
      : `${dirs.DocumentDir}/${safeName}`;

  addToast('Downloading PDF...', 'info');
  if (Platform.OS === 'android') {
    await ReactNativeBlobUtil.config({
      fileCache: true,
      addAndroidDownloads: {
        useDownloadManager: true,
        notification: true,
        title: safeName,
        description: 'Downloading PDF from Civils Adda',
        mime: 'application/pdf',
        mediaScannable: true,
        path: targetPath,
      },
    }).fetch('GET', url);
    addToast(`Saved to Downloads: ${safeName}`, 'success');
  } else {
    await ReactNativeBlobUtil.config({
      fileCache: true,
      path: targetPath,
    }).fetch('GET', url);
    addToast(`PDF saved: ${safeName}`, 'success');
  }
}

const PdfViewerScreen: React.FC = () => {
  const route = useRoute<PdfViewerRouteProp>();
  const navigation = useNavigation();
  const { palette } = useTheme();
  const { addToast } = useToast();

  const { url, title, fileName } = route.params;
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [downloading, setDownloading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const handleDownload = async () => {
    if (downloading) return;
    setDownloading(true);
    try {
      await downloadPdfToDevice(url, fileName || title || 'document.pdf', addToast);
    } catch (err: any) {
      addToast(err?.message || 'Failed to download PDF', 'error');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.background }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: palette.surface, borderBottomColor: palette.border },
        ]}
      >
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={[styles.iconButton, { backgroundColor: palette.background }]}
          activeOpacity={0.7}
        >
          <Icons.ArrowBack size={20} color={palette.text} />
        </TouchableOpacity>

        <View style={styles.titleContainer}>
          <Text style={[styles.title, { color: palette.text }]} numberOfLines={1}>
            {title || 'PDF Document'}
          </Text>
          {totalPages > 0 ? (
            <Text style={[styles.pageInfo, { color: palette.textSecondary }]}>
              Page {page} of {totalPages}
            </Text>
          ) : null}
        </View>

        <TouchableOpacity
          onPress={handleDownload}
          disabled={downloading}
          style={[styles.downloadBtn, { backgroundColor: palette.primary }]}
          activeOpacity={0.75}
        >
          {downloading ? (
            <ActivityIndicator size="small" color="#FFFFFF" />
          ) : (
            <>
              <Icons.Download size={16} color="#FFFFFF" />
              <Text style={styles.downloadText}>Download</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {loadError ? (
        <View style={styles.errorContainer}>
          <Icons.Document size={48} color={palette.textSecondary} />
          <Text style={[styles.errorTitle, { color: palette.text }]}>
            Unable to open PDF
          </Text>
          <Text style={[styles.errorMessage, { color: palette.textSecondary }]}>
            {loadError}
          </Text>
          <View style={styles.errorActions}>
            <TouchableOpacity
              onPress={() => {
                setLoadError(null);
                setReloadKey((k) => k + 1);
              }}
              style={[styles.retryBtn, { backgroundColor: palette.primary }]}
            >
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleDownload}
              style={[styles.retryBtn, { backgroundColor: '#10B981' }]}
            >
              <Text style={styles.retryText}>Download PDF</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <Pdf
          key={reloadKey}
          source={{ uri: url, cache: true }}
          trustAllCerts={false}
          style={styles.pdf}
          renderActivityIndicator={() => (
            <View style={styles.loadingOverlay}>
              <ActivityIndicator size="large" color={palette.primary} />
              <Text style={[styles.loadingText, { color: palette.textSecondary }]}>
                Loading PDF...
              </Text>
            </View>
          )}
          onLoadComplete={(numberOfPages) => {
            setTotalPages(numberOfPages);
          }}
          onPageChanged={(currentPage, numberOfPages) => {
            setPage(currentPage);
            if (numberOfPages) setTotalPages(numberOfPages);
          }}
          onError={(err: any) => {
            setLoadError(err?.message || 'Could not load PDF file');
          }}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    gap: 10,
  },
  iconButton: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  pageInfo: {
    fontSize: 11,
    marginTop: 2,
  },
  downloadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  downloadText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  pdf: {
    flex: 1,
    width: '100%',
  },
  loadingOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  loadingText: {
    fontSize: 13,
    fontWeight: '500',
  },
  errorContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  errorTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  errorMessage: {
    fontSize: 13,
    textAlign: 'center',
  },
  errorActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  retryBtn: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
  },
  retryText: {
    color: '#FFFFFF',
    fontSize: 13,
    fontWeight: '600',
  },
});

export default PdfViewerScreen;
