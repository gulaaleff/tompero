export const VERSAO_PRIVACIDADE = '1.0 · 03/12/2026';

/** Regra mínima de senha: 8+ caracteres, com letras e números. */
export function problemaSenha(s: string): string | null {
  if (s.length < 8) return 'Use pelo menos 8 caracteres.';
  if (!/[A-Za-zÀ-ÿ]/.test(s) || !/\d/.test(s)) return 'Misture letras e números.';
  return null;
}

export function traduzirErroAuth(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes('invalid login')) return 'E-mail ou senha incorretos.';
  if (m.includes('already registered') || m.includes('already been registered')) return 'Já existe uma conta com esse e-mail. Use “Entrar”.';
  if (m.includes('email not confirmed')) return 'Confirme o e-mail antes de entrar: abra o link que enviamos no cadastro.';
  if (m.includes('same') && m.includes('password')) return 'A nova senha precisa ser diferente da atual.';
  if (m.includes('sending') || m.includes('smtp') || m.includes('not authorized')) return 'Não conseguimos enviar o e-mail agora. Tente mais tarde.';
  if (m.includes('expired') || m.includes('otp')) return 'O link expirou. Peça um novo.';
  if (m.includes('password') && (m.includes('weak') || m.includes('should') || m.includes('characters'))) return 'Senha fraca: use pelo menos 8 caracteres, com letras e números.';
  if (m.includes('rate') || m.includes('too many')) return 'Muitas tentativas seguidas. Espere alguns minutos.';
  if (m.includes('invalid') && m.includes('email')) return 'Confira o e-mail digitado.';
  if (m.includes('fetch') || m.includes('network')) return 'Sem conexão. Tente de novo quando a internet voltar.';
  return 'Não foi possível concluir agora. Tente de novo.';
}
