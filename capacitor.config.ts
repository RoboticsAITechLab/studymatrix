import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.studymatrix.app',
  appName: 'StudyMatrix',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  }
};

export default config;
