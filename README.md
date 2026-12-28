# Glass Gallery | گالری شیشه‌ای

گالری عمومی تصاویر با ظاهر شیشه‌ای؛ مشاهده و دریافت عکس‌ها برای همه آزاد است و افزودن عکس فقط برای مدیر مجاز است.

## اجزای پروژه
- رابط کاربری واکنش‌گرا با ظاهر شیشه‌ای
- Firebase Authentication برای ورود مدیر
- Firebase Realtime Database برای فهرست تصاویر
- Cloudinary برای ذخیره فایل‌های عکس
- امضای آپلود در تابع سرور Vercel؛ کلید مخفی در مرورگر قرار نمی‌گیرد

## راه‌اندازی Firebase
1. در Firebase Authentication، روش Email/Password را فعال کنید.
2. حساب مدیر را ایجاد کنید. UID حساب مدیر باید دقیقاً با UID ثابت در `src/main.js` و `api/sign-upload.js` یکی باشد.
3. قوانین `database.rules.json` را در Realtime Database منتشر کنید.
4. بررسی کنید پایگاه داده در مسیر `/gallery` قابل خواندن عمومی و فقط برای UID مدیر قابل نوشتن باشد.

## تنظیم Cloudinary
از نام فضای ابری خود استفاده کنید. این پروژه از آپلود امضاشده استفاده می‌کند؛ preset مرورگری unsigned برای این روش لازم نیست. کلید API و Secret باید فقط در تنظیمات محیطی سرور قرار بگیرند.

## انتشار روی Vercel
مخزن را به Vercel متصل کنید. سپس در Project Settings → Environment Variables این متغیرها را فقط برای محیط سرور اضافه کنید:
- `CLOUDINARY_CLOUD_NAME`
- `CLOUDINARY_API_KEY`
- `CLOUDINARY_API_SECRET`
- `FIREBASE_SERVICE_ACCOUNT` (کل محتوای JSON حساب سرویس Firebase)

**هرگز** مقدار `CLOUDINARY_API_SECRET` یا فایل حساب سرویس Firebase را در GitHub، کد مرورگر یا گفتگو منتشر نکنید.

## اجرای محلی
```bash
npm install
npm run dev
```

برای اجرای تابع امضای آپلود در محیط توسعه، از Vercel CLI و متغیرهای محیطی امن استفاده کنید.
