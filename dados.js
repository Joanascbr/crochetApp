// Tudo fica guardado no iPhone (IndexedDB).
let bd;
function abrirBD() {
  return new Promise((ok, erro) => {
    const p = indexedDB.open('cantinho', 1);
    p.onupgradeneeded = () => {
      for (const t of ['novelos', 'projetos']) p.result.createObjectStore(t, { keyPath: 'id', autoIncrement: true });
    };
    p.onsuccess = () => ok(bd = p.result);
    p.onerror = () => erro(p.error);
  });
}
function pedido(tabela, modo, acao) {
  return new Promise((ok, erro) => {
    const t = bd.transaction(tabela, modo), r = acao(t.objectStore(tabela));
    t.oncomplete = () => ok(r.result);
    t.onerror = t.onabort = () => erro(t.error);
  });
}
const listar = t => pedido(t, 'readonly', s => s.getAll());
const obter = (t, id) => pedido(t, 'readonly', s => s.get(id));
const guardar = (t, item) => pedido(t, 'readwrite', s => s.put(item));
const apagar = (t, id) => pedido(t, 'readwrite', s => s.delete(id));

// substitui tudo pelos dados de uma cópia de segurança (ou não muda nada)
function repor(copia) {
  return new Promise((ok, erro) => {
    const t = bd.transaction(['novelos', 'projetos'], 'readwrite');
    t.oncomplete = ok;
    t.onerror = t.onabort = () => erro(t.error);
    for (const nome of ['novelos', 'projetos']) {
      const s = t.objectStore(nome);
      s.clear();
      copia[nome].forEach(item => s.put(item));
    }
  });
}
