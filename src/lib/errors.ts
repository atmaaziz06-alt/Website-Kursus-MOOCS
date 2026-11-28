const knownErrors: Record<string, string> = {
  'Invalid login credentials': 'Email atau kata sandi tidak sesuai.',
  'Email not confirmed': 'Konfirmasi email terlebih dahulu sebelum masuk.',
  'User already registered': 'Email ini sudah terdaftar. Silakan masuk.',
  'Password should be at least 6 characters': 'Kata sandi harus terdiri dari minimal 8 karakter.',
  'For security purposes, you can only request this after': 'Tunggu sebentar sebelum meminta tautan baru.',
  'Kursus membutuhkan deskripsi dan thumbnail': 'Kursus membutuhkan deskripsi dan thumbnail sebelum diajukan.',
  'Kursus membutuhkan minimal satu materi dengan isi atau berkas yang valid': 'Kursus membutuhkan minimal satu materi dengan isi atau berkas yang valid sebelum diajukan.',
  'Kursus tidak dapat diajukan': 'Kursus tidak dapat diajukan saat ini.',
  'Status kursus tidak dapat diajukan': 'Hanya kursus dengan status draf yang dapat diajukan.',
};

export const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    const knownError = Object.entries(knownErrors).find(([message]) =>
      error.message.includes(message)
    );
    if (knownError) return knownError[1];
    return error.message;
  }
  if (error && typeof error === 'object') {
    const errObj = error as Record<string, unknown>;
    const message = typeof errObj.message === 'string'
      ? errObj.message
      : typeof errObj.error_description === 'string'
      ? errObj.error_description
      : typeof errObj.details === 'string'
      ? errObj.details
      : typeof errObj.hint === 'string'
      ? errObj.hint
      : null;

    if (message) {
      const knownError = Object.entries(knownErrors).find(([key]) =>
        message.includes(key)
      );
      if (knownError) return knownError[1];
      return message;
    }
  }
  return 'Terjadi kesalahan. Silakan coba kembali.';
};

