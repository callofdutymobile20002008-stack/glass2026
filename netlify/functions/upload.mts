import { v2 as cloudinary } from "cloudinary";
import admin from "firebase-admin";
import { timingSafeEqual } from "node:crypto";

function configured(name: string) {
  const value = Netlify.env.get(name);
  if (!value) throw new Error(`Missing server setting: ${name}`);
  return value;
}

function validCode(candidate: unknown, expected: string) {
  if (typeof candidate !== "string") return false;
  const a = Buffer.from(candidate);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

function getDatabase() {
  if (!admin.apps.length) {
    const serviceAccount = JSON.parse(configured("FIREBASE_SERVICE_ACCOUNT"));
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      databaseURL: configured("FIREBASE_DATABASE_URL"),
    });
  }
  return admin.database();
}

export default async (req: Request) => {
  if (req.method !== "POST") {
    return Response.json({ error: "Method not allowed" }, { status: 405 });
  }

  try {
    const body = await req.json();
    if (!validCode(body.code, configured("UPLOAD_ACCESS_CODE"))) {
      return Response.json({ error: "کد ورود اشتباه است." }, { status: 403 });
    }

    if (body.action === "sign") {
      const cloudName = configured("CLOUDINARY_CLOUD_NAME");
      const apiKey = configured("CLOUDINARY_API_KEY");
      const apiSecret = configured("CLOUDINARY_API_SECRET");
      cloudinary.config({ cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret, secure: true });
      const timestamp = Math.floor(Date.now() / 1000);
      const folder = "xiaomi-wallpaper";
      const signature = cloudinary.utils.api_sign_request({ timestamp, folder }, apiSecret);
      return Response.json({ cloudName, apiKey, timestamp, folder, signature }, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    if (body.action === "save") {
      const cloudName = configured("CLOUDINARY_CLOUD_NAME");
      const url = String(body.url || "");
      const publicId = String(body.publicId || "");
      const title = String(body.title || "").trim().slice(0, 80);
      if (!url.startsWith(`https://res.cloudinary.com/${cloudName}/image/upload/`) ||
          !/^[a-zA-Z0-9_/-]{1,180}$/.test(publicId)) {
        return Response.json({ error: "اطلاعات تصویر معتبر نیست." }, { status: 400 });
      }
      const record = getDatabase().ref("gallery").push();
      await record.set({ url, publicId, title, createdAt: Date.now() });
      return Response.json({ success: true }, { headers: { "Cache-Control": "no-store" } });
    }

    return Response.json({ error: "درخواست نامعتبر است." }, { status: 400 });
  } catch (error) {
    console.error("public upload error:", error instanceof Error ? error.message : "unknown");
    return Response.json({ error: "تنظیمات سرور کامل نیست یا عملیات انجام نشد." }, { status: 500 });
  }
};

export const config = { path: "/api/upload" };
