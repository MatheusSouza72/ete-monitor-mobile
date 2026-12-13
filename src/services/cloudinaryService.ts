import { ImageManipulator, SaveFormat } from "expo-image-manipulator";

export interface CloudinaryUploadResult {
  fotoUrl: string;
  fotoPublicId: string;
}

export async function comprimirEEnviarImagem(
  uriOriginal: string
): Promise<CloudinaryUploadResult> {
  const cloudName = (process.env.EXPO_PUBLIC_CLOUDINARY_CLOUD_NAME ?? "").trim();
  const uploadPreset = (
    process.env.EXPO_PUBLIC_CLOUDINARY_UPLOAD_PRESET ?? ""
  ).trim();

  if (!cloudName || !uploadPreset) {
    throw new Error(
      "Credenciais do Cloudinary ausentes no arquivo .env. Reinicie o Expo com npx expo start -c."
    );
  }

  const contexto = ImageManipulator.manipulate(uriOriginal);
  contexto.resize({ width: 1024 });
  const imagemRenderizada = await contexto.renderAsync();
  const manipulada = await imagemRenderizada.saveAsync({
    compress: 0.65,
    format: SaveFormat.JPEG,
    base64: true,
  });

  if (!manipulada.base64) {
    throw new Error("Não foi possível converter a imagem para Base64.");
  }

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        file: `data:image/jpeg;base64,${manipulada.base64}`,
        upload_preset: uploadPreset,
      }),
    }
  );

  const data = await response.json().catch(() => ({}));

  if (!response.ok || !data.secure_url) {
    throw new Error(
      data?.error?.message || "Falha ao enviar a imagem para o Cloudinary."
    );
  }

  return {
    fotoUrl: data.secure_url,
    fotoPublicId: data.public_id,
  };
}