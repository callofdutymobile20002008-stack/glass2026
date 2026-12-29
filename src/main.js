import './style.css';
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { getDatabase, ref, onValue } from 'firebase/database';

const firebaseConfig = {
  apiKey: 'AIzaSyCAtsqx4O8TwdtAemSwFZme7OVpevsqbiA',
  authDomain: 'glass-gallery-2026.firebaseapp.com',
  databaseURL: 'https://glass-gallery-2026-default-rtdb.firebaseio.com',
  projectId: 'glass-gallery-2026',
  storageBucket: 'glass-gallery-2026.firebasestorage.app',
  messagingSenderId: '970248365108',
  appId: '1:970248365108:web:d8f28b4e728e82a04a1661'
};
const OWNER_UID = 'RyfUXGgsszTKtd9nRTTpomFsgXF2';
const CLOUD_NAME = 'yjocsv74';
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);
const $ = (id) => document.getElementById(id);
const loginDialog = $('login-dialog');
const uploadDialog = $('upload-dialog');
let currentUser = null;

$('login-open').addEventListener('click', async () => {
  if (currentUser) {
    await signOut(auth);
  } else {
    loginDialog.showModal();
  }
});
$('upload-open').addEventListener('click', () => uploadDialog.showModal());
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => $(b.dataset.close).close()));

onAuthStateChanged(auth, (user) => {
  currentUser = user && user.uid === OWNER_UID ? user : null;
  $('login-open').textContent = currentUser ? 'خروج مدیر' : 'ورود مدیر';
  $('admin-state').textContent = currentUser ? 'مدیر وارد شده است' : 'نمایش عمومی';
  if (user && !currentUser) signOut(auth);
});
$('login-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  $('login-message').textContent = 'در حال ورود…';
  try {
    const credential = await signInWithEmailAndPassword(auth, $('email').value.trim(), $('password').value);
    if (credential.user.uid !== OWNER_UID) {
      await signOut(auth);
      throw new Error('این حساب اجازه مدیریت گالری را ندارد.');
    }
    loginDialog.close();
    $('login-message').textContent = '';
  } catch (error) {
    $('login-message').textContent = error.message || 'ورود انجام نشد.';
  }
});

onValue(ref(db, 'gallery'), (snapshot) => {
  const data = snapshot.val() || {};
  const photos = Object.entries(data).map(([id, value]) => ({ id, ...value })).sort((a,b) => (b.createdAt || 0) - (a.createdAt || 0));
  $('photo-count').textContent = `${new Intl.NumberFormat('fa-IR').format(photos.length)} تصویر`;
  const gallery = $('gallery');
  gallery.replaceChildren();
  if (!photos.length) {
    const empty = document.createElement('div');
    empty.className = 'empty glass';
    empty.textContent = 'هنوز تصویری در گالری قرار نگرفته است.';
    gallery.append(empty);
    return;
  }
  for (const photo of photos) {
    const card = document.createElement('article');
    card.className = 'photo-card glass';
    const img = document.createElement('img');
    img.src = photo.url;
    img.alt = photo.title || 'تصویر گالری';
    img.loading = 'lazy';
    const info = document.createElement('div');
    info.className = 'photo-info';
    const title = document.createElement('span');
    title.className = 'photo-title';
    title.textContent = photo.title || 'تصویر بدون عنوان';
    const download = document.createElement('a');
    download.className = 'download';
    download.href = photo.url;
    download.target = '_blank';
    download.rel = 'noopener';
    download.textContent = 'دریافت';
    info.append(title, download);
    card.append(img, info);
    gallery.append(card);
  }
}, (error) => {
  $('gallery').textContent = 'دریافت تصاویر ناموفق بود: ' + error.message;
});

$('upload-form').addEventListener('submit', async (event) => {
  event.preventDefault();
  const file = $('photo-file').files[0];
  const code = $('upload-code').value;
  if (!file || !code) return;
  if (!['image/jpeg','image/png','image/webp','image/avif'].includes(file.type)) {
    $('upload-message').textContent = 'فقط عکس با فرمت JPG، PNG، WEBP یا AVIF مجاز است.';
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    $('upload-message').textContent = 'حجم عکس باید کمتر از ۱۰ مگابایت باشد.';
    return;
  }
  $('upload-message').textContent = 'در حال بررسی کد و آماده‌سازی آپلود…';
  try {
    const signResponse = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'sign', code })
    });
    const signed = await signResponse.json();
    if (!signResponse.ok) throw new Error(signed.error || 'کد دسترسی تأیید نشد.');
    const body = new FormData();
    body.append('file', file);
    body.append('api_key', signed.apiKey);
    body.append('timestamp', String(signed.timestamp));
    body.append('folder', signed.folder);
    body.append('signature', signed.signature);
    const uploadResponse = await fetch(`https://api.cloudinary.com/v1_1/${signed.cloudName}/image/upload`, { method: 'POST', body });
    const uploaded = await uploadResponse.json();
    if (!uploadResponse.ok) throw new Error(uploaded.error?.message || 'آپلود تصویر ناموفق بود.');
    const saveResponse = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'save',
        code,
        url: uploaded.secure_url,
        publicId: uploaded.public_id,
        title: $('photo-title').value.trim().slice(0, 80)
      })
    });
    const saved = await saveResponse.json();
    if (!saveResponse.ok) throw new Error(saved.error || 'ثبت تصویر در گالری ناموفق بود.');
    $('upload-message').textContent = 'تصویر با موفقیت به گالری اضافه شد.';
    $('upload-form').reset();
    setTimeout(() => uploadDialog.close(), 900);
  } catch (error) {
    $('upload-message').textContent = error.message || 'خطای نامشخص هنگام آپلود.';
  }
});
