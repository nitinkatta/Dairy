// Thin wrappers so the same code works in the APK and in a normal browser.
import { Capacitor, SystemBars, SystemBarsStyle } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Filesystem, Directory, Encoding } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { AppLauncher } from '@capacitor/app-launcher';
import { App } from '@capacitor/app';

export const isNative = Capacitor.isNativePlatform();
export { App, LocalNotifications };

// ---------- photos ----------
function compress(dataUrl, max = 1200, q = 0.72) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      resolve(c.toDataURL('image/jpeg', q));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

function pickFileWeb(accept, capture) {
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = accept;
    if (capture) inp.capture = 'environment';
    inp.onchange = () => {
      const f = inp.files && inp.files[0];
      if (!f) return resolve(null);
      const r = new FileReader();
      r.onload = () => resolve({ dataUrl: r.result, text: null, file: f });
      r.readAsDataURL(f);
    };
    inp.click();
  });
}

/** source: 'camera' | 'gallery' | 'prompt' */
export async function takePhoto(source = 'prompt') {
  try {
    if (isNative) {
      const src = source === 'camera' ? CameraSource.Camera : source === 'gallery' ? CameraSource.Photos : CameraSource.Prompt;
      const p = await Camera.getPhoto({
        resultType: CameraResultType.DataUrl,
        source: src,
        quality: 70,
        width: 1400,
        correctOrientation: true,
        promptLabelHeader: 'Photo',
        promptLabelPhoto: 'Gallery se',
        promptLabelPicture: 'Camera se kheencho',
        promptLabelCancel: 'Cancel',
      });
      return await compress(p.dataUrl);
    }
    const r = await pickFileWeb('image/*', source === 'camera');
    return r ? await compress(r.dataUrl) : null;
  } catch (e) {
    const msg = String(e && e.message || e);
    if (/cancel/i.test(msg)) return null;
    console.warn('photo failed', e);
    return null;
  }
}

// ---------- open links (WhatsApp / phone) ----------
export async function openUrl(url) {
  if (isNative) {
    try {
      await AppLauncher.openUrl({ url });
      return;
    } catch (e) {
      console.warn('openUrl failed', e);
    }
  }
  window.open(url, '_blank');
}

export function normPhone(p) {
  let d = String(p || '').replace(/\D/g, '');
  if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  if (d.length === 10) d = '91' + d;
  return d;
}

export function whatsapp(phone, text = '') {
  const n = normPhone(phone);
  const url = n ? `https://wa.me/${n}?text=${encodeURIComponent(text)}` : `https://wa.me/?text=${encodeURIComponent(text)}`;
  return openUrl(url);
}

export function call(phone) {
  const d = String(phone || '').replace(/[^\d+]/g, '');
  return openUrl(`tel:${d}`);
}

// ---------- share / files ----------
export async function shareText(title, text, imageDataUrl) {
  if (isNative) {
    try {
      const files = [];
      if (imageDataUrl) {
        const base64 = imageDataUrl.split(',')[1];
        const w = await Filesystem.writeFile({ path: `share-${Date.now()}.jpg`, data: base64, directory: Directory.Cache });
        files.push(w.uri);
      }
      await Share.share({ title, text, files: files.length ? files : undefined, dialogTitle: title });
      return true;
    } catch (e) {
      if (!/cancel/i.test(String(e && e.message))) console.warn('share failed', e);
      return false;
    }
  }
  if (navigator.share) {
    try { await navigator.share({ title, text }); return true; } catch { return false; }
  }
  try { await navigator.clipboard.writeText(text); } catch {}
  return false;
}

export async function shareFile(filename, text, mime = 'application/json') {
  if (isNative) {
    const w = await Filesystem.writeFile({ path: filename, data: text, directory: Directory.Cache, encoding: Encoding.UTF8 });
    await Share.share({ title: filename, files: [w.uri], dialogTitle: 'Backup kahan bhejein?' });
    return;
  }
  const blob = new Blob([text], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}

export async function writeAutoBackup(text) {
  if (!isNative) return false;
  const tries = ['Project40/Project40-autobackup.json', 'Project40/Project40-autobackup-2.json'];
  for (const path of tries) {
    try {
      await Filesystem.writeFile({ path, data: text, directory: Directory.Documents, encoding: Encoding.UTF8, recursive: true });
      return path;
    } catch (e) {
      console.warn('auto backup write failed', path, e);
    }
  }
  return false;
}

export function pickTextFile() {
  return new Promise((resolve) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.accept = 'application/json,.json,text/plain,*/*';
    inp.onchange = () => {
      const f = inp.files && inp.files[0];
      if (!f) return resolve(null);
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.readAsText(f);
    };
    inp.click();
  });
}

// ---------- system bars ----------
export async function setBars(dark) {
  if (!isNative) return;
  try {
    await SystemBars.setStyle({ style: dark ? SystemBarsStyle.Dark : SystemBarsStyle.Light });
  } catch {}
}

export function haptic() {
  try { navigator.vibrate && navigator.vibrate(12); } catch {}
}
