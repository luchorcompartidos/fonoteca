// Configuración de Firebase para Fonoteca.
// Usa el mismo proyecto que ANote..., Planillas y LISTAS: notas-pro-2026 (mismas cuentas de usuario).
// Por ahora reutiliza la app web registrada de ANote... (estos valores NO son secretos: identifican
// el proyecto; la seguridad real la dan las reglas de Firestore, que viven en el repo notas).
// Opcional: registrar una app web propia "Fonoteca" en Firebase y cambiar solo appId.

export const firebaseConfig = {
  apiKey: "AIzaSyBEOAGVmxdy64_aASuTpVK7Ho03ygv5lhk",
  authDomain: "notas-pro-2026.firebaseapp.com",
  projectId: "notas-pro-2026",
  storageBucket: "notas-pro-2026.firebasestorage.app",
  messagingSenderId: "954988997127",
  appId: "1:954988997127:web:342185b1d98fb9eaa0d8a2",
};
