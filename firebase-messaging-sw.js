/* 🔔 إشعارات الموبايل (حتى والتطبيق مقفول) — Firebase Cloud Messaging */
importScripts('https://www.gstatic.com/firebasejs/12.9.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/12.9.0/firebase-messaging-compat.js');
firebase.initializeApp({
  apiKey: 'AIzaSyC3GrtUG4kWfGi8IwcCzaE1HJ_FxAmH76Q', authDomain: 'ajdad-products.firebaseapp.com', projectId: 'ajdad-products',
  storageBucket: 'ajdad-products.firebasestorage.app', messagingSenderId: '476262795068', appId: '1:476262795068:web:ddd257ff05ce16db3cc039'
});
firebase.messaging();
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const url = (e.notification.data && (e.notification.data.link || (e.notification.data.FCM_MSG && e.notification.data.FCM_MSG.fcmOptions && e.notification.data.FCM_MSG.fcmOptions.link))) || './';
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(L => { for (const c of L) if ('focus' in c) { c.navigate && c.navigate(url); return c.focus(); } return clients.openWindow(url); }));
});
