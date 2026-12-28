import React, { useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { normalizeIsbn } from '@mariposa/shared';

interface IsbnCameraScannerProps {
  onDetected: (isbn: string) => void;
  onClose: () => void;
}

export const IsbnCameraScanner: React.FC<IsbnCameraScannerProps> = ({
  onDetected,
  onClose,
}) => {
  const [permission, requestPermission] = useCameraPermissions();
  const [scanned, setScanned] = useState(false);

  if (!permission) {
    return <View style={styles.center} />;
  }

  if (!permission.granted) {
    return (
      <View style={styles.center}>
        <Text style={styles.message}>
          O Mariposa precisa da câmera para ler o código de barras (ISBN) do livro.
        </Text>
        <TouchableOpacity style={styles.btn} onPress={requestPermission}>
          <Text style={styles.btnText}>Permitir câmera</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
          <Text style={styles.closeText}>Voltar</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.full}>
      <CameraView
        style={StyleSheet.absoluteFillObject}
        barcodeScannerSettings={{ barcodeTypes: ['ean13', 'ean8'] }}
        onBarcodeScanned={({ data }) => {
          if (scanned) return;
          const isbn = normalizeIsbn(data);
          if (isbn) {
            setScanned(true);
            onDetected(isbn);
          }
        }}
      />
      <View style={styles.overlay}>
        <Text style={styles.hint}>Aponte para o código de barras na contracapa</Text>
        <View style={styles.reticle} />
        <TouchableOpacity style={styles.closeBtn} onPress={onClose}>
          <Text style={styles.closeText}>Cancelar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  full: { flex: 1, backgroundColor: '#0F0D14' },
  center: {
    flex: 1,
    backgroundColor: '#0F0D14',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  message: { color: '#F5EFE6', fontSize: 15, textAlign: 'center' },
  btn: { backgroundColor: '#F2A93B', paddingHorizontal: 20, paddingVertical: 12, borderRadius: 999 },
  btnText: { color: '#17120C', fontWeight: '700' },
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 64,
  },
  hint: { color: '#F5EFE6', fontWeight: '600', backgroundColor: 'rgba(15,13,20,0.72)', paddingHorizontal: 14, paddingVertical: 8, borderRadius: 999 },
  reticle: { width: 260, height: 120, borderWidth: 2, borderColor: '#F2A93B', borderRadius: 16 },
  closeBtn: { backgroundColor: 'rgba(24,21,33,0.9)', paddingHorizontal: 24, paddingVertical: 12, borderRadius: 999 },
  closeText: { color: '#F5EFE6', fontWeight: '700' },
});
