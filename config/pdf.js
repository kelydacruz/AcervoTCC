// Na Vercel, a requisição inclui os campos do formulário além do arquivo.
export const limitePdfMb = process.env.VERCEL === '1' ? 4 : 15;
export const limitePdfBytes = limitePdfMb * 1024 * 1024;
