/**
 * Compresse une image File en data URL (base64).
 * - Limite la dimension max (par défaut 800px)
 * - Compression JPEG qualité 0.82
 * Cela évite de saturer le localStorage avec des images brutes de plusieurs Mo.
 *
 * En production avec Supabase : remplacer par un upload vers Supabase Storage
 * et stocker l'URL publique retournée.
 */
export async function compressImage(
  file: File,
  maxDimension = 800,
  quality = 0.82
): Promise<string> {
  if (!file.type.startsWith("image/")) {
    throw new Error("Le fichier doit etre une image.");
  }

  const dataUrl = await readAsDataURL(file);
  const img = await loadImage(dataUrl);

  let { width, height } = img;
  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Impossible de creer le contexte canvas.");
  ctx.drawImage(img, 0, 0, width, height);

  // Toujours sortir en JPEG sauf si l'image originale est PNG avec transparence (rare ici)
  const out = file.type === "image/png" ? "image/png" : "image/jpeg";
  return canvas.toDataURL(out, quality);
}

function readAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} Mo`;
}
