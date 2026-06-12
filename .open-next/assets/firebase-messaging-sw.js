/* Auto-generated — run: npm run generate:sw */
importScripts('https://www.gstatic.com/firebasejs/12.13.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/12.13.0/firebase-messaging-compat.js');

firebase.initializeApp({
  "apiKey": "AIzaSyAkZuIfsP6ZqpZ_hM1k4dbXwsXK_oQuGKg",
  "authDomain": "sahayam-40ed2.firebaseapp.com",
  "projectId": "sahayam-40ed2",
  "storageBucket": "sahayam-40ed2.firebasestorage.app",
  "messagingSenderId": "990859412815",
  "appId": "1:990859412815:web:533f974e9a4f8b3b78b13a"
});

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  const title = payload.notification?.title || 'Sahayam';
  const options = {
    body: payload.notification?.body || '',
    icon: '/favicon.svg',
    data: payload.data || {},
  };
  self.registration.showNotification(title, options);
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url || '/';
  event.waitUntil(clients.openWindow(url));
});
