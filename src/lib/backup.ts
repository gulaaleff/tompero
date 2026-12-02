import { db } from './db';

async function blobParaTexto(b: Blob) { return new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.readAsDataURL(b); }); }

export async function exportar() {
  const fotos = await Promise.all((await db.fotos.toArray()).map(async (f) => ({ ...f, blob: f.blob ? await blobParaTexto(f.blob) : undefined })));
  const dados = { app: 'tompero', versao: 1, em: new Date().toISOString(), receitas: await db.receitas.toArray(), fotos, colecoes: await db.colecoes.toArray(), eventos: await db.eventos.toArray(), listas: await db.listas.toArray(), config: await db.config.toArray(), compartilhados: await db.compartilhados.toArray(), repo: await db.repo.toArray() };
  const blob = new Blob([JSON.stringify(dados)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `tompero-backup-${dados.em.slice(0, 10)}.json`; a.click();
  const aj: any = (await db.config.get('ajustes')) ?? { id: 'ajustes' };
  await db.config.put({ ...aj, ultimoBackup: Date.now() });
}

export async function importar(file: File) {
  const d = JSON.parse(await file.text());
  if (d.app !== 'tompero') throw new Error('Arquivo não é um backup do Tômpero.');
  const fotos = await Promise.all((d.fotos ?? []).map(async (f: any) => ({ ...f, blob: f.blob ? await (await fetch(f.blob)).blob() : undefined })));
  await db.transaction('rw', [db.receitas, db.fotos, db.colecoes, db.eventos, db.listas, db.config, db.compartilhados, db.repo, db.outbox], async () => {
    const add = async (t: any, kind: string, arr: any[], key = 'id') => { for (const o of arr ?? []) { const l = await t.get(o[key]); if (!l || (l.alteradoEm ?? 0) < (o.alteradoEm ?? 0)) { await t.put(o); await db.outbox.add({ kind, key: o[key], at: Date.now() }); } } };
    await add(db.receitas, 'receitas', d.receitas); await add(db.fotos, 'fotos', fotos); await add(db.colecoes, 'colecoes', d.colecoes);
    await add(db.eventos, 'eventos', d.eventos); await add(db.listas, 'listas', d.listas); await add(db.config, 'config', d.config);
    await add(db.compartilhados, 'compartilhados', d.compartilhados, 'code');
    for (const r of d.repo ?? []) await db.repo.put(r);
  });
  return (d.receitas ?? []).length as number;
}
