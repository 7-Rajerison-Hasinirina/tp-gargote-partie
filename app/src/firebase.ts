// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyDks_ptLTmXxMPgtL011nun4CU8oc8kCMc",
  authDomain: "gargote-4c221.firebaseapp.com",
  projectId: "gargote-4c221",
  storageBucket: "gargote-4c221.firebasestorage.app",
  messagingSenderId: "557099955417",
  appId: "1:557099955417:web:2260b231a09618b635fac8",
  measurementId: "G-PH0XHB9TT3"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);