// ضع إعدادات تطبيق Firebase الخاص بهذه اللعبة هنا.
// لا تضع كلمات مرور أو مفاتيح خدمة خاصة. إعدادات Web App العادية فقط.
export const firebaseConfig = {
  apiKey: "ضع_apiKey_هنا",
  authDomain: "ضع_authDomain_هنا",
  databaseURL: "ضع_databaseURL_هنا",
  projectId: "ضع_projectId_هنا",
  storageBucket: "ضع_storageBucket_هنا",
  messagingSenderId: "ضع_messagingSenderId_هنا",
  appId: "ضع_appId_هنا"
};
export const firebaseReady = !Object.values(firebaseConfig).some(v => String(v).startsWith("ضع_"));