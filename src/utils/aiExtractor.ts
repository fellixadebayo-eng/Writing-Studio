import {
  AiExtractionResult,
  AiRelationChange,
  Character,
  Location,
} from '../types';

export interface ExtractChapterMetadataInput {
  apiKey: string;
  chapterTitle: string;
  chapterText: string;
  characters: Character[];
  locations: Location[];
}

const GEMINI_MODEL = 'gemini-3.5-flash-lite';

function buildCharacterContext(characters: Character[]): string {
  if (characters.length === 0) return '(Belum ada tokoh terdaftar)';
  return characters
    .map((char) => {
      const aliasText =
        char.aliases.length > 0 ? ` (alias: ${char.aliases.join(', ')})` : '';
      return `- ${char.name}${aliasText}`;
    })
    .join('\n');
}

function buildLocationContext(locations: Location[]): string {
  if (locations.length === 0) return '(Belum ada lokasi terdaftar)';
  return locations.map((loc) => `- ${loc.name}`).join('\n');
}

function buildPrompt(input: ExtractChapterMetadataInput): string {
  return [
    'Anda adalah asisten editor naskah fiksi. Tugas Anda membaca SATU bab berikut lalu mengekstrak metadata terstruktur dalam Bahasa Indonesia.',
    '',
    'ATURAN PENTING:',
    '1. Gunakan nama standar dari daftar Tokoh dan Lokasi yang sudah ada jika merujuk ke entitas yang sama (cocokkan juga berdasarkan alias) agar tidak terjadi duplikasi.',
    '2. Jika ada tokoh atau lokasi baru yang belum terdaftar, tulis namanya secara ringkas dan konsisten.',
    '3. Sinopsis harus padat (2-3 kalimat saja).',
    '4. Pada `perubahan_relasi`, catat hanya perubahan dinamika/konflik/aliansi antar dua tokoh yang benar-benar terjadi di bab ini. Jika tidak ada, kembalikan array kosong [].',
    '5. Kembalikan HANYA JSON valid dengan struktur persis:',
    '{"sinopsis":"string","tokoh":["string"],"lokasi":["string"],"perubahan_relasi":[{"tokoh1":"string","tokoh2":"string","status":"string","catatan":"string"}]}',
    '',
    'DAFTAR TOKOH YANG SUDAH ADA:',
    buildCharacterContext(input.characters),
    '',
    'DAFTAR LOKASI YANG SUDAH ADA:',
    buildLocationContext(input.locations),
    '',
    `JUDUL BAB: ${input.chapterTitle || 'Bab Tanpa Judul'}`,
    'TEKS BAB:',
    input.chapterText.trim(),
  ].join('\n');
}

function sanitizeStringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of value) {
    if (typeof item !== 'string') continue;
    const clean = item.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
  }
  return result;
}

function sanitizeRelationChanges(value: unknown): AiRelationChange[] {
  if (!Array.isArray(value)) return [];
  const result: AiRelationChange[] = [];
  for (const item of value) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const tokoh1 = typeof record.tokoh1 === 'string' ? record.tokoh1.trim() : '';
    const tokoh2 = typeof record.tokoh2 === 'string' ? record.tokoh2.trim() : '';
    const status = typeof record.status === 'string' ? record.status.trim() : '';
    const catatan =
      typeof record.catatan === 'string' ? record.catatan.trim() : '';
    if (!tokoh1 || !tokoh2) continue;
    result.push({
      tokoh1,
      tokoh2,
      status: status || 'Perubahan Relasi',
      catatan,
    });
  }
  return result;
}

function parseAiJsonText(rawText: string): AiExtractionResult {
  const trimmed = rawText.trim();
  const unfenced = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();

  const parsed = JSON.parse(unfenced) as Record<string, unknown>;
  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Respons AI tidak berupa objek JSON yang valid.');
  }

  return {
    sinopsis: typeof parsed.sinopsis === 'string' ? parsed.sinopsis.trim() : '',
    tokoh: sanitizeStringList(parsed.tokoh),
    lokasi: sanitizeStringList(parsed.lokasi),
    perubahan_relasi: sanitizeRelationChanges(parsed.perubahan_relasi),
  };
}

export async function extractChapterMetadataWithGemini(
  input: ExtractChapterMetadataInput
): Promise<AiExtractionResult> {
  const apiKey = input.apiKey.trim();
  if (!apiKey) {
    throw new Error(
      'Gemini API Key belum diatur. Buka menu Settings (ikon gerigi) untuk menyimpan key Anda terlebih dahulu.'
    );
  }

  const cleanText = input.chapterText.trim();
  if (!cleanText) {
    throw new Error(
      'Tempelkan teks naskah bab terlebih dahulu sebelum menjalankan ekstraksi AI.'
    );
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(
    apiKey
  )}`;

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: buildPrompt(input) }],
          },
        ],
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      }),
    });
  } catch {
    throw new Error(
      'Gagal terhubung ke server Gemini API. Periksa koneksi internet Anda dan coba lagi.'
    );
  }

  if (!response.ok) {
    let apiErrorMessage = '';
    try {
      const errBody = (await response.json()) as {
        error?: { message?: string; status?: string };
      };
      apiErrorMessage = errBody?.error?.message ?? '';
    } catch {
      apiErrorMessage = '';
    }

    if (response.status === 400 || response.status === 403) {
      throw new Error(
        apiErrorMessage
          ? `API Key tidak valid atau ditolak: ${apiErrorMessage}`
          : 'API Key tidak valid atau tidak memiliki izin akses. Periksa kembali key Anda di menu Settings.'
      );
    }
    if (response.status === 429) {
      throw new Error(
        'Batas kuota Gemini API tercapai (429). Tunggu beberapa saat atau periksa kuota akun Google AI Anda.'
      );
    }
    throw new Error(
      apiErrorMessage
        ? `Gagal memproses permintaan (${response.status}): ${apiErrorMessage}`
        : `Gagal memproses permintaan ke Gemini API (status ${response.status}).`
    );
  }

  const payload = (await response.json()) as {
    candidates?: Array<{
      content?: {
        parts?: Array<{ text?: string }>;
      };
    }>;
  };

  const outputText =
    payload?.candidates?.[0]?.content?.parts
      ?.map((part) => (typeof part.text === 'string' ? part.text : ''))
      .join('')
      .trim() ?? '';

  if (!outputText) {
    throw new Error(
      'Gemini tidak mengembalikan konten teks. Pastikan naskah bab tidak kosong dan coba ulangi.'
    );
  }

  try {
    return parseAiJsonText(outputText);
  } catch {
    throw new Error(
      'Format JSON dari respons AI tidak dapat dibaca. Silakan coba ekstrak ulang.'
    );
  }
}
